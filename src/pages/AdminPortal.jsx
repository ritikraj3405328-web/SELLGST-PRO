import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { onAuthStateChanged } from 'firebase/auth';
import {
  ShieldCheck,
  Lock,
  Unlock,
  Calculator,
  RefreshCw,
  Users,
  BarChart3,
  Globe,
  Bot,
  ShieldAlert,
  Tag,
  Save,
  Mail,
  LogOut,
  CheckCircle2,
  AlertTriangle,
  Eye,
  ArrowLeft,
  Plus,
  Trash2,
  KeyRound,
  CreditCard,
  Settings,
  Check,
  X,
  Phone,
  Database,
  Bell,
  Sparkles,
} from 'lucide-react';
import {
  generateSingleDigitMathQuiz,
  verifySingleDigitMathQuiz,
  verifyAdminCredentials,
  updateMasterAdminPassword,
  syncLocalVaultToCloudIfAuthenticated,
  hasAdminVaultConfigured,
  sanitizeText,
  validateStrongPassword,
  checkRateLimit,
  recordFailedAttempt,
  clearRateLimit,
  createAdminSessionToken,
  validateAdminSessionToken,
  destroyAdminSessionToken,
} from '../utils/security';
import {
  DEFAULT_PRICING_PLANS,
  DEFAULT_SYSTEM_CONFIG,
  fetchLivePricing,
  saveLivePricing,
  fetchLiveSystemConfig,
  saveLiveSystemConfig,
  fetchAllSellersForAdmin,
  deleteSellerAccount,
  fetchPaymentRequestsForAdmin,
  subscribeToPaymentRequestsForAdmin,
  processPaymentApproval,
  fetchTrafficLogsForAdmin,
  getLocalEmailOutbox,
  evaluatePlanLockStatus,
  upsertSellerProfile,
  dispatchColorfulEmail,
  ensureFirebaseAdminSession,
  signInFirebaseAdminWithDetails,
  resolveAppsScriptWebhookUrl,
  auth,
} from '../firebase/config';
import {
  buildOtpEmailTemplate,
  buildPaymentApprovedTemplate,
} from '../utils/emailTemplates';
import {
  requestBrowserNotificationPermission,
  getBrowserNotificationStatus,
  sendSystemPushNotification,
} from '../utils/pushNotifier';

export default function AdminPortal({ systemConfig, onSystemConfigUpdated }) {
  const [isAuthenticated, setIsAuthenticated] = useState(() => validateAdminSessionToken());

  // --- 4-LAYER ADMIN GATE STATE ---
  const [gateView, setGateView] = useState('credentials');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [cloudGatePass, setCloudGatePass] = useState('');
  const [mathQuiz, setMathQuiz] = useState(() => generateSingleDigitMathQuiz());
  const [quizAnswer, setQuizAnswer] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loginInfo, setLoginInfo] = useState('');
  const [verifying, setVerifying] = useState(false);

  // Admin Email OTP, Diagnostics & Safe Recovery State
  const [adminOtpInput, setAdminOtpInput] = useState('');
  const [generatedAdminOtp, setGeneratedAdminOtp] = useState('');
  const [adminOtpExpiry, setAdminOtpExpiry] = useState(0);
  const [otpSecondsLeft, setOtpSecondsLeft] = useState(0);
  const [verifiedUsername, setVerifiedUsername] = useState('admin');
  const [newResetPassword, setNewResetPassword] = useState('');
  const [confirmResetPassword, setConfirmResetPassword] = useState('');
  const [otpDiagnostic, setOtpDiagnostic] = useState(null);
  const [showMasterRecovery, setShowMasterRecovery] = useState(false);
  const [recoveryPassword, setRecoveryPassword] = useState('');

  // --- ADMIN CONSOLE DASHBOARD STATE ---
  const [activeTab, setActiveTab] = useState('approvals');
  const [sellers, setSellers] = useState([]);
  const [paymentRequests, setPaymentRequests] = useState([]);
  const [trafficLogs, setTrafficLogs] = useState([]);
  const [emailLogs, setEmailLogs] = useState([]);
  const [pricingPlans, setPricingPlans] = useState(DEFAULT_PRICING_PLANS);
  const [liveSettings, setLiveSettings] = useState({
    ...DEFAULT_SYSTEM_CONFIG,
    ...(systemConfig || {}),
  });
  const [loadingData, setLoadingData] = useState(false);

  // Cloud Firebase Auth Sync & Push Notification State
  const [fbSyncPass, setFbSyncPass] = useState('');
  const [fbSyncError, setFbSyncError] = useState('');
  const [fbConnected, setFbConnected] = useState(() => Boolean(auth?.currentUser));
  const [notifStatus, setNotifStatus] = useState(() => getBrowserNotificationStatus());

  const [trafficFilter, setTrafficFilter] = useState('ALL');
  const [savingPricing, setSavingPricing] = useState(false);
  const [savingSettings, setSavingSettings] = useState(false);
  const [vaultConfigured, setVaultConfigured] = useState(true);
  const [toastMsg, setToastMsg] = useState('');
  const [previewEmail, setPreviewEmail] = useState(null);

  const knownPendingIdsRef = useRef(null);

  useEffect(() => {
    hasAdminVaultConfigured()
      .then((ready) => setVaultConfigured(Boolean(ready)))
      .catch(() => setVaultConfigured(false));
  }, []);

  const masterEmail = (
    liveSettings.adminAlertEmail ||
    import.meta.env.VITE_ADMIN_ALERT_EMAIL ||
    'ritikraj3405328@gmail.com'
  )
    .trim()
    .toLowerCase();

  const triggerToast = (msg) => {
    setToastMsg(msg);
  };

  useEffect(() => {
    if (!toastMsg) return;
    const t = setTimeout(() => setToastMsg(''), 5000);
    return () => clearTimeout(t);
  }, [toastMsg]);

  const refreshQuiz = () => {
    setMathQuiz(generateSingleDigitMathQuiz());
    setQuizAnswer('');
  };

  useEffect(() => {
    if (!adminOtpExpiry || (gateView !== 'otp' && gateView !== 'reset_otp')) return;
    const timer = setInterval(() => {
      const rem = Math.max(0, Math.ceil((adminOtpExpiry - Date.now()) / 1000));
      setOtpSecondsLeft(rem);
      if (rem === 0) clearInterval(timer);
    }, 1000);
    return () => clearInterval(timer);
  }, [adminOtpExpiry, gateView]);

  useEffect(() => {
    if (!isAuthenticated) return;
    const guardInterval = setInterval(() => {
      if (!validateAdminSessionToken()) {
        setIsAuthenticated(false);
        setGateView('credentials');
        refreshQuiz();
      }
    }, 30000);
    return () => clearInterval(guardInterval);
  }, [isAuthenticated]);

  const loadAdminData = useCallback(async () => {
    setLoadingData(true);
    try {
      const [livePlans, cfg, allUsers, payReqs, logs] = await Promise.all([
        fetchLivePricing(),
        fetchLiveSystemConfig(),
        fetchAllSellersForAdmin(),
        fetchPaymentRequestsForAdmin(),
        fetchTrafficLogsForAdmin(),
      ]);
      if (Array.isArray(livePlans) && livePlans.length) setPricingPlans(livePlans);
      if (cfg) {
        setLiveSettings(cfg);
        if (onSystemConfigUpdated) onSystemConfigUpdated(cfg);
      }
      setSellers(allUsers || []);
      setPaymentRequests(payReqs || []);
      setTrafficLogs(logs || []);
      setEmailLogs(getLocalEmailOutbox());
      setFbConnected(Boolean(auth?.currentUser));
    } finally {
      setLoadingData(false);
    }
  }, [onSystemConfigUpdated]);

  useEffect(() => {
    if (!auth) return;
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      const connected = Boolean(user);
      setFbConnected(connected);
      if (connected) {
        setFbSyncError('');
        syncLocalVaultToCloudIfAuthenticated().catch(() => {});
        if (isAuthenticated) {
          loadAdminData();
        }
      }
    });
    return () => unsubscribe();
  }, [isAuthenticated, loadAdminData]);

  useEffect(() => {
    if (isAuthenticated) {
      loadAdminData();
    }
  }, [isAuthenticated, loadAdminData]);

  // Real-Time Firestore Listener for Incoming UPI Payments (Triggers Instant Push Notification + Chime)
  useEffect(() => {
    if (!isAuthenticated || !fbConnected) return;

    const unsubscribe = subscribeToPaymentRequestsForAdmin((latestList) => {
      setPaymentRequests(latestList);

      const pendingItems = latestList.filter((r) => r.status === 'pending');
      const currentPendingIds = new Set(pendingItems.map((r) => r.id));

      if (knownPendingIdsRef.current !== null) {
        const newlyArrived = pendingItems.filter((r) => !knownPendingIdsRef.current.has(r.id));
        if (newlyArrived.length > 0) {
          const newest = newlyArrived[0];
          const alertText = `New UPI Request: ${newest.name} paid ₹${newest.amount} (${newest.planName}) • UTR: ${newest.utrNumber}`;
          triggerToast(alertText);
          sendSystemPushNotification({
            title: `💰 New UPI Approval Request (₹${newest.amount})`,
            body: `${newest.name} • ${newest.planName} • UTR: ${newest.utrNumber}`,
            tag: `admin_upi_${newest.id}`,
            soundType: 'info',
          });
        }
      }

      knownPendingIdsRef.current = currentPendingIds;
    });

    return () => unsubscribe();
  }, [isAuthenticated, fbConnected]);

  const sendAdminSecurityOtp = async (purposeLabel, emailType) => {
    setOtpDiagnostic(null);

    const webhookUrl = resolveAppsScriptWebhookUrl(import.meta.env.VITE_EMAIL_WEBHOOK_URL);
    if (!webhookUrl) {
      const diag = {
        code: 'MISSING_WEBHOOK',
        httpStatus: 0,
        message:
          'Gmail OTP Relay (VITE_EMAIL_WEBHOOK_URL) is not configured in Cloudflare Pages environment variables.',
      };
      setOtpDiagnostic(diag);
      throw new Error(diag.message);
    }

    const code = String(Math.floor(100000 + Math.random() * 900000));
    const expires = Date.now() + 5 * 60 * 1000;
    setGeneratedAdminOtp(code);
    setAdminOtpExpiry(expires);
    setOtpSecondsLeft(300);
    setAdminOtpInput('');

    const htmlBody = buildOtpEmailTemplate({
      otp: code,
      email: masterEmail,
      expiryMinutes: 5,
      purpose: purposeLabel,
    });

    const mailRes = await dispatchColorfulEmail({
      to: masterEmail,
      subject: `🔐 SellGst-Pro Admin OTP: ${code} (${purposeLabel})`,
      type: emailType,
      htmlBody,
      meta: { role: 'master_admin' },
    });

    if (!mailRes?.delivered) {
      const diag = {
        code: mailRes?.diagnosticCode || 'WEBHOOK_FAILED',
        httpStatus: mailRes?.httpStatus || 0,
        message:
          mailRes?.errorMessage ||
          'Unable to deliver Gmail OTP via Google Apps Script. Check VITE_WEBHOOK_SECRET and Apps Script deployment.',
      };
      setOtpDiagnostic(diag);
      throw new Error(diag.message);
    }

    setOtpDiagnostic(null);
  };

  const handleAdminCredentialSubmit = async (e) => {
    e.preventDefault();
    setLoginError('');
    setLoginInfo('');
    setOtpDiagnostic(null);

    const rateKey = 'admin_portal_login_gate_v3';
    const rateStatus = checkRateLimit(rateKey);
    if (rateStatus.blocked) {
      const mins = Math.ceil(rateStatus.retryAfterSeconds / 60);
      setLoginError(`Security Lockout: Too many failed attempts. Retry in ${mins} minute(s).`);
      return;
    }

    if (!verifySingleDigitMathQuiz(mathQuiz, quizAnswer)) {
      const updatedRate = recordFailedAttempt(rateKey);
      refreshQuiz();
      setLoginError(
        updatedRate.blocked
          ? '5 failed attempts reached. Admin gate locked for 15 minutes.'
          : `Wrong math quiz answer (${mathQuiz.question}). ${updatedRate.remainingAttempts} attempt(s) left.`
      );
      return;
    }

    setVerifying(true);
    try {
      const validCreds = await verifyAdminCredentials({ username, password });
      if (!validCreds) {
        const updatedRate = recordFailedAttempt(rateKey);
        refreshQuiz();
        setLoginError(
          updatedRate.blocked
            ? '5 failed attempts reached. Admin gate locked for 15 minutes.'
            : `Invalid admin username or password. ${updatedRate.remainingAttempts} attempt(s) left.`
        );
        return;
      }

      const passForCloud = cloudGatePass.trim() || password;
      const fbOk = await ensureFirebaseAdminSession(masterEmail, passForCloud);
      if (fbOk) {
        setFbConnected(true);
        setFbSyncError('');
      }

      setVerifiedUsername(username.trim() || 'admin');

      try {
        await sendAdminSecurityOtp('Master Admin Console Login', 'ADMIN_LOGIN_OTP');
        setShowMasterRecovery(false);
        setGateView('otp');
        setLoginInfo(`6-digit login OTP sent to ${masterEmail}. Check Inbox or Spam.`);
      } catch (otpErr) {
        // Keep gate open on OTP step with honest diagnostic + anti-lockout Firebase Master Recovery
        setGateView('otp');
        setShowMasterRecovery(true);
        setLoginError(otpErr?.message || 'Gmail OTP could not be sent.');
      }
    } catch (err) {
      setLoginError(err?.message || 'Verification failed. Check configuration.');
    } finally {
      setVerifying(false);
    }
  };

  const handleVerifyAdminLoginOtp = async (e) => {
    e.preventDefault();
    setLoginError('');

    const cleanCode = String(adminOtpInput).trim();
    if (cleanCode.length !== 6) {
      setLoginError('Please enter the 6-digit OTP sent to your email.');
      return;
    }
    if (Date.now() > adminOtpExpiry) {
      setLoginError('Admin OTP expired. Click "Resend OTP" below.');
      return;
    }

    const rateKey = 'admin_portal_otp_gate_v3';
    const rateStatus = checkRateLimit(rateKey);
    if (rateStatus.blocked) {
      setLoginError('Too many wrong OTP attempts. Locked for 15 minutes.');
      return;
    }

    if (cleanCode !== generatedAdminOtp) {
      const updated = recordFailedAttempt(rateKey);
      setLoginError(
        updated.blocked
          ? 'Maximum OTP attempts reached. Locked for 15 minutes.'
          : `Incorrect OTP. ${updated.remainingAttempts} attempt(s) remaining.`
      );
      return;
    }

    clearRateLimit('admin_portal_login_gate_v3');
    clearRateLimit(rateKey);

    const perm = await requestBrowserNotificationPermission();
    setNotifStatus(perm);

    createAdminSessionToken(verifiedUsername);
    setIsAuthenticated(true);
  };

  // Safe Anti-Lockout Fallback: Only unlocks after Layer 1 & 2 pass AND live Google Firebase Auth verifies Master Email password
  const handleFirebaseRecoveryUnlock = async (e) => {
    e.preventDefault();
    setLoginError('');

    const rateKey = 'admin_portal_otp_gate_v3';
    const rateStatus = checkRateLimit(rateKey);
    if (rateStatus.blocked) {
      setLoginError('Too many failed recovery attempts. Locked for 15 minutes.');
      return;
    }

    const cleanRecPass = String(recoveryPassword || '');
    if (!cleanRecPass) {
      setLoginError(`Enter your live Firebase Auth password for ${masterEmail}.`);
      return;
    }

    setVerifying(true);
    try {
      const res = await signInFirebaseAdminWithDetails(masterEmail, cleanRecPass, {
        forceVerify: true,
      });

      if (!res.ok || res.email?.toLowerCase() !== masterEmail) {
        const updated = recordFailedAttempt(rateKey);
        setLoginError(
          updated.blocked
            ? 'Maximum attempts reached. Locked for 15 minutes.'
            : `${res.error || 'Firebase Master Auth verification failed.'} (${updated.remainingAttempts} attempt(s) left)`
        );
        return;
      }

      if (auth?.currentUser) {
        await auth.currentUser.getIdToken(true);
      }

      clearRateLimit('admin_portal_login_gate_v3');
      clearRateLimit(rateKey);
      setFbConnected(true);
      setRecoveryPassword('');
      setOtpDiagnostic(null);

      const perm = await requestBrowserNotificationPermission();
      setNotifStatus(perm);

      createAdminSessionToken(verifiedUsername);
      setIsAuthenticated(true);
    } catch (err) {
      const updated = recordFailedAttempt(rateKey);
      setLoginError(
        updated.blocked
          ? 'Maximum attempts reached. Locked for 15 minutes.'
          : err?.message || 'Master Firebase recovery failed.'
      );
    } finally {
      setVerifying(false);
    }
  };

  const handleStartAdminPasswordReset = async (e) => {
    e.preventDefault();
    setLoginError('');
    setLoginInfo('');
    setOtpDiagnostic(null);

    const passCheck = validateStrongPassword(newResetPassword);
    if (!passCheck.valid) {
      setLoginError(passCheck.message);
      return;
    }
    if (newResetPassword !== confirmResetPassword) {
      setLoginError('New password and confirm password do not match.');
      return;
    }

    setVerifying(true);
    try {
      await sendAdminSecurityOtp('Master Admin Password Reset', 'ADMIN_RESET_OTP');
      setGateView('reset_otp');
      setLoginInfo(`Password reset OTP sent to ${masterEmail}. Enter it below to save new password.`);
    } catch (err) {
      setLoginError(err?.message || 'Could not send reset OTP.');
    } finally {
      setVerifying(false);
    }
  };

  const handleCompleteAdminPasswordReset = async (e) => {
    e.preventDefault();
    setLoginError('');

    const cleanCode = String(adminOtpInput).trim();
    if (cleanCode.length !== 6 || cleanCode !== generatedAdminOtp) {
      setLoginError('Invalid 6-digit reset OTP.');
      return;
    }
    if (Date.now() > adminOtpExpiry) {
      setLoginError('Reset OTP expired. Please request a fresh OTP.');
      return;
    }

    setVerifying(true);
    try {
      const configuredUsername = (import.meta.env.VITE_ADMIN_USERNAME || 'admin').trim();
      const res = await updateMasterAdminPassword(newResetPassword, configuredUsername);
      clearRateLimit('admin_portal_login_gate_v3');
      clearRateLimit('admin_portal_otp_gate_v3');
      setVaultConfigured(true);
      setNewResetPassword('');
      setConfirmResetPassword('');
      setPassword('');
      setGateView('credentials');
      refreshQuiz();
      setLoginInfo(
        res?.syncedToCloud
          ? 'Master Admin Password saved securely in Firestore Cloud Vault! Login with your new password.'
          : 'New Admin Password verified & active for this browser! Login now and sync Firebase Cloud Auth once to replicate across devices.'
      );
    } catch (err) {
      setLoginError(err?.message || 'Failed to update password hash.');
    } finally {
      setVerifying(false);
    }
  };

  const handleAdminLogout = () => {
    destroyAdminSessionToken();
    setIsAuthenticated(false);
    setGateView('credentials');
    setUsername('');
    setPassword('');
    refreshQuiz();
  };

  const handleManualCloudSync = async (e) => {
    e.preventDefault();
    setFbSyncError('');
    if (!fbSyncPass) return;

    const res = await signInFirebaseAdminWithDetails(masterEmail, fbSyncPass);
    if (res.ok) {
      setFbConnected(true);
      setFbSyncPass('');
      triggerToast('Connected to Firebase Cloud Master Admin session!');
      loadAdminData();
    } else {
      setFbSyncError(res.error);
    }
  };

  const handleEnableAdminPush = async () => {
    const perm = await requestBrowserNotificationPermission();
    setNotifStatus(perm);
    if (perm === 'granted') {
      sendSystemPushNotification({
        title: 'Admin Push Alerts Active 🔔',
        body: 'You will get an instant notification & chime whenever a user submits a UTR payment.',
        tag: 'admin_push_test',
        soundType: 'success',
      });
    }
  };

  const handlePaymentDecision = async (req, approve) => {
    if (!fbConnected) {
      triggerToast(
        '⚠️ Please enter your Firebase Auth Password in the yellow Cloud Sync bar above first so the user’s live account updates in Firestore!'
      );
      return;
    }

    await processPaymentApproval(req, approve);

    if (approve && req.email) {
      const expiryDateStr = new Date(
        Date.now() + (Number(req.durationDays) || 30) * 24 * 60 * 60 * 1000
      ).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });

      await dispatchColorfulEmail({
        to: req.email,
        subject: `✅ Payment Approved: ${req.planName} Unlocked!`,
        type: 'PAYMENT_APPROVED',
        htmlBody: buildPaymentApprovedTemplate({
          name: req.name,
          planName: req.planName,
          amount: req.amount,
          utrNumber: req.utrNumber,
          expiryDateStr,
        }),
        meta: { userId: req.userId, utrNumber: req.utrNumber },
      });
    }

    await loadAdminData();
    triggerToast(
      approve
        ? `✅ Approved UTR ${req.utrNumber}! ${req.planName} unlocked & live notification sent to ${req.name}.`
        : `Rejected payment request (UTR: ${req.utrNumber}).`
    );
  };

  const handleToggleSellerLock = async (seller, daysToAdd = 30) => {
    const currentLock = evaluatePlanLockStatus(seller).isLocked;
    const now = Date.now();
    const updated = await upsertSellerProfile(seller.userId, {
      planId: currentLock ? (daysToAdd >= 365 ? 'enterprise_annual' : seller.planId && seller.planId !== 'free' ? seller.planId : 'scale') : seller.planId || 'free',
      planName: currentLock ? (daysToAdd >= 365 ? 'Enterprise Annual' : seller.planName || 'Scale Pro') : seller.planName || 'Starter Free',
      durationDays: daysToAdd,
      planStartMs: now,
      planLocked: !currentLock,
      planExpiryMs: currentLock ? now + daysToAdd * 24 * 60 * 60 * 1000 : now - 60 * 1000,
      lockEmailSent: !currentLock,
      paymentPending: false,
    });
    setSellers((prev) =>
      prev.map((item) => (item.userId === seller.userId ? { ...item, ...updated } : item))
    );
    triggerToast(
      currentLock
        ? `Unlocked ${seller.name} for +${daysToAdd} days!`
        : `Locked ${seller.name}'s subscription.`
    );
  };

  const handleDeleteSeller = async (seller) => {
    const confirmed = window.confirm(
      `Delete seller "${seller.name}" (${seller.email}) permanently?`
    );
    if (!confirmed) return;
    await deleteSellerAccount(seller.userId, seller.email);
    setSellers((prev) => prev.filter((item) => item.userId !== seller.userId));
    triggerToast(`Deleted seller account: ${seller.email}`);
  };

  const updatePlanField = (idx, field, value) => {
    setPricingPlans((prev) =>
      prev.map((p, i) => (i === idx ? { ...p, [field]: value } : p))
    );
  };

  const updatePlanFeature = (planIdx, featIdx, value) => {
    setPricingPlans((prev) =>
      prev.map((p, i) => {
        if (i !== planIdx) return p;
        const nextFeats = [...(p.features || [])];
        nextFeats[featIdx] = value;
        return { ...p, features: nextFeats };
      })
    );
  };

  const addPlanFeature = (planIdx) => {
    setPricingPlans((prev) =>
      prev.map((p, i) =>
        i === planIdx ? { ...p, features: [...(p.features || []), 'New included feature'] } : p
      )
    );
  };

  const removePlanFeature = (planIdx, featIdx) => {
    setPricingPlans((prev) =>
      prev.map((p, i) => {
        if (i !== planIdx) return p;
        return {
          ...p,
          features: (p.features || []).filter((_, fI) => fI !== featIdx),
        };
      })
    );
  };

  const handleSavePricingOneClick = async () => {
    setSavingPricing(true);
    try {
      await saveLivePricing(pricingPlans);
      triggerToast('Live Pricing (all 5 plans) published immediately across website!');
    } catch (err) {
      triggerToast(`Save error: ${err?.message || 'Check Firebase connection'}`);
    } finally {
      setSavingPricing(false);
    }
  };

  const handleToggleLaunchMode = async () => {
    const currentlyFree = liveSettings.isFreeLaunchMode !== false;
    const nextFree = !currentlyFree;
    setSavingSettings(true);
    try {
      const saved = await saveLiveSystemConfig({
        ...liveSettings,
        isFreeLaunchMode: nextFree,
      });
      setLiveSettings(saved);
      if (onSystemConfigUpdated) onSystemConfigUpdated(saved);
      triggerToast(
        nextFree
          ? '🎉 Switched entire website to 100% Free Launch Mode (Zero Paywall)!'
          : '🔒 Switched entire website to Paid Subscription Mode (Subscriptions & Locks active)!'
      );
    } catch (err) {
      triggerToast(`Mode switch warning: ${err?.message || 'Check connection'}`);
    } finally {
      setSavingSettings(false);
    }
  };

  const handleSaveSystemSettings = async (e) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      const cleaned = {
        ...liveSettings,
        isFreeLaunchMode: liveSettings.isFreeLaunchMode !== false,
        supportWhatsapp: String(liveSettings.supportWhatsapp || '').replace(/\D/g, ''),
        adminAlertEmail: sanitizeText(liveSettings.adminAlertEmail || '', 120),
        supportEmail: sanitizeText(liveSettings.supportEmail || '', 120),
        upiId: sanitizeText(liveSettings.upiId || '', 100),
        upiPayeeName: sanitizeText(liveSettings.upiPayeeName || 'SellGst-Pro', 80),
      };
      const saved = await saveLiveSystemConfig(cleaned);
      setLiveSettings(saved);
      if (onSystemConfigUpdated) onSystemConfigUpdated(saved);
      triggerToast('Support WhatsApp, Alert Email & UPI ID updated across the entire website!');
    } catch (err) {
      triggerToast(`Settings save warning: ${err?.message}`);
    } finally {
      setSavingSettings(false);
    }
  };

  const pendingPaymentsCount = useMemo(
    () => paymentRequests.filter((r) => r.status === 'pending').length,
    [paymentRequests]
  );

  const trafficStats = useMemo(() => {
    const counts = {
      total: trafficLogs.length,
      Facebook: 0,
      WhatsApp: 0,
      Instagram: 0,
      Others: 0,
      googleSearch: 0,
      directVisits: 0,
      otherReferrals: 0,
      mobileCount: 0,
      desktopCount: 0,
      verifiedHuman: 0,
      vpnCount: 0,
      botCount: 0,
    };

    trafficLogs.forEach((entry) => {
      const src = entry.source || 'Others';
      if (typeof counts[src] === 'number') counts[src] += 1;
      else counts.Others += 1;

      const detail = entry.channelDetail || (src === 'Others' ? 'Direct' : src);
      if (detail === 'Google Search') counts.googleSearch += 1;
      else if (detail === 'Direct') counts.directVisits += 1;
      else if (detail === 'Other Referral') counts.otherReferrals += 1;

      if (String(entry.deviceType || '').toLowerCase() === 'mobile') counts.mobileCount += 1;
      else counts.desktopCount += 1;

      if (entry.isBot) counts.botCount += 1;
      else if (entry.isVpn) counts.vpnCount += 1;
      else counts.verifiedHuman += 1;
    });

    return counts;
  }, [trafficLogs]);

  const filteredTrafficRows = useMemo(() => {
    return trafficLogs.filter((row) => {
      if (trafficFilter === 'ALL') return true;
      if (trafficFilter === 'Verified Human') return !row.isBot && !row.isVpn;
      if (trafficFilter === 'VPN') return Boolean(row.isVpn);
      if (trafficFilter === 'Bot') return Boolean(row.isBot);
      if (['Google Search', 'Direct', 'Other Referral'].includes(trafficFilter)) {
        const detail = row.channelDetail || (row.source === 'Others' ? 'Direct' : row.source);
        return detail === trafficFilter;
      }
      return (row.source || 'Others') === trafficFilter;
    });
  }, [trafficLogs, trafficFilter]);

  const sellerStats = useMemo(() => {
    let activeCount = 0;
    let lockedCount = 0;
    let estimatedMrr = 0;

    sellers.forEach((s) => {
      const st = evaluatePlanLockStatus(s);
      if (st.isLocked) {
        lockedCount += 1;
      } else {
        activeCount += 1;
        const matchedPlan = pricingPlans.find((p) => p.id === s.planId);
        estimatedMrr += Number(matchedPlan?.price || 0);
      }
    });

    return {
      total: sellers.length,
      activeCount,
      lockedCount,
      estimatedMrr,
    };
  }, [sellers, pricingPlans]);

  // =========================================================================
  // VIEW A: 4-LAYER ADMIN SECURITY GATE
  // =========================================================================
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen hero-purple-glow flex items-center justify-center p-4">
        <div className="w-full max-w-[430px] bg-white rounded-3xl border-2 border-slate-900/15 shadow-saas-lg overflow-hidden animate-fade-up">
          <div className="purple-band-gradient p-6 text-white">
            <Link
              to="/"
              className="inline-flex items-center gap-1 text-[11px] font-bold text-purple-200 hover:text-white mb-3"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back to SellGst-Pro
            </Link>
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                <ShieldCheck className="w-6 h-6 text-amber-300" />
              </div>
              <div>
                <h1 className="font-display text-xl font-extrabold">Admin Security Gate</h1>
                <p className="text-[11px] text-purple-100">
                  4-Layer Protected • Salted Hash + Mandatory Email OTP
                </p>
              </div>
            </div>
          </div>

          <div className="p-6 space-y-4">
            {loginError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{loginError}</span>
              </div>
            )}

            {loginInfo && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>{loginInfo}</span>
              </div>
            )}

            {gateView === 'credentials' && (
              <form onSubmit={handleAdminCredentialSubmit} className="space-y-4">
                {!vaultConfigured && (
                  <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-950 space-y-2">
                    <div className="font-extrabold">First-Time Master Admin Vault Setup</div>
                    <p className="text-[11px] leading-relaxed">
                      Enter your Firebase Auth password for <strong>{masterEmail}</strong> directly below, or set a custom Admin Vault password via 6-digit Gmail OTP:
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setGateView('reset_form');
                        setLoginError('');
                        setLoginInfo('');
                      }}
                      className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-extrabold transition"
                    >
                      Setup Admin Password via Gmail OTP →
                    </button>
                  </div>
                )}
                <div>
                  <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-500 mb-1">
                    ADMIN USERNAME OR EMAIL
                  </label>
                  <input
                    type="text"
                    required
                    autoComplete="username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Enter Admin Username or Master Email"
                    className="w-full px-3.5 py-2.5 rounded-xl border-2 border-slate-200 focus:border-slate-950 text-sm font-semibold outline-none transition"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                      ADMIN PASSWORD
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setGateView('reset_form');
                        setLoginError('');
                        setLoginInfo('');
                      }}
                      className="text-[11px] font-extrabold text-purple-700 hover:underline"
                    >
                      Forgot / Reset Password?
                    </button>
                  </div>
                  <div className="relative">
                    <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                    <input
                      type="password"
                      required
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••••••"
                      className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border-2 border-slate-200 focus:border-slate-950 text-sm font-semibold outline-none transition"
                    />
                  </div>
                </div>

                {!fbConnected && (
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                      FIREBASE CLOUD PASSWORD (OPTIONAL IF DIFFERENT)
                    </label>
                    <input
                      type="password"
                      value={cloudGatePass}
                      onChange={(e) => setCloudGatePass(e.target.value)}
                      placeholder="Leave blank if same as Admin Password"
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 focus:border-purple-600 text-xs font-semibold outline-none transition"
                    />
                  </div>
                )}

                <div className="p-4 rounded-2xl bg-purple-50 border-2 border-purple-200 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-extrabold uppercase tracking-wider text-purple-800 flex items-center gap-1.5">
                      <Calculator className="w-3.5 h-3.5" /> Human Verification Quiz
                    </span>
                    <button
                      type="button"
                      onClick={refreshQuiz}
                      className="text-[11px] font-bold text-purple-700 hover:underline inline-flex items-center gap-1"
                    >
                      <RefreshCw className="w-3 h-3" /> Change
                    </button>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="px-4 py-2.5 rounded-xl bg-white border border-purple-200 font-mono text-lg font-extrabold text-purple-900 shrink-0">
                      {mathQuiz.question}
                    </div>
                    <input
                      type="number"
                      inputMode="numeric"
                      required
                      value={quizAnswer}
                      onChange={(e) => setQuizAnswer(e.target.value)}
                      placeholder="Sum"
                      className="w-full px-3.5 py-2.5 rounded-xl border-2 border-purple-300 focus:border-purple-600 bg-white text-base font-extrabold text-slate-900 outline-none"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={verifying}
                  className="w-full py-3.5 rounded-xl bg-slate-950 hover:bg-purple-700 text-white text-sm font-extrabold shadow-lg transition disabled:opacity-60"
                >
                  {verifying ? 'Sending 6-Digit Email OTP...' : 'Verify & Send Email OTP →'}
                </button>
              </form>
            )}

            {gateView === 'otp' && (
              <div className="space-y-4">
                {otpDiagnostic && (
                  <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-300 text-amber-950 text-xs space-y-1.5">
                    <div className="font-extrabold flex items-center justify-between gap-2">
                      <span>Gmail OTP Delivery Diagnostic ({otpDiagnostic.code})</span>
                      {otpDiagnostic.httpStatus > 0 && (
                        <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-amber-200/70">
                          HTTP {otpDiagnostic.httpStatus}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] leading-relaxed">{otpDiagnostic.message}</p>
                    <button
                      type="button"
                      disabled={verifying}
                      onClick={async () => {
                        setLoginError('');
                        setLoginInfo('');
                        setVerifying(true);
                        try {
                          await sendAdminSecurityOtp('Master Admin Console Login', 'ADMIN_LOGIN_OTP');
                          setShowMasterRecovery(false);
                          setLoginInfo(`6-digit login OTP sent to ${masterEmail}. Check Inbox or Spam.`);
                        } catch (err) {
                          setLoginError(err?.message || 'Failed to resend OTP.');
                        } finally {
                          setVerifying(false);
                        }
                      }}
                      className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-extrabold inline-flex items-center gap-1 transition disabled:opacity-60"
                    >
                      <RefreshCw className="w-3 h-3" /> {verifying ? 'Retrying...' : 'Retry Send OTP'}
                    </button>
                  </div>
                )}

                <form onSubmit={handleVerifyAdminLoginOtp} className="space-y-4">
                  <div className="p-4 rounded-2xl bg-purple-50 border-2 border-purple-200 text-center">
                    <div className="text-[11px] font-extrabold uppercase text-purple-800">
                      2-STEP GMAIL OTP VERIFICATION
                    </div>
                    <p className="text-xs text-slate-600 mt-1">
                      Enter the 6-digit OTP sent to <strong>{masterEmail}</strong>
                    </p>

                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      required
                      value={adminOtpInput}
                      onChange={(e) => setAdminOtpInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      placeholder="• • • • • •"
                      className="mt-3 w-full text-center text-2xl font-extrabold tracking-[0.45em] py-3 rounded-xl border-2 border-slate-900 focus:border-purple-600 outline-none bg-white text-slate-950 font-mono"
                    />

                    <div className="flex items-center justify-between text-[11px] text-slate-500 mt-2.5">
                      <span>
                        Expires in:{' '}
                        <strong className="text-purple-700">
                          {Math.floor(otpSecondsLeft / 60)}:
                          {String(otpSecondsLeft % 60).padStart(2, '0')}
                        </strong>
                      </span>
                      <button
                        type="button"
                        disabled={verifying}
                        onClick={async () => {
                          setLoginError('');
                          setLoginInfo('');
                          setVerifying(true);
                          try {
                            await sendAdminSecurityOtp('Master Admin Console Login', 'ADMIN_LOGIN_OTP');
                            setShowMasterRecovery(false);
                            setLoginInfo(`Fresh OTP sent to ${masterEmail}. Check Inbox or Spam.`);
                          } catch (err) {
                            setLoginError(err?.message || 'Unable to send fresh OTP.');
                          } finally {
                            setVerifying(false);
                          }
                        }}
                        className="font-bold text-purple-700 hover:underline inline-flex items-center gap-1 disabled:opacity-60"
                      >
                        <RefreshCw className="w-3 h-3" /> {verifying ? 'Sending...' : 'Resend OTP'}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={verifying}
                    className="w-full py-3.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-sm font-extrabold shadow-lg transition disabled:opacity-60"
                  >
                    Unlock Admin Console
                  </button>
                </form>

                <div className="pt-1 text-center">
                  <button
                    type="button"
                    onClick={() => setShowMasterRecovery((v) => !v)}
                    className="text-[11px] font-bold text-purple-700 hover:underline"
                  >
                    {showMasterRecovery
                      ? 'Hide Firebase Master Recovery'
                      : 'OTP delayed or webhook down? Recover with Master Firebase Auth'}
                  </button>
                </div>

                {showMasterRecovery && (
                  <form
                    onSubmit={handleFirebaseRecoveryUnlock}
                    className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3"
                  >
                    <div className="flex items-center gap-1.5 text-xs font-extrabold text-slate-900">
                      <ShieldCheck className="w-4 h-4 text-purple-700 shrink-0" />
                      <span>Safe Anti-Lockout: Firebase Master Recovery</span>
                    </div>
                    <p className="text-[11px] text-slate-600 leading-relaxed">
                      Verify live Google Firebase Auth for <strong>{masterEmail}</strong> to unlock Admin Console without waiting for Gmail OTP.
                    </p>
                    <input
                      type="password"
                      required
                      autoComplete="current-password"
                      value={recoveryPassword}
                      onChange={(e) => setRecoveryPassword(e.target.value)}
                      placeholder="Enter Firebase Auth password"
                      className="w-full px-3.5 py-2.5 rounded-xl border-2 border-slate-200 focus:border-purple-600 bg-white text-sm font-semibold outline-none"
                    />
                    <button
                      type="submit"
                      disabled={verifying}
                      className="w-full py-2.5 rounded-xl bg-slate-950 hover:bg-purple-700 text-white text-xs font-extrabold transition disabled:opacity-60"
                    >
                      {verifying ? 'Verifying with Firebase...' : 'Verify Firebase Auth & Unlock →'}
                    </button>
                  </form>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setGateView('credentials');
                    setLoginError('');
                    setLoginInfo('');
                    setOtpDiagnostic(null);
                    setShowMasterRecovery(false);
                  }}
                  className="w-full text-center text-xs font-bold text-slate-500 hover:text-slate-900"
                >
                  ← Back to Password
                </button>
              </div>
            )}

            {gateView === 'reset_form' && (
              <form onSubmit={handleStartAdminPasswordReset} className="space-y-4">
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 font-semibold">
                  Reset OTP will be sent strictly to <strong>{masterEmail}</strong>.
                </div>

                <div>
                  <label className="block text-[11px] font-extrabold uppercase text-slate-500 mb-1">
                    NEW ADMIN PASSWORD
                  </label>
                  <input
                    type="password"
                    required
                    value={newResetPassword}
                    onChange={(e) => setNewResetPassword(e.target.value)}
                    placeholder="Min 8 chars (letters + numbers)"
                    className="w-full px-3.5 py-2.5 rounded-xl border-2 border-slate-200 focus:border-purple-600 text-sm font-semibold outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-extrabold uppercase text-slate-500 mb-1">
                    CONFIRM NEW PASSWORD
                  </label>
                  <input
                    type="password"
                    required
                    value={confirmResetPassword}
                    onChange={(e) => setConfirmResetPassword(e.target.value)}
                    placeholder="Re-enter new password"
                    className="w-full px-3.5 py-2.5 rounded-xl border-2 border-slate-200 focus:border-purple-600 text-sm font-semibold outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={verifying}
                  className="w-full py-3.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-sm font-extrabold shadow-lg transition disabled:opacity-60"
                >
                  {verifying ? 'Sending Reset OTP...' : 'Send Reset OTP to Gmail'}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setGateView('credentials');
                    setLoginError('');
                    setOtpDiagnostic(null);
                  }}
                  className="w-full text-center text-xs font-bold text-slate-500 hover:text-slate-900"
                >
                  ← Back to Login
                </button>
              </form>
            )}

            {gateView === 'reset_otp' && (
              <form onSubmit={handleCompleteAdminPasswordReset} className="space-y-4">
                <div className="p-4 rounded-2xl bg-purple-50 border-2 border-purple-200 text-center">
                  <p className="text-xs text-slate-600">
                    Enter 6-digit password reset OTP sent to <strong>{masterEmail}</strong>
                  </p>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    required
                    value={adminOtpInput}
                    onChange={(e) => setAdminOtpInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="• • • • • •"
                    className="mt-3 w-full text-center text-2xl font-extrabold tracking-[0.45em] py-3 rounded-xl border-2 border-slate-900 bg-white font-mono"
                  />
                  <div className="flex items-center justify-between text-[11px] text-slate-500 mt-2.5">
                    <span>
                      Expires in:{' '}
                      <strong className="text-purple-700">
                        {Math.floor(otpSecondsLeft / 60)}:
                        {String(otpSecondsLeft % 60).padStart(2, '0')}
                      </strong>
                    </span>
                    <button
                      type="button"
                      disabled={verifying}
                      onClick={async () => {
                        setLoginError('');
                        setLoginInfo('');
                        setVerifying(true);
                        try {
                          await sendAdminSecurityOtp('Master Admin Password Reset', 'ADMIN_RESET_OTP');
                          setLoginInfo(`Fresh reset OTP sent to ${masterEmail}.`);
                        } catch (err) {
                          setLoginError(err?.message || 'Failed to resend reset OTP.');
                        } finally {
                          setVerifying(false);
                        }
                      }}
                      className="font-bold text-purple-700 hover:underline inline-flex items-center gap-1 disabled:opacity-60"
                    >
                      <RefreshCw className="w-3 h-3" /> {verifying ? 'Sending...' : 'Resend OTP'}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={verifying}
                  className="w-full py-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-extrabold shadow-lg transition disabled:opacity-60"
                >
                  {verifying ? 'Updating Password...' : 'Verify OTP & Save New Password'}
                </button>
              </form>
            )}

            <div className="pt-2 border-t border-slate-100 text-[11px] text-slate-400 text-center">
              5-Attempt Lockout • 20-Min Idle Auto-Lock • Gmail 2FA
            </div>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // VIEW B: FULL PLATFORM ADMINISTRATOR CONTROL PANEL
  // =========================================================================
  const adminNavTabs = [
    {
      id: 'approvals',
      label: `UPI Approvals (${pendingPaymentsCount})`,
      icon: CreditCard,
      highlight: pendingPaymentsCount > 0,
    },
    { id: 'sellers', label: `Users & Delete (${sellers.length})`, icon: Users },
    { id: 'pricing_editor', label: 'Live Pricing (5 Plans)', icon: Tag },
    { id: 'system_settings', label: 'Support, Email & UPI', icon: Settings },
    { id: 'analytics', label: 'Growth & Traffic', icon: BarChart3 },
    { id: 'dpdp_traffic', label: 'Bot & VPN Filter', icon: ShieldCheck },
    { id: 'email_outbox', label: `Email Logs (${emailLogs.length})`, icon: Mail },
  ];

  return (
    <div className="min-h-screen bg-slate-50/70 w-full">
      <header className="bg-white border-b border-purple-200 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-3 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-purple-700 text-white flex items-center justify-center font-display font-extrabold shrink-0">
              A
            </div>
            <div>
              <div className="font-display font-extrabold text-sm sm:text-base text-slate-900 leading-tight">
                SellGst-Pro <span className="text-purple-600">Master Admin</span>
              </div>
              <div className="text-[11px] text-slate-500">
                Real-Time UPI Approvals, Push Alerts &amp; Support Control
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            {notifStatus !== 'granted' && notifStatus !== 'unsupported' ? (
              <button
                type="button"
                onClick={handleEnableAdminPush}
                className="px-2.5 sm:px-3 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-extrabold inline-flex items-center gap-1.5 transition"
              >
                <Bell className="w-3.5 h-3.5" />
                <span>Enable Push</span>
              </button>
            ) : (
              <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-purple-50 border border-purple-200 text-purple-700 text-[11px] font-extrabold">
                <Bell className="w-3.5 h-3.5" /> Live Alerts ON
              </span>
            )}

            {fbConnected && (
              <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-extrabold">
                <CheckCircle2 className="w-3.5 h-3.5" /> Cloud Synced
              </span>
            )}

            <button
              type="button"
              onClick={loadAdminData}
              className="px-2.5 sm:px-3 py-2 rounded-xl border border-slate-200 hover:bg-purple-50 text-xs font-bold text-slate-700 inline-flex items-center gap-1.5 transition"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingData ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
            <Link
              to="/"
              className="px-2.5 sm:px-3 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-700 transition"
            >
              Live Site
            </Link>
            <button
              type="button"
              onClick={handleAdminLogout}
              className="px-2.5 sm:px-3 py-2 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 text-xs font-extrabold inline-flex items-center gap-1.5 transition"
            >
              <LogOut className="w-3.5 h-3.5" /> Lock
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-6 space-y-5">
        {toastMsg && (
          <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-bold flex items-center gap-2 animate-fade-up">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{toastMsg}</span>
          </div>
        )}

        {/* Cloud DB Session Helper (Shown only if Firebase Auth password differs from Admin password) */}
        {!fbConnected && (
          <form
            onSubmit={handleManualCloudSync}
            className="p-4 rounded-2xl bg-amber-50 border-2 border-amber-300 space-y-2"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-2.5 text-xs text-amber-950">
                <Database className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <strong>Cloud Firestore Sync Required:</strong> Enter your Firebase Authentication password for{' '}
                  <code>{masterEmail}</code> once so your Approve/Reject actions update the user’s live account in Firestore.
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <input
                  type="password"
                  value={fbSyncPass}
                  onChange={(e) => setFbSyncPass(e.target.value)}
                  placeholder="Firebase Auth Password"
                  className="px-3 py-2 rounded-xl border border-amber-300 bg-white text-xs font-semibold outline-none"
                />
                <button
                  type="submit"
                  className="px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-extrabold"
                >
                  Sync Cloud
                </button>
              </div>
            </div>
            {fbSyncError && (
              <div className="text-[11px] font-bold text-red-700 pl-6">
                Error: {fbSyncError}
              </div>
            )}
          </form>
        )}

        {/* Top 4 KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <div className="saas-card p-4 border-amber-200 bg-amber-50/40">
            <div className="text-[11px] font-bold uppercase text-amber-800 flex items-center justify-between">
              <span>Pending UPI Approvals</span>
              <CreditCard className="w-4 h-4 text-amber-600" />
            </div>
            <div className="text-2xl font-extrabold text-amber-800 mt-1">{pendingPaymentsCount}</div>
            <div className="text-[11px] text-amber-700 font-semibold mt-0.5">
              Awaiting UTR verification
            </div>
          </div>

          <div className="saas-card p-4 border-purple-100">
            <div className="text-[11px] font-bold uppercase text-slate-500 flex items-center justify-between">
              <span>Registered Sellers</span>
              <Users className="w-4 h-4 text-purple-600" />
            </div>
            <div className="text-2xl font-extrabold text-slate-900 mt-1">{sellerStats.total}</div>
            <div className="text-[11px] text-emerald-700 font-semibold mt-0.5">
              {sellerStats.activeCount} Active • {sellerStats.lockedCount} Locked
            </div>
          </div>

          <div className="saas-card p-4 border-emerald-200 bg-emerald-50/30">
            <div className="text-[11px] font-bold uppercase text-emerald-700 flex items-center justify-between">
              <span>Active Plan Value</span>
              <BarChart3 className="w-4 h-4 text-emerald-600" />
            </div>
            <div className="text-2xl font-extrabold text-emerald-700 mt-1">
              ₹{sellerStats.estimatedMrr.toLocaleString('en-IN')}
            </div>
            <div className="text-[11px] text-emerald-700 mt-0.5">Active subscriptions</div>
          </div>

          <div className="saas-card p-4 border-blue-200 bg-blue-50/30">
            <div className="text-[11px] font-bold uppercase text-blue-700 flex items-center justify-between">
              <span>DPDP Verified Traffic</span>
              <Globe className="w-4 h-4 text-blue-600" />
            </div>
            <div className="text-2xl font-extrabold text-blue-700 mt-1">
              {trafficStats.verifiedHuman}
            </div>
            <div className="text-[11px] text-blue-700 mt-0.5">
              {trafficStats.botCount} Bots • {trafficStats.vpnCount} VPN blocked
            </div>
          </div>
        </div>

        {/* 1-Click Launch Mode Toggle Card (Free Mode <-> Paid Mode) */}
        <div
          className={`saas-card p-4 sm:p-5 border-2 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
            liveSettings.isFreeLaunchMode !== false
              ? 'border-emerald-300 bg-emerald-50/60'
              : 'border-purple-300 bg-purple-50/50'
          }`}
        >
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-slate-700">
              <Sparkles className="w-3.5 h-3.5 text-purple-600" />
              1-Click Website Access Mode Control
            </div>
            <div className="text-sm sm:text-base font-extrabold text-slate-900">
              {liveSettings.isFreeLaunchMode !== false
                ? '100% Free Launch Mode is ACTIVE (All Pricing Hidden & Zero Locks)'
                : 'Paid Subscription Mode is ACTIVE (All Pricing Visible & 30d/365d Firebase Locks Active)'}
            </div>
            <p className="text-xs text-slate-600">
              {liveSettings.isFreeLaunchMode !== false
                ? 'All payment buttons, pricing cards & locks are hidden from visitors. Switch to Paid Mode anytime when ready to monetize.'
                : 'Pricing plans are live across the site and all seller tools/exports enforce strict 30-day & 365-day Firebase subscription locks.'}
            </p>
          </div>

          <button
            type="button"
            disabled={savingSettings}
            onClick={handleToggleLaunchMode}
            className={`px-5 py-3 rounded-xl text-xs font-extrabold shadow-md shrink-0 transition inline-flex items-center gap-2 ${
              liveSettings.isFreeLaunchMode !== false
                ? 'bg-slate-950 hover:bg-purple-700 text-white'
                : 'bg-emerald-600 hover:bg-emerald-700 text-white'
            }`}
          >
            {liveSettings.isFreeLaunchMode !== false ? (
              <>
                <Lock className="w-4 h-4" />
                <span>Switch to Paid Subscription Mode</span>
              </>
            ) : (
              <>
                <Unlock className="w-4 h-4" />
                <span>Switch to 100% Free Launch Mode</span>
              </>
            )}
          </button>
        </div>

        {/* Responsive Multi-Row Grid Navigation */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-2">
          {adminNavTabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-3 py-2.5 rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition border ${
                  active
                    ? 'bg-purple-600 border-purple-600 text-white shadow-sm'
                    : tab.highlight
                    ? 'bg-amber-50 border-amber-300 text-amber-900 hover:bg-amber-100'
                    : 'bg-white border-slate-200 text-slate-700 hover:bg-purple-50'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* TAB 1: CUSTOMER UPI PAYMENT APPROVAL & REJECT QUEUE */}
        {activeTab === 'approvals' && (
          <div className="saas-card p-4 sm:p-6 space-y-4 animate-fade-up">
            <div>
              <h2 className="text-base font-extrabold text-slate-900">
                Customer UPI Payment Requests (Approve / Reject)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Verify customer UTR numbers against your UPI app ({liveSettings.upiId}) and click Approve to unlock their plan &amp; notify them immediately.
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 text-[11px] uppercase">
                    <th className="py-2.5 pr-3">Seller Details</th>
                    <th className="py-2.5 px-3">Selected Plan</th>
                    <th className="py-2.5 px-3">Amount &amp; UTR</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 pl-3 text-right">Admin Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {paymentRequests.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-slate-400">
                        No UPI payment requests submitted yet.
                      </td>
                    </tr>
                  ) : (
                    paymentRequests.map((req) => (
                      <tr key={req.id} className="hover:bg-purple-50/40">
                        <td className="py-3 pr-3">
                          <div className="font-extrabold text-slate-900">{req.name}</div>
                          <div className="text-[11px] text-slate-500">
                            {req.email} • {req.phone}
                          </div>
                        </td>
                        <td className="py-3 px-3">
                          <div className="font-bold text-purple-700">{req.planName}</div>
                          <div className="text-[11px] text-slate-500">
                            {req.durationDays || 30} Days Cycle
                          </div>
                        </td>
                        <td className="py-3 px-3">
                          <div className="font-extrabold text-slate-900">₹{req.amount}</div>
                          <div className="font-mono text-[11px] font-bold text-slate-600">
                            UTR: {req.utrNumber}
                          </div>
                        </td>
                        <td className="py-3 px-3">
                          {req.status === 'approved' ? (
                            <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700 font-extrabold">
                              Approved ✓
                            </span>
                          ) : req.status === 'rejected' ? (
                            <span className="px-2.5 py-0.5 rounded-full bg-red-100 text-red-700 font-extrabold">
                              Rejected
                            </span>
                          ) : (
                            <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 font-extrabold">
                              Pending Review
                            </span>
                          )}
                        </td>
                        <td className="py-3 pl-3 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handlePaymentDecision(req, true)}
                              className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-extrabold inline-flex items-center gap-1 transition"
                            >
                              <Check className="w-3.5 h-3.5" /> Approve
                            </button>
                            <button
                              type="button"
                              onClick={() => handlePaymentDecision(req, false)}
                              className="px-3 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-[11px] font-extrabold inline-flex items-center gap-1 transition"
                            >
                              <X className="w-3.5 h-3.5" /> Reject
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 2: USERS MANAGER */}
        {activeTab === 'sellers' && (
          <div className="saas-card p-4 sm:p-6 space-y-4 animate-fade-up">
            <div>
              <h2 className="text-base font-extrabold text-slate-900">
                Registered Sellers — Plan Lock, Extend &amp; Delete Controls
              </h2>
              <p className="text-xs text-slate-500">
                Manually unlock (+30d or +365d), lock expired plans, or delete spam seller accounts.
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 text-[11px] uppercase">
                    <th className="py-2.5 pr-3">Seller &amp; Contact</th>
                    <th className="py-2.5 px-3">Source</th>
                    <th className="py-2.5 px-3">Plan</th>
                    <th className="py-2.5 px-3">Cycle Status</th>
                    <th className="py-2.5 pl-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {sellers.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-slate-400">
                        No registered seller accounts yet.
                      </td>
                    </tr>
                  ) : (
                    sellers.map((s) => {
                      const lockInfo = evaluatePlanLockStatus(s);
                      return (
                        <tr key={s.userId} className="hover:bg-purple-50/40">
                          <td className="py-3 pr-3">
                            <div className="font-extrabold text-slate-900">{s.name}</div>
                            <div className="text-[11px] text-slate-500">
                              {s.email} • {s.phone}
                            </div>
                          </td>
                          <td className="py-3 px-3">
                            <span className="px-2.5 py-0.5 rounded-full bg-purple-100 text-purple-800 font-bold">
                              {s.source || 'Others'}
                            </span>
                          </td>
                          <td className="py-3 px-3 font-bold text-slate-800">
                            {s.planName || 'Starter Free'}
                          </td>
                          <td className="py-3 px-3">
                            {lockInfo.isLocked ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-red-100 text-red-700 font-extrabold">
                                <Lock className="w-3 h-3" /> Locked
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700 font-extrabold">
                                <Unlock className="w-3 h-3" /> {lockInfo.daysLeft}d left
                              </span>
                            )}
                          </td>
                          <td className="py-3 pl-3 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleToggleSellerLock(s, 30)}
                                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-extrabold transition ${
                                  lockInfo.isLocked
                                    ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                                    : 'bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200'
                                }`}
                              >
                                {lockInfo.isLocked ? 'Unlock +30d' : 'Lock'}
                              </button>
                              {lockInfo.isLocked && (
                                <button
                                  type="button"
                                  onClick={() => handleToggleSellerLock(s, 365)}
                                  className="px-2.5 py-1.5 rounded-lg text-[11px] font-extrabold bg-purple-600 hover:bg-purple-700 text-white transition"
                                >
                                  +365d
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => handleDeleteSeller(s)}
                                title="Delete Seller"
                                className="p-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 transition"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 3: 1-CLICK LIVE PRICING EDITOR */}
        {activeTab === 'pricing_editor' && (
          <div className="space-y-5 animate-fade-up">
            <div className="saas-card p-5 border-purple-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-base font-extrabold text-slate-900">
                  1-Click Live Pricing &amp; Plan Control (Includes ₹8,000 Annual Plan)
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Update prices, cycle days (30 or 365 days), badges, or bullet features and publish immediately.
                </p>
              </div>

              <button
                type="button"
                disabled={savingPricing}
                onClick={handleSavePricingOneClick}
                className="px-5 py-3 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-extrabold shadow-md inline-flex items-center gap-2 transition shrink-0"
              >
                <Save className="w-4 h-4" />
                {savingPricing ? 'Publishing...' : 'Save & Publish All 5 Plans'}
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {pricingPlans.map((plan, pIdx) => (
                <div key={plan.id} className="saas-card p-5 border-slate-200 space-y-3.5">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                    <span className="text-xs font-extrabold uppercase text-purple-700">
                      Tier #{pIdx + 1} ({plan.id})
                    </span>
                    <label className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(plan.popular)}
                        onChange={(e) => updatePlanField(pIdx, 'popular', e.target.checked)}
                        className="accent-purple-600 rounded"
                      />
                      Most Popular
                    </label>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
                        Plan Name
                      </label>
                      <input
                        type="text"
                        value={plan.name}
                        onChange={(e) => updatePlanField(pIdx, 'name', e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-extrabold"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
                        Top Badge
                      </label>
                      <input
                        type="text"
                        value={plan.badge}
                        onChange={(e) => updatePlanField(pIdx, 'badge', e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
                        Price (₹ INR)
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={plan.price}
                        onChange={(e) => updatePlanField(pIdx, 'price', Number(e.target.value) || 0)}
                        className="w-full px-3 py-2 rounded-xl border-2 border-purple-200 text-sm font-extrabold text-purple-700"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
                        Duration (Days)
                      </label>
                      <input
                        type="number"
                        min={1}
                        value={plan.durationDays || 30}
                        onChange={(e) =>
                          updatePlanField(pIdx, 'durationDays', Number(e.target.value) || 30)
                        }
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold"
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-[10px] font-bold text-slate-500 uppercase">
                        Plan Bullet Features
                      </span>
                      <button
                        type="button"
                        onClick={() => addPlanFeature(pIdx)}
                        className="text-[11px] font-bold text-purple-700 hover:underline inline-flex items-center gap-0.5"
                      >
                        <Plus className="w-3 h-3" /> Add
                      </button>
                    </div>
                    <div className="space-y-1.5">
                      {(plan.features || []).map((feat, fIdx) => (
                        <div key={fIdx} className="flex items-center gap-1.5">
                          <input
                            type="text"
                            value={feat}
                            onChange={(e) => updatePlanFeature(pIdx, fIdx, e.target.value)}
                            className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs"
                          />
                          <button
                            type="button"
                            onClick={() => removePlanFeature(pIdx, fIdx)}
                            className="text-slate-400 hover:text-red-600 p-1"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 4: LIVE SUPPORT NUMBER, ALERT EMAIL & UPI ID EDITOR */}
        {activeTab === 'system_settings' && (
          <form
            onSubmit={handleSaveSystemSettings}
            className="saas-card p-5 sm:p-7 max-w-2xl space-y-5 animate-fade-up"
          >
            <div>
              <h2 className="text-base font-extrabold text-slate-900">
                Live Support WhatsApp, Alert Email &amp; Payment UPI Settings
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Changes saved here update the Footer, WhatsApp Help bubble, Admin OTP email, and UPI Payment QR across the entire website immediately.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Support WhatsApp Number (with 91)
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="text"
                    required
                    value={liveSettings.supportWhatsapp}
                    onChange={(e) =>
                      setLiveSettings((prev) => ({ ...prev, supportWhatsapp: e.target.value }))
                    }
                    placeholder="919661692365"
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 text-xs font-bold outline-none focus:border-purple-600"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Admin Alert &amp; Support Email
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="email"
                    required
                    value={liveSettings.adminAlertEmail}
                    onChange={(e) =>
                      setLiveSettings((prev) => ({
                        ...prev,
                        adminAlertEmail: e.target.value,
                        supportEmail: e.target.value,
                      }))
                    }
                    placeholder="ritikraj3405328@gmail.com"
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 text-xs font-bold outline-none focus:border-purple-600"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Receiver UPI ID (For Plan Payments)
                </label>
                <input
                  type="text"
                  required
                  value={liveSettings.upiId}
                  onChange={(e) =>
                    setLiveSettings((prev) => ({ ...prev, upiId: e.target.value }))
                  }
                  placeholder="9661692365@naviaxis"
                  className="w-full px-3.5 py-2.5 rounded-xl border-2 border-purple-200 text-xs font-mono font-extrabold text-purple-800 outline-none focus:border-purple-600"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  UPI Display Payee Name
                </label>
                <input
                  type="text"
                  required
                  value={liveSettings.upiPayeeName}
                  onChange={(e) =>
                    setLiveSettings((prev) => ({ ...prev, upiPayeeName: e.target.value }))
                  }
                  placeholder="SellGst-Pro"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-bold outline-none focus:border-purple-600"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={savingSettings}
              className="px-6 py-3 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-extrabold shadow-md inline-flex items-center gap-2 transition"
            >
              <Save className="w-4 h-4" />
              {savingSettings ? 'Saving Live Config...' : 'Save Support & UPI Settings'}
            </button>
          </form>
        )}

        {/* TAB 5: GROWTH & TRAFFIC OVERVIEW */}
        {activeTab === 'analytics' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 animate-fade-up">
            <div className="lg:col-span-7 saas-card p-6 space-y-4">
              <h2 className="text-base font-extrabold text-slate-900">
                DPDP-Consented Traffic Source Breakdown ({trafficStats.total} Total Consented)
              </h2>
              <div className="space-y-3.5 pt-2">
                {[
                  { name: 'WhatsApp', count: trafficStats.WhatsApp, bar: 'bg-emerald-500', badge: 'bg-emerald-100 text-emerald-800' },
                  { name: 'Instagram', count: trafficStats.Instagram, bar: 'bg-pink-500', badge: 'bg-pink-100 text-pink-800' },
                  { name: 'Facebook', count: trafficStats.Facebook, bar: 'bg-blue-600', badge: 'bg-blue-100 text-blue-800' },
                  { name: 'Google / Search Engines', count: trafficStats.googleSearch, bar: 'bg-amber-500', badge: 'bg-amber-100 text-amber-800' },
                  { name: 'Direct Visits', count: trafficStats.directVisits, bar: 'bg-purple-600', badge: 'bg-purple-100 text-purple-800' },
                  { name: 'Other Referrals', count: trafficStats.otherReferrals, bar: 'bg-slate-500', badge: 'bg-slate-100 text-slate-700' },
                ].map((ch) => {
                  const pct =
                    trafficStats.total > 0 ? Math.round((ch.count / trafficStats.total) * 100) : 0;
                  return (
                    <div key={ch.name}>
                      <div className="flex items-center justify-between text-xs mb-1">
                        <span className={`px-2.5 py-0.5 rounded-full font-extrabold ${ch.badge}`}>
                          {ch.name}
                        </span>
                        <span className="font-extrabold text-slate-800">
                          {ch.count} visits ({pct}%)
                        </span>
                      </div>
                      <div className="w-full h-2.5 rounded-full bg-slate-100 overflow-hidden">
                        <div style={{ width: `${pct}%` }} className={`h-full rounded-full ${ch.bar}`} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="lg:col-span-5 saas-card p-6 space-y-4">
              <h2 className="text-base font-extrabold text-slate-900">
                Device Split &amp; Security Hygiene Summary
              </h2>
              <div className="space-y-3 text-xs">
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3 rounded-xl bg-purple-50 border border-purple-200 flex items-center justify-between">
                    <span className="font-bold text-purple-900">Mobile</span>
                    <span className="text-base font-extrabold text-purple-700">
                      {trafficStats.mobileCount}
                    </span>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                    <span className="font-bold text-slate-800">Desktop</span>
                    <span className="text-base font-extrabold text-slate-900">
                      {trafficStats.desktopCount}
                    </span>
                  </div>
                </div>
                <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between">
                  <span className="font-bold text-emerald-900">Verified Indian Human Traffic</span>
                  <span className="text-base font-extrabold text-emerald-700">
                    {trafficStats.verifiedHuman}
                  </span>
                </div>
                <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-between">
                  <span className="font-bold text-amber-900">VPN / Non-IST Proxy Filtered</span>
                  <span className="text-base font-extrabold text-amber-800">
                    {trafficStats.vpnCount}
                  </span>
                </div>
                <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 flex items-center justify-between">
                  <span className="font-bold text-red-900">Automated Bots / Crawlers Blocked</span>
                  <span className="text-base font-extrabold text-red-700">
                    {trafficStats.botCount}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 6: DPDP BOT & VPN FILTER */}
        {activeTab === 'dpdp_traffic' && (
          <div className="saas-card p-4 sm:p-6 space-y-4 animate-fade-up">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-base font-extrabold text-slate-900">
                DPDP Act Consented Visitor Log &amp; Bot/VPN Filter
              </h2>
              <div className="flex flex-wrap gap-1.5">
                {['ALL', 'Verified Human', 'Instagram', 'WhatsApp', 'Facebook', 'Google Search', 'Direct', 'VPN', 'Bot'].map(
                  (f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setTrafficFilter(f)}
                      className={`px-3 py-1.5 rounded-lg text-[11px] font-extrabold transition ${
                        trafficFilter === f
                          ? 'bg-purple-600 text-white'
                          : 'bg-slate-100 text-slate-700 hover:bg-purple-50'
                      }`}
                    >
                      {f}
                    </button>
                  )
                )}
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 text-[11px] uppercase">
                    <th className="py-2.5 pr-3">Channel</th>
                    <th className="py-2.5 px-3">Classification</th>
                    <th className="py-2.5 px-3">Device &amp; Timezone</th>
                    <th className="py-2.5 px-3">Path</th>
                    <th className="py-2.5 pl-3 text-right">Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredTrafficRows.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-slate-400">
                        No traffic logs matching "{trafficFilter}" yet.
                      </td>
                    </tr>
                  ) : (
                    filteredTrafficRows.map((row, idx) => (
                      <tr key={`${row.timestampMs}_${idx}`} className="hover:bg-purple-50/40">
                        <td className="py-2.5 pr-3">
                          <span className="px-2.5 py-0.5 rounded-full bg-purple-100 text-purple-800 font-extrabold">
                            {row.channelDetail || row.source || 'Direct'}
                          </span>
                        </td>
                        <td className="py-2.5 px-3">
                          {row.isBot ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-red-100 text-red-700 font-extrabold">
                              <Bot className="w-3 h-3" /> Bot
                            </span>
                          ) : row.isVpn ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 font-extrabold">
                              <ShieldAlert className="w-3 h-3" /> VPN
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700 font-extrabold">
                              <CheckCircle2 className="w-3 h-3" /> Verified Human
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-slate-600">
                          {row.deviceType} • {row.timezone}
                        </td>
                        <td className="py-2.5 px-3 font-mono text-slate-700">{row.landingPath}</td>
                        <td className="py-2.5 pl-3 text-right text-slate-500">
                          {new Date(row.timestampMs).toLocaleString('en-IN')}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 7: COLORFUL EMAIL OUTBOX */}
        {activeTab === 'email_outbox' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 animate-fade-up">
            <div className="lg:col-span-5 saas-card p-5 space-y-3">
              <h2 className="text-base font-extrabold text-slate-900">
                Dispatched Security &amp; Seller Emails
              </h2>
              <div className="space-y-2 max-h-[440px] overflow-y-auto pr-1">
                {emailLogs.length === 0 ? (
                  <p className="text-xs text-slate-400 py-6 text-center">
                    No emails dispatched yet.
                  </p>
                ) : (
                  emailLogs.map((mail) => (
                    <button
                      key={mail.id}
                      type="button"
                      onClick={() => setPreviewEmail(mail)}
                      className={`w-full text-left p-3.5 rounded-xl border transition ${
                        previewEmail?.id === mail.id
                          ? 'bg-purple-50 border-purple-500'
                          : 'bg-white border-slate-200 hover:border-purple-300'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded bg-purple-100 text-purple-800">
                          {mail.type}
                        </span>
                        <span className="text-[10px] text-slate-400">
                          {new Date(mail.sentAtMs).toLocaleTimeString('en-IN')}
                        </span>
                      </div>
                      <div className="text-xs font-extrabold text-slate-900 mt-1.5 truncate">
                        {mail.subject}
                      </div>
                      <div className="text-[11px] text-slate-500 truncate">To: {mail.to}</div>
                    </button>
                  ))
                )}
              </div>
            </div>

            <div className="lg:col-span-7 saas-card p-5">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
                  <Eye className="w-4 h-4 text-purple-600" />
                  HTML Email Preview
                </h3>
              </div>

              {previewEmail ? (
                <iframe
                  title="Email HTML Preview"
                  srcDoc={previewEmail.htmlBody}
                  className="w-full h-[440px] rounded-2xl border border-slate-200 bg-purple-50/30"
                />
              ) : (
                <div className="h-[440px] rounded-2xl border-2 border-dashed border-slate-200 flex items-center justify-center text-xs text-slate-400 p-6 text-center">
                  Select any email on the left to inspect its HTML layout.
                </div>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
