import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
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
} from 'lucide-react';
import {
  generateSingleDigitMathQuiz,
  verifySingleDigitMathQuiz,
  verifyAdminCredentials,
  checkRateLimit,
  recordFailedAttempt,
  clearRateLimit,
  createAdminSessionToken,
  validateAdminSessionToken,
  destroyAdminSessionToken,
} from '../utils/security';
import {
  DEFAULT_PRICING_PLANS,
  fetchLivePricing,
  saveLivePricing,
  fetchAllSellersForAdmin,
  fetchTrafficLogsForAdmin,
  getLocalEmailOutbox,
  evaluatePlanLockStatus,
  upsertSellerProfile,
} from '../firebase/config';

export default function AdminPortal() {
  const [isAuthenticated, setIsAuthenticated] = useState(() => validateAdminSessionToken());

  // --- HIGHLY SECURE 3-FACTOR ADMIN LOGIN STATE ---
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [mathQuiz, setMathQuiz] = useState(() => generateSingleDigitMathQuiz());
  const [quizAnswer, setQuizAnswer] = useState('');
  const [loginError, setLoginError] = useState('');
  const [verifying, setVerifying] = useState(false);

  // --- ADMIN DASHBOARD STATE ---
  const [activeTab, setActiveTab] = useState('analytics');
  const [sellers, setSellers] = useState([]);
  const [trafficLogs, setTrafficLogs] = useState([]);
  const [emailLogs, setEmailLogs] = useState([]);
  const [pricingPlans, setPricingPlans] = useState(DEFAULT_PRICING_PLANS);
  const [loadingData, setLoadingData] = useState(false);

  const [trafficFilter, setTrafficFilter] = useState('ALL');
  const [savingPricing, setSavingPricing] = useState(false);
  const [pricingSavedToast, setPricingSavedToast] = useState('');
  const [previewEmail, setPreviewEmail] = useState(null);

  const refreshQuiz = () => {
    setMathQuiz(generateSingleDigitMathQuiz());
    setQuizAnswer('');
  };

  // Auto-lock Admin Console if session expires or is tampered with
  useEffect(() => {
    if (!isAuthenticated) return;
    const guardInterval = setInterval(() => {
      if (!validateAdminSessionToken()) {
        setIsAuthenticated(false);
        refreshQuiz();
      }
    }, 30000);
    return () => clearInterval(guardInterval);
  }, [isAuthenticated]);

  const loadAdminData = async () => {
    setLoadingData(true);
    try {
      const [livePlans, allUsers, logs] = await Promise.all([
        fetchLivePricing(),
        fetchAllSellersForAdmin(),
        fetchTrafficLogsForAdmin(),
      ]);
      if (Array.isArray(livePlans) && livePlans.length) setPricingPlans(livePlans);
      setSellers(allUsers || []);
      setTrafficLogs(logs || []);
      setEmailLogs(getLocalEmailOutbox());
    } finally {
      setLoadingData(false);
    }
  };

  useEffect(() => {
    if (isAuthenticated) {
      loadAdminData();
    }
  }, [isAuthenticated]);

  const handleAdminLogin = async (e) => {
    e.preventDefault();
    setLoginError('');

    const rateKey = 'admin_portal_login_gate_v2';
    const rateStatus = checkRateLimit(rateKey);
    if (rateStatus.blocked) {
      const mins = Math.ceil(rateStatus.retryAfterSeconds / 60);
      setLoginError(`Security Lockout: Too many failed attempts. Retry in ${mins} minute(s).`);
      return;
    }

    // Factor 1: Verify Single-Digit + Single-Digit Math Quiz First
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

    // Factor 2 & 3: Verify Admin Username + Salted Slow-Hash Password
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

      clearRateLimit(rateKey);
      createAdminSessionToken(username);
      setIsAuthenticated(true);
    } finally {
      setVerifying(false);
    }
  };

  const handleAdminLogout = () => {
    destroyAdminSessionToken();
    setIsAuthenticated(false);
    setUsername('');
    setPassword('');
    refreshQuiz();
  };

  const trafficStats = useMemo(() => {
    const counts = {
      total: trafficLogs.length,
      Facebook: 0,
      WhatsApp: 0,
      Instagram: 0,
      Others: 0,
      verifiedHuman: 0,
      vpnCount: 0,
      botCount: 0,
    };

    trafficLogs.forEach((entry) => {
      const src = entry.source || 'Others';
      if (typeof counts[src] === 'number') counts[src] += 1;
      else counts.Others += 1;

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
    setPricingSavedToast('');
    try {
      await saveLivePricing(pricingPlans);
      setPricingSavedToast(
        'Live Pricing updated! Changes are immediately active on HomePage, PricingPage & Seller Dashboards.'
      );
      setTimeout(() => setPricingSavedToast(''), 4000);
    } finally {
      setSavingPricing(false);
    }
  };

  const handleToggleSellerLock = async (seller) => {
    const currentLock = evaluatePlanLockStatus(seller).isLocked;
    const now = Date.now();
    const updated = await upsertSellerProfile(seller.userId, {
      planLocked: !currentLock,
      planExpiryMs: currentLock ? now + 30 * 24 * 60 * 60 * 1000 : now - 60 * 1000,
      lockEmailSent: !currentLock,
    });
    setSellers((prev) =>
      prev.map((item) => (item.userId === seller.userId ? { ...item, ...updated } : item))
    );
  };

  // =========================================================================
  // VIEW A: HIGHLY SECURE 3-FACTOR ADMIN GATE (Single-Digit + Single-Digit)
  // =========================================================================
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen hero-purple-glow flex items-center justify-center p-4">
        <div className="w-full max-w-[420px] bg-white rounded-3xl border-2 border-slate-900/15 shadow-saas-lg overflow-hidden animate-fade-up">
          <div className="purple-band-gradient p-6 text-white">
            <Link
              to="/"
              className="inline-flex items-center gap-1 text-[11px] font-bold text-purple-200 hover:text-white mb-3"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back to SellGst-Pro
            </Link>
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center">
                <ShieldCheck className="w-6 h-6 text-amber-300" />
              </div>
              <div>
                <h1 className="font-display text-xl font-extrabold">Admin Security Gate</h1>
                <p className="text-[11px] text-purple-100">
                  3-Factor Protected • Salted Hash + Rate Limit
                </p>
              </div>
            </div>
          </div>

          <form onSubmit={handleAdminLogin} className="p-6 space-y-4">
            {loginError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{loginError}</span>
              </div>
            )}

            <div>
              <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-500 mb-1">
                ADMIN USERNAME
              </label>
              <input
                type="text"
                required
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Enter admin username"
                className="w-full px-3.5 py-2.5 rounded-xl border-2 border-slate-200 focus:border-slate-950 text-sm font-semibold outline-none transition"
              />
            </div>

            <div>
              <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-500 mb-1">
                ADMIN PASSWORD
              </label>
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

            {/* Easy Single-Digit + Single-Digit Math Quiz */}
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
              {verifying ? 'Verifying Security Keys...' : 'Unlock Admin Console'}
            </button>

            <div className="pt-2 border-t border-slate-100 text-[11px] text-slate-400 text-center space-y-1">
              <div>5-Attempt Lockout • 20-Min Idle Auto-Lock • Salted Hash</div>
            </div>
          </form>
        </div>
      </div>
    );
  }

  // =========================================================================
  // VIEW B: PLATFORM ADMINISTRATOR ANALYTICS & CONTROL PANEL
  // =========================================================================
  return (
    <div className="min-h-screen bg-slate-50/70">
      <header className="bg-white border-b border-purple-200 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-purple-700 text-white flex items-center justify-center font-display font-extrabold">
              A
            </div>
            <div>
              <div className="font-display font-extrabold text-base text-slate-900 leading-tight">
                SellGst-Pro <span className="text-purple-600">Admin Console</span>
              </div>
              <div className="text-[11px] text-slate-500">
                Platform Growth, DPDP Traffic Filter &amp; 1-Click Pricing Control
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={loadAdminData}
              className="px-3 py-2 rounded-xl border border-slate-200 hover:bg-purple-50 text-xs font-bold text-slate-700 inline-flex items-center gap-1.5 transition"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingData ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Refresh</span>
            </button>
            <Link
              to="/"
              className="px-3 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-700 transition"
            >
              Live Site
            </Link>
            <button
              type="button"
              onClick={handleAdminLogout}
              className="px-3 py-2 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 text-xs font-extrabold inline-flex items-center gap-1.5 transition"
            >
              <LogOut className="w-3.5 h-3.5" /> Lock &amp; Exit
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-7 space-y-6">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="saas-card p-4 border-purple-100">
            <div className="text-[11px] font-bold uppercase text-slate-500 flex items-center justify-between">
              <span>Registered Sellers</span>
              <Users className="w-4 h-4 text-purple-600" />
            </div>
            <div className="text-2xl font-extrabold text-slate-900 mt-1">{sellerStats.total}</div>
            <div className="text-[11px] text-emerald-700 font-semibold mt-0.5">
              {sellerStats.activeCount} Active • {sellerStats.lockedCount} Locked (30d)
            </div>
          </div>

          <div className="saas-card p-4 border-emerald-200 bg-emerald-50/30">
            <div className="text-[11px] font-bold uppercase text-emerald-700 flex items-center justify-between">
              <span>Active Cycle Value</span>
              <BarChart3 className="w-4 h-4 text-emerald-600" />
            </div>
            <div className="text-2xl font-extrabold text-emerald-700 mt-1">
              ₹{sellerStats.estimatedMrr.toLocaleString('en-IN')}
            </div>
            <div className="text-[11px] text-emerald-700 mt-0.5">30-day active plans</div>
          </div>

          <div className="saas-card p-4 border-blue-200 bg-blue-50/30">
            <div className="text-[11px] font-bold uppercase text-blue-700 flex items-center justify-between">
              <span>DPDP Verified Humans</span>
              <Globe className="w-4 h-4 text-blue-600" />
            </div>
            <div className="text-2xl font-extrabold text-blue-700 mt-1">
              {trafficStats.verifiedHuman}
            </div>
            <div className="text-[11px] text-blue-700 mt-0.5">
              FB: {trafficStats.Facebook} • WA: {trafficStats.WhatsApp} • IG: {trafficStats.Instagram}
            </div>
          </div>

          <div className="saas-card p-4 border-amber-200 bg-amber-50/40">
            <div className="text-[11px] font-bold uppercase text-amber-800 flex items-center justify-between">
              <span>Bots &amp; VPN Filtered</span>
              <ShieldAlert className="w-4 h-4 text-amber-600" />
            </div>
            <div className="text-2xl font-extrabold text-amber-800 mt-1">
              {trafficStats.botCount + trafficStats.vpnCount}
            </div>
            <div className="text-[11px] text-amber-800 mt-0.5">
              {trafficStats.botCount} Bots • {trafficStats.vpnCount} VPN / Proxy
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          {[
            { id: 'analytics', label: 'Growth & Channel Overview', icon: BarChart3 },
            { id: 'dpdp_traffic', label: 'DPDP Traffic, Bot & VPN Filter', icon: ShieldCheck },
            { id: 'pricing_editor', label: '1-Click Live Pricing Editor', icon: Tag },
            { id: 'sellers', label: 'Users & 30-Day Plan Lock', icon: Users },
            { id: 'email_outbox', label: `Colorful Email Outbox (${emailLogs.length})`, icon: Mail },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-4 py-2.5 rounded-xl text-xs font-extrabold shrink-0 inline-flex items-center gap-1.5 transition ${
                  active
                    ? 'bg-purple-600 text-white shadow-sm'
                    : 'bg-white border border-slate-200 text-slate-700 hover:bg-purple-50'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {activeTab === 'analytics' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 animate-fade-up">
            <div className="lg:col-span-7 saas-card p-6 space-y-4">
              <h2 className="text-base font-extrabold text-slate-900">
                DPDP-Consented Traffic Source Breakdown
              </h2>
              <p className="text-xs text-slate-500">
                Tracks where visitors arrive from after explicit DPDP Act 2023 consent acceptance.
              </p>

              <div className="space-y-3.5 pt-2">
                {[
                  { name: 'WhatsApp', count: trafficStats.WhatsApp, bar: 'bg-emerald-500', badge: 'bg-emerald-100 text-emerald-800' },
                  { name: 'Instagram', count: trafficStats.Instagram, bar: 'bg-pink-500', badge: 'bg-pink-100 text-pink-800' },
                  { name: 'Facebook', count: trafficStats.Facebook, bar: 'bg-blue-600', badge: 'bg-blue-100 text-blue-800' },
                  { name: 'Others (Direct / Search)', count: trafficStats.Others, bar: 'bg-purple-600', badge: 'bg-purple-100 text-purple-800' },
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
                Security &amp; Traffic Hygiene Summary
              </h2>
              <div className="space-y-3 text-xs">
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

        {activeTab === 'dpdp_traffic' && (
          <div className="saas-card p-5 sm:p-6 space-y-4 animate-fade-up">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-extrabold text-slate-900">
                  DPDP Act Consented Visitor Log &amp; Bot/VPN Filter
                </h2>
                <p className="text-xs text-slate-500">
                  Filter real sellers by acquisition source or isolate VPN &amp; automated bot hits.
                </p>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {['ALL', 'Verified Human', 'Facebook', 'WhatsApp', 'Instagram', 'Others', 'VPN', 'Bot'].map(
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
                    <th className="py-2.5 pr-3">Channel Source</th>
                    <th className="py-2.5 px-3">Security Classification</th>
                    <th className="py-2.5 px-3">Device &amp; Timezone</th>
                    <th className="py-2.5 px-3">Landing Path</th>
                    <th className="py-2.5 pl-3 text-right">Consented Time</th>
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
                            {row.source || 'Others'}
                          </span>
                        </td>
                        <td className="py-2.5 px-3">
                          {row.isBot ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-red-100 text-red-700 font-extrabold">
                              <Bot className="w-3 h-3" /> Bot Filtered
                            </span>
                          ) : row.isVpn ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 font-extrabold">
                              <ShieldAlert className="w-3 h-3" /> VPN / Proxy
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

        {activeTab === 'pricing_editor' && (
          <div className="space-y-5 animate-fade-up">
            <div className="saas-card p-5 border-purple-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-base font-extrabold text-slate-900">
                  1-Click Live Pricing &amp; Plan Control
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Edit plan prices, cycle days, badges, or bullet features below and click Save to update the entire website immediately.
                </p>
              </div>

              <button
                type="button"
                disabled={savingPricing}
                onClick={handleSavePricingOneClick}
                className="px-5 py-3 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-extrabold shadow-md inline-flex items-center gap-2 transition shrink-0"
              >
                <Save className="w-4 h-4" />
                {savingPricing ? 'Publishing...' : 'Save & Publish Live Prices (1-Click)'}
              </button>
            </div>

            {pricingSavedToast && (
              <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{pricingSavedToast}</span>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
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
                      Highlight "Most Popular"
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
                        Cycle Duration (Days)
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
                        <Plus className="w-3 h-3" /> Add Bullet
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

        {activeTab === 'sellers' && (
          <div className="saas-card p-5 sm:p-6 space-y-4 animate-fade-up">
            <div>
              <h2 className="text-base font-extrabold text-slate-900">
                Registered Sellers &amp; 30-Day Plan Lock Controls
              </h2>
              <p className="text-xs text-slate-500">
                Monitor seller growth, acquisition channel, and manually lock or extend any 30-day cycle in 1 click.
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 text-[11px] uppercase">
                    <th className="py-2.5 pr-3">Seller &amp; Contact</th>
                    <th className="py-2.5 px-3">Source</th>
                    <th className="py-2.5 px-3">Active Plan</th>
                    <th className="py-2.5 px-3">30-Day Status</th>
                    <th className="py-2.5 pl-3 text-right">1-Click Action</th>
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
                                <Lock className="w-3 h-3" /> Locked (Expired)
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700 font-extrabold">
                                <Unlock className="w-3 h-3" /> {lockInfo.daysLeft}d left
                              </span>
                            )}
                          </td>
                          <td className="py-3 pl-3 text-right">
                            <button
                              type="button"
                              onClick={() => handleToggleSellerLock(s)}
                              className={`px-3 py-1.5 rounded-lg text-[11px] font-extrabold transition ${
                                lockInfo.isLocked
                                  ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                                  : 'bg-red-50 hover:bg-red-100 text-red-700 border border-red-200'
                              }`}
                            >
                              {lockInfo.isLocked ? 'Unlock (+30 Days)' : 'Lock Plan Now'}
                            </button>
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

        {activeTab === 'email_outbox' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 animate-fade-up">
            <div className="lg:col-span-5 saas-card p-5 space-y-3">
              <h2 className="text-base font-extrabold text-slate-900">
                Dispatched Colorful Emails
              </h2>
              <p className="text-xs text-slate-500">
                Inspect Welcome emails, Admin Lead Alerts, 6-Digit OTPs &amp; 30-Day Lock notices.
              </p>

              <div className="space-y-2 max-h-[460px] overflow-y-auto pr-1">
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
                  Branded HTML Email Render Preview
                </h3>
                {previewEmail && (
                  <span className="text-[11px] font-semibold text-slate-500">
                    To: {previewEmail.to}
                  </span>
                )}
              </div>

              {previewEmail ? (
                <iframe
                  title="Email HTML Preview"
                  srcDoc={previewEmail.htmlBody}
                  className="w-full h-[460px] rounded-2xl border border-slate-200 bg-purple-50/30"
                />
              ) : (
                <div className="h-[460px] rounded-2xl border-2 border-dashed border-slate-200 flex items-center justify-center text-xs text-slate-400 p-6 text-center">
                  Select any email on the left to inspect its colorful HTML layout.
                </div>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
