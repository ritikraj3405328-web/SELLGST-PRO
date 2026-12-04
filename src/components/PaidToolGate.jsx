import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Lock, Clock, RefreshCw, ShieldCheck, ArrowRight, Sparkles } from 'lucide-react';
import {
  DEFAULT_SYSTEM_CONFIG,
  evaluatePlanLockStatus,
  getAuthoritativeSellerProfile,
  upsertSellerProfile,
} from '../firebase/config';

export default function PaidToolGate({
  currentUser,
  systemConfig,
  onOpenAuth,
  onUserUpdated,
  featureTitle = 'Seller Tools & Reconciliation Suite',
  children,
}) {
  const [checkingCloud, setCheckingCloud] = useState(false);

  const isFreeLaunch =
    (systemConfig?.isFreeLaunchMode ?? DEFAULT_SYSTEM_CONFIG.isFreeLaunchMode) !== false;

  // Verify live authoritative seller state directly from Firestore in Paid Mode
  useEffect(() => {
    if (isFreeLaunch || !currentUser?.userId) return;
    let active = true;
    setCheckingCloud(true);
    getAuthoritativeSellerProfile(currentUser.userId)
      .then((fresh) => {
        if (!active || !fresh) return;
        const st = evaluatePlanLockStatus(fresh, { requirePaidPlan: true });
        if (st.isExpired && !fresh.planLocked) {
          upsertSellerProfile(fresh.userId, { planLocked: true }).catch(() => {});
        }
        if (onUserUpdated) onUserUpdated(fresh);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setCheckingCloud(false);
      });
    return () => {
      active = false;
    };
  }, [isFreeLaunch, currentUser?.userId]);

  // Free Launch Mode -> ZERO paywalls, render tool immediately
  if (isFreeLaunch) {
    return <>{children}</>;
  }

  const lockStatus = currentUser
    ? evaluatePlanLockStatus(currentUser, { requirePaidPlan: true })
    : { isLocked: true, isExpired: true, isPaidTier: false, daysLeft: 0 };

  if (currentUser && !lockStatus.isLocked) {
    return <>{children}</>;
  }

  const hasPendingPayment = Boolean(currentUser?.paymentPending && currentUser?.pendingUtr);

  const handleRecheck = async () => {
    if (!currentUser?.userId) return;
    setCheckingCloud(true);
    try {
      const fresh = await getAuthoritativeSellerProfile(currentUser.userId);
      if (fresh && onUserUpdated) onUserUpdated(fresh);
    } finally {
      setCheckingCloud(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-4 py-14">
      <div className="saas-card p-7 sm:p-10 border-2 border-purple-200 text-center space-y-5 animate-fade-up">
        <div className="w-14 h-14 rounded-2xl bg-purple-100 text-purple-700 flex items-center justify-center mx-auto">
          {hasPendingPayment ? <Clock className="w-7 h-7 text-amber-600" /> : <Lock className="w-7 h-7" />}
        </div>

        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-purple-50 border border-purple-200 text-purple-700 text-[11px] font-extrabold uppercase tracking-wider">
          <ShieldCheck className="w-3.5 h-3.5" />
          Firebase Verified Subscription Required
        </div>

        <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900">
          {!currentUser
            ? `Sign In to Unlock ${featureTitle}`
            : hasPendingPayment
            ? `Payment Pending Verification (${currentUser.pendingPlanName})`
            : lockStatus.isExpired && lockStatus.isPaidTier
            ? 'Your 30-Day / 365-Day Plan Has Expired'
            : `Activate a Plan to Unlock ${featureTitle}`}
        </h1>

        <p className="text-xs sm:text-sm text-slate-600 leading-relaxed max-w-lg mx-auto">
          {!currentUser
            ? 'Paid subscription mode is active. Login or verify your account, then choose any 30-day or 365-day plan to unlock all seller tools, GSTR-1/3B JSON & colored Excel exports.'
            : hasPendingPayment
            ? `UTR ${currentUser.pendingUtr} is waiting for Admin approval. Access unlocks automatically the moment your UTR is approved in Firebase.`
            : 'Choose a 30-day or 365-day plan on the Pricing page. Accounts lock automatically on expiry with zero auto-debit.'}
        </p>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          {!currentUser ? (
            <>
              <button
                type="button"
                onClick={() => onOpenAuth && onOpenAuth('login')}
                className="px-6 py-3 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs sm:text-sm font-extrabold shadow-md transition"
              >
                Seller Login
              </button>
              <Link
                to="/pricing"
                className="px-6 py-3 rounded-xl border border-purple-200 bg-purple-50 hover:bg-purple-100 text-purple-800 text-xs sm:text-sm font-extrabold inline-flex items-center gap-1.5 transition"
              >
                View 30d &amp; 365d Plans <ArrowRight className="w-4 h-4" />
              </Link>
            </>
          ) : (
            <>
              <Link
                to="/pricing"
                className="px-6 py-3 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs sm:text-sm font-extrabold shadow-md inline-flex items-center gap-1.5 transition"
              >
                <Sparkles className="w-4 h-4" />
                {hasPendingPayment ? 'Check Plan Status' : 'Choose 30-Day / 365-Day Plan'}
              </Link>
              <button
                type="button"
                disabled={checkingCloud}
                onClick={handleRecheck}
                className="px-5 py-3 rounded-xl border border-slate-200 hover:bg-purple-50 text-slate-800 text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 transition"
              >
                <RefreshCw className={`w-4 h-4 ${checkingCloud ? 'animate-spin' : ''}`} />
                {checkingCloud ? 'Checking Firebase...' : 'Sync Lock Status'}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
