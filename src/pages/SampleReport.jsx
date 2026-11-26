import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Download,
  Lock,
  CheckCircle2,
  AlertTriangle,
  TrendingUp,
  BarChart3,
  FileSpreadsheet,
  Sparkles,
  ArrowRight,
} from 'lucide-react';
import { MARKETPLACES_LIST, MARKETPLACE_ANALYTICS } from '../data/mockAnalytics';
import { exportExecutiveExcelReport } from '../utils/excelExport';
import { evaluatePlanLockStatus } from '../firebase/config';

export default function SampleReport({ currentUser, onOpenAuth }) {
  const [selectedKey, setSelectedKey] = useState('all');
  const [activeTab, setActiveTab] = useState('overview'); // 'overview' | 'action_plan' | 'state_sku'
  const [exporting, setExporting] = useState(false);
  const [exportNotice, setExportNotice] = useState('');

  const data = MARKETPLACE_ANALYTICS[selectedKey] || MARKETPLACE_ANALYTICS.all;
  const k = data.kpis;
  const lockStatus = currentUser ? evaluatePlanLockStatus(currentUser) : { isLocked: true };

  const formatINR = (val) =>
    `₹${Number(val || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;

  const handleExcelDownload = async () => {
    setExportNotice('');
    if (!currentUser) {
      onOpenAuth(
        'signup',
        'Verify your email via 6-digit OTP to download the 2-Tab Colored Executive Excel Report.'
      );
      return;
    }

    if (lockStatus.isLocked) {
      setExportNotice(
        'Your 30-day cycle has ended and exports are locked (🔒). Renew your plan in Dashboard to unlock Excel exports.'
      );
      return;
    }

    setExporting(true);
    try {
      await exportExecutiveExcelReport(data, 'SellGst-Pro');
      setExportNotice(
        `Downloaded colored 2-Tab Executive Excel ("Overview" + "Action Plan") for ${data.label}.`
      );
    } finally {
      setExporting(false);
    }
  };

  const maxWeeklyRev = Math.max(...data.monthlyTrend.map((m) => m.revenue), 1);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
      {/* Top Header & Excel Export CTA */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-purple-100 text-purple-700 text-[11px] font-extrabold uppercase tracking-wider mb-2">
            <Sparkles className="w-3.5 h-3.5" /> Interactive Seller Reconciliation Report
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900">
            {data.label}
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 mt-1">
            {data.period} • Switch marketplace tabs below or export the 2-tab colored Executive Excel workbook.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={exporting}
            onClick={handleExcelDownload}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs sm:text-sm font-extrabold shadow-md shadow-purple-200 transition disabled:opacity-60"
          >
            {!currentUser || lockStatus.isLocked ? (
              <Lock className="w-4 h-4 text-amber-300" />
            ) : (
              <Download className="w-4 h-4" />
            )}
            {exporting ? 'Generating Colored Excel...' : 'Download Executive Excel (.XLSX)'}
          </button>

          <Link
            to="/tools/gstr1-filing"
            className="inline-flex items-center gap-1.5 px-4 py-3 rounded-xl border border-purple-200 bg-purple-50 hover:bg-purple-100 text-purple-800 text-xs sm:text-sm font-bold transition"
          >
            GSTR-1 Filing <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>

      {exportNotice && (
        <div className="mt-4 p-3.5 rounded-xl bg-purple-50 border border-purple-200 text-xs font-semibold text-purple-900 flex items-center justify-between gap-3">
          <span>{exportNotice}</span>
          {currentUser && lockStatus.isLocked && (
            <Link to="/dashboard" className="underline font-extrabold text-purple-700 shrink-0">
              Unlock in Dashboard →
            </Link>
          )}
        </div>
      )}

      {/* Marketplace Switcher Pills */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-5">
        <button
          type="button"
          onClick={() => setSelectedKey('all')}
          className={`px-4 py-2 rounded-xl text-xs font-extrabold shrink-0 transition ${
            selectedKey === 'all'
              ? 'bg-purple-600 text-white shadow-sm'
              : 'bg-slate-100 text-slate-700 hover:bg-purple-50'
          }`}
        >
          All Marketplaces (8)
        </button>
        {MARKETPLACES_LIST.map((mp) => (
          <button
            key={mp.id}
            type="button"
            onClick={() => setSelectedKey(mp.id)}
            className={`px-4 py-2 rounded-xl text-xs font-extrabold shrink-0 transition ${
              selectedKey === mp.id
                ? 'bg-purple-600 text-white shadow-sm'
                : 'bg-slate-100 text-slate-700 hover:bg-purple-50'
            }`}
          >
            {mp.name}
          </button>
        ))}
      </div>

      {/* 8 Executive KPI Cards (Mirrors Tab 1 of Executive Excel) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5 mb-7">
        <div className="saas-card p-4">
          <div className="text-[11px] font-bold uppercase text-slate-500">Total Orders</div>
          <div className="text-xl sm:text-2xl font-extrabold text-slate-900 mt-1">
            {k.totalOrders.toLocaleString('en-IN')}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">Processed orders</div>
        </div>

        <div className="saas-card p-4">
          <div className="text-[11px] font-bold uppercase text-slate-500">Net Settlement</div>
          <div className="text-xl sm:text-2xl font-extrabold text-slate-900 mt-1">
            {formatINR(k.netSettlement)}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            Gross: {formatINR(k.grossSales)}
          </div>
        </div>

        <div className="saas-card p-4 border-emerald-200 bg-emerald-50/40">
          <div className="text-[11px] font-bold uppercase text-emerald-700">True Net Profit</div>
          <div className="text-xl sm:text-2xl font-extrabold text-emerald-700 mt-1">
            {formatINR(k.netProfit)}
          </div>
          <div className="text-[11px] font-semibold text-emerald-700 mt-0.5">
            {k.netMarginPct}% net margin
          </div>
        </div>

        <div className="saas-card p-4 border-amber-200 bg-amber-50/40">
          <div className="text-[11px] font-bold uppercase text-amber-700">Return Rate</div>
          <div className="text-xl sm:text-2xl font-extrabold text-amber-700 mt-1">
            {k.returnRate}%
          </div>
          <div className="text-[11px] text-amber-700 mt-0.5">RTO + Customer returns</div>
        </div>

        <div className="saas-card p-4">
          <div className="text-[11px] font-bold uppercase text-slate-500">Total COGS</div>
          <div className="text-xl font-extrabold text-slate-900 mt-1">{formatINR(k.totalCogs)}</div>
          <div className="text-[11px] text-slate-500 mt-0.5">{k.cogsPct}% of settlement</div>
        </div>

        <div className="saas-card p-4">
          <div className="text-[11px] font-bold uppercase text-slate-500">Ad Spend</div>
          <div className="text-xl font-extrabold text-amber-700 mt-1">{formatINR(k.adSpend)}</div>
          <div className="text-[11px] text-slate-500 mt-0.5">{k.adSpendPct}% of settlement</div>
        </div>

        <div className="saas-card p-4">
          <div className="text-[11px] font-bold uppercase text-slate-500">Gross Profit</div>
          <div className="text-xl font-extrabold text-emerald-700 mt-1">
            {formatINR(k.grossProfit)}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">Settlement minus COGS</div>
        </div>

        <div className="saas-card p-4 border-purple-200 bg-purple-50/50">
          <div className="text-[11px] font-bold uppercase text-purple-700">Avg Profit / Order</div>
          <div className="text-xl font-extrabold text-purple-700 mt-1">
            ₹{k.avgProfitPerOrder}
          </div>
          <div className="text-[11px] text-purple-700 mt-0.5">AOV: ₹{k.avgOrderValue}</div>
        </div>
      </div>

      {/* Sub-Navigation Tabs matching Executive Workbook */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-3 mb-6">
        <button
          type="button"
          onClick={() => setActiveTab('overview')}
          className={`px-4 py-2 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 transition ${
            activeTab === 'overview'
              ? 'bg-purple-600 text-white'
              : 'bg-slate-100 text-slate-700 hover:bg-purple-50'
          }`}
        >
          <BarChart3 className="w-3.5 h-3.5" /> Executive Overview &amp; Health Ratios
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('action_plan')}
          className={`px-4 py-2 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 transition ${
            activeTab === 'action_plan'
              ? 'bg-purple-600 text-white'
              : 'bg-slate-100 text-slate-700 hover:bg-purple-50'
          }`}
        >
          <AlertTriangle className="w-3.5 h-3.5" /> Priority Action Plan ({data.actionItems.length})
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('state_sku')}
          className={`px-4 py-2 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 transition ${
            activeTab === 'state_sku'
              ? 'bg-purple-600 text-white'
              : 'bg-slate-100 text-slate-700 hover:bg-purple-50'
          }`}
        >
          <FileSpreadsheet className="w-3.5 h-3.5" /> State-Wise &amp; SKU Profitability
        </button>
      </div>

      {/* TAB 1: EXECUTIVE OVERVIEW & CHARTS */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 animate-fade-up">
          {/* Left 7 Cols: Visual Trend Chart & Fee Deductions */}
          <div className="lg:col-span-7 space-y-6">
            <div className="saas-card p-5">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-sm font-extrabold text-slate-900">
                    Weekly Settlement vs Net Profit Trend
                  </h3>
                  <p className="text-xs text-slate-500">Visual cashflow comparison across cycle</p>
                </div>
                <TrendingUp className="w-4 h-4 text-purple-600" />
              </div>

              <div className="grid grid-cols-5 gap-3 items-end h-44 pt-4 px-2 bg-slate-50/70 rounded-xl border border-slate-100">
                {data.monthlyTrend.map((bar) => {
                  const setPct = Math.round((bar.settlement / maxWeeklyRev) * 100);
                  const profPct = Math.max(12, Math.round((bar.profit / maxWeeklyRev) * 100));
                  return (
                    <div key={bar.label} className="flex flex-col items-center h-full justify-end pb-2">
                      <div className="w-full flex items-end justify-center gap-1.5 h-32">
                        <div
                          title={`Settlement: ${formatINR(bar.settlement)}`}
                          style={{ height: `${setPct}%` }}
                          className="w-4 sm:w-5 rounded-t-md bg-purple-500 transition-all"
                        />
                        <div
                          title={`Net Profit: ${formatINR(bar.profit)}`}
                          style={{ height: `${profPct}%` }}
                          className="w-4 sm:w-5 rounded-t-md bg-emerald-500 transition-all"
                        />
                      </div>
                      <span className="text-[11px] font-bold text-slate-600 mt-2">{bar.label}</span>
                    </div>
                  );
                })}
              </div>

              <div className="flex items-center gap-5 mt-3 text-xs text-slate-600">
                <span className="inline-flex items-center gap-1.5 font-semibold">
                  <span className="w-3 h-3 rounded bg-purple-500" /> Net Settlement
                </span>
                <span className="inline-flex items-center gap-1.5 font-semibold">
                  <span className="w-3 h-3 rounded bg-emerald-500" /> Net Profit
                </span>
              </div>
            </div>

            {/* Fee Leakage Breakdown */}
            <div className="saas-card p-5">
              <h3 className="text-sm font-extrabold text-slate-900 mb-3">
                Marketplace Fee &amp; Tax Deductions Breakdown
              </h3>
              <div className="space-y-3">
                {data.feeBreakdown.map((fee) => (
                  <div key={fee.label}>
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="font-semibold text-slate-700">{fee.label}</span>
                      <span className="font-extrabold text-slate-900">
                        {formatINR(fee.amount)} ({fee.pct}%)
                      </span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        style={{ width: `${Math.min(100, fee.pct * 5)}%` }}
                        className="h-full bg-purple-600 rounded-full"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right 5 Cols: Business Health Analyst Ratios */}
          <div className="lg:col-span-5">
            <div className="saas-card p-5 border-purple-200">
              <div className="bg-purple-600 text-white px-4 py-2.5 rounded-xl mb-4">
                <div className="text-[10px] font-bold uppercase tracking-wider text-purple-200">
                  Executive Analyst Panel
                </div>
                <h3 className="text-sm font-extrabold">
                  Business Health — Key Ratios
                </h3>
              </div>

              <div className="divide-y divide-slate-100 text-xs">
                {[
                  ['Average Order Value (AOV)', `₹${k.avgOrderValue}`, 'text-slate-900'],
                  ['Net profit per order', `₹${k.avgProfitPerOrder}`, 'text-emerald-700'],
                  ['Gross margin (settlement - COGS)', `${k.grossMarginPct}%`, 'text-emerald-700'],
                  ['Net margin', `${k.netMarginPct}%`, 'text-emerald-700'],
                  ['COGS as % of settlement', `${k.cogsPct}%`, 'text-slate-800'],
                  ['Ad spend as % of settlement', `${k.adSpendPct}%`, 'text-amber-700'],
                  ['Overall return rate', `${k.returnRate}%`, 'text-amber-700'],
                  [
                    'Loss-making SKU drain',
                    `- ${formatINR(k.lossMakingSkuDrain)}`,
                    'text-red-600',
                  ],
                  ['Top-10 SKUs share of profit', `${k.top10SkuSharePct}%`, 'text-purple-700'],
                  [
                    'Profitable vs Loss SKUs',
                    `${k.profitableSkusCount} Profitable / ${k.lossMakingSkusCount} Loss`,
                    'text-emerald-700',
                  ],
                ].map(([label, val, color]) => (
                  <div key={label} className="py-2.5 flex items-center justify-between gap-2">
                    <span className="text-slate-600 font-medium">{label}</span>
                    <span className={`font-extrabold ${color}`}>{val}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: PRIORITY ACTION PLAN */}
      {activeTab === 'action_plan' && (
        <div className="space-y-3.5 animate-fade-up">
          {data.actionItems.map((item) => (
            <div
              key={item.skuOrArea}
              className="saas-card p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                      item.priority === 'HIGH'
                        ? 'bg-red-100 text-red-700'
                        : item.priority === 'MEDIUM'
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-emerald-100 text-emerald-700'
                    }`}
                  >
                    {item.priority} PRIORITY
                  </span>
                  <span className="text-sm font-extrabold text-slate-900">{item.skuOrArea}</span>
                </div>
                <p className="text-xs text-slate-600">{item.issue}</p>
              </div>

              <div className="md:max-w-md p-3 rounded-xl bg-emerald-50/80 border border-emerald-200 text-xs font-bold text-emerald-800 flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>{item.recommendedAction}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB 3: STATE-WISE & SKU PROFITABILITY */}
      {activeTab === 'state_sku' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 animate-fade-up">
          <div className="lg:col-span-5 saas-card p-5">
            <h3 className="text-sm font-extrabold text-slate-900 mb-3">
              State-Wise Sales &amp; Returns
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 text-[11px] uppercase">
                    <th className="py-2">State</th>
                    <th className="py-2 text-right">Orders</th>
                    <th className="py-2 text-right">Returns</th>
                    <th className="py-2 text-right">Net Profit</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.stateWise.map((st) => (
                    <tr key={st.state}>
                      <td className="py-2.5 font-bold text-slate-800">{st.state}</td>
                      <td className="py-2.5 text-right">{st.orders}</td>
                      <td className="py-2.5 text-right text-amber-700 font-semibold">
                        {st.returnsPct}%
                      </td>
                      <td className="py-2.5 text-right font-extrabold text-emerald-600">
                        {formatINR(st.netProfit)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="lg:col-span-7 saas-card p-5">
            <h3 className="text-sm font-extrabold text-slate-900 mb-3">
              SKU-Level Profitability Audit
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 text-[11px] uppercase">
                    <th className="py-2">SKU</th>
                    <th className="py-2 text-right">Settlement</th>
                    <th className="py-2 text-right">COGS + Ads</th>
                    <th className="py-2 text-right">Net Profit</th>
                    <th className="py-2 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.skuPerformance.map((sku) => (
                    <tr key={sku.sku}>
                      <td className="py-2.5">
                        <div className="font-bold text-slate-900">{sku.title}</div>
                        <div className="text-[11px] text-slate-500">{sku.sku}</div>
                      </td>
                      <td className="py-2.5 text-right font-semibold">
                        {formatINR(sku.settlement)}
                      </td>
                      <td className="py-2.5 text-right text-slate-600">
                        {formatINR(sku.cogs + sku.ads)}
                      </td>
                      <td
                        className={`py-2.5 text-right font-extrabold ${
                          sku.netProfit >= 0 ? 'text-emerald-600' : 'text-red-600'
                        }`}
                      >
                        {sku.netProfit >= 0 ? '+' : ''}
                        {formatINR(sku.netProfit)}
                      </td>
                      <td className="py-2.5 text-right">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                            sku.netProfit >= 0
                              ? 'bg-emerald-100 text-emerald-700'
                              : 'bg-red-100 text-red-700'
                          }`}
                        >
                          {sku.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
