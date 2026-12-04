import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Lock,
  Mail,
  Phone,
  User,
  Eye,
  EyeOff,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  RefreshCw,
  ArrowLeft,
  KeyRound,
} from 'lucide-react';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import {
  db,
  isFirebaseConfigured,
  upsertSellerProfile,
  dispatchColorfulEmail,
  resolveAppsScriptWebhookUrl,
  DEFAULT_SYSTEM_CONFIG,
} from '../firebase/config';
import {
  hashPassword,
  verifyPassword,
  checkRateLimit,
  recordFailedAttempt,
  clearRateLimit,
  validateEmail,
  validateIndianPhone,
  validateStrongPassword,
  sanitizeText,
} from '../utils/security';
import {
  buildOtpEmailTemplate,
  buildWelcomeEmailTemplate,
  buildAdminLeadAlertTemplate,
} from '../utils/emailTemplates';
import { detectTrafficSource, detectBotAndVpn } from '../utils/dpdpTracker';

const LOCAL_AUTH_STORE_KEY = 'sellgst_pro_auth_credentials_v2';

async function readUserCredentialRecord(email) {
  if (isFirebaseConfigured && db) {
    const snap = await getDoc(doc(db, 'user_credentials', email));
    if (snap.exists()) return snap.data();
  }
  const map = JSON.parse(localStorage.getItem(LOCAL_AUTH_STORE_KEY) || '{}');
  return map[email] || null;
}

async function writeUserCredentialRecord(email, record) {
  const map = JSON.parse(localStorage.getItem(LOCAL_AUTH_STORE_KEY) || '{}');
  map[email] = record;
  localStorage.setItem(LOCAL_AUTH_STORE_KEY, JSON.stringify(map));

  if (isFirebaseConfigured && db) {
    await setDoc(
      doc(db, 'user_credentials', email),
      { ...record, updatedAt: serverTimestamp() },
      { merge: true }
    );
  }
}

export default function AuthPage({ defaultMode = 'login', currentUser, onAuthSuccess, systemConfig }) {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const isFreeLaunch =
    (systemConfig?.isFreeLaunchMode ?? DEFAULT_SYSTEM_CONFIG.isFreeLaunchMode) !== false;

  const initialMode = searchParams.get('mode') || defaultMode;
  const [mode, setMode] = useState(
    ['login', 'signup', 'forgot'].includes(initialMode) ? initialMode : 'login'
  );
  const [step, setStep] = useState('form');

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [otpInput, setOtpInput] = useState('');
  const [generatedOtp, setGeneratedOtp] = useState('');
  const [otpExpiresAt, setOtpExpiresAt] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [pendingPayload, setPendingPayload] = useState(null);

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');

  useEffect(() => {
    if (currentUser?.userId) {
      navigate('/dashboard', { replace: true });
    }
  }, [currentUser, navigate]);

  useEffect(() => {
    const qMode = searchParams.get('mode');
    if (qMode && ['login', 'signup', 'forgot'].includes(qMode)) {
      setMode(qMode);
      setStep('form');
      setErrorMsg('');
      setInfoMsg('');
    }
  }, [searchParams]);

  useEffect(() => {
    if (!otpExpiresAt || step !== 'otp') return;
    const interval = setInterval(() => {
      const rem = Math.max(0, Math.ceil((otpExpiresAt - Date.now()) / 1000));
      setSecondsLeft(rem);
      if (rem === 0) clearInterval(interval);
    }, 1000);
    return () => clearInterval(interval);
  }, [otpExpiresAt, step]);

  const generateAndSendOtp = async (targetEmail) => {
    const webhookUrl = resolveAppsScriptWebhookUrl(import.meta.env.VITE_EMAIL_WEBHOOK_URL);
    if (!webhookUrl) {
      throw new Error(
        'Gmail OTP Relay (VITE_EMAIL_WEBHOOK_URL) is not connected yet. Add your Google Apps Script Web App URL in Cloudflare Pages Environment Variables.'
      );
    }

    const code = String(Math.floor(100000 + Math.random() * 900000));
    const expires = Date.now() + 5 * 60 * 1000;
    setGeneratedOtp(code);
    setOtpExpiresAt(expires);
    setSecondsLeft(300);
    setOtpInput('');

    const htmlBody = buildOtpEmailTemplate({
      otp: code,
      email: targetEmail,
      expiryMinutes: 5,
    });

    const mailRes = await dispatchColorfulEmail({
      to: targetEmail,
      subject: `Your SellGst-Pro Verification OTP is ${code}`,
      type: 'OTP_VERIFICATION',
      htmlBody,
      meta: { email: targetEmail },
    });

    if (!mailRes?.delivered) {
      throw new Error(
        mailRes?.errorMessage ||
          'Unable to deliver Gmail verification OTP. Please check your Apps Script relay configuration.'
      );
    }

    return code;
  };

  const handlePrimarySubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setInfoMsg('');

    const emailCheck = validateEmail(email);
    if (!emailCheck.valid) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }

    const rateKey = `auth_page_${emailCheck.normalized}`;
    const rateStatus = checkRateLimit(rateKey);
    if (rateStatus.blocked) {
      const mins = Math.ceil(rateStatus.retryAfterSeconds / 60);
      setErrorMsg(
        `Too many failed attempts. Account temporarily locked for ${mins} minute(s) against brute-force attacks.`
      );
      return;
    }

    setLoading(true);
    try {
      if (mode === 'login') {
        const existing = await readUserCredentialRecord(emailCheck.normalized);
        if (!existing) {
          recordFailedAttempt(rateKey);
          setErrorMsg('No account found with this email. Click "Signup (Free)" above.');
          setLoading(false);
          return;
        }

        const matched = await verifyPassword(password, existing.passwordHash);
        if (!matched) {
          const updatedRate = recordFailedAttempt(rateKey);
          setErrorMsg(
            updatedRate.blocked
              ? '5 failed attempts reached. Locked for 15 minutes.'
              : `Incorrect password. ${updatedRate.remainingAttempts} attempt(s) remaining.`
          );
          setLoading(false);
          return;
        }

        clearRateLimit(rateKey);
        const profile = await upsertSellerProfile(existing.userId, {
          name: existing.name,
          email: existing.email,
          phone: existing.phone,
          lastLoginAtMs: Date.now(),
        });

        if (onAuthSuccess) onAuthSuccess(profile);
        navigate('/dashboard');
      } else if (mode === 'signup') {
        const phoneCheck = validateIndianPhone(phone);
        if (!phoneCheck.valid) {
          setErrorMsg('Please enter a valid 10-digit Indian mobile number.');
          setLoading(false);
          return;
        }
        const passCheck = validateStrongPassword(password);
        if (!passCheck.valid) {
          setErrorMsg(passCheck.message);
          setLoading(false);
          return;
        }

        const existing = await readUserCredentialRecord(emailCheck.normalized);
        if (existing) {
          setErrorMsg('This email is already registered. Please Login instead.');
          setLoading(false);
          return;
        }

        const saltedSlowHash = await hashPassword(password);
        await generateAndSendOtp(emailCheck.normalized);

        setPendingPayload({
          flow: 'signup',
          name: sanitizeText(name, 80) || 'Super Seller',
          phone: phoneCheck.normalized,
          email: emailCheck.normalized,
          passwordHash: saltedSlowHash,
        });
        setStep('otp');
        setInfoMsg(
          `6-digit OTP sent to ${emailCheck.normalized}. Check your Gmail Inbox or Spam folder.`
        );
      } else if (mode === 'forgot') {
        const existing = await readUserCredentialRecord(emailCheck.normalized);
        if (!existing) {
          setErrorMsg('No registered account found for this email.');
          setLoading(false);
          return;
        }
        const passCheck = validateStrongPassword(password);
        if (!passCheck.valid) {
          setErrorMsg(`New password rule: ${passCheck.message}`);
          setLoading(false);
          return;
        }

        const newSaltedHash = await hashPassword(password);
        await generateAndSendOtp(emailCheck.normalized);

        setPendingPayload({
          flow: 'forgot',
          existingUser: existing,
          newPasswordHash: newSaltedHash,
        });
        setStep('otp');
        setInfoMsg(
          `Verification OTP sent to ${emailCheck.normalized}. Check your Gmail Inbox or Spam folder.`
        );
      }
    } catch (err) {
      setErrorMsg(err?.message || 'Authentication error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    const cleanCode = String(otpInput).trim();
    if (cleanCode.length !== 6) {
      setErrorMsg('Please enter the 6-digit OTP.');
      return;
    }

    if (Date.now() > otpExpiresAt) {
      setErrorMsg('OTP has expired. Click "Resend OTP" for a fresh code.');
      return;
    }

    const rateKey = `auth_otp_${pendingPayload?.email || email}`;
    const rateStatus = checkRateLimit(rateKey);
    if (rateStatus.blocked) {
      setErrorMsg('Too many wrong OTP attempts. Locked for 15 minutes.');
      return;
    }

    if (cleanCode !== generatedOtp) {
      const updated = recordFailedAttempt(rateKey);
      setErrorMsg(
        updated.blocked
          ? 'Maximum OTP attempts exceeded. Locked for 15 minutes.'
          : `Incorrect OTP. ${updated.remainingAttempts} attempt(s) left.`
      );
      return;
    }

    clearRateLimit(rateKey);
    setLoading(true);
    try {
      if (pendingPayload.flow === 'signup') {
        const userId = `usr_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
        const source = detectTrafficSource();
        const { isBot, isVpn } = detectBotAndVpn();
        const now = Date.now();
        const expiryMs = now + 30 * 24 * 60 * 60 * 1000;
        const expiryDateStr = new Date(expiryMs).toLocaleDateString('en-IN', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
        });

        await writeUserCredentialRecord(pendingPayload.email, {
          userId,
          name: pendingPayload.name,
          phone: pendingPayload.phone,
          email: pendingPayload.email,
          passwordHash: pendingPayload.passwordHash,
          source,
          createdAtMs: now,
        });

        const sellerProfile = await upsertSellerProfile(userId, {
          name: pendingPayload.name,
          phone: pendingPayload.phone,
          email: pendingPayload.email,
          source,
          isBot,
          isVpn,
          planId: 'free',
          planName: 'Starter Free',
          planStartMs: now,
          planExpiryMs: expiryMs,
          planLocked: false,
          welcomeEmailSent: true,
        });

        await dispatchColorfulEmail({
          to: pendingPayload.email,
          subject: `Welcome to SellGst-Pro, ${pendingPayload.name}! 🎉`,
          type: 'WELCOME_EMAIL',
          htmlBody: buildWelcomeEmailTemplate({
            name: pendingPayload.name,
            email: pendingPayload.email,
            phone: pendingPayload.phone,
            planName: isFreeLaunch ? 'Free Seller Access' : 'Starter Free (30-Day Cycle)',
            expiryDateStr,
          }),
          meta: { userId, source },
        });

        const adminLeadEmail =
          import.meta.env.VITE_ADMIN_ALERT_EMAIL || DEFAULT_SYSTEM_CONFIG.adminAlertEmail;
        await dispatchColorfulEmail({
          to: adminLeadEmail,
          subject: `🔥 New Seller Lead (${source}): ${pendingPayload.name} — ${pendingPayload.phone}`,
          type: 'ADMIN_LEAD_ALERT',
          htmlBody: buildAdminLeadAlertTemplate({
            name: pendingPayload.name,
            email: pendingPayload.email,
            phone: pendingPayload.phone,
            source,
            isVpn,
            isBot,
            registeredAt: new Date(now).toLocaleString('en-IN'),
          }),
          meta: { userId, source, isVpn, isBot },
        });

        if (onAuthSuccess) onAuthSuccess(sellerProfile);
        navigate('/dashboard');
      } else if (pendingPayload.flow === 'forgot') {
        const u = pendingPayload.existingUser;
        await writeUserCredentialRecord(u.email, {
          ...u,
          passwordHash: pendingPayload.newPasswordHash,
        });

        const profile = await upsertSellerProfile(u.userId, {
          name: u.name,
          email: u.email,
          phone: u.phone,
          lastLoginAtMs: Date.now(),
        });

        if (onAuthSuccess) onAuthSuccess(profile);
        navigate('/dashboard');
      }
    } catch (err) {
      setErrorMsg(err?.message || 'Verification failed. Please retry.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[84vh] hero-purple-glow flex flex-col items-center justify-center px-4 py-10">
      <div className="w-full max-w-[420px]">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-purple-700 mb-4 transition"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Home
        </Link>

        <div className="bg-white rounded-3xl border-2 border-slate-900/10 shadow-saas-lg p-6 sm:p-8 animate-fade-up">
          <div className="text-center mb-6">
            <div className="w-12 h-12 rounded-2xl bg-purple-100 text-purple-700 flex items-center justify-center mx-auto mb-3 shadow-xs">
              <Lock className="w-6 h-6" />
            </div>

            <h1 className="font-display text-2xl font-extrabold text-slate-900">
              {step === 'otp'
                ? 'Verify 6-Digit OTP'
                : mode === 'login'
                ? 'Login'
                : mode === 'signup'
                ? 'Create Account'
                : 'Reset Password'}
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              {step === 'otp'
                ? 'Enter the verification code sent to your Gmail'
                : mode === 'login'
                ? 'Sign in to your SellGst-Pro seller workspace'
                : mode === 'signup'
                ? isFreeLaunch
                  ? 'Start your free seller reconciliation workspace'
                  : 'Start your free 30-day seller reconciliation workspace'
                : 'We never store your old password — verify OTP to set a new one'}
            </p>
          </div>

          {step === 'form' && (
            <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 rounded-xl mb-5">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setErrorMsg('');
                  setInfoMsg('');
                }}
                className={`py-2 text-xs font-extrabold rounded-lg transition ${
                  mode === 'login'
                    ? 'bg-slate-950 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Login
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('signup');
                  setErrorMsg('');
                  setInfoMsg('');
                }}
                className={`py-2 text-xs font-extrabold rounded-lg transition ${
                  mode === 'signup'
                    ? 'bg-slate-950 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Signup (Free)
              </button>
            </div>
          )}

          {errorMsg && (
            <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {infoMsg && (
            <div className="mb-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
              <span>{infoMsg}</span>
            </div>
          )}

          {step === 'form' ? (
            <form onSubmit={handlePrimarySubmit} className="space-y-4">
              {mode === 'signup' && (
                <>
                  <div>
                    <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-500 mb-1">
                      SELLER / STORE NAME
                    </label>
                    <div className="relative">
                      <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                      <input
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Agni Volt Electronics"
                        className="w-full pl-10 pr-3.5 py-2.5 text-sm font-semibold rounded-xl border-2 border-slate-200 focus:border-slate-950 outline-none transition"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-500 mb-1">
                      MOBILE NUMBER (+91)
                    </label>
                    <div className="relative">
                      <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                      <input
                        type="tel"
                        required
                        maxLength={13}
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="9661692365"
                        className="w-full pl-10 pr-3.5 py-2.5 text-sm font-semibold rounded-xl border-2 border-slate-200 focus:border-slate-950 outline-none transition"
                      />
                    </div>
                  </div>
                </>
              )}

              <div>
                <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-500 mb-1">
                  EMAIL
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="seller@gmail.com"
                    className="w-full pl-10 pr-3.5 py-2.5 text-sm font-semibold rounded-xl border-2 border-slate-200 focus:border-slate-950 outline-none transition"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-500 mb-1">
                  {mode === 'forgot' ? 'NEW PASSWORD' : 'PASSWORD'}
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-10 pr-10 py-2.5 text-sm font-semibold rounded-xl border-2 border-slate-200 focus:border-slate-950 outline-none transition"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label="Toggle password visibility"
                    className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-700"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 rounded-xl bg-slate-950 hover:bg-purple-700 text-white text-sm font-extrabold shadow-md transition disabled:opacity-60"
              >
                {loading
                  ? 'Sending OTP to Gmail...'
                  : mode === 'login'
                  ? 'Login'
                  : mode === 'signup'
                  ? 'Send 6-Digit OTP & Signup'
                  : 'Send OTP & Set New Password'}
              </button>

              <div className="text-center pt-1">
                {mode === 'login' ? (
                  <button
                    type="button"
                    onClick={() => {
                      setMode('forgot');
                      setErrorMsg('');
                      setInfoMsg('');
                    }}
                    className="text-xs font-bold text-purple-700 hover:underline"
                  >
                    Forgot password?
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setMode('login');
                      setErrorMsg('');
                      setInfoMsg('');
                    }}
                    className="text-xs font-bold text-slate-600 hover:text-purple-700"
                  >
                    ← Back to Login
                  </button>
                )}
              </div>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              <div className="p-4 rounded-2xl bg-purple-50/70 border border-purple-200 text-center">
                <p className="text-xs text-slate-600">
                  Enter 6-digit OTP sent to{' '}
                  <strong className="text-slate-900">{pendingPayload?.email}</strong>
                </p>

                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  required
                  value={otpInput}
                  onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="• • • • • •"
                  className="mt-3 w-full text-center text-2xl font-extrabold tracking-[0.45em] py-3 rounded-xl border-2 border-slate-900 focus:border-purple-600 outline-none bg-white text-slate-950 font-mono"
                />

                <div className="flex items-center justify-between text-[11px] text-slate-500 mt-2.5">
                  <span>
                    Expires in:{' '}
                    <strong className="text-purple-700">
                      {Math.floor(secondsLeft / 60)}:
                      {String(secondsLeft % 60).padStart(2, '0')}
                    </strong>
                  </span>
                  <button
                    type="button"
                    onClick={async () => {
                      setErrorMsg('');
                      try {
                        await generateAndSendOtp(pendingPayload.email);
                        setInfoMsg(`Fresh 6-digit OTP sent to ${pendingPayload.email}.`);
                      } catch (err) {
                        setErrorMsg(err?.message || 'Failed to resend OTP.');
                      }
                    }}
                    className="inline-flex items-center gap-1 font-bold text-purple-700 hover:underline"
                  >
                    <RefreshCw className="w-3 h-3" /> Resend OTP
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 rounded-xl bg-slate-950 hover:bg-purple-700 text-white text-sm font-extrabold shadow-md transition disabled:opacity-60"
              >
                {loading ? 'Verifying...' : 'Verify OTP & Continue'}
              </button>

              <button
                type="button"
                onClick={() => setStep('form')}
                className="w-full text-center text-xs font-bold text-slate-500 hover:text-slate-900"
              >
                ← Edit Email / Details
              </button>
            </form>
          )}

          <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-center gap-2 text-[11px] text-slate-500">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>Unique Salt + Slow Hash • Rate-Limit Protected</span>
          </div>
        </div>
      </div>
    </div>
  );
}
