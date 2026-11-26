import React, { useMemo, useState } from 'react';
import { jsPDF } from 'jspdf';
import {
  Calculator,
  Percent,
  FileSpreadsheet,
  ShieldCheck,
  Search,
  Download,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import {
  INDIAN_STATE_CODES,
  COMMON_ECOM_HSN_CODES,
  MARKETPLACE_FEE_PRESETS,
  validateGstinFormat,
} from '../data/hsnGstData';

const SUITE_TABS = [
  { id: 'margin', label: 'Profit Margin Calculator', icon: Calculator },
  { id: 'gst_tcs', label: 'GST & TCS Calculator', icon: Percent },
  { id: 'invoice_pdf', label: 'GST Invoice PDF Generator', icon: FileSpreadsheet },
  { id: 'gstin_check', label: 'GSTIN Validator', icon: ShieldCheck },
  { id: 'hsn_finder', label: 'HSN Code Finder', icon: Search },
];

export default function FinanceGstSuite() {
  const [activeTab, setActiveTab] = useState('margin');

  // --- TAB 1: Profit Margin & Selling Price Calculator State ---
  const [sellingPrice, setSellingPrice] = useState(799);
  const [cogs, setCogs] = useState(280);
  const [commissionPct, setCommissionPct] = useState(12);
  const [shippingFixedFee, setShippingFixedFee] = useState(72);
  const [packagingAds, setPackagingAds] = useState(35);
  const [gstSlab, setGstSlab] = useState(18);

  // --- TAB 2: GST & TCS Calculator State ---
  const [gstAmountInput, setGstAmountInput] = useState(1000);
  const [gstMode, setGstMode] = useState('exclusive'); // 'exclusive' | 'inclusive'
  const [gstRateTab2, setGstRateTab2] = useState(18);
  const [supplyType, setSupplyType] = useState('inter'); // 'inter' | 'intra'

  // --- TAB 3: GST Tax Invoice PDF Generator State (Dummy Placeholder Data Only) ---
  const [invSellerName, setInvSellerName] = useState('Agni Volt Electronics Pvt Ltd');
  const [invSellerGstin, setInvSellerGstin] = useState('27AABCU9603R1ZM');
  const [invSellerState, setInvSellerState] = useState('27');
  const [invNumber, setInvNumber] = useState('INV-2026-1042');
  const [invDate, setInvDate] = useState(new Date().toISOString().slice(0, 10));
  const [invBuyerName, setInvBuyerName] = useState('Rohan Sharma (Sample Customer)');
  const [invBuyerState, setInvBuyerState] = useState('09');
  const [invItemDesc, setInvItemDesc] = useState('Automatic Water Level Controller Pro');
  const [invHsn, setInvHsn] = useState('85371000');
  const [invQty, setInvQty] = useState(1);
  const [invUnitPrice, setInvUnitPrice] = useState(799);
  const [invGstRate, setInvGstRate] = useState(18);
  const [invDownloadedToast, setInvDownloadedToast] = useState(false);

  // --- TAB 4: GSTIN Validator State ---
  const [gstinInput, setGstinInput] = useState('27AABCU9603R1ZM');

  // --- TAB 5: HSN Finder State ---
  const [hsnQuery, setHsnQuery] = useState('');
  const [hsnCategory, setHsnCategory] = useState('All');

  // Computed Profit Margin Waterfall (Tab 1)
  const marginStats = useMemo(() => {
    const sp = Math.max(0, Number(sellingPrice) || 0);
    const cost = Math.max(0, Number(cogs) || 0);
    const commRate = Math.max(0, Number(commissionPct) || 0);
    const shipFixed = Math.max(0, Number(shippingFixedFee) || 0);
    const pkgAds = Math.max(0, Number(packagingAds) || 0);
    const rate = Math.max(0, Number(gstSlab) || 0);

    const commissionAmt = (sp * commRate) / 100;
    const feeGst = (commissionAmt + shipFixed) * 0.18;
    const shippingPlusFeeGst = shipFixed + feeGst;
    const estimatedBankSettlement = sp - commissionAmt - shippingPlusFeeGst;

    // Product GST included in customer selling price minus Input Tax Credit on marketplace fees
    const taxableProductValue = sp / (1 + rate / 100);
    const outputProductGst = sp - taxableProductValue;
    const netOutputGstLiability = Math.max(0, outputProductGst - feeGst);

    const totalCostAndAds = cost + pkgAds;
    const trueNetProfit = estimatedBankSettlement - netOutputGstLiability - totalCostAndAds;
    const roiPct = totalCostAndAds > 0 ? (trueNetProfit / totalCostAndAds) * 100 : 0;

    return {
      commissionAmt,
      shippingPlusFeeGst,
      estimatedBankSettlement,
      netOutputGstLiability,
      totalCostAndAds,
      trueNetProfit,
      roiPct,
    };
  }, [sellingPrice, cogs, commissionPct, shippingFixedFee, packagingAds, gstSlab]);

  // Computed GST & TCS Breakdown (Tab 2)
  const gstTcsStats = useMemo(() => {
    const amt = Math.max(0, Number(gstAmountInput) || 0);
    const rate = Number(gstRateTab2) || 0;
    const baseTaxable = gstMode === 'exclusive' ? amt : amt / (1 + rate / 100);
    const totalGst = gstMode === 'exclusive' ? (amt * rate) / 100 : amt - baseTaxable;
    const grandTotal = baseTaxable + totalGst;
    const tcsDeduction = baseTaxable * 0.005; // 0.5% Sec 52 TCS

    return {
      baseTaxable,
      totalGst,
      igst: supplyType === 'inter' ? totalGst : 0,
      cgst: supplyType === 'intra' ? totalGst / 2 : 0,
      sgst: supplyType === 'intra' ? totalGst / 2 : 0,
      grandTotal,
      tcsDeduction,
    };
  }, [gstAmountInput, gstMode, gstRateTab2, supplyType]);

  // GSTIN Validation Result (Tab 4)
  const gstinResult = useMemo(() => validateGstinFormat(gstinInput), [gstinInput]);

  // Filtered HSN List (Tab 5)
  const filteredHsn = useMemo(() => {
    const q = hsnQuery.trim().toLowerCase();
    return COMMON_ECOM_HSN_CODES.filter((item) => {
      const catMatch = hsnCategory === 'All' || item.category === hsnCategory;
      const textMatch =
        !q ||
        item.hsn.includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q);
      return catMatch && textMatch;
    });
  }, [hsnQuery, hsnCategory]);

  const applyMarketplacePreset = (mpName) => {
    const p = MARKETPLACE_FEE_PRESETS[mpName];
    if (!p) return;
    setCommissionPct(p.commissionPct);
    setShippingFixedFee(p.shippingFee + p.fixedFee);
  };

  const handleGenerateInvoicePdf = () => {
    const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
    const qty = Math.max(1, Number(invQty) || 1);
    const unit = Math.max(0, Number(invUnitPrice) || 0);
    const rate = Number(invGstRate) || 0;
    const taxable = qty * unit;
    const totalTax = (taxable * rate) / 100;
    const isIntra = invSellerState === invBuyerState;
    const grandTotal = taxable + totalTax;

    // Header Banner
    doc.setFillColor(124, 58, 237);
    doc.rect(36, 36, 523, 54, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(16);
    doc.text('TAX INVOICE', 52, 68);
    doc.setFontSize(10);
    doc.text(`Invoice #: ${invNumber}  |  Date: ${invDate}`, 350, 68);

    // Seller & Buyer Blocks
    doc.setTextColor(15, 23, 42);
    doc.setFontSize(10);
    doc.text('SOLD BY:', 40, 118);
    doc.setFontSize(12);
    doc.text(invSellerName || 'Seller Store', 40, 134);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.text(`GSTIN: ${invSellerGstin}`, 40, 150);
    doc.text(`State: ${INDIAN_STATE_CODES[invSellerState] || invSellerState} (${invSellerState})`, 40, 165);

    doc.setFont('helvetica', 'bold');
    doc.text('BILL TO / SHIP TO:', 320, 118);
    doc.setFontSize(12);
    doc.text(invBuyerName || 'Customer', 320, 134);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.text(
      `Place of Supply: ${INDIAN_STATE_CODES[invBuyerState] || invBuyerState} (${invBuyerState})`,
      320,
      150
    );
    doc.text(`Supply Type: ${isIntra ? 'Intra-State (CGST + SGST)' : 'Inter-State (IGST)'}`, 320, 165);

    // Line Item Header
    doc.setFillColor(245, 243, 255);
    doc.rect(36, 195, 523, 26, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.text('Item Description', 44, 212);
    doc.text('HSN', 255, 212);
    doc.text('Qty', 325, 212);
    doc.text('Taxable (₹)', 375, 212);
    doc.text(`GST (${rate}%)`, 450, 212);
    doc.text('Total (₹)', 505, 212);

    // Line Item Row
    doc.setFont('helvetica', 'normal');
    doc.text((invItemDesc || 'Product').slice(0, 38), 44, 242);
    doc.text(invHsn || '85371000', 255, 242);
    doc.text(String(qty), 328, 242);
    doc.text(taxable.toFixed(2), 375, 242);
    doc.text(totalTax.toFixed(2), 450, 242);
    doc.setFont('helvetica', 'bold');
    doc.text(grandTotal.toFixed(2), 505, 242);

    doc.line(36, 262, 559, 262);

    // Tax Summary Box
    let yCursor = 290;
    doc.setFont('helvetica', 'normal');
    doc.text(`Taxable Value: ₹${taxable.toFixed(2)}`, 380, yCursor);
    yCursor += 18;
    if (isIntra) {
      doc.text(`CGST (${rate / 2}%): ₹${(totalTax / 2).toFixed(2)}`, 380, yCursor);
      yCursor += 18;
      doc.text(`SGST (${rate / 2}%): ₹${(totalTax / 2).toFixed(2)}`, 380, yCursor);
    } else {
      doc.text(`IGST (${rate}%): ₹${totalTax.toFixed(2)}`, 380, yCursor);
    }
    yCursor += 22;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(124, 58, 237);
    doc.text(`Grand Total: ₹${grandTotal.toFixed(2)}`, 380, yCursor);

    doc.setFontSize(9);
    doc.setTextColor(100, 116, 139);
    doc.text('Generated locally in Browser RAM via SellGst-Pro GST Invoice Utility', 40, 780);

    doc.save(`SellGst-Pro_${invNumber}.pdf`);
    setInvDownloadedToast(true);
    setTimeout(() => setInvDownloadedToast(false), 3000);
  };

  const formatINR = (num) =>
    `₹${Number(num || 0).toLocaleString('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="mb-6">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-purple-100 text-purple-700 text-[11px] font-extrabold uppercase tracking-wider mb-2">
          100% FREE FOREVER • NO SIGNUP NEEDED
        </div>
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 flex items-center gap-2.5">
          <span className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0">
            <Calculator className="w-5 h-5" />
          </span>
          Seller Finance, Profit Margin, GST &amp; Invoice Utilities
        </h1>
        <p className="text-xs sm:text-sm text-slate-600 mt-1.5">
          Calculate marketplace profit margins, GST &amp; TCS deductions, generate printable GST Tax Invoices, validate GSTINs &amp; search HSN codes.
        </p>
      </div>

      {/* 5 Suite Pill Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-3 mb-5">
        {SUITE_TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2.5 rounded-full text-xs font-extrabold shrink-0 inline-flex items-center gap-1.5 transition ${
                isActive
                  ? 'bg-purple-600 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-700 hover:bg-purple-50 hover:text-purple-700'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Marked-Box Studio Container */}
      <div className="studio-workspace p-5 sm:p-7">
        {/* =============================================================== */}
        {/* TAB 1: ECOMMERCE PROFIT MARGIN & SELLING PRICE CALCULATOR       */}
        {/* =============================================================== */}
        {activeTab === 'margin' && (
          <div className="space-y-5 animate-fade-up">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
                  eCommerce Profit Margin &amp; Selling Price Calculator
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Check your exact net profit &amp; ROI per unit after marketplace commission, shipping fee, GST, packaging &amp; product cost.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-bold text-slate-400 mr-1">Presets:</span>
                {Object.keys(MARKETPLACE_FEE_PRESETS).map((mp) => (
                  <button
                    key={mp}
                    type="button"
                    onClick={() => applyMarketplacePreset(mp)}
                    className="px-2.5 py-1 rounded-lg bg-purple-50 hover:bg-purple-100 text-purple-700 text-[11px] font-extrabold transition"
                  >
                    {mp}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Customer Selling Price (₹)
                </label>
                <input
                  type="number"
                  value={sellingPrice}
                  onChange={(e) => setSellingPrice(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-bold text-slate-900 outline-none focus:border-purple-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Product Purchase / COGS (₹)
                </label>
                <input
                  type="number"
                  value={cogs}
                  onChange={(e) => setCogs(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-bold text-slate-900 outline-none focus:border-purple-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Marketplace Commission (%)
                </label>
                <input
                  type="number"
                  step="0.5"
                  value={commissionPct}
                  onChange={(e) => setCommissionPct(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-bold text-slate-900 outline-none focus:border-purple-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Shipping + Fixed Fee (₹)
                </label>
                <input
                  type="number"
                  value={shippingFixedFee}
                  onChange={(e) => setShippingFixedFee(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-bold text-slate-900 outline-none focus:border-purple-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Packaging + Ads / Order (₹)
                </label>
                <input
                  type="number"
                  value={packagingAds}
                  onChange={(e) => setPackagingAds(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-bold text-slate-900 outline-none focus:border-purple-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Product GST Slab (%)
                </label>
                <select
                  value={gstSlab}
                  onChange={(e) => setGstSlab(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-bold text-slate-900 bg-white outline-none focus:border-purple-500"
                >
                  {[0, 3, 5, 12, 18, 28].map((r) => (
                    <option key={r} value={r}>
                      {r}%
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Live Waterfall Breakdown (Mirrors Screenshot) */}
            <div className="pt-3 border-t border-slate-100 divide-y divide-slate-100 text-xs sm:text-sm">
              <div className="py-2.5 flex items-center justify-between">
                <span className="text-slate-600 font-medium">
                  Marketplace Commission ({commissionPct}%)
                </span>
                <span className="font-extrabold text-red-600">
                  -{formatINR(marginStats.commissionAmt)}
                </span>
              </div>

              <div className="py-2.5 flex items-center justify-between">
                <span className="text-slate-600 font-medium">
                  Shipping + Fixed Fee + 18% Fee GST
                </span>
                <span className="font-extrabold text-red-600">
                  -{formatINR(marginStats.shippingPlusFeeGst)}
                </span>
              </div>

              <div className="py-2.5 flex items-center justify-between">
                <span className="text-slate-800 font-bold">Estimated Bank Settlement</span>
                <span className="font-extrabold text-slate-900">
                  {formatINR(marginStats.estimatedBankSettlement)}
                </span>
              </div>

              <div className="py-2.5 flex items-center justify-between">
                <span className="text-slate-600 font-medium">
                  Net Output GST Liability (After Fee ITC)
                </span>
                <span className="font-extrabold text-amber-600">
                  -{formatINR(marginStats.netOutputGstLiability)}
                </span>
              </div>

              <div className="py-2.5 flex items-center justify-between">
                <span className="text-slate-600 font-medium">
                  Product COGS + Packaging + Ads
                </span>
                <span className="font-extrabold text-red-600">
                  -{formatINR(marginStats.totalCostAndAds)}
                </span>
              </div>
            </div>

            {/* Highlighted Bottom Profit / ROI Strip */}
            <div
              className={`p-4 rounded-2xl flex items-center justify-between ${
                marginStats.trueNetProfit >= 0
                  ? 'bg-emerald-50 border border-emerald-200 text-emerald-800'
                  : 'bg-red-50 border border-red-200 text-red-800'
              }`}
            >
              <span className="text-sm font-extrabold">True Net Profit / Unit</span>
              <span className="text-base sm:text-lg font-extrabold">
                {marginStats.trueNetProfit >= 0 ? '+' : ''}
                {formatINR(marginStats.trueNetProfit)} ({marginStats.roiPct.toFixed(1)}% ROI)
              </span>
            </div>
          </div>
        )}

        {/* =============================================================== */}
        {/* TAB 2: GST & SEC 52 TCS CALCULATOR                              */}
        {/* =============================================================== */}
        {activeTab === 'gst_tcs' && (
          <div className="space-y-5 animate-fade-up">
            <div>
              <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
                Reverse / Forward GST &amp; eCommerce TCS (0.5%) Calculator
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Extract base taxable value from GST-inclusive MRP or add IGST / CGST + SGST forward.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Amount (₹)
                </label>
                <input
                  type="number"
                  value={gstAmountInput}
                  onChange={(e) => setGstAmountInput(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-bold outline-none focus:border-purple-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Calculation Mode
                </label>
                <select
                  value={gstMode}
                  onChange={(e) => setGstMode(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-bold bg-white outline-none focus:border-purple-500"
                >
                  <option value="exclusive">Add GST (Exclusive)</option>
                  <option value="inclusive">Remove GST (Inclusive MRP)</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  GST Rate (%)
                </label>
                <select
                  value={gstRateTab2}
                  onChange={(e) => setGstRateTab2(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-bold bg-white outline-none focus:border-purple-500"
                >
                  {[0, 3, 5, 12, 18, 28].map((r) => (
                    <option key={r} value={r}>
                      {r}% GST
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Supply Type
                </label>
                <select
                  value={supplyType}
                  onChange={(e) => setSupplyType(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-bold bg-white outline-none focus:border-purple-500"
                >
                  <option value="inter">Inter-State (IGST)</option>
                  <option value="intra">Intra-State (CGST + SGST)</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5 pt-2">
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                <div className="text-[11px] font-bold text-slate-500 uppercase">Taxable Value</div>
                <div className="text-lg font-extrabold text-slate-900 mt-1">
                  {formatINR(gstTcsStats.baseTaxable)}
                </div>
              </div>

              <div className="p-4 rounded-xl bg-purple-50 border border-purple-200">
                <div className="text-[11px] font-bold text-purple-700 uppercase">Total GST</div>
                <div className="text-lg font-extrabold text-purple-700 mt-1">
                  {formatINR(gstTcsStats.totalGst)}
                </div>
                <div className="text-[11px] text-purple-600 mt-0.5">
                  {supplyType === 'inter'
                    ? `IGST: ${formatINR(gstTcsStats.igst)}`
                    : `CGST ${formatINR(gstTcsStats.cgst)} + SGST ${formatINR(gstTcsStats.sgst)}`}
                </div>
              </div>

              <div className="p-4 rounded-xl bg-amber-50 border border-amber-200">
                <div className="text-[11px] font-bold text-amber-700 uppercase">
                  Sec 52 TCS (0.5%)
                </div>
                <div className="text-lg font-extrabold text-amber-700 mt-1">
                  {formatINR(gstTcsStats.tcsDeduction)}
                </div>
                <div className="text-[11px] text-amber-700 mt-0.5">Claimable in Electronic Cash</div>
              </div>

              <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200">
                <div className="text-[11px] font-bold text-emerald-700 uppercase">Invoice Total</div>
                <div className="text-lg font-extrabold text-emerald-700 mt-1">
                  {formatINR(gstTcsStats.grandTotal)}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* =============================================================== */}
        {/* TAB 3: GST INVOICE PDF GENERATOR (100% BROWSER RAM)             */}
        {/* =============================================================== */}
        {activeTab === 'invoice_pdf' && (
          <div className="space-y-5 animate-fade-up">
            <div>
              <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
                Instant GST Tax Invoice PDF Generator
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Auto-calculates IGST vs CGST+SGST based on Seller &amp; Buyer State codes and generates a clean Tax Invoice PDF in RAM.
              </p>
            </div>

            {invDownloadedToast && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>Tax Invoice PDF generated and downloaded!</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Your Business / Store Name
                </label>
                <input
                  type="text"
                  value={invSellerName}
                  onChange={(e) => setInvSellerName(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs font-bold outline-none focus:border-purple-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Seller GSTIN (Placeholder)
                </label>
                <input
                  type="text"
                  value={invSellerGstin}
                  onChange={(e) => setInvSellerGstin(e.target.value.toUpperCase())}
                  maxLength={15}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs font-mono font-bold outline-none focus:border-purple-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Seller Origin State
                </label>
                <select
                  value={invSellerState}
                  onChange={(e) => setInvSellerState(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs font-bold bg-white outline-none focus:border-purple-500"
                >
                  {Object.entries(INDIAN_STATE_CODES).map(([code, name]) => (
                    <option key={code} value={code}>
                      {code} — {name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Invoice Number
                </label>
                <input
                  type="text"
                  value={invNumber}
                  onChange={(e) => setInvNumber(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs font-bold outline-none focus:border-purple-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Invoice Date
                </label>
                <input
                  type="date"
                  value={invDate}
                  onChange={(e) => setInvDate(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs font-bold outline-none focus:border-purple-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Customer Place of Supply
                </label>
                <select
                  value={invBuyerState}
                  onChange={(e) => setInvBuyerState(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs font-bold bg-white outline-none focus:border-purple-500"
                >
                  {Object.entries(INDIAN_STATE_CODES).map(([code, name]) => (
                    <option key={code} value={code}>
                      {code} — {name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Customer / Buyer Name
                </label>
                <input
                  type="text"
                  value={invBuyerName}
                  onChange={(e) => setInvBuyerName(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs font-bold outline-none focus:border-purple-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">HSN Code</label>
                <input
                  type="text"
                  value={invHsn}
                  onChange={(e) => setInvHsn(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs font-mono font-bold outline-none focus:border-purple-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Product Title
                </label>
                <input
                  type="text"
                  value={invItemDesc}
                  onChange={(e) => setInvItemDesc(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs font-bold outline-none focus:border-purple-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Qty &amp; Taxable Unit Price (₹)
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="number"
                    min={1}
                    value={invQty}
                    onChange={(e) => setInvQty(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs font-bold outline-none focus:border-purple-500"
                  />
                  <input
                    type="number"
                    min={0}
                    value={invUnitPrice}
                    onChange={(e) => setInvUnitPrice(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs font-bold outline-none focus:border-purple-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  GST Rate (%)
                </label>
                <select
                  value={invGstRate}
                  onChange={(e) => setInvGstRate(Number(e.target.value))}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs font-bold bg-white outline-none focus:border-purple-500"
                >
                  {[0, 3, 5, 12, 18, 28].map((r) => (
                    <option key={r} value={r}>
                      {r}%
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <button
              type="button"
              onClick={handleGenerateInvoicePdf}
              className="w-full py-3.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs sm:text-sm font-extrabold shadow-lg shadow-purple-200 flex items-center justify-center gap-2 transition"
            >
              <Download className="w-4 h-4" />
              Generate &amp; Download GST Tax Invoice PDF
            </button>
          </div>
        )}

        {/* =============================================================== */}
        {/* TAB 4: 15-CHARACTER INDIAN GSTIN VALIDATOR                      */}
        {/* =============================================================== */}
        {activeTab === 'gstin_check' && (
          <div className="space-y-5 animate-fade-up max-w-2xl">
            <div>
              <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
                15-Character Indian GSTIN Checksum &amp; State Validator
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Verify B2B buyer GSTIN format before uploading to GSTR-1 Table 4A so portal filing never throws syntax errors.
              </p>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Enter 15-Digit GSTIN
              </label>
              <input
                type="text"
                value={gstinInput}
                onChange={(e) => setGstinInput(e.target.value.toUpperCase())}
                maxLength={15}
                placeholder="27AABCU9603R1ZM"
                className="w-full px-4 py-3 rounded-xl border-2 border-purple-200 focus:border-purple-600 font-mono text-base font-extrabold tracking-wider uppercase outline-none"
              />
            </div>

            {gstinResult.valid ? (
              <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-2">
                <div className="text-xs font-extrabold text-emerald-800 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  {gstinResult.message}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2 text-xs">
                  <div className="p-2.5 rounded-xl bg-white border border-emerald-100">
                    <div className="text-[10px] font-bold text-slate-400 uppercase">State</div>
                    <div className="font-extrabold text-slate-900">
                      {gstinResult.stateName} ({gstinResult.stateCode})
                    </div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-white border border-emerald-100">
                    <div className="text-[10px] font-bold text-slate-400 uppercase">Extracted PAN</div>
                    <div className="font-mono font-extrabold text-purple-700">{gstinResult.pan}</div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-white border border-emerald-100">
                    <div className="text-[10px] font-bold text-slate-400 uppercase">Entity Type</div>
                    <div className="font-extrabold text-slate-900">{gstinResult.entityType}</div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-xs font-bold text-red-700 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{gstinResult.message}</span>
              </div>
            )}
          </div>
        )}

        {/* =============================================================== */}
        {/* TAB 5: ECOMMERCE HSN CODE & GST SLAB FINDER                     */}
        {/* =============================================================== */}
        {activeTab === 'hsn_finder' && (
          <div className="space-y-4 animate-fade-up">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
                  eCommerce HSN Code &amp; GST Rate Lookup
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Search 8-digit HSN codes for GSTR-1 Table 12 &amp; marketplace catalog listings.
                </p>
              </div>

              <div className="relative w-full sm:w-72">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={hsnQuery}
                  onChange={(e) => setHsnQuery(e.target.value)}
                  placeholder="Search HSN or product name..."
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold outline-none focus:border-purple-500"
                />
              </div>
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
              {['All', 'Electronics', 'Home & Kitchen', 'Apparel', 'Beauty & Care', 'Bags & Travel'].map(
                (cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setHsnCategory(cat)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-extrabold shrink-0 transition ${
                      hsnCategory === cat
                        ? 'bg-purple-600 text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-purple-50'
                    }`}
                  >
                    {cat}
                  </button>
                )
              )}
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 uppercase text-[11px]">
                    <th className="py-2.5 pr-4">HSN Code</th>
                    <th className="py-2.5 px-3">Category</th>
                    <th className="py-2.5 px-3">Goods Description</th>
                    <th className="py-2.5 pl-3 text-right">GST Slab</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredHsn.map((row) => (
                    <tr key={row.hsn} className="hover:bg-purple-50/40">
                      <td className="py-2.5 pr-4 font-mono font-extrabold text-purple-700">
                        {row.hsn}
                      </td>
                      <td className="py-2.5 px-3 font-semibold text-slate-600">{row.category}</td>
                      <td className="py-2.5 px-3 font-bold text-slate-900">{row.description}</td>
                      <td className="py-2.5 pl-3 text-right">
                        <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700 font-extrabold">
                          {row.gstRate}%
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
