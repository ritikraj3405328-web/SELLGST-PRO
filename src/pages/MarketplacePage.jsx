import React from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  ShieldCheck,
  FileCheck2,
  Printer,
  BarChart3,
  AlertTriangle,
  Sparkles,
  RefreshCw,
} from 'lucide-react';
import { MARKETPLACES_LIST, MARKETPLACE_ANALYTICS } from '../data/mockAnalytics';
import { DEFAULT_SYSTEM_CONFIG } from '../firebase/config';

const MARKETPLACE_CHECKS = {
  amazon: [
    'Referral fee % category mismatch & FBA weight-handling slab overcharges',
    'Easy Ship shipping deductions vs actual volumetric slab audit',
    'Customer return refund vs SAFE-T claim eligibility tracking',
    'Amazon MTR B2B + B2CS state-wise split, 18% fee ITC & GSTR-1/3B JSON',
  ],
  flipkart: [
    'Commission, Fixed Fee & Collection Fee breakdown per order ID',
    'Reverse shipping fee recovery on courier-damaged / wrong returns (SPF)',
    'Flipkart B2C tax report state code & HSN 4/6/8-digit GSTR-1/3B mapping',
    'Net bank NEFT settlement matching against order-level payouts',
  ],
  meesho: [
    '0% commission verification & shipping/return charge audit',
    'RTO (courier return) vs Customer Return deduction separation',
    'Meesho TCS Sales & Sales Return Excel merger with negative state protection',
    '4x6 thermal label auto-cropping for Valmo, Shadowfax & Delhivery',
  ],
  myntra: [
    'PPMP / JIT fashion commission & logistics slab reconciliation',
    'High-return apparel SKU drain detector & size-exchange tracking',
    'Credit note & return settlement timing across 15-day payout cycles',
    'State-wise IGST / CGST / SGST liability summary for GSTR-1 & 3B',
  ],
  nykaa: [
    'Beauty & personal care margin payout & promotional deduction audit',
    'Batch inwarding discrepancies & expired/damaged return tracking',
    'SKU-level net profit after marketplace marketing & ad deductions',
    'Portal-ready GSTR-1 Table 7 B2CS, Table 12 HSN & GSTR-3B ITC export',
  ],
  snapdeal: [
    'Value-segment COD & prepaid order settlement matching',
    'Courier weight dispute alerts & return logistics cost per SKU',
    'Product COGS + packaging vs actual bank payout audit',
    'Monthly & QRMP quarterly GSTR-1 & GSTR-3B compliance scan',
  ],
  firstcry: [
    'SOR / JIT baby-care payout reconciliation & warehouse inwarding logs',
    'Credit note adjustments & return fee deductions per sub-order',
    'Net ROI & margin health ratios across active baby-care SKUs',
    'CA-ready colorful Excel working sheets & GSTR-1/3B JSON',
  ],
  blinkit: [
    'Quick-commerce dark-store inwarding & replenishment payout tracking',
    'Storage, fulfillment & promotional fee deduction transparency',
    'Fast-moving SKU profit velocity & low-return margin insights',
    'Automated GST invoice, Table 14 TCS & GSTR-3B ITC reconciliation',
  ],
};

export default function MarketplacePage({ onOpenAuth, systemConfig }) {
  const { marketplaceId } = useParams();
  const isFreeLaunch =
    (systemConfig?.isFreeLaunchMode ?? DEFAULT_SYSTEM_CONFIG.isFreeLaunchMode) !== false;
  const activeMp =
    MARKETPLACES_LIST.find((m) => m.id === marketplaceId) || MARKETPLACES_LIST[0];
  const analytics = MARKETPLACE_ANALYTICS[activeMp.id] || MARKETPLACE_ANALYTICS.all;
  const k = analytics.kpis;
  const checks = MARKETPLACE_CHECKS[activeMp.id] || MARKETPLACE_CHECKS.amazon;

  const formatINR = (val) =>
    `₹${Number(val || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;

  return (
    <div className="bg-white w-full">
      <div className="bg-slate-50 border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex items-center gap-2 overflow-x-auto no-scrollbar">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400 shrink-0 mr-1">
            Portals:
          </span>
          {MARKETPLACES_LIST.map((mp) => {
            const isCurrent = mp.id === activeMp.id;
            return (
              <Link
                key={mp.id}
                to={`/marketplace/${mp.id}`}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold shrink-0 transition inline-flex items-center gap-1.5 ${
                  isCurrent
                    ? 'bg-purple-600 text-white shadow-sm'
                    : 'bg-white border border-slate-200 text-slate-700 hover:border-purple-300 hover:text-purple-700'
                }`}
              >
                <span
                  className="w-2 h-2 rounded-full"
                  style={{ backgroundColor: isCurrent ? '#ffffff' : mp.badgeHex }}
                />
                {mp.name}
              </Link>
            );
          })}
        </div>
      </div>

      <section className="hero-purple-glow border-b border-purple-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-4 animate-fade-up">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-purple-100 text-purple-800 text-xs font-extrabold">
                <span
                  className="w-2.5 h-2.5 rounded-full"
                  style={{ backgroundColor: activeMp.badgeHex }}
                />
                {activeMp.name} Payment Reconciliation, GSTR-1 &amp; GSTR-3B
              </div>

              <h1 className="font-display text-3xl sm:text-5xl font-extrabold text-slate-900 leading-tight">
                Stop losing margin on{' '}
                <span className="text-purple-600">{activeMp.name} settlements</span>
              </h1>

              <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-2xl">
                {activeMp.summary} Reconcile every order ID, catch reverse shipping leaks, and generate portal-ready GSTR-1 &amp; GSTR-3B JSON in browser RAM.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() =>
                    onOpenAuth &&
                    onOpenAuth(
                      'signup',
                      isFreeLaunch
                        ? `Create your free seller account to reconcile ${activeMp.name} payouts.`
                        : `Create your 30-day seller account to reconcile ${activeMp.name} payouts.`
                    )
                  }
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-sm font-extrabold shadow-md shadow-purple-200 transition"
                >
                  Reconcile {activeMp.name} Free <ArrowRight className="w-4 h-4" />
                </button>

                <Link
                  to="/tools/gstr1-filing"
                  className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl bg-white border border-slate-200 hover:border-purple-300 text-slate-800 text-sm font-bold transition"
                >
                  <FileCheck2 className="w-4 h-4 text-purple-600" />
                  {activeMp.name} GSTR-1 &amp; 3B Studio
                </Link>
              </div>

              <div className="flex flex-wrap items-center gap-4 pt-2 text-xs font-semibold text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <RefreshCw className="w-3.5 h-3.5 text-purple-600" />
                  Typical Payout Cycle: <strong>{activeMp.settlementCycle}</strong>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                  100% Browser RAM Processing
                </span>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="saas-card p-6 border-purple-200 space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div>
                    <span className="text-[11px] font-bold uppercase text-purple-600">
                      {isFreeLaunch ? 'Sample Audit Overview' : 'Sample 30-Day Audit'}
                    </span>
                    <h2 className="text-base font-extrabold text-slate-900">
                      {analytics.label}
                    </h2>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-extrabold border border-emerald-200">
                    {k.netMarginPct}% Net Margin
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                    <div className="text-[11px] font-bold text-slate-500 uppercase">
                      Net Settlement
                    </div>
                    <div className="text-lg font-extrabold text-slate-900 mt-0.5">
                      {formatINR(k.netSettlement)}
                    </div>
                    <div className="text-[11px] text-slate-500">{k.totalOrders} orders</div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200">
                    <div className="text-[11px] font-bold text-emerald-700 uppercase">
                      True Net Profit
                    </div>
                    <div className="text-lg font-extrabold text-emerald-700 mt-0.5">
                      {formatINR(k.netProfit)}
                    </div>
                    <div className="text-[11px] text-emerald-700">
                      ₹{k.avgProfitPerOrder} / order
                    </div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200">
                    <div className="text-[11px] font-bold text-amber-700 uppercase">
                      Return Rate
                    </div>
                    <div className="text-lg font-extrabold text-amber-700 mt-0.5">
                      {k.returnRate}%
                    </div>
                    <div className="text-[11px] text-amber-700">RTO + Customer</div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-purple-50/80 border border-purple-200">
                    <div className="text-[11px] font-bold text-purple-700 uppercase">
                      Product COGS
                    </div>
                    <div className="text-lg font-extrabold text-purple-700 mt-0.5">
                      {formatINR(k.totalCogs)}
                    </div>
                    <div className="text-[11px] text-purple-700">AOV: ₹{k.avgOrderValue}</div>
                  </div>
                </div>

                <Link
                  to="/sample-report"
                  className="w-full py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 transition"
                >
                  <BarChart3 className="w-4 h-4" /> Inspect Full {activeMp.name} Report &amp; Excel
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-6 space-y-4">
            <span className="text-xs font-extrabold uppercase tracking-wider text-purple-600">
              AUTOMATED AUDIT CHECKLIST
            </span>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900">
              What we verify in every {activeMp.name} report
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Instead of manually matching thousands of rows in spreadsheets, SellGst-Pro runs automated checks across every settlement and tax column.
            </p>

            <div className="space-y-3 pt-2">
              {checks.map((item) => (
                <div
                  key={item}
                  className="saas-card p-4 flex items-start gap-3 border-purple-100"
                >
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                  <span className="text-xs sm:text-sm font-semibold text-slate-800">{item}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-6 space-y-4">
            <span className="text-xs font-extrabold uppercase tracking-wider text-purple-600">
              FREE COMPANION TOOLS
            </span>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900">
              Free {activeMp.name} Seller Studio Utilities
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <Link
                to={
                  activeMp.id === 'meesho'
                    ? '/tools/meesho-cropper'
                    : activeMp.id === 'flipkart' || activeMp.id === 'amazon' || activeMp.id === 'blinkit'
                    ? '/tools/flipkart-amazon-cropper'
                    : '/tools/thermal-qr-studio'
                }
                className="saas-card saas-card-hover p-5 border-purple-100"
              >
                <div className="w-10 h-10 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center mb-3">
                  <Printer className="w-5 h-5" />
                </div>
                <h3 className="text-sm font-extrabold text-slate-900">
                  {activeMp.name} 4x6 Thermal Cropper
                </h3>
                <p className="text-xs text-slate-600 mt-1">
                  Trim tear-off invoices &amp; attach Thank You + Review QR cards in 300 DPI.
                </p>
              </Link>

              <Link
                to="/tools/gstr1-filing"
                className="saas-card saas-card-hover p-5 border-purple-100"
              >
                <div className="w-10 h-10 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center mb-3">
                  <FileCheck2 className="w-5 h-5" />
                </div>
                <h3 className="text-sm font-extrabold text-slate-900">
                  GSTR-1 &amp; GSTR-3B JSON Builder
                </h3>
                <p className="text-xs text-slate-600 mt-1">
                  Auto-scan GST rules, compute 18% fee ITC &amp; protect negative B2CS states.
                </p>
              </Link>

              <Link
                to="/tools/finance-gst-suite"
                className="saas-card saas-card-hover p-5 border-purple-100"
              >
                <div className="w-10 h-10 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center mb-3">
                  <Sparkles className="w-5 h-5" />
                </div>
                <h3 className="text-sm font-extrabold text-slate-900">
                  {activeMp.name} Margin &amp; ROI Calc
                </h3>
                <p className="text-xs text-slate-600 mt-1">
                  Simulate commission %, shipping fee &amp; 18% GST on fees before listing.
                </p>
              </Link>

              <Link
                to="/tools/bulk-label-sorter"
                className="saas-card saas-card-hover p-5 border-purple-100"
              >
                <div className="w-10 h-10 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center mb-3">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <h3 className="text-sm font-extrabold text-slate-900">
                  Courier + SKU Bulk Sorter
                </h3>
                <p className="text-xs text-slate-600 mt-1">
                  Group multi-page PDFs or ZIPs by courier partner &amp; SKU for fast packing.
                </p>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
