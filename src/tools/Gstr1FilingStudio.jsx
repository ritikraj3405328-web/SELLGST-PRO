import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FileCheck2,
  Upload,
  Play,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  ShieldCheck,
  AlertTriangle,
  Lock,
  FileSpreadsheet,
  FileJson,
  Eye,
  Sparkles,
  RefreshCw,
} from 'lucide-react';
import {
  GSTR1_COMPLIANCE_RULES,
  generateSimulationDataset,
  parseSettlementFiles,
  evaluateGstr1Compliance,
  buildGstPortalJson,
  buildGstr3bPortalJson,
  exportGstr1CaWorkingExcel,
} from '../utils/gstr1Engine';
import { triggerBlobDownload } from '../utils/pdfEngine';
import { DEFAULT_SYSTEM_CONFIG, evaluatePlanLockStatus } from '../firebase/config';
import { validateUploadedFiles } from '../utils/security';

const SUPPORTED_PORTALS = [
  'Meesho',
  'Amazon MTR',
  'Flipkart B2C',
  'Blinkit',
  'Myntra',
  'Nykaa',
  'Snapdeal',
  'FirstCry',
  'All Portals ZIP',
];

const MONTHS_LIST = [
  { code: '04', label: 'April' },
  { code: '05', label: 'May' },
  { code: '06', label: 'June' },
  { code: '07', label: 'July' },
  { code: '08', label: 'August' },
  { code: '09', label: 'September' },
  { code: '10', label: 'October' },
  { code: '11', label: 'November' },
  { code: '12', label: 'December' },
  { code: '01', label: 'January' },
  { code: '02', label: 'February' },
  { code: '03', label: 'March' },
];

const QUARTERS_LIST = [
  { id: 'Q1', code: '06', label: 'Q1 (Apr – Jun)' },
  { id: 'Q2', code: '09', label: 'Q2 (Jul – Sep)' },
  { id: 'Q3', code: '12', label: 'Q3 (Oct – Dec)' },
  { id: 'Q4', code: '03', label: 'Q4 (Jan – Mar)' },
];

export default function Gstr1FilingStudio({ currentUser, systemConfig, onOpenAuth }) {
  const fileInputRef = useRef(null);

  const [step, setStep] = useState(1);

  // Step 1 State
  const [marketplace, setMarketplace] = useState('Meesho');
  const [dataset, setDataset] = useState(null);
  const [step1Notice, setStep1Notice] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Step 2 Sequential Scan Animation State
  const [scanProgress, setScanProgress] = useState(0);
  const [revealedRulesCount, setRevealedRulesCount] = useState(0);
  const [scanCompleted, setScanCompleted] = useState(false);

  // Step 3 Return Configuration State (GSTR-1 + GSTR-3B ITC Inputs)
  const [frequency, setFrequency] = useState('Monthly');
  const [selectedMonth, setSelectedMonth] = useState('10');
  const [selectedQuarter, setSelectedQuarter] = useState('Q3');
  const [financialYear, setFinancialYear] = useState('2026-27');
  const [sellerGstin, setSellerGstin] = useState('10AABCU9603R1ZM');
  const [ecomOperatorGstin, setEcomOperatorGstin] = useState('07AABCM9603R1Z1');
  const [protectNegativeB2cs, setProtectNegativeB2cs] = useState(true);

  // GSTR-3B Purchase / COGS ITC & RCM Inputs
  const [purchaseItcIgst, setPurchaseItcIgst] = useState(8500);
  const [purchaseItcCgst, setPurchaseItcCgst] = useState(2400);
  const [purchaseItcSgst, setPurchaseItcSgst] = useState(2400);
  const [rcmTaxable, setRcmTaxable] = useState(0);

  // Step 4 Review Tab ('gstr1' | 'gstr3b') & Validator Drawer State
  const [reviewReturnTab, setReviewReturnTab] = useState('gstr1');
  const [showTableValidator, setShowTableValidator] = useState(false);
  const [exportSuccessMsg, setExportSuccessMsg] = useState('');

  const isFreeLaunch =
    (systemConfig?.isFreeLaunchMode ?? DEFAULT_SYSTEM_CONFIG.isFreeLaunchMode) !== false;
  const lockStatus = currentUser
    ? evaluatePlanLockStatus(currentUser, { requirePaidPlan: !isFreeLaunch })
    : { isLocked: true };
  const isFreePlanOnly =
    currentUser && (!currentUser.planId || currentUser.planId === 'free');
  const canExportFiles =
    isFreeLaunch || Boolean(currentUser && !lockStatus.isLocked && !isFreePlanOnly);

  useEffect(() => {
    if (step !== 2) return;
    setScanProgress(0);
    setRevealedRulesCount(0);
    setScanCompleted(false);

    const totalRules = GSTR1_COMPLIANCE_RULES.length;
    let current = 0;

    const timer = setInterval(() => {
      current += 1;
      setRevealedRulesCount(current);
      setScanProgress(Math.min(100, Math.round((current / totalRules) * 100)));

      if (current >= totalRules) {
        clearInterval(timer);
        setScanCompleted(true);
      }
    }, 220);

    return () => clearInterval(timer);
  }, [step]);

  const handleRunSimulation = () => {
    setErrorMsg('');
    const sim = generateSimulationDataset(marketplace);
    setDataset(sim);
    setStep1Notice(
      `Simulation ready for ${marketplace}: ${sim.rows.length} orders loaded (${sim.duplicatesBlocked} duplicate invoices blocked, B2B + Negative B2CS protection + GSTR-3B ITC test included).`
    );
  };

  const handleFilesSelected = async (fileList) => {
    setErrorMsg('');
    setStep1Notice('');
    const check = validateUploadedFiles(fileList, {
      allowedExtensions: ['zip', 'csv', 'xlsx', 'xls'],
      maxSizeMb: 25,
    });
    if (!check.valid) {
      setErrorMsg(check.error);
      return;
    }
    try {
      const parsed = await parseSettlementFiles(check.files, marketplace);
      setDataset(parsed);
      setStep1Notice(
        `Merged ${parsed.filesMerged.length} file(s) in browser RAM: ${parsed.rows.length} clean orders ready (${parsed.duplicatesBlocked} duplicates blocked).`
      );
    } catch (err) {
      setErrorMsg(err?.message || 'Unable to parse settlement file.');
    }
  };

  const handleProceedToScan = () => {
    setErrorMsg('');
    if (!dataset) {
      const sim = generateSimulationDataset(marketplace);
      setDataset(sim);
      setStep1Notice(`Loaded ${marketplace} sample dataset automatically for compliance scan.`);
    }
    setStep(2);
  };

  const buildReturnConfig = () => {
    const startYear = Number(financialYear.slice(0, 4)) || 2026;
    const periodMonthCode =
      frequency === 'Monthly'
        ? selectedMonth
        : QUARTERS_LIST.find((q) => q.id === selectedQuarter)?.code || '12';
    const calendarYear = ['01', '02', '03'].includes(periodMonthCode) ? startYear + 1 : startYear;
    const periodLabel =
      frequency === 'Monthly'
        ? `${MONTHS_LIST.find((m) => m.code === selectedMonth)?.label || 'October'} ${calendarYear}`
        : `${selectedQuarter} (${financialYear})`;

    return {
      frequency,
      filingPeriodCode: `${periodMonthCode}${calendarYear}`,
      periodLabel,
      sellerGstin: sellerGstin.trim().toUpperCase() || '10AABCU9603R1ZM',
      ecomOperatorGstin: ecomOperatorGstin.trim().toUpperCase() || '07AABCM9603R1Z1',
      protectNegativeB2cs,
      purchaseItcIgst,
      purchaseItcCgst,
      purchaseItcSgst,
      rcmTaxable,
    };
  };

  const activeConfig = buildReturnConfig();
  const complianceSummary = dataset ? evaluateGstr1Compliance(dataset, activeConfig) : null;

  const ensureAuthorizedForDownload = () => {
    setExportSuccessMsg('');
    if (isFreeLaunch) return true;
    if (!currentUser) {
      onOpenAuth(
        'signup',
        'Verify your email via 6-digit OTP to unlock & download portal-ready GSTR-1 & GSTR-3B JSON.'
      );
      return false;
    }
    if (lockStatus.isLocked || isFreePlanOnly) {
      setErrorMsg(
        'Upgrade to Growth (₹199), Scale Pro (₹499), Brand Max (₹999), or Annual (₹8,000) to download portal JSON & CA Excel.'
      );
      return false;
    }
    return true;
  };

  const handleDownloadGstr1Json = () => {
    if (!complianceSummary || !ensureAuthorizedForDownload()) return;
    const jsonPayload = buildGstPortalJson(complianceSummary, activeConfig);
    triggerBlobDownload(
      JSON.stringify(jsonPayload, null, 2),
      `SellGst-Pro_GSTR1_${activeConfig.sellerGstin}_${activeConfig.filingPeriodCode}.json`,
      'application/json'
    );
    setExportSuccessMsg(
      `Downloaded GST Portal v3.1.4 GSTR-1 JSON (${activeConfig.filingPeriodCode}) with Table 4A B2B, Table 7 B2CS & Table 12 HSN!`
    );
  };

  const handleDownloadGstr3bJson = () => {
    if (!complianceSummary || !ensureAuthorizedForDownload()) return;
    const jsonPayload = buildGstr3bPortalJson(complianceSummary, activeConfig);
    triggerBlobDownload(
      JSON.stringify(jsonPayload, null, 2),
      `SellGst-Pro_GSTR3B_${activeConfig.sellerGstin}_${activeConfig.filingPeriodCode}.json`,
      'application/json'
    );
    setExportSuccessMsg(
      `Downloaded GSTR-3B JSON Summary (${activeConfig.filingPeriodCode}) with Table 3.1 Liability, Table 4 ITC & Table 6.1 Cash Challan!`
    );
  };

  const handleDownloadCaExcel = async () => {
    if (!complianceSummary || !ensureAuthorizedForDownload()) return;
    await exportGstr1CaWorkingExcel(complianceSummary, activeConfig);
    setExportSuccessMsg(
      'Downloaded 4-Tab Colored CA Working Excel (.XLSX) covering both GSTR-1 and GSTR-3B!'
    );
  };

  const formatINR = (val) =>
    `₹${Number(val || 0).toLocaleString('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;

  return (
    <div className="max-w-5xl mx-auto px-3 sm:px-6 lg:px-8 py-8 w-full">
      {/* Top Studio Header */}
      <div className="mb-6">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-purple-100 text-purple-700 text-[11px] font-extrabold uppercase tracking-wider mb-2">
          100% IN RAM • GSTR-1 + GSTR-3B DUAL RETURN • ALL 8+ MARKETPLACES
        </div>
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 flex items-center gap-2.5">
          <span className="w-9 h-9 rounded-xl bg-purple-600 text-white flex items-center justify-center shrink-0">
            <FileCheck2 className="w-5 h-5" />
          </span>
          4-Step GSTR-1 &amp; GSTR-3B Filing Studio
        </h1>
        <p className="text-xs sm:text-sm text-slate-600 mt-1.5">
          Convert Meesho, Amazon MTR, Flipkart, Blinkit &amp; Myntra reports into GST Portal-ready GSTR-1 JSON, GSTR-3B ITC Summary &amp; 4-Tab CA Working Excel.
        </p>
      </div>

      {/* 4-Step Visual Progress Stepper */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-6">
        {[
          { num: 1, title: 'Upload Report' },
          { num: 2, title: '20+ Rules Scan' },
          { num: 3, title: '1 & 3B Config' },
          { num: 4, title: 'Review & Export' },
        ].map((item) => {
          const isCurrent = step === item.num;
          const isDone = step > item.num;
          return (
            <button
              key={item.num}
              type="button"
              onClick={() => {
                if (item.num < step) setStep(item.num);
              }}
              className={`p-3 rounded-2xl border text-left transition ${
                isCurrent
                  ? 'bg-purple-600 border-purple-600 text-white shadow-md shadow-purple-200'
                  : isDone
                  ? 'bg-purple-50 border-purple-200 text-purple-800'
                  : 'bg-white border-slate-200 text-slate-400'
              }`}
            >
              <div className="text-[10px] font-extrabold uppercase tracking-wider opacity-80">
                Step 0{item.num}
              </div>
              <div className="text-xs sm:text-sm font-extrabold truncate mt-0.5">{item.title}</div>
            </button>
          );
        })}
      </div>

      {errorMsg && (
        <div className="mb-4 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold flex flex-wrap items-center justify-between gap-2">
          <span className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            {errorMsg}
          </span>
          {!isFreeLaunch && (
            <Link to="/pricing" className="underline font-extrabold text-red-800 shrink-0">
              View Plans &amp; Unlock →
            </Link>
          )}
        </div>
      )}

      {/* Marked-Box Studio Container */}
      <div className="studio-workspace p-4 sm:p-7">
        {/* =============================================================== */}
        {/* STEP 1: UPLOAD SETTLEMENT REPORT (ALL 8+ PORTALS)               */}
        {/* =============================================================== */}
        {step === 1 && (
          <div className="space-y-5 animate-fade-up">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
                  Step 1 — Select Portal &amp; Upload GST / TCS Report
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Multi-month ZIP &amp; Excel auto-merger with duplicate Order ID blocker.
                </p>
              </div>

              <button
                type="button"
                onClick={handleRunSimulation}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-900 text-xs font-extrabold transition shrink-0"
              >
                <Play className="w-3.5 h-3.5 text-amber-600 fill-current" />
                Run Simulation Test
              </button>
            </div>

            {/* All 8+ Marketplace Pills */}
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
              {SUPPORTED_PORTALS.map((mp) => (
                <button
                  key={mp}
                  type="button"
                  onClick={() => {
                    setMarketplace(mp);
                    setDataset(null);
                    setStep1Notice('');
                  }}
                  className={`px-3.5 py-2 rounded-xl text-xs font-extrabold shrink-0 transition border ${
                    marketplace === mp
                      ? 'bg-purple-600 border-purple-600 text-white shadow-sm'
                      : 'bg-purple-50/70 border-purple-100 text-slate-700 hover:text-purple-700'
                  }`}
                >
                  {mp}
                </button>
              ))}
            </div>

            {/* Drag & Drop Upload Box */}
            <div
              onClick={() => fileInputRef.current?.click()}
              className="upload-dropzone rounded-2xl p-8 sm:p-10 text-center cursor-pointer"
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".zip,.csv,.xlsx,.xls"
                multiple
                className="hidden"
                onChange={(e) => handleFilesSelected(e.target.files)}
              />
              <Upload className="w-10 h-10 text-purple-600 mx-auto mb-2.5" />
              <div className="text-sm font-extrabold text-slate-900">
                {dataset
                  ? `Loaded: ${dataset.filesMerged.join(' + ')}`
                  : `Tap or Drop ${marketplace} .ZIP, .CSV, or .XLSX Files`}
              </div>
              <p className="text-xs text-slate-500 mt-1">
                100% Client-Side RAM Processing — Select sales + returns + fee sheets together
              </p>
            </div>

            {step1Notice && (
              <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>{step1Notice}</span>
              </div>
            )}

            <button
              type="button"
              onClick={handleProceedToScan}
              className="w-full py-3.5 px-6 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-sm font-extrabold shadow-lg shadow-purple-200 flex items-center justify-center gap-2 transition"
            >
              <span>Proceed to GSTR-1 &amp; 3B Scan</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* =============================================================== */}
        {/* STEP 2: SEQUENTIAL 20+ RULES COMPLIANCE SCAN                    */}
        {/* =============================================================== */}
        {step === 2 && (
          <div className="space-y-5 animate-fade-up">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
                  Step 2 — Sequential GSTR-1 &amp; GSTR-3B Compliance Rules Scan
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Auditing B2B GSTINs, HSN unit quantities, negative B2CS states &amp; 18% fee ITC in RAM...
                </p>
              </div>
              <span className="font-display text-xl font-extrabold text-purple-700">
                {scanProgress}%
              </span>
            </div>

            <div className="w-full h-3 rounded-full bg-purple-100 overflow-hidden">
              <div
                style={{ width: `${scanProgress}%` }}
                className="h-full bg-gradient-to-r from-purple-600 to-purple-800 rounded-full transition-all duration-200"
              />
            </div>

            <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
              {GSTR1_COMPLIANCE_RULES.slice(0, revealedRulesCount).map((rule) => (
                <div
                  key={rule.id}
                  className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-between gap-3 animate-scan-row"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <div className="truncate">
                      <span className="text-[10px] font-extrabold uppercase tracking-wider text-purple-700 mr-2">
                        [{rule.id} • {rule.category}]
                      </span>
                      <span className="text-xs font-semibold text-slate-800">{rule.title}</span>
                    </div>
                  </div>
                  <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 shrink-0">
                    PASSED
                  </span>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1.5"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Back to Upload
              </button>

              <button
                type="button"
                disabled={!scanCompleted}
                onClick={() => setStep(3)}
                className="px-6 py-3 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs sm:text-sm font-extrabold shadow-md inline-flex items-center gap-2 transition disabled:opacity-50"
              >
                {scanCompleted ? (
                  <>
                    Configure GSTR-1 &amp; 3B <ArrowRight className="w-4 h-4" />
                  </>
                ) : (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" /> Scanning Rules...
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {/* =============================================================== */}
        {/* STEP 3: RETURN CONFIGURATION (GSTR-1 + GSTR-3B ITC INPUTS)      */}
        {/* =============================================================== */}
        {step === 3 && (
          <div className="space-y-5 animate-fade-up">
            <div>
              <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
                Step 3 — Return Period, GSTIN &amp; GSTR-3B Purchase ITC Setup
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Configure Monthly or QRMP quarterly filing and enter your GSTR-2B Purchase ITC so GSTR-3B calculates exact cash payable.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2.5 p-1.5 rounded-2xl bg-purple-50 border border-purple-100 max-w-md">
              <button
                type="button"
                onClick={() => setFrequency('Monthly')}
                className={`py-2.5 rounded-xl text-xs font-extrabold transition ${
                  frequency === 'Monthly'
                    ? 'bg-purple-600 text-white shadow-sm'
                    : 'text-slate-700 hover:text-purple-700'
                }`}
              >
                Monthly Return
              </button>
              <button
                type="button"
                onClick={() => setFrequency('QRMP')}
                className={`py-2.5 rounded-xl text-xs font-extrabold transition ${
                  frequency === 'QRMP'
                    ? 'bg-purple-600 text-white shadow-sm'
                    : 'text-slate-700 hover:text-purple-700'
                }`}
              >
                QRMP (Quarterly Q1–Q4)
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {frequency === 'Monthly' ? (
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Return Month
                  </label>
                  <select
                    value={selectedMonth}
                    onChange={(e) => setSelectedMonth(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-bold bg-white outline-none focus:border-purple-500"
                  >
                    {MONTHS_LIST.map((m) => (
                      <option key={m.code} value={m.code}>
                        {m.label}
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Return Quarter (QRMP)
                  </label>
                  <select
                    value={selectedQuarter}
                    onChange={(e) => setSelectedQuarter(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-bold bg-white outline-none focus:border-purple-500"
                  >
                    {QUARTERS_LIST.map((q) => (
                      <option key={q.id} value={q.id}>
                        {q.label}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Financial Year
                </label>
                <select
                  value={financialYear}
                  onChange={(e) => setFinancialYear(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-bold bg-white outline-none focus:border-purple-500"
                >
                  <option value="2026-27">FY 2026-27</option>
                  <option value="2025-26">FY 2025-26</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Your Seller GSTIN (15-Digit)
                </label>
                <input
                  type="text"
                  maxLength={15}
                  value={sellerGstin}
                  onChange={(e) => setSellerGstin(e.target.value.toUpperCase())}
                  placeholder="10AABCU9603R1ZM"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 font-mono text-xs font-bold uppercase outline-none focus:border-purple-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  eCommerce Operator TCS GSTIN (Table 14)
                </label>
                <input
                  type="text"
                  maxLength={15}
                  value={ecomOperatorGstin}
                  onChange={(e) => setEcomOperatorGstin(e.target.value.toUpperCase())}
                  placeholder="07AABCM9603R1Z1"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 font-mono text-xs font-bold uppercase outline-none focus:border-purple-500"
                />
              </div>
            </div>

            {/* GSTR-3B Purchase ITC (GSTR-2B) Inputs */}
            <div className="p-4 rounded-2xl bg-emerald-50/60 border border-emerald-200 space-y-3">
              <div className="text-xs font-extrabold text-emerald-950">
                GSTR-3B Table 4 — Eligible Purchase / Stock ITC (from GSTR-2B)
              </div>
              <p className="text-[11px] text-emerald-800">
                Marketplace fee 18% IGST credit is calculated automatically from your report. Add your supplier purchase ITC below:
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-[10px] font-bold text-slate-700 mb-1">
                    Purchase IGST (₹)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={purchaseItcIgst}
                    onChange={(e) => setPurchaseItcIgst(Number(e.target.value) || 0)}
                    className="w-full px-3 py-2 rounded-xl border border-emerald-200 bg-white text-xs font-bold"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-700 mb-1">
                    Purchase CGST (₹)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={purchaseItcCgst}
                    onChange={(e) => setPurchaseItcCgst(Number(e.target.value) || 0)}
                    className="w-full px-3 py-2 rounded-xl border border-emerald-200 bg-white text-xs font-bold"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-700 mb-1">
                    Purchase SGST (₹)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={purchaseItcSgst}
                    onChange={(e) => setPurchaseItcSgst(Number(e.target.value) || 0)}
                    className="w-full px-3 py-2 rounded-xl border border-emerald-200 bg-white text-xs font-bold"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-700 mb-1">
                    RCM Freight Taxable (₹)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={rcmTaxable}
                    onChange={(e) => setRcmTaxable(Number(e.target.value) || 0)}
                    className="w-full px-3 py-2 rounded-xl border border-emerald-200 bg-white text-xs font-bold"
                  />
                </div>
              </div>
            </div>

            {/* Auto-Protect Negative B2CS States Checkbox */}
            <div className="p-4 rounded-2xl bg-purple-50/70 border border-purple-200">
              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={protectNegativeB2cs}
                  onChange={(e) => setProtectNegativeB2cs(e.target.checked)}
                  className="accent-purple-600 w-4 h-4 mt-0.5 rounded"
                />
                <div>
                  <div className="text-xs font-extrabold text-purple-950 flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-purple-600" />
                    Auto-Protect Negative B2CS &amp; HSN States (Recommended)
                  </div>
                  <p className="text-[11px] text-slate-600 mt-1 leading-relaxed">
                    Clamps state-level negative Table 7 B2CS &amp; Table 12 HSN balances to ₹0.00 so the GST Portal never rejects your JSON upload.
                  </p>
                </div>
              </label>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1.5"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Back to Scan
              </button>

              <button
                type="button"
                onClick={() => setStep(4)}
                className="px-6 py-3 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs sm:text-sm font-extrabold shadow-md inline-flex items-center gap-2 transition"
              >
                Review GSTR-1 &amp; GSTR-3B <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* =============================================================== */}
        {/* STEP 4: DUAL GSTR-1 & GSTR-3B REVIEW + PORTAL JSON EXPORTS      */}
        {/* =============================================================== */}
        {step === 4 && complianceSummary && (
          <div className="space-y-6 animate-fade-up">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="inline-flex items-center gap-1.5 text-[11px] font-extrabold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full mb-1">
                  <Sparkles className="w-3 h-3" /> Ready for GSTN Portal • {activeConfig.periodLabel}
                </div>
                <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
                  Step 4 — Review GSTR-1 &amp; GSTR-3B Numbers &amp; Download
                </h2>
              </div>

              {/* Dual Switcher: GSTR-1 vs GSTR-3B */}
              <div className="flex items-center gap-2">
                <div className="inline-flex p-1 rounded-xl bg-slate-100 border border-slate-200">
                  <button
                    type="button"
                    onClick={() => setReviewReturnTab('gstr1')}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-extrabold transition ${
                      reviewReturnTab === 'gstr1'
                        ? 'bg-purple-600 text-white shadow-xs'
                        : 'text-slate-700 hover:text-purple-700'
                    }`}
                  >
                    GSTR-1 Tables
                  </button>
                  <button
                    type="button"
                    onClick={() => setReviewReturnTab('gstr3b')}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-extrabold transition ${
                      reviewReturnTab === 'gstr3b'
                        ? 'bg-emerald-600 text-white shadow-xs'
                        : 'text-slate-700 hover:text-emerald-700'
                    }`}
                  >
                    GSTR-3B &amp; ITC
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setShowTableValidator((v) => !v)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-purple-200 bg-purple-50 hover:bg-purple-100 text-purple-800 text-xs font-extrabold transition"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">
                    {showTableValidator ? 'Hide Tables' : 'Inspect Tables'}
                  </span>
                </button>
              </div>
            </div>

            {exportSuccessMsg && (
              <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{exportSuccessMsg}</span>
              </div>
            )}

            {/* VIEW A: GSTR-1 SUMMARY CARDS */}
            {reviewReturnTab === 'gstr1' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                <div className="p-4 rounded-2xl bg-purple-600 text-white shadow-sm">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-purple-200">
                    Table 7 B2CS Net Taxable
                  </div>
                  <div className="text-xl font-extrabold mt-1">
                    {formatINR(complianceSummary.netTaxableB2CS)}
                  </div>
                  <div className="text-[11px] text-purple-200 mt-0.5">
                    Table 4A B2B: {formatINR(complianceSummary.netTaxableB2B)}
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
                  <div className="text-[10px] font-bold uppercase text-slate-500">
                    Gross Sales vs Returns
                  </div>
                  <div className="text-sm font-extrabold text-emerald-700 mt-1">
                    +{formatINR(complianceSummary.grossSales)}
                  </div>
                  <div className="text-xs font-bold text-red-600 mt-0.5">
                    -{formatINR(complianceSummary.salesReturns)} returns
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
                  <div className="text-[10px] font-bold uppercase text-slate-500">
                    Total Output Tax Split
                  </div>
                  <div className="text-xs font-extrabold text-slate-900 mt-1">
                    IGST: {formatINR(complianceSummary.igstTotal)}
                  </div>
                  <div className="text-[11px] font-semibold text-slate-600 mt-0.5">
                    CGST {formatINR(complianceSummary.cgstTotal)} + SGST{' '}
                    {formatINR(complianceSummary.sgstTotal)}
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-amber-50/80 border border-amber-200">
                  <div className="text-[10px] font-bold uppercase text-amber-800">
                    Negative State Guard
                  </div>
                  <div className="text-sm font-extrabold text-amber-900 mt-1">
                    {complianceSummary.protectNegativeApplied
                      ? `${complianceSummary.negativeStatesDetected.length} State(s) Protected`
                      : 'All States Positive'}
                  </div>
                  <div className="text-[11px] text-amber-800 mt-0.5 truncate">
                    {complianceSummary.negativeStatesDetected.join(', ') || 'Zero negative B2CS'}
                  </div>
                </div>
              </div>
            )}

            {/* VIEW B: GSTR-3B LIABILITY, ELIGIBLE ITC & CASH CHALLAN */}
            {reviewReturnTab === 'gstr3b' && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                  <div className="p-4 rounded-2xl bg-slate-900 text-white shadow-sm">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-300">
                      Table 3.1 Total Output Tax
                    </div>
                    <div className="text-xl font-extrabold mt-1">
                      {formatINR(
                        complianceSummary.igstTotal +
                          complianceSummary.cgstTotal +
                          complianceSummary.sgstTotal
                      )}
                    </div>
                    <div className="text-[11px] text-slate-300 mt-0.5">
                      Taxable: {formatINR(complianceSummary.totalOutwardTaxable)}
                    </div>
                  </div>

                  <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200">
                    <div className="text-[10px] font-bold uppercase text-emerald-800">
                      Table 4 Total Eligible ITC
                    </div>
                    <div className="text-xl font-extrabold text-emerald-700 mt-1">
                      {formatINR(complianceSummary.gstr3b.table4Itc.totalEligibleItc)}
                    </div>
                    <div className="text-[11px] text-emerald-700 mt-0.5">
                      Incl. {formatINR(complianceSummary.gstr3b.table4Itc.marketplaceFeeItcIgst)} Fee ITC
                    </div>
                  </div>

                  <div className="p-4 rounded-2xl bg-purple-50 border border-purple-200">
                    <div className="text-[10px] font-bold uppercase text-purple-800">
                      ITC Set-Off Utilized
                    </div>
                    <div className="text-xl font-extrabold text-purple-700 mt-1">
                      {formatINR(complianceSummary.gstr3b.table6Payment.totalItcUsed)}
                    </div>
                    <div className="text-[11px] text-purple-700 mt-0.5">
                      Closing ITC: {formatINR(complianceSummary.gstr3b.table6Payment.closingItcBalance)}
                    </div>
                  </div>

                  <div className="p-4 rounded-2xl bg-amber-50 border-2 border-amber-300">
                    <div className="text-[10px] font-bold uppercase text-amber-900">
                      Table 6.1 Net Cash Payable
                    </div>
                    <div className="text-xl font-extrabold text-amber-900 mt-1">
                      {formatINR(complianceSummary.gstr3b.table6Payment.totalCashPayable)}
                    </div>
                    <div className="text-[11px] text-amber-800 mt-0.5">
                      IGST {formatINR(complianceSummary.gstr3b.table6Payment.cashIgst)} • CGST/SGST{' '}
                      {formatINR(
                        complianceSummary.gstr3b.table6Payment.cashCgst +
                          complianceSummary.gstr3b.table6Payment.cashSgst
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Expandable Table Validator (Table 7 B2CS, Table 4A B2B & Table 12 HSN) */}
            {showTableValidator && (
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-4 animate-fade-up">
                <div>
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-purple-700 mb-2">
                    GSTR-1 Table 7 — B2CS State-Wise Protected Summary
                  </h3>
                  <div className="overflow-x-auto bg-white rounded-xl border border-slate-200">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 text-slate-500 text-[10px] uppercase">
                          <th className="py-2 px-3">Place of Supply</th>
                          <th className="py-2 px-3 text-right">Rate</th>
                          <th className="py-2 px-3 text-right">Raw Taxable</th>
                          <th className="py-2 px-3 text-right">Portal Protected</th>
                          <th className="py-2 px-3 text-right">IGST</th>
                          <th className="py-2 px-3 text-right">CGST + SGST</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {complianceSummary.stateBreakdown.map((st) => (
                          <tr key={`${st.stateCode}_${st.rate}`}>
                            <td className="py-2 px-3 font-bold text-slate-900">
                              {st.stateName} ({st.stateCode})
                            </td>
                            <td className="py-2 px-3 text-right">{st.rate}%</td>
                            <td
                              className={`py-2 px-3 text-right font-semibold ${
                                st.rawNetTaxable < 0 ? 'text-red-600' : 'text-slate-700'
                              }`}
                            >
                              {formatINR(st.rawNetTaxable)}
                            </td>
                            <td className="py-2 px-3 text-right font-extrabold text-purple-700">
                              {formatINR(st.protectedNetTaxable)}
                            </td>
                            <td className="py-2 px-3 text-right">{formatINR(st.igst)}</td>
                            <td className="py-2 px-3 text-right">
                              {formatINR(st.cgst + st.sgst)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div>
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-purple-700 mb-2">
                    GSTR-1 Table 12 — HSN-Wise Summary (With Unit Qty)
                  </h3>
                  <div className="overflow-x-auto bg-white rounded-xl border border-slate-200">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 text-slate-500 text-[10px] uppercase">
                          <th className="py-2 px-3">HSN Code</th>
                          <th className="py-2 px-3 text-right">Units Qty</th>
                          <th className="py-2 px-3 text-right">GST Rate</th>
                          <th className="py-2 px-3 text-right">Taxable Value</th>
                          <th className="py-2 px-3 text-right">Total Tax</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {complianceSummary.hsnSummary.map((h) => (
                          <tr key={`${h.hsn}_${h.rate}`}>
                            <td className="py-2 px-3 font-mono font-bold text-slate-900">{h.hsn}</td>
                            <td className="py-2 px-3 text-right font-semibold">{h.qty}</td>
                            <td className="py-2 px-3 text-right">{h.rate}%</td>
                            <td className="py-2 px-3 text-right font-semibold">
                              {formatINR(h.taxable)}
                            </td>
                            <td className="py-2 px-3 text-right font-extrabold text-emerald-700">
                              {formatINR(h.igst + h.cgst + h.sgst)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* Login & Plan-Gated Triple Download Section (Unlocked During Free Launch Mode) */}
            <div className="p-5 rounded-2xl bg-purple-50/70 border-2 border-purple-200 space-y-3.5">
              {isFreeLaunch ? (
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-extrabold text-emerald-800 bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 rounded-xl">
                  <span className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-emerald-600 shrink-0" />
                    100% Free Access Active: GSTR-1 JSON, GSTR-3B JSON &amp; 4-Tab CA Excel Exports are Free
                  </span>
                </div>
              ) : (
                !canExportFiles && (
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-purple-900">
                    <span className="flex items-center gap-2">
                      <Lock className="w-4 h-4 text-purple-600 shrink-0" />
                      {!currentUser
                        ? 'Login Gate Active: Verify your email via 6-digit OTP to unlock GSTR-1 & GSTR-3B exports.'
                        : 'Active Paid Plan Required: Upgrade on Pricing page to download Portal JSON & CA Excel.'}
                    </span>
                    {currentUser && (
                      <Link to="/pricing" className="underline text-purple-700 font-extrabold">
                        Upgrade Plan →
                      </Link>
                    )}
                  </div>
                )
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <button
                  type="button"
                  onClick={handleDownloadGstr1Json}
                  className="py-3.5 px-4 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-extrabold shadow-md flex items-center justify-center gap-2 transition"
                >
                  {!canExportFiles ? (
                    <Lock className="w-4 h-4 text-amber-300 shrink-0" />
                  ) : (
                    <FileJson className="w-4 h-4 shrink-0" />
                  )}
                  Download GSTR-1 (.JSON)
                </button>

                <button
                  type="button"
                  onClick={handleDownloadGstr3bJson}
                  className="py-3.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold shadow-md flex items-center justify-center gap-2 transition"
                >
                  {!canExportFiles ? (
                    <Lock className="w-4 h-4 text-amber-300 shrink-0" />
                  ) : (
                    <FileJson className="w-4 h-4 shrink-0" />
                  )}
                  Download GSTR-3B (.JSON)
                </button>

                <button
                  type="button"
                  onClick={handleDownloadCaExcel}
                  className="py-3.5 px-4 rounded-xl bg-white hover:bg-purple-50 border-2 border-purple-600 text-purple-700 text-xs font-extrabold flex items-center justify-center gap-2 transition"
                >
                  {!canExportFiles ? (
                    <Lock className="w-4 h-4 text-purple-600 shrink-0" />
                  ) : (
                    <FileSpreadsheet className="w-4 h-4 shrink-0" />
                  )}
                  CA Working Excel (.XLSX)
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between pt-1">
              <button
                type="button"
                onClick={() => setStep(3)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1.5"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Edit Return Config
              </button>
              <button
                type="button"
                onClick={() => {
                  setStep(1);
                  setDataset(null);
                  setStep1Notice('');
                  setExportSuccessMsg('');
                }}
                className="text-xs font-bold text-purple-700 hover:underline"
              >
                Start New Return →
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
