import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CheckCircle2,
  Lock,
  ShieldCheck,
  Sparkles,
  ArrowRight,
  Clock,
  Check,
  X,
  Copy,
  AlertTriangle,
  QrCode,
  Bell,
} from 'lucide-react';
import {
  DEFAULT_PRICING_PLANS,
  DEFAULT_SYSTEM_CONFIG,
  fetchLivePricing,
  upsertSellerProfile,
  submitManualPaymentRequest,
  evaluatePlanLockStatus,
  dispatchColorfulEmail,
} from '../firebase/config';
import { buildAdminLeadAlertTemplate } from '../utils/emailTemplates';
import {
  requestBrowserNotificationPermission,
  getBrowserNotificationStatus,
} from '../utils/pushNotifier';

export default function PricingPage({ currentUser, systemConfig, onOpenAuth, onUserUpdated }) {
  const [plans, setPlans] = useState(DEFAULT_PRICING_PLANS);
  const [activatingId, setActivatingId] = useState('');
  const [statusBanner, setStatusBanner] = useState('');

  // Manual UPI Payment Modal State
  const [selectedPaidPlan, setSelectedPaidPlan] = useState(null);
  const [upiQrDataUrl, setUpiQrDataUrl] = useState('');
  const [utrInput, setUtrInput] = useState('');
  const [upiCopied, setUpiCopied] = useState(false);
  const [submittingPayment, setSubmittingPayment] = useState(false);
  const [paymentModalError, setPaymentModalError] = useState('');
  const [notifPermission, setNotifPermission] = useState(() => getBrowserNotificationStatus());

  const navigate = useNavigate();
  const activeCfg = { ...DEFAULT_SYSTEM_CONFIG, ...(systemConfig || {}) };
  const isFreeLaunch = activeCfg.isFreeLaunchMode !== false;
  const receiverUpi = activeCfg.upiId || '9661692365@naviaxis';
  const receiverName = activeCfg.upiPayeeName || 'SellGst-Pro';

  useEffect(() => {
    fetchLivePricing().then((live) => {
      if (Array.isArray(live) && live.length > 0) {
        setPlans(live);
      }
    });
  }, []);

  useEffect(() => {
    if (!selectedPaidPlan) {
      setUpiQrDataUrl('');
      return;
    }
    const amount = Number(selectedPaidPlan.price) || 199;
    const upiUri = `upi://pay?pa=${encodeURIComponent(receiverUpi)}&pn=${encodeURIComponent(
      receiverName
    )}&am=${amount}&cu=INR&tn=${encodeURIComponent(selectedPaidPlan.name)}`;

    let active = true;
    import('qrcode')
      .then(({ default: QRCode }) =>
        QRCode.toDataURL(upiUri, {
          width: 240,
          margin: 1,
          color: { dark: '#0f172a', light: '#ffffff' },
        })
      )
      .then((url) => {
        if (active) setUpiQrDataUrl(url);
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [selectedPaidPlan, receiverUpi, receiverName]);

  const lockInfo = currentUser
    ? evaluatePlanLockStatus(currentUser, { requirePaidPlan: !isFreeLaunch })
    : null;
  const hasPendingPayment = !isFreeLaunch && Boolean(currentUser?.paymentPending && currentUser?.pendingUtr);

  const handleCopyUpi = () => {
    navigator.clipboard?.writeText(receiverUpi).catch(() => {});
    setUpiCopied(true);
    setTimeout(() => setUpiCopied(false), 2500);
  };

  const handleEnablePushAlerts = async () => {
    const perm = await requestBrowserNotificationPermission();
    setNotifPermission(perm);
  };

  const handleSelectPlan = async (plan) => {
    setStatusBanner('');
    setPaymentModalError('');

    if (!currentUser) {
      onOpenAuth(
        'signup',
        `Verify your email via 6-digit OTP to continue with ${plan.name} (₹${plan.price}).`
      );
      return;
    }

    if (Number(plan.price) === 0) {
      setActivatingId(plan.id);
      try {
        const now = Date.now();
        const expiryMs = now + 30 * 24 * 60 * 60 * 1000;
        const updated = await upsertSellerProfile(currentUser.userId, {
          planId: plan.id,
          planName: plan.name,
          planStartMs: now,
          planExpiryMs: expiryMs,
          planLocked: false,
        });
        if (onUserUpdated) onUserUpdated(updated);
        setStatusBanner('Starter Free (30-Day Trial) is active in your Seller Dashboard.');
      } finally {
        setActivatingId('');
      }
      return;
    }

    // Block opening duplicate payment modal if user already has a pending UTR under review
    if (hasPendingPayment) {
      setStatusBanner(
        `Your payment for ${currentUser.pendingPlanName} (UTR: ${currentUser.pendingUtr}) is already submitted and pending Admin approval.`
      );
      return;
    }

    setUtrInput('');
    setSelectedPaidPlan(plan);
  };

  const handleSubmitUtrForApproval = async (e) => {
    e.preventDefault();
    setPaymentModalError('');
    if (!selectedPaidPlan || !currentUser || submittingPayment) return;

    setSubmittingPayment(true);
    try {
      // Ask user for push notification permission so they get instant alert upon Admin approval
      const perm = await requestBrowserNotificationPermission();
      setNotifPermission(perm);

      const req = await submitManualPaymentRequest({
        userId: currentUser.userId,
        name: currentUser.name,
        email: currentUser.email,
        phone: currentUser.phone,
        planId: selectedPaidPlan.id,
        planName: selectedPaidPlan.name,
        amount: selectedPaidPlan.price,
        durationDays: selectedPaidPlan.durationDays || 30,
        utrNumber: utrInput,
      });

      const updatedProfile = {
        ...currentUser,
        paymentPending: true,
        pendingPlanName: selectedPaidPlan.name,
        pendingUtr: req.utrNumber,
      };
      if (onUserUpdated) onUserUpdated(updatedProfile);

      const adminEmail = activeCfg.adminAlertEmail || 'ritikraj3405328@gmail.com';
      await dispatchColorfulEmail({
        to: adminEmail,
        subject: `💰 UPI Payment Pending (₹${selectedPaidPlan.price}): ${currentUser.name} • UTR ${req.utrNumber}`,
        type: 'ADMIN_LEAD_ALERT',
        htmlBody: buildAdminLeadAlertTemplate({
          name: `${currentUser.name} [Plan: ${selectedPaidPlan.name} - ₹${selectedPaidPlan.price} | UTR: ${req.utrNumber}]`,
          email: currentUser.email,
          phone: currentUser.phone,
          source: 'UPI Payment',
          isVpn: false,
          isBot: false,
          registeredAt: new Date().toLocaleString('en-IN'),
        }),
        meta: { userId: currentUser.userId, utrNumber: req.utrNumber },
      });

      setSelectedPaidPlan(null);
      setStatusBanner(
        `UTR ${req.utrNumber} submitted for ${selectedPaidPlan.name}! Status is now PENDING — you will receive an instant notification & auto-unlock as soon as Admin approves.`
      );
    } catch (err) {
      setPaymentModalError(err?.message || 'Please enter a valid UTR number.');
    } finally {
      setSubmittingPayment(false);
    }
  };

  if (isFreeLaunch) {
    return (
      <div className="bg-white w-full">
        <section className="hero-purple-glow border-b border-purple-100 py-14 sm:py-20">
          <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-5">
            <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-emerald-100 border border-emerald-200 text-emerald-800 text-xs font-extrabold uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5" /> 100% Free Access Active — Zero Fees
            </div>
            <h1 className="font-display text-3xl sm:text-5xl font-extrabold text-slate-900 leading-tight">
              Every seller tool is <span className="text-purple-600">100% free right now</span>
            </h1>
            <p className="text-sm sm:text-base text-slate-600 max-w-2xl mx-auto leading-relaxed">
              No payment, credit card, or UPI UTR is required. Use all 32+ browser-RAM label, PDF, barcode tools, marketplace reconciliation, GSTR-1 &amp; GSTR-3B JSON, and Executive Excel exports completely free.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => navigate('/tools/gstr1-filing')}
                className="px-6 py-3.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-sm font-extrabold shadow-lg shadow-purple-200 inline-flex items-center gap-2 transition"
              >
                Open GSTR-1 &amp; 3B Studio <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => navigate('/sample-report')}
                className="px-6 py-3.5 rounded-xl bg-white border border-slate-200 hover:border-purple-300 text-slate-800 text-sm font-extrabold shadow-sm transition"
              >
                Explore Sample Report &amp; Excel
              </button>
            </div>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="bg-white w-full">
      <section className="hero-purple-glow border-b border-purple-100 py-12 sm:py-16">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-purple-100 text-purple-700 text-xs font-extrabold uppercase tracking-wider mb-3">
            <Sparkles className="w-3.5 h-3.5" /> 30-Day &amp; 365-Day Plans • Zero Auto-Debit
          </div>

          <h1 className="font-display text-3xl sm:text-5xl font-extrabold text-slate-900">
            Simple, honest <span className="text-purple-600">seller pricing</span>
          </h1>
          <p className="text-sm sm:text-base text-slate-600 max-w-2xl mx-auto mt-3 leading-relaxed">
            Choose a 30-day cycle or save big with our <strong>₹8,000 Full-Year (365 Days)</strong> Enterprise plan. All plans auto-lock strictly upon expiry via Firebase.
          </p>

          {currentUser && (
            <div className="mt-5 inline-flex flex-wrap items-center justify-center gap-2 px-4 py-2 rounded-2xl bg-white border border-purple-200 shadow-sm text-xs">
              <span className="text-slate-600">Current Plan:</span>
              <strong className="text-purple-700">{currentUser.planName || 'Starter Free'}</strong>
              <span className="text-slate-300">•</span>
              {hasPendingPayment ? (
                <span className="text-amber-700 font-extrabold">
                  ⏳ Pending Approval (UTR: {currentUser.pendingUtr})
                </span>
              ) : lockInfo?.isLocked ? (
                <span className="text-red-600 font-extrabold inline-flex items-center gap-1">
                  <Lock className="w-3.5 h-3.5" /> Locked (Activate a paid plan below)
                </span>
              ) : (
                <span className="text-emerald-700 font-bold inline-flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" /> {lockInfo?.daysLeft} days left
                </span>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Pending Payment Lock Notice */}
      {hasPendingPayment && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
          <div className="p-4 rounded-2xl bg-amber-50 border-2 border-amber-300 text-amber-950 text-xs sm:text-sm font-bold flex flex-wrap items-center justify-between gap-3">
            <span className="flex items-center gap-2">
              <Clock className="w-5 h-5 text-amber-600 shrink-0" />
              <span>
                Pending Verification: <strong>{currentUser.pendingPlanName}</strong> (UTR:{' '}
                <code>{currentUser.pendingUtr}</code>). Duplicate UTR submission is locked until Admin reviews this request.
              </span>
            </span>
            <div className="flex items-center gap-2">
              {notifPermission !== 'granted' && notifPermission !== 'unsupported' && (
                <button
                  type="button"
                  onClick={handleEnablePushAlerts}
                  className="px-3.5 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-extrabold inline-flex items-center gap-1.5"
                >
                  <Bell className="w-3.5 h-3.5" /> Enable Instant Push Alert
                </button>
              )}
              <button
                type="button"
                onClick={() => navigate('/dashboard')}
                className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-extrabold transition"
              >
                Go to Dashboard →
              </button>
            </div>
          </div>
        </div>
      )}

      {statusBanner && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
          <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs sm:text-sm font-bold flex flex-wrap items-center justify-between gap-3">
            <span className="flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
              {statusBanner}
            </span>
            <button
              type="button"
              onClick={() => navigate('/dashboard')}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold transition"
            >
              Open Seller Dashboard →
            </button>
          </div>
        </div>
      )}

      {/* 5-Tier Pricing Cards Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-5">
          {plans.map((plan) => {
            const isCurrentActive =
              currentUser &&
              currentUser.planId === plan.id &&
              lockInfo &&
              !lockInfo.isLocked;
            const isAnnual = plan.id === 'enterprise_annual' || Number(plan.durationDays) >= 365;
            const isThisPlanPending =
              hasPendingPayment &&
              (currentUser.pendingPlanName === plan.name || Number(plan.price) > 0);

            return (
              <div
                key={plan.id}
                className={`rounded-3xl p-5 flex flex-col justify-between transition ${
                  plan.popular
                    ? 'bg-white border-2 border-purple-600 shadow-saas-lg relative'
                    : isAnnual
                    ? 'bg-white border-2 border-amber-400 shadow-saas-lg relative'
                    : 'bg-white border border-slate-200 shadow-saas'
                }`}
              >
                {plan.popular && (
                  <span className="absolute -top-3.5 left-1/2 -translate-x-1/2 px-3 py-0.5 rounded-full bg-purple-600 text-white text-[10px] font-extrabold uppercase tracking-wider shadow-sm whitespace-nowrap">
                    Most Popular
                  </span>
                )}
                {isAnnual && !plan.popular && (
                  <span className="absolute -top-3.5 left-1/2 -translate-x-1/2 px-3 py-0.5 rounded-full bg-amber-500 text-slate-950 text-[10px] font-extrabold uppercase tracking-wider shadow-sm whitespace-nowrap">
                    Full Year • 365 Days
                  </span>
                )}

                <div>
                  <div className="flex items-center justify-between gap-1">
                    <span
                      className={`text-[10px] font-extrabold uppercase tracking-wider ${
                        isAnnual ? 'text-amber-700' : 'text-purple-600'
                      }`}
                    >
                      {plan.badge}
                    </span>
                    {isCurrentActive && (
                      <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[10px] font-extrabold">
                        ACTIVE
                      </span>
                    )}
                  </div>

                  <h2 className="font-display text-lg font-extrabold text-slate-900 mt-1.5">
                    {plan.name}
                  </h2>

                  <div className="mt-2.5 flex items-baseline gap-1 flex-wrap">
                    <span className="font-display text-3xl font-extrabold text-slate-900">
                      ₹{Number(plan.price).toLocaleString('en-IN')}
                    </span>
                    <span className="text-[11px] text-slate-500 font-semibold">
                      {plan.periodLabel || `/ ${plan.durationDays || 30} days`}
                    </span>
                  </div>

                  <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                    {plan.description}
                  </p>

                  <ul className="mt-5 space-y-2.5 text-xs text-slate-700 border-t border-slate-100 pt-4">
                    {(plan.features || []).map((feat) => (
                      <li key={feat} className="flex items-start gap-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  disabled={activatingId === plan.id || (Number(plan.price) > 0 && isThisPlanPending)}
                  onClick={() => handleSelectPlan(plan)}
                  className={`mt-6 w-full py-3 rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition disabled:opacity-65 ${
                    Number(plan.price) > 0 && isThisPlanPending
                      ? 'bg-amber-100 text-amber-900 border border-amber-300 cursor-not-allowed'
                      : plan.popular
                      ? 'bg-purple-600 hover:bg-purple-700 text-white shadow-md shadow-purple-200'
                      : isAnnual
                      ? 'bg-slate-950 hover:bg-purple-700 text-white shadow-md'
                      : 'bg-purple-50 hover:bg-purple-100 text-purple-700 border border-purple-200'
                  }`}
                >
                  {activatingId === plan.id ? (
                    'Activating...'
                  ) : Number(plan.price) > 0 && isThisPlanPending ? (
                    <>
                      <Clock className="w-3.5 h-3.5" /> Pending Approval
                    </>
                  ) : isCurrentActive ? (
                    <>
                      <Check className="w-4 h-4" /> Extend Cycle
                    </>
                  ) : (
                    <>
                      {plan.ctaText || 'Select Plan'} <ArrowRight className="w-3.5 h-3.5" />
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>

        {/* COMPLETE 5-PLAN FEATURE COMPARISON CHART */}
        <div className="mt-14 saas-card p-5 sm:p-7 border-purple-200">
          <div className="mb-5">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-purple-600">
              SIDE-BY-SIDE PLAN COMPARISON CHART
            </span>
            <h2 className="font-display text-xl sm:text-2xl font-extrabold text-slate-900 mt-1">
              Compare All 5 Plans (30-Day vs 365-Day Enterprise)
            </h2>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs min-w-[760px]">
              <thead>
                <tr className="border-b-2 border-purple-100 text-slate-900">
                  <th className="py-3 pr-4 font-extrabold text-slate-500 uppercase text-[11px]">
                    Feature / Limit
                  </th>
                  {plans.map((p) => (
                    <th key={p.id} className="py-3 px-3 text-center">
                      <div className="font-extrabold text-slate-900">{p.name}</div>
                      <div className="text-purple-700 font-extrabold mt-0.5">
                        ₹{Number(p.price).toLocaleString('en-IN')} / {p.durationDays || 30}d
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                <tr>
                  <td className="py-3 pr-4 font-bold text-slate-800">Validity Duration</td>
                  {plans.map((p) => (
                    <td key={p.id} className="py-3 px-3 text-center font-extrabold text-slate-900">
                      {p.durationDays || 30} Days
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-3 pr-4 font-bold text-slate-800">Monthly Order Limit</td>
                  {plans.map((p) => (
                    <td key={p.id} className="py-3 px-3 text-center text-slate-700 font-semibold">
                      {p.orderLimitLabel || (p.price >= 999 ? 'Unlimited' : 'Up to 2,500')}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-3 pr-4 font-bold text-slate-800">Marketplaces Supported</td>
                  {plans.map((p) => (
                    <td key={p.id} className="py-3 px-3 text-center text-slate-700 font-semibold">
                      {p.marketplacesLabel || 'All 8 Portals'}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-3 pr-4 font-bold text-slate-800">GSTR-1 + GSTR-3B JSON</td>
                  {plans.map((p) => (
                    <td key={p.id} className="py-3 px-3 text-center">
                      {p.price === 0 ? (
                        <span className="text-slate-400 font-semibold">Simulation Only</span>
                      ) : (
                        <span className="text-emerald-700 font-extrabold">✓ Portal Ready</span>
                      )}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-3 pr-4 font-bold text-slate-800">Negative B2CS Protection</td>
                  {plans.map((p) => (
                    <td key={p.id} className="py-3 px-3 text-center text-emerald-700 font-extrabold">
                      ✓ Included
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-3 pr-4 font-bold text-slate-800">2-Tab Colored Excel (.XLSX)</td>
                  {plans.map((p) => (
                    <td key={p.id} className="py-3 px-3 text-center">
                      {p.price === 0 ? (
                        <span className="text-slate-400 font-semibold">Sample Only</span>
                      ) : (
                        <span className="text-emerald-700 font-extrabold">✓ Unlimited</span>
                      )}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-3 pr-4 font-bold text-slate-800">32+ Label, QR &amp; PDF Tools</td>
                  {plans.map((p) => (
                    <td key={p.id} className="py-3 px-3 text-center text-emerald-700 font-extrabold">
                      ✓ 100% Free
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-3 pr-4 font-bold text-slate-800">Support Priority</td>
                  {plans.map((p) => (
                    <td key={p.id} className="py-3 px-3 text-center font-bold text-purple-700">
                      {p.supportTier || (p.price >= 8000 ? 'VIP Call + WA' : 'WhatsApp')}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div className="mt-10 saas-card p-6 sm:p-8 border-purple-200 bg-purple-50/40 grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center shrink-0">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-slate-900">
                Automatic Expiry Lock Protection
              </h3>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                At the end of 30 or 365 days, paid exports lock automatically with an email alert. Zero auto-debit mandates.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-slate-900">
                Admin-Verified UPI Activation
              </h3>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                Pay via any UPI app (GPay, PhonePe, Paytm, Navi) and submit your 12-digit UTR number once for instant approval notification.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-slate-900">
                Save ₹3,988/yr on Enterprise Annual
              </h3>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                Get full 365 days of unlimited Brand Max features for ₹8,000/year instead of ₹11,988/year.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* MANUAL UPI QR & UTR VERIFICATION MODAL */}
      {selectedPaidPlan && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/65 backdrop-blur-sm animate-fade-up">
          <div className="relative w-full max-w-md bg-white rounded-3xl border border-purple-200 shadow-2xl overflow-hidden max-h-[92vh] overflow-y-auto">
            <div className="purple-band-gradient px-6 py-5 text-white">
              <button
                type="button"
                onClick={() => setSelectedPaidPlan(null)}
                aria-label="Close payment modal"
                className="absolute top-4 right-4 p-2 rounded-full bg-white/15 hover:bg-white/25 text-white"
              >
                <X className="w-4 h-4" />
              </button>
              <div className="text-[11px] font-extrabold uppercase tracking-wider text-purple-200">
                INSTANT UPI PAYMENT • ONE-TIME UTR SUBMISSION
              </div>
              <h3 className="text-lg font-extrabold mt-0.5">
                {selectedPaidPlan.name} — ₹{Number(selectedPaidPlan.price).toLocaleString('en-IN')}
              </h3>
              <p className="text-xs text-purple-100">
                Validity: {selectedPaidPlan.durationDays || 30} Days • Zero Auto-Debit
              </p>
            </div>

            <form onSubmit={handleSubmitUtrForApproval} className="p-5 sm:p-6 space-y-4">
              {paymentModalError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{paymentModalError}</span>
                </div>
              )}

              <div className="print-safe-white p-4 rounded-2xl border-2 border-purple-200 text-center space-y-2">
                <div className="text-[11px] font-extrabold uppercase text-purple-700">
                  Scan with GPay / PhonePe / Paytm / Navi
                </div>

                <div className="print-safe-white inline-block p-2.5 rounded-xl border border-slate-200">
                  {upiQrDataUrl ? (
                    <img
                      src={upiQrDataUrl}
                      alt="UPI Payment QR"
                      className="w-40 h-40 object-contain mx-auto"
                    />
                  ) : (
                    <div className="w-40 h-40 flex items-center justify-center">
                      <QrCode className="w-10 h-10 text-purple-600" />
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-center gap-2 pt-1">
                  <code className="px-3 py-1 rounded-lg bg-slate-100 print-safe-text text-xs font-extrabold text-slate-900">
                    {receiverUpi}
                  </code>
                  <button
                    type="button"
                    onClick={handleCopyUpi}
                    className="px-2.5 py-1 rounded-lg bg-purple-600 text-white text-[11px] font-bold inline-flex items-center gap-1"
                  >
                    <Copy className="w-3 h-3" />
                    {upiCopied ? 'Copied!' : 'Copy UPI'}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-extrabold text-slate-700 mb-1">
                  Enter 12-Digit UPI UTR / Reference Number *
                </label>
                <input
                  type="text"
                  required
                  minLength={6}
                  maxLength={32}
                  value={utrInput}
                  onChange={(e) => setUtrInput(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
                  placeholder="e.g. 633189402154"
                  className="w-full px-3.5 py-2.5 rounded-xl border-2 border-purple-300 focus:border-purple-600 font-mono text-sm font-extrabold uppercase outline-none"
                />
                <p className="text-[11px] text-slate-500 mt-1">
                  Each UTR can only be submitted once. After submitting, your status changes to Pending and you receive an instant push notification upon approval.
                </p>
              </div>

              <button
                type="submit"
                disabled={submittingPayment}
                className="w-full py-3.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs sm:text-sm font-extrabold shadow-lg transition disabled:opacity-60"
              >
                {submittingPayment
                  ? 'Submitting UTR for Verification...'
                  : `Submit UTR & Request Activation (₹${Number(selectedPaidPlan.price).toLocaleString('en-IN')})`}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
