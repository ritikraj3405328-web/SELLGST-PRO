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
} from 'lucide-react';
import {
  DEFAULT_PRICING_PLANS,
  fetchLivePricing,
  upsertSellerProfile,
  evaluatePlanLockStatus,
} from '../firebase/config';

export default function PricingPage({ currentUser, onOpenAuth, onUserUpdated }) {
  const [plans, setPlans] = useState(DEFAULT_PRICING_PLANS);
  const [activatingId, setActivatingId] = useState('');
  const [statusBanner, setStatusBanner] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    fetchLivePricing().then((live) => {
      if (Array.isArray(live) && live.length > 0) {
        setPlans(live);
      }
    });
  }, []);

  const lockInfo = currentUser ? evaluatePlanLockStatus(currentUser) : null;

  const handleSelectPlan = async (plan) => {
    setStatusBanner('');

    if (!currentUser) {
      onOpenAuth(
        'signup',
        `Verify your email via 6-digit OTP to activate the ${plan.name} (₹${plan.price}) 30-day plan.`
      );
      return;
    }

    setActivatingId(plan.id);
    try {
      const now = Date.now();
      const durationDays = Number(plan.durationDays) || 30;
      const expiryMs = now + durationDays * 24 * 60 * 60 * 1000;

      const updated = await upsertSellerProfile(currentUser.userId, {
        planId: plan.id,
        planName: plan.name,
        planStartMs: now,
        planExpiryMs: expiryMs,
        planLocked: false,
        lockEmailSent: false,
      });

      if (onUserUpdated) onUserUpdated(updated);
      setStatusBanner(
        `${plan.name} (₹${plan.price}) activated for ${durationDays} days! Your dashboard exports are now unlocked.`
      );
    } finally {
      setActivatingId('');
    }
  };

  return (
    <div className="bg-white">
      {/* Header */}
      <section className="hero-purple-glow border-b border-purple-100 py-12 sm:py-16">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-purple-100 text-purple-700 text-xs font-extrabold uppercase tracking-wider mb-3">
            <Sparkles className="w-3.5 h-3.5" /> Transparent 30-Day Billing • Zero Auto-Debit
          </div>

          <h1 className="font-display text-3xl sm:text-5xl font-extrabold text-slate-900">
            Simple, honest <span className="text-purple-600">seller pricing</span>
          </h1>
          <p className="text-sm sm:text-base text-slate-600 max-w-2xl mx-auto mt-3 leading-relaxed">
            Every plan runs for a clean 30-day cycle and locks automatically on Day 30 so you are never charged unexpectedly. All 25+ browser RAM label &amp; PDF tools stay free forever.
          </p>

          {currentUser && (
            <div className="mt-5 inline-flex flex-wrap items-center justify-center gap-2 px-4 py-2 rounded-2xl bg-white border border-purple-200 shadow-sm text-xs">
              <span className="text-slate-600">Current Plan:</span>
              <strong className="text-purple-700">{currentUser.planName || 'Starter Free'}</strong>
              <span className="text-slate-300">•</span>
              {lockInfo?.isLocked ? (
                <span className="text-red-600 font-extrabold inline-flex items-center gap-1">
                  <Lock className="w-3.5 h-3.5" /> Locked (Renew below)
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

      {/* 4-Tier Pricing Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {plans.map((plan) => {
            const isCurrentActive =
              currentUser &&
              currentUser.planId === plan.id &&
              lockInfo &&
              !lockInfo.isLocked;

            return (
              <div
                key={plan.id}
                className={`rounded-3xl p-6 flex flex-col justify-between transition ${
                  plan.popular
                    ? 'bg-white border-2 border-purple-600 shadow-saas-lg relative'
                    : 'bg-white border border-slate-200 shadow-saas'
                }`}
              >
                {plan.popular && (
                  <span className="absolute -top-3.5 left-1/2 -translate-x-1/2 px-3.5 py-1 rounded-full bg-purple-600 text-white text-[10px] font-extrabold uppercase tracking-wider shadow-sm">
                    Most Popular
                  </span>
                )}

                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-extrabold uppercase tracking-wider text-purple-600">
                      {plan.badge}
                    </span>
                    {isCurrentActive && (
                      <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[10px] font-extrabold">
                        ACTIVE
                      </span>
                    )}
                  </div>

                  <h2 className="font-display text-xl font-extrabold text-slate-900 mt-1.5">
                    {plan.name}
                  </h2>

                  <div className="mt-3 flex items-baseline gap-1">
                    <span className="font-display text-4xl font-extrabold text-slate-900">
                      ₹{plan.price}
                    </span>
                    <span className="text-xs text-slate-500 font-semibold">
                      {plan.periodLabel || `/ ${plan.durationDays || 30} days`}
                    </span>
                  </div>

                  <p className="text-xs text-slate-600 mt-2.5 leading-relaxed">
                    {plan.description}
                  </p>

                  <ul className="mt-6 space-y-3 text-xs text-slate-700 border-t border-slate-100 pt-5">
                    {(plan.features || []).map((feat) => (
                      <li key={feat} className="flex items-start gap-2.5">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  disabled={activatingId === plan.id}
                  onClick={() => handleSelectPlan(plan)}
                  className={`mt-7 w-full py-3 rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition disabled:opacity-60 ${
                    plan.popular
                      ? 'bg-purple-600 hover:bg-purple-700 text-white shadow-md shadow-purple-200'
                      : 'bg-purple-50 hover:bg-purple-100 text-purple-700 border border-purple-200'
                  }`}
                >
                  {activatingId === plan.id ? (
                    'Activating...'
                  ) : isCurrentActive ? (
                    <>
                      <Check className="w-4 h-4" /> Extend 30-Day Cycle
                    </>
                  ) : (
                    <>
                      {plan.ctaText || 'Activate Plan'} <ArrowRight className="w-3.5 h-3.5" />
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>

        {/* 30-Day Auto-Lock & Privacy Guarantee Box */}
        <div className="mt-12 saas-card p-6 sm:p-8 border-purple-200 bg-purple-50/40 grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center shrink-0">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-slate-900">
                Automatic 30-Day Lock Protection
              </h3>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                On Day 30, paid reconciliation &amp; JSON exports lock automatically with an email reminder. Zero auto-debit mandates.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-slate-900">
                25+ Studio Tools Always Free
              </h3>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                4x6 Thermal Cropper, Thank You QR Studio, Bulk Label Sorter &amp; 9-in-1 PDF Toolkit run in browser RAM at ₹0 forever.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-slate-900">
                Instant 1-Click Plan Switching
              </h3>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                Upgrade from Starter Free to Growth, Scale Pro, or Brand Max anytime as your monthly order volume grows.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
