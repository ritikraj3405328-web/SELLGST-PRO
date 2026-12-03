import React, { useEffect, useState } from 'react';
import { ShieldCheck, CheckCircle2, X, Lock } from 'lucide-react';
import {
  getDpdpConsentStatus,
  saveDpdpConsent,
  trackVisitorWithConsent,
} from '../utils/dpdpTracker';

export default function DpdpConsentBanner({ onConsentUpdated }) {
  const [visible, setVisible] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const status = getDpdpConsentStatus();
    let timer;
    if (!status.decided) {
      timer = setTimeout(() => setVisible(true), 600);
    } else if (status.accepted) {
      trackVisitorWithConsent(false);
    }
    const handleOpen = () => setVisible(true);
    window.addEventListener('sellgst-open-dpdp', handleOpen);
    return () => {
      if (timer) clearTimeout(timer);
      window.removeEventListener('sellgst-open-dpdp', handleOpen);
    };
  }, []);

  const handleDecision = async (accepted) => {
    setSaving(true);
    try {
      const record = await saveDpdpConsent(accepted);
      setVisible(false);
      if (onConsentUpdated) onConsentUpdated(record);
    } finally {
      setSaving(false);
    }
  };

  if (!visible) return null;

  return (
    <div className="fixed bottom-16 sm:bottom-4 left-3 right-3 md:left-6 md:right-auto md:max-w-lg z-40 animate-fade-up">
      <div className="bg-white/95 backdrop-blur-md border-2 border-purple-200 rounded-2xl shadow-saas-lg p-4 sm:p-5">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center shrink-0 mt-0.5">
            <ShieldCheck className="w-5 h-5" />
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-purple-700 bg-purple-50 px-2.5 py-0.5 rounded-full border border-purple-200">
                <Lock className="w-3 h-3" /> India DPDP Act 2023 Compliant
              </span>
              <button
                type="button"
                onClick={() => handleDecision(false)}
                aria-label="Decline optional analytics"
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <h2 className="text-sm font-bold text-slate-900 mt-2">
              Your Privacy &amp; Browser-RAM Security Control
            </h2>
            <p className="text-xs text-slate-600 leading-relaxed mt-1">
              All label croppers, PDFs &amp; GSTR-1/3B scans run 100% inside your device RAM. With your consent, we log anonymous referral source (Facebook, WhatsApp, Instagram, Search) and bot/VPN security checks to protect SellGst-Pro.
            </p>

            <div className="flex flex-wrap items-center gap-2.5 mt-3.5">
              <button
                type="button"
                disabled={saving}
                onClick={() => handleDecision(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold shadow-sm transition disabled:opacity-60"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                {saving ? 'Saving...' : 'Accept & Continue'}
              </button>

              <button
                type="button"
                disabled={saving}
                onClick={() => handleDecision(false)}
                className="px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold transition"
              >
                Essential Only
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
