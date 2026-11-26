import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import * as XLSX from 'xlsx';
import {
  LayoutDashboard,
  Upload,
  Lock,
  Unlock,
  Download,
  FileCheck2,
  Printer,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Sparkles,
  TrendingUp,
  BarChart3,
  Layers,
  Calculator,
  ArrowRight,
  RefreshCw,
} from 'lucide-react';
import {
  evaluatePlanLockStatus,
  upsertSellerProfile,
  dispatchColorfulEmail,
  fetchLivePricing,
  DEFAULT_PRICING_PLANS,
} from '../firebase/config';
import { buildPlanLockNoticeTemplate } from '../utils/emailTemplates';
import { MARKETPLACE_ANALYTICS } from '../data/mockAnalytics';
import { exportExecutiveExcelReport } from '../utils/excelExport';

export default function DashboardPage({ currentUser, onOpenAuth, onUserUpdated }) {
  const fileInputRef = useRef(null);
  const [activeSection, setActiveSection] = useState('overview'); // 'overview' | 'reconcile' | 'billing'
  const [marketplaceFilter, setMarketplaceFilter] = useState('Meesho');
  const [customAnalytics, setCustomAnalytics] = useState(null);
  const [uploadError, setUploadError] = useState('');
  const [uploadSuccess, setUploadSuccess] = useState('');
  const [exporting, setExporting] = useState(false);
  const [plans, setPlans] = useState(DEFAULT_PRICING_PLANS);
  const [renewingPlanId, setRenewingPlanId] = useState('');

  useEffect(() => {
    fetchLivePricing().then((live) => {
      if (Array.isArray(live) && live.length > 0) setPlans(live);
    });
  }, []);

  const lockStatus = currentUser ? evaluatePlanLockStatus(currentUser) : { isLocked: true, daysLeft: 0 };

  // Automatically dispatch 30-day lock notification email once when expiry triggers
  useEffect(() => {
    if (!currentUser || !lockStatus.isLocked || currentUser.lockEmailSent) return;

    const triggerLockNotice = async () => {
      const lockedAtStr = new Date(currentUser.planExpiryMs || Date.now()).toLocaleDateString(
        'en-IN',
        { day: '2-digit', month: 'short', year: 'numeric' }
      );
      await dispatchColorfulEmail({
        to: currentUser.email,
        subject: `🔒 Your SellGst-Pro 30-Day Plan Cycle Has Ended`,
        type: 'PLAN_LOCK_NOTICE',
        htmlBody: buildPlanLockNoticeTemplate({
          name: currentUser.name,
          email: currentUser.email,
          planName: currentUser.planName || 'Starter Free',
          lockedAtStr,
        }),
        meta: { userId: currentUser.userId },
      });

      const updated = await upsertSellerProfile(currentUser.userId, {
        planLocked: true,
        lockEmailSent: true,
      });
      if (onUserUpdated) onUserUpdated(updated);
    };

    triggerLockNotice();
  }, [currentUser, lockStatus.isLocked, onUserUpdated]);

  // If user is not logged in, render strict Auth Gate
  if (!currentUser) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center">
        <div className="saas-card p-8 sm:p-10 border-purple-200 space-y-5">
          <div className="w-14 h-14 rounded-2xl bg-purple-100 text-purple-700 flex items-center justify-center mx-auto">
            <Lock className="w-7 h-7" />
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900">
            Seller Workspace Login Required
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            Sign in or verify your mobile &amp; email with a 6-digit OTP to access your private reconciliation workspace, 30-day plan tracker, and colored Executive Excel exports.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => onOpenAuth('login')}
              className="px-6 py-3 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-sm font-extrabold shadow-md transition"
            >
              Seller Login
            </button>
            <button
              type="button"
              onClick={() => onOpenAuth('signup')}
              className="px-6 py-3 rounded-xl border border-purple-200 bg-purple-50 hover:bg-purple-100 text-purple-800 text-sm font-extrabold transition"
            >
              Create Free Account (OTP)
            </button>
          </div>
        </div>
      </div>
    );
  }

  const activeData = customAnalytics || MARKETPLACE_ANALYTICS.all;
  const k = activeData.kpis;

  const formatINR = (val) =>
    `₹${Number(val || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;

  // Parse seller's own uploaded CSV / Excel settlement file in Browser RAM
  const handleSettlementFileUpload = async (file) => {
    if (!file) return;
    setUploadError('');
    setUploadSuccess('');

    try {
      const buffer = await file.arrayBuffer();
      const wb = XLSX.read(buffer, { type: 'array' });
      const firstSheet = wb.Sheets[wb.SheetNames[0]];
      const rows = XLSX.utils.sheet_to_json(firstSheet, { defval: '' });

      if (!rows.length) {
        setUploadError('The uploaded file appears empty. Please check your settlement sheet.');
        return;
      }

      let totalOrders = 0;
      let grossSales = 0;
      let netSettlement = 0;
      let returnsCount = 0;
      const skuMap = {};

      rows.forEach((row, idx) => {
        const keys = Object.keys(row);
        const pick = (terms) => {
          const found = keys.find((key) => terms.some((t) => key.toLowerCase().includes(t)));
          return found ? row[found] : '';
        };

        const saleVal = Number(
          String(pick(['selling', 'gross', 'order amount', 'price', 'taxable']) || 0).replace(
            /[^0-9.-]/g,
            ''
          )
        );
        const settleVal = Number(
          String(pick(['settlement', 'payout', 'net amount', 'bank', 'total']) || saleVal * 0.76).replace(
            /[^0-9.-]/g,
            ''
          )
        );
        const statusStr = String(pick(['status', 'type', 'event']) || '').toUpperCase();
        const isReturn = statusStr.includes('RETURN') || statusStr.includes('RTO') || settleVal < 0;

        if (saleVal === 0 && settleVal === 0) return;

        totalOrders++;
        if (isReturn) returnsCount++;
        grossSales += Math.abs(saleVal || settleVal);
        netSettlement += settleVal;

        const skuCode = String(pick(['sku', 'product', 'item']) || `SKU-ITEM-${(idx % 6) + 1}`).trim();
        if (!skuMap[skuCode]) {
          skuMap[skuCode] = {
            sku: skuCode,
            title: `${marketplaceFilter} Catalog (${skuCode})`,
            marketplace: marketplaceFilter,
            unitsSold: 0,
            settlement: 0,
            cogs: 0,
            ads: 0,
            returnPct: 0,
            netProfit: 0,
            status: 'Healthy',
          };
        }
        skuMap[skuCode].unitsSold += 1;
        skuMap[skuCode].settlement += settleVal;
      });

      if (totalOrders === 0) {
        setUploadError('Could not detect numeric order/settlement columns. Try our 1-Click Simulation.');
        return;
      }

      const estimatedCogs = Math.round(grossSales * 0.42);
      const estimatedAds = Math.round(grossSales * 0.06);
      const grossProfit = Math.round(netSettlement - estimatedCogs);
      const netProfit = Math.round(grossProfit - estimatedAds);
      const returnRate = Number(((returnsCount / totalOrders) * 100).toFixed(1));

      const skuPerformance = Object.values(skuMap)
        .slice(0, 12)
        .map((s) => {
          const cogs = Math.round(Math.max(0, s.settlement) * 0.52);
          const ads = Math.round(Math.max(0, s.settlement) * 0.07);
          const profit = Math.round(s.settlement - cogs - ads);
          return {
            ...s,
            settlement: Math.round(s.settlement),
            cogs,
            ads,
            returnPct: returnRate,
            netProfit: profit,
            status: profit >= 0 ? 'Healthy' : 'Loss Alert',
          };
        });

      const computed = {
        ...MARKETPLACE_ANALYTICS.all,
        key: marketplaceFilter.toLowerCase(),
        label: `${marketplaceFilter} Uploaded Settlement Audit`,
        period: `File: ${file.name} • Processed in Browser RAM`,
        kpis: {
          ...MARKETPLACE_ANALYTICS.all.kpis,
          totalOrders,
          grossSales: Math.round(grossSales),
          netSettlement: Math.round(netSettlement),
          totalCogs: estimatedCogs,
          adSpend: estimatedAds,
          grossProfit,
          netProfit,
          returnRate,
          avgOrderValue: Number((grossSales / totalOrders).toFixed(2)),
          avgProfitPerOrder: Number((netProfit / totalOrders).toFixed(2)),
          grossMarginPct: Number(((grossProfit / Math.max(1, netSettlement)) * 100).toFixed(1)),
          netMarginPct: Number(((netProfit / Math.max(1, netSettlement)) * 100).toFixed(1)),
          activeMarketplacesCount: 1,
        },
        skuPerformance,
      };

      setCustomAnalytics(computed);
      setUploadSuccess(
        `Reconciled ${totalOrders.toLocaleString('en-IN')} orders from "${file.name}" locally in browser RAM!`
      );
      setActiveSection('overview');
    } catch (err) {
      setUploadError(err?.message || 'Failed to parse file. Please upload a valid .CSV or .XLSX.');
    }
  };

  const handleDownloadExcel = async () => {
    if (lockStatus.isLocked) {
      setActiveSection('billing');
      return;
    }
    setExporting(true);
    try {
      await exportExecutiveExcelReport(activeData, 'SellGst-Pro');
    } finally {
      setExporting(false);
    }
  };

  const handleUnlockOrRenewPlan = async (plan) => {
    setRenewingPlanId(plan.id);
    try {
      const now = Date.now();
      const durationDays = Number(plan.durationDays) || 30;
      const updated = await upsertSellerProfile(currentUser.userId, {
        planId: plan.id,
        planName: plan.name,
        planStartMs: now,
        planExpiryMs: now + durationDays * 24 * 60 * 60 * 1000,
        planLocked: false,
        lockEmailSent: false,
      });
      if (onUserUpdated) onUserUpdated(updated);
      setActiveSection('overview');
    } finally {
      setRenewingPlanId('');
    }
  };

  // Simulate an expired 30-day cycle so the user can test the Auto-Lock feature anytime
  const handleSimulateThirtyDayExpiry = async () => {
    const expiredMs = Date.now() - 60 * 1000;
    const updated = await upsertSellerProfile(currentUser.userId, {
      planExpiryMs: expiredMs,
      planLocked: true,
      lockEmailSent: false,
    });
    if (onUserUpdated) onUserUpdated(updated);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Top Seller Welcome & 30-Day Cycle Status Bar */}
      <div className="saas-card p-5 sm:p-6 border-purple-200 mb-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-extrabold uppercase tracking-wider text-purple-600">
              Seller Workspace
            </span>
            <span className="text-slate-300">•</span>
            <span className="text-xs font-semibold text-slate-500">
              ID: {currentUser.userId}
            </span>
          </div>
          <h1 className="font-display text-xl sm:text-2xl font-extrabold text-slate-900 mt-1">
            Welcome back, {currentUser.name || 'Super Seller'}
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            {currentUser.email} • {currentUser.phone}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {lockStatus.isLocked ? (
            <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-extrabold">
              <Lock className="w-4 h-4" />
              <span>Plan Locked (30-Day Cycle Ended)</span>
            </div>
          ) : (
            <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-extrabold">
              <Clock className="w-4 h-4 text-emerald-600" />
              <span>
                {currentUser.planName || 'Starter Free'} • {lockStatus.daysLeft} Days Left
              </span>
            </div>
          )}

          <button
            type="button"
            onClick={handleDownloadExcel}
            disabled={exporting}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-extrabold shadow-sm transition"
          >
            {lockStatus.isLocked ? (
              <>
                <Lock className="w-3.5 h-3.5 text-amber-300" /> Unlock Excel Export
              </>
            ) : (
              <>
                <Download className="w-3.5 h-3.5" />
                {exporting ? 'Building Excel...' : 'Export Colored Excel'}
              </>
            )}
          </button>
        </div>
      </div>

      {/* Automatic 30-Day Lock Alert Banner */}
      {lockStatus.isLocked && (
        <div className="mb-6 p-5 rounded-2xl bg-red-50 border-2 border-red-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4 animate-fade-up">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-red-100 text-red-700 flex items-center justify-center shrink-0">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-extrabold text-red-900">
                Your 30-Day Subscription Cycle Has Automatically Locked 🔒
              </h2>
              <p className="text-xs text-red-700 mt-1 leading-relaxed">
                A lock notification email has been sent to <strong>{currentUser.email}</strong>. Renew any 30-day plan below to unlock GSTR-1 JSON &amp; Executive Excel downloads immediately.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setActiveSection('billing')}
            className="px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-extrabold shrink-0 transition"
          >
            Unlock Now →
          </button>
        </div>
      )}

      {/* Workspace Navigation Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-3 mb-6">
        <button
          type="button"
          onClick={() => setActiveSection('overview')}
          className={`px-4 py-2 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 transition ${
            activeSection === 'overview'
              ? 'bg-purple-600 text-white'
              : 'bg-slate-100 text-slate-700 hover:bg-purple-50'
          }`}
        >
          <LayoutDashboard className="w-3.5 h-3.5" /> Profit &amp; Settlement Overview
        </button>

        <button
          type="button"
          onClick={() => setActiveSection('reconcile')}
          className={`px-4 py-2 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 transition ${
            activeSection === 'reconcile'
              ? 'bg-purple-600 text-white'
              : 'bg-slate-100 text-slate-700 hover:bg-purple-50'
          }`}
        >
          <Upload className="w-3.5 h-3.5" /> Upload Settlement CSV / XLSX
        </button>

        <button
          type="button"
          onClick={() => setActiveSection('billing')}
          className={`px-4 py-2 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 transition ${
            activeSection === 'billing'
              ? 'bg-purple-600 text-white'
              : 'bg-slate-100 text-slate-700 hover:bg-purple-50'
          }`}
        >
          {lockStatus.isLocked ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
          30-Day Plan &amp; Lock Controls
        </button>
      </div>

      {uploadSuccess && (
        <div className="mb-5 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{uploadSuccess}</span>
        </div>
      )}

      {/* SECTION 1: PROFIT & SETTLEMENT OVERVIEW */}
      {activeSection === 'overview' && (
        <div className="space-y-6 animate-fade-up">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="saas-card p-4">
              <div className="text-[11px] font-bold uppercase text-slate-500">Total Orders</div>
              <div className="text-2xl font-extrabold text-slate-900 mt-1">
                {k.totalOrders.toLocaleString('en-IN')}
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">{activeData.label}</div>
            </div>

            <div className="saas-card p-4">
              <div className="text-[11px] font-bold uppercase text-slate-500">Net Settlement</div>
              <div className="text-2xl font-extrabold text-slate-900 mt-1">
                {formatINR(k.netSettlement)}
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">Bank payout total</div>
            </div>

            <div className="saas-card p-4 border-emerald-200 bg-emerald-50/40">
              <div className="text-[11px] font-bold uppercase text-emerald-700">True Net Profit</div>
              <div className="text-2xl font-extrabold text-emerald-700 mt-1">
                {formatINR(k.netProfit)}
              </div>
              <div className="text-[11px] font-bold text-emerald-700 mt-0.5">
                {k.netMarginPct}% net margin
              </div>
            </div>

            <div className="saas-card p-4 border-amber-200 bg-amber-50/40">
              <div className="text-[11px] font-bold uppercase text-amber-700">Return Rate</div>
              <div className="text-2xl font-extrabold text-amber-700 mt-1">
                {k.returnRate}%
              </div>
              <div className="text-[11px] text-amber-700 mt-0.5">RTO + Customer returns</div>
            </div>
          </div>

          {/* Quick Studio Launchers */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Link
              to="/tools/gstr1-filing"
              className="saas-card saas-card-hover p-4 border-purple-200 flex items-center gap-3"
            >
              <div className="w-10 h-10 rounded-xl bg-purple-600 text-white flex items-center justify-center shrink-0">
                <FileCheck2 className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs font-extrabold text-slate-900">4-Step GSTR-1 Studio</div>
                <div className="text-[11px] text-slate-500">Generate Portal JSON</div>
              </div>
            </Link>

            <Link
              to="/tools/thermal-qr-studio"
              className="saas-card saas-card-hover p-4 border-purple-200 flex items-center gap-3"
            >
              <div className="w-10 h-10 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center shrink-0">
                <Printer className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs font-extrabold text-slate-900">4x6 Thermal + QR</div>
                <div className="text-[11px] text-slate-500">300 DPI Label Studio</div>
              </div>
            </Link>

            <Link
              to="/tools/bulk-label-sorter"
              className="saas-card saas-card-hover p-4 border-purple-200 flex items-center gap-3"
            >
              <div className="w-10 h-10 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center shrink-0">
                <Layers className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs font-extrabold text-slate-900">Bulk Label Sorter</div>
                <div className="text-[11px] text-slate-500">4/6/9 per A4 + Courier</div>
              </div>
            </Link>

            <Link
              to="/tools/finance-gst-suite"
              className="saas-card saas-card-hover p-4 border-purple-200 flex items-center gap-3"
            >
              <div className="w-10 h-10 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center shrink-0">
                <Calculator className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs font-extrabold text-slate-900">Profit &amp; GST Suite</div>
                <div className="text-[11px] text-slate-500">Margin, GSTIN &amp; HSN</div>
              </div>
            </Link>
          </div>

          {/* SKU Profitability Table */}
          <div className="saas-card p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-purple-600" />
                SKU Profit &amp; Loss Breakdown
              </h2>
              <button
                type="button"
                onClick={() => setActiveSection('reconcile')}
                className="text-xs font-bold text-purple-700 hover:underline inline-flex items-center gap-1"
              >
                Upload Your CSV/XLSX <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 text-[11px] uppercase">
                    <th className="py-2.5">SKU / Catalog</th>
                    <th className="py-2.5 text-right">Units</th>
                    <th className="py-2.5 text-right">Settlement</th>
                    <th className="py-2.5 text-right">COGS + Ads</th>
                    <th className="py-2.5 text-right">Net Profit</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {activeData.skuPerformance.map((row) => (
                    <tr key={row.sku}>
                      <td className="py-2.5">
                        <div className="font-bold text-slate-900">{row.title}</div>
                        <div className="text-[11px] text-slate-500">{row.sku}</div>
                      </td>
                      <td className="py-2.5 text-right font-semibold">{row.unitsSold}</td>
                      <td className="py-2.5 text-right font-semibold">
                        {formatINR(row.settlement)}
                      </td>
                      <td className="py-2.5 text-right text-slate-600">
                        {formatINR(row.cogs + row.ads)}
                      </td>
                      <td
                        className={`py-2.5 text-right font-extrabold ${
                          row.netProfit >= 0 ? 'text-emerald-600' : 'text-red-600'
                        }`}
                      >
                        {row.netProfit >= 0 ? '+' : ''}
                        {formatINR(row.netProfit)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* SECTION 2: UPLOAD SETTLEMENT CSV / XLSX */}
      {activeSection === 'reconcile' && (
        <div className="studio-workspace p-6 max-w-3xl mx-auto animate-fade-up">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-purple-600">
                100% BROWSER RAM RECONCILIATION
              </span>
              <h2 className="font-display text-xl font-extrabold text-slate-900">
                Upload Marketplace Settlement Sheet (.CSV / .XLSX)
              </h2>
            </div>

            <select
              value={marketplaceFilter}
              onChange={(e) => setMarketplaceFilter(e.target.value)}
              className="px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-800 bg-white outline-none focus:border-purple-500"
            >
              <option value="Meesho">Meesho Settlement</option>
              <option value="Amazon">Amazon.in MTR / Payment</option>
              <option value="Flipkart">Flipkart Settlement</option>
              <option value="Myntra">Myntra Settlement</option>
            </select>
          </div>

          {uploadError && (
            <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{uploadError}</span>
            </div>
          )}

          <div
            onClick={() => fileInputRef.current?.click()}
            className="upload-dropzone rounded-2xl p-8 text-center cursor-pointer"
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,.xlsx,.xls"
              className="hidden"
              onChange={(e) => handleSettlementFileUpload(e.target.files?.[0])}
            />
            <Upload className="w-10 h-10 text-purple-600 mx-auto mb-3" />
            <p className="text-sm font-extrabold text-slate-900">
              Tap to Select {marketplaceFilter} Settlement File (.CSV or .XLSX)
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Automatically calculates Net Settlement, COGS, Return Rate &amp; SKU Profitability in RAM.
            </p>
          </div>
        </div>
      )}

      {/* SECTION 3: 30-DAY PLAN & LOCK CONTROLS */}
      {activeSection === 'billing' && (
        <div className="space-y-6 animate-fade-up">
          <div className="saas-card p-5 border-purple-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-sm font-extrabold text-slate-900">
                30-Day Automatic Lock Policy Status
              </h3>
              <p className="text-xs text-slate-600 mt-1">
                Active Plan: <strong>{currentUser.planName || 'Starter Free'}</strong> • Status:{' '}
                <strong className={lockStatus.isLocked ? 'text-red-600' : 'text-emerald-700'}>
                  {lockStatus.isLocked ? 'LOCKED (🔒)' : `ACTIVE (${lockStatus.daysLeft} days left)`}
                </strong>
              </p>
            </div>

            {!lockStatus.isLocked && (
              <button
                type="button"
                onClick={handleSimulateThirtyDayExpiry}
                className="px-3.5 py-2 rounded-xl border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 text-xs font-bold inline-flex items-center gap-1.5 transition"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Test 30-Day Auto-Lock Trigger
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {plans.map((plan) => (
              <div
                key={plan.id}
                className={`rounded-2xl p-5 flex flex-col justify-between ${
                  plan.popular
                    ? 'bg-white border-2 border-purple-600 shadow-saas-lg'
                    : 'bg-white border border-slate-200 shadow-saas'
                }`}
              >
                <div>
                  <div className="text-[11px] font-extrabold uppercase text-purple-600">
                    {plan.badge}
                  </div>
                  <h4 className="font-display text-lg font-extrabold text-slate-900 mt-1">
                    {plan.name}
                  </h4>
                  <div className="mt-2 flex items-baseline gap-1">
                    <span className="font-display text-3xl font-extrabold text-slate-900">
                      ₹{plan.price}
                    </span>
                    <span className="text-xs text-slate-500">/ {plan.durationDays || 30} days</span>
                  </div>
                  <p className="text-xs text-slate-600 mt-2">{plan.description}</p>
                </div>

                <button
                  type="button"
                  disabled={renewingPlanId === plan.id}
                  onClick={() => handleUnlockOrRenewPlan(plan)}
                  className="mt-5 w-full py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-extrabold transition"
                >
                  {renewingPlanId === plan.id
                    ? 'Unlocking...'
                    : lockStatus.isLocked
                    ? `Unlock with ${plan.name}`
                    : `Activate ${plan.name} (30d)`}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
