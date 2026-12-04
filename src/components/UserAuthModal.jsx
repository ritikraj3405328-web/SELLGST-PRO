import React, { useEffect, useState } from 'react';
import {
  X,
  Mail,
  Phone,
  Lock,
  User,
  ShieldCheck,
  KeyRound,
  AlertTriangle,
  CheckCircle2,
  ArrowRight,
  RefreshCw,
  Eye,
  EyeOff,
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
  validateIndianPhone,
  validateEmail,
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

export default function UserAuthModal({
  isOpen,
  initialMode = 'signup',
  onClose,
  onAuthSuccess,
  gateReason = '',
  systemConfig,
}) {
  const isFreeLaunch =
    (systemConfig?.isFreeLaunchMode ?? DEFAULT_SYSTEM_CONFIG.isFreeLaunchMode) !== false;
  const [mode, setMode] = useState(initialMode);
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
    if (isOpen) {
      setMode(initialMode || 'signup');
      setStep('form');
      setErrorMsg('');
      setInfoMsg('');
      setOtpInput('');
    }
  }, [isOpen, initialMode]);

  useEffect(() => {
    if (!otpExpiresAt || step !== 'otp') return;
    const interval = setInterval(() => {
      const rem = Math.max(0, Math.ceil((otpExpiresAt - Date.now()) / 1000));
      setSecondsLeft(rem);
      if (rem === 0) clearInterval(interval);
    }, 1000);
    return () => clearInterval(interval);
  }, [otpExpiresAt, step]);

  if (!isOpen) return null;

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
      subject: `Your SellGst-Pro OTP is ${code}`,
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

    const rateKey = `user_auth_${emailCheck.normalized}`;
    const rateStatus = checkRateLimit(rateKey);
    if (rateStatus.blocked) {
      const mins = Math.ceil(rateStatus.retryAfterSeconds / 60);
      setErrorMsg(`Too many failed attempts. Account locked for ${mins} minute(s) for security.`);
      return;
    }

    setLoading(true);
    try {
      if (mode === 'signup') {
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
          setErrorMsg('This email is already registered. Please switch to Login.');
          setLoading(false);
          return;
        }

        const hashed = await hashPassword(password);
        await generateAndSendOtp(emailCheck.normalized);

        setPendingPayload({
          flow: 'signup',
          name: sanitizeText(name, 80) || 'Super Seller',
          phone: phoneCheck.normalized,
          email: emailCheck.normalized,
          passwordHash: hashed,
        });
        setStep('otp');
        setInfoMsg(
          `6-digit OTP sent to ${emailCheck.normalized}. Check your Gmail Inbox or Spam folder.`
        );
      } else if (mode === 'login') {
        const existing = await readUserCredentialRecord(emailCheck.normalized);
        if (!existing) {
          recordFailedAttempt(rateKey);
          setErrorMsg('No account found with this email. Please Sign Up first.');
          setLoading(false);
          return;
        }

        const matched = await verifyPassword(password, existing.passwordHash);
        if (!matched) {
          const updatedRate = recordFailedAttempt(rateKey);
          setErrorMsg(
            updatedRate.blocked
              ? '5 failed attempts reached. Locked for 15 minutes.'
              : `Invalid password. ${updatedRate.remainingAttempts} attempt(s) left.`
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

        onAuthSuccess(profile);
        onClose();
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

        const newHash = await hashPassword(password);
        await generateAndSendOtp(emailCheck.normalized);

        setPendingPayload({
          flow: 'forgot',
          existingUser: existing,
          newPasswordHash: newHash,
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
      setErrorMsg('OTP has expired. Please click "Resend OTP".');
      return;
    }

    const rateKey = `otp_verify_${pendingPayload?.email || email}`;
    const rateStatus = checkRateLimit(rateKey);
    if (rateStatus.blocked) {
      setErrorMsg('Too many wrong OTP attempts. Please try again after 15 minutes.');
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

        onAuthSuccess(sellerProfile);
        onClose();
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

        onAuthSuccess(profile);
        onClose();
      }
    } catch (err) {
      setErrorMsg(err?.message || 'Verification failed. Please retry.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/60 backdrop-blur-sm animate-fade-up">
      <div className="relative w-full max-w-md bg-white rounded-3xl border border-purple-200 shadow-2xl overflow-hidden max-h-[92vh] overflow-y-auto">
        <div className="purple-band-gradient px-6 pt-6 pb-5 text-white">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="absolute top-4 right-4 p-2 rounded-full bg-white/15 hover:bg-white/25 text-white transition"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider bg-white/15 px-3 py-1 rounded-full mb-2">
            <ShieldCheck className="w-3.5 h-3.5" /> SellGst-Pro Verified Access
          </div>
          <h2 className="text-xl font-extrabold">
            {step === 'otp'
              ? 'Verify 6-Digit Email OTP'
              : mode === 'signup'
              ? 'Create Seller Account'
              : mode === 'login'
              ? 'Welcome Back, Seller'
              : 'Reset Password via OTP'}
          </h2>
          <p className="text-xs text-purple-100 mt-1">
            {gateReason ||
              'Unlock GSTR-1 & GSTR-3B JSON exports, Executive Excel reports & reconciliation.'}
          </p>
        </div>

        <div className="p-6">
          {step === 'form' && (
            <div className="grid grid-cols-2 gap-1.5 p-1 bg-purple-50 rounded-xl border border-purple-100 mb-5">
              <button
                type="button"
                onClick={() => {
                  setMode('signup');
                  setErrorMsg('');
                }}
                className={`py-2 text-xs font-bold rounded-lg transition ${
                  mode === 'signup'
                    ? 'bg-purple-600 text-white shadow-sm'
                    : 'text-slate-600 hover:text-purple-700'
                }`}
              >
                New Signup (OTP)
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setErrorMsg('');
                }}
                className={`py-2 text-xs font-bold rounded-lg transition ${
                  mode === 'login'
                    ? 'bg-purple-600 text-white shadow-sm'
                    : 'text-slate-600 hover:text-purple-700'
                }`}
              >
                Seller Login
              </button>
            </div>
          )}

          {errorMsg && (
            <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {infoMsg && (
            <div className="mb-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
              <span>{infoMsg}</span>
            </div>
          )}

          {step === 'form' ? (
            <form onSubmit={handlePrimarySubmit} className="space-y-3.5">
              {mode === 'signup' && (
                <>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Seller / Store Name
                    </label>
                    <div className="relative">
                      <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                      <input
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="e.g., Aarav Enterprises"
                        className="w-full pl-10 pr-3.5 py-2.5 text-sm rounded-xl border border-slate-200 focus:border-purple-500 focus:ring-2 focus:ring-purple-200 outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Mobile Number (+91)
                    </label>
                    <div className="relative">
                      <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                      <input
                        type="tel"
                        required
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="9661692365"
                        maxLength={13}
                        className="w-full pl-10 pr-3.5 py-2.5 text-sm rounded-xl border border-slate-200 focus:border-purple-500 focus:ring-2 focus:ring-purple-200 outline-none"
                      />
                    </div>
                  </div>
                </>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="seller@gmail.com"
                    className="w-full pl-10 pr-3.5 py-2.5 text-sm rounded-xl border border-slate-200 focus:border-purple-500 focus:ring-2 focus:ring-purple-200 outline-none"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-bold text-slate-700">
                    {mode === 'forgot' ? 'Set New Password' : 'Password'}
                  </label>
                  {mode === 'login' && (
                    <button
                      type="button"
                      onClick={() => {
                        setMode('forgot');
                        setErrorMsg('');
                      }}
                      className="text-[11px] font-bold text-purple-600 hover:underline"
                    >
                      Forgot Password?
                    </button>
                  )}
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Min 8 chars (letters + numbers)"
                    className="w-full pl-10 pr-10 py-2.5 text-sm rounded-xl border border-slate-200 focus:border-purple-500 focus:ring-2 focus:ring-purple-200 outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-sm font-bold shadow-md shadow-purple-200 flex items-center justify-center gap-2 transition disabled:opacity-60 mt-2"
              >
                {loading ? (
                  'Sending OTP to Gmail...'
                ) : mode === 'signup' ? (
                  <>
                    Send 6-Digit Verification OTP <ArrowRight className="w-4 h-4" />
                  </>
                ) : mode === 'login' ? (
                  <>
                    Login Securely <ArrowRight className="w-4 h-4" />
                  </>
                ) : (
                  <>
                    Send OTP &amp; Reset Password <KeyRound className="w-4 h-4" />
                  </>
                )}
              </button>

              {mode === 'forgot' && (
                <button
                  type="button"
                  onClick={() => setMode('login')}
                  className="w-full text-center text-xs font-semibold text-slate-500 hover:text-purple-700 pt-1"
                >
                  ← Back to Seller Login
                </button>
              )}
            </form>
          ) : (
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              <div className="bg-purple-50/70 border border-purple-200 rounded-2xl p-4 text-center">
                <p className="text-xs text-slate-600">
                  Enter the 6-digit OTP sent to{' '}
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
                  className="mt-3 w-full text-center text-2xl font-extrabold tracking-[0.5em] py-3 rounded-xl border-2 border-purple-300 focus:border-purple-600 outline-none bg-white text-purple-700 font-mono"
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
                    className="inline-flex items-center gap-1 font-bold text-purple-600 hover:underline"
                  >
                    <RefreshCw className="w-3 h-3" /> Resend OTP
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-sm font-bold shadow-md transition disabled:opacity-60"
              >
                {loading ? 'Verifying...' : 'Verify OTP & Unlock Account'}
              </button>

              <button
                type="button"
                onClick={() => setStep('form')}
                className="w-full text-center text-xs font-semibold text-slate-500 hover:text-purple-700"
              >
                ← Edit Email / Details
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
