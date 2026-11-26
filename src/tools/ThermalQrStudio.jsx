import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import QRCode from 'qrcode';
import {
  Printer,
  Upload,
  Sparkles,
  Download,
  CheckCircle2,
  AlertTriangle,
  Layers,
  Save,
  QrCode,
  FileText,
} from 'lucide-react';
import {
  CROP_PRESETS,
  extractPdfBuffersFromFiles,
  generateSampleShippingLabelsPdf,
  cropAndMergeThermalLabels,
  triggerBlobDownload,
} from '../utils/pdfEngine';

const TEMPLATE_STORAGE_KEY = 'sellgst_pro_brand_qr_template_v1';

export default function ThermalQrStudio() {
  const fileInputRef = useRef(null);

  const [pdfBuffers, setPdfBuffers] = useState([]);
  const [loadedFileNames, setLoadedFileNames] = useState([]);
  const [presetKey, setPresetKey] = useState('meesho_thermal');
  const [outputLayout, setOutputLayout] = useState('4x6');
  const [trim, setTrim] = useState({ top: 2, bottom: 54, left: 2, right: 2 });
  const [footerNote, setFooterNote] = useState('');

  // Thank You Card & Store QR Config
  const [attachQrCard, setAttachQrCard] = useState(true);
  const [storeName, setStoreName] = useState('SELLGST-PRO STORE');
  const [placement, setPlacement] = useState('bottom_strip');
  const [headline, setHeadline] = useState('Thank You for Shopping With Us!');
  const [qrUrl, setQrUrl] = useState('https://sellgst-pro.pages.dev');
  const [subtext, setSubtext] = useState('Scan QR for 5★ Review, Warranty & WhatsApp Support');

  const [liveQrDataUrl, setLiveQrDataUrl] = useState('');
  const [processing, setProcessing] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [templateSavedToast, setTemplateSavedToast] = useState(false);

  // Load saved Brand QR template on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem(TEMPLATE_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.storeName) setStoreName(parsed.storeName);
        if (parsed.headline) setHeadline(parsed.headline);
        if (parsed.qrUrl) setQrUrl(parsed.qrUrl);
        if (parsed.subtext) setSubtext(parsed.subtext);
        if (parsed.placement) setPlacement(parsed.placement);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  // Live QR preview generator
  useEffect(() => {
    let active = true;
    QRCode.toDataURL(qrUrl.trim() || 'https://sellgst-pro.pages.dev', {
      width: 180,
      margin: 1,
      color: { dark: '#1e1b4b', light: '#ffffff' },
    })
      .then((url) => {
        if (active) setLiveQrDataUrl(url);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [qrUrl]);

  const handlePresetChange = (key) => {
    setPresetKey(key);
    const preset = CROP_PRESETS[key];
    if (preset) {
      setTrim({
        top: preset.top,
        bottom: preset.bottom,
        left: preset.left,
        right: preset.right,
      });
    }
  };

  const handleFilesSelected = async (fileList) => {
    setErrorMsg('');
    setStatusMsg('');
    try {
      const extracted = await extractPdfBuffersFromFiles(fileList);
      if (!extracted.length) {
        setErrorMsg('No valid .PDF files found inside selection. Please upload a .PDF or .ZIP.');
        return;
      }
      setPdfBuffers(extracted);
      setLoadedFileNames(extracted.map((f) => f.name));
      setStatusMsg(`Loaded ${extracted.length} label PDF(s) in browser RAM — ready to print!`);
    } catch (err) {
      setErrorMsg(err?.message || 'Could not read uploaded file(s).');
    }
  };

  const handleLoadSamplePdf = () => {
    setErrorMsg('');
    const sampleBuf = generateSampleShippingLabelsPdf('Meesho', 3);
    setPdfBuffers([{ name: 'Sample_Meesho_3Labels.pdf', buffer: sampleBuf }]);
    setLoadedFileNames(['Sample_Meesho_3Labels.pdf (3 Pages)']);
    setStatusMsg('Sample 3-page Meesho shipping label PDF loaded in RAM! Click Download below.');
  };

  const handleSaveTemplate = () => {
    localStorage.setItem(
      TEMPLATE_STORAGE_KEY,
      JSON.stringify({ storeName, headline, qrUrl, subtext, placement })
    );
    setTemplateSavedToast(true);
    setTimeout(() => setTemplateSavedToast(false), 2500);
  };

  const handleGenerateAndDownload = async () => {
    setErrorMsg('');
    setStatusMsg('');

    let activeBuffers = pdfBuffers;
    if (!activeBuffers.length) {
      // Auto-load sample if user clicks download immediately so it never fails blankly
      const sampleBuf = generateSampleShippingLabelsPdf('Meesho', 2);
      activeBuffers = [{ name: 'Sample_Thermal_Labels.pdf', buffer: sampleBuf }];
      setPdfBuffers(activeBuffers);
      setLoadedFileNames(['Sample_Thermal_Labels.pdf']);
    }

    setProcessing(true);
    try {
      const result = await cropAndMergeThermalLabels({
        pdfBuffers: activeBuffers,
        trim,
        outputLayout,
        attachQrCard,
        qrConfig: {
          storeName,
          headline,
          subtext,
          qrUrl,
          placement,
        },
        footerNote,
      });

      const filename =
        outputLayout === '4x6'
          ? `SellGst-Pro_4x6_Thermal_QR_${result.totalLabelsProcessed}Labels.pdf`
          : `SellGst-Pro_A4_MultiLabel_${result.outputPageCount}Sheets.pdf`;

      triggerBlobDownload(result.pdfBytes, filename, 'application/pdf');
      setStatusMsg(
        `Success! Generated ${result.outputPageCount}-page print-ready PDF (${result.totalLabelsProcessed} labels processed in RAM).`
      );
    } catch (err) {
      setErrorMsg(err?.message || 'Failed to generate thermal PDF.');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Top Studio Header */}
      <div className="mb-6">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-purple-100 text-purple-700 text-[11px] font-extrabold uppercase tracking-wider mb-2">
          100% FREE FOREVER • NO SIGNUP NEEDED • BROWSER RAM
        </div>
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 flex items-center gap-2.5">
          <span className="w-9 h-9 rounded-xl bg-purple-600 text-white flex items-center justify-center shrink-0">
            <Printer className="w-5 h-5" />
          </span>
          4x6 Thermal Label, Thank You Card &amp; Store QR Studio
        </h1>
        <p className="text-xs sm:text-sm text-slate-600 mt-1.5">
          Auto-crop Meesho, Flipkart &amp; Amazon shipping labels (.PDF / .ZIP) and attach your custom Thank You + Review/WhatsApp QR sticker.
        </p>

        {/* Action Toolbar */}
        <div className="flex flex-wrap items-center gap-2.5 mt-4">
          <button
            type="button"
            onClick={handleLoadSamplePdf}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-900 text-xs font-extrabold transition"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-600" />
            Test with Sample Label PDF
          </button>

          <Link
            to="/tools/bulk-label-sorter"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white hover:bg-purple-50 border border-slate-200 text-slate-700 text-xs font-bold transition"
          >
            <Layers className="w-3.5 h-3.5 text-purple-600" />
            Bulk Label Sorter
          </Link>
        </div>
      </div>

      {errorMsg && (
        <div className="mb-5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {statusMsg && (
        <div className="mb-5 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{statusMsg}</span>
        </div>
      )}

      {/* Marked-Box Two-Column Studio Workspace */}
      <div className="studio-workspace p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* LEFT 7 COLUMNS: STEP 1 & STEP 2 CONTROLS */}
        <div className="lg:col-span-7 space-y-6">
          {/* Card 1: Upload & Crop Settings */}
          <div className="saas-card p-5 border-slate-200">
            <h2 className="text-sm font-extrabold text-slate-900">
              1. Upload Shipping Labels (.PDF or Meesho .ZIP)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5 mb-4">
              Your shipping label files never leave your device — processed 100% locally in browser memory.
            </p>

            {/* Dropzone */}
            <div
              onClick={() => fileInputRef.current?.click()}
              className="upload-dropzone rounded-2xl p-6 text-center cursor-pointer"
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.zip"
                multiple
                className="hidden"
                onChange={(e) => handleFilesSelected(e.target.files)}
              />
              <Upload className="w-8 h-8 text-purple-600 mx-auto mb-2" />
              <div className="text-xs sm:text-sm font-extrabold text-slate-900">
                {loadedFileNames.length > 0
                  ? `Loaded: ${loadedFileNames.join(', ')}`
                  : 'Tap or Drop Shipping Label .PDF / .ZIP File'}
              </div>
              <p className="text-[11px] text-slate-500 mt-1">
                Supports single or multi-page Meesho, Flipkart &amp; Amazon label PDFs and ZIP bundles
              </p>
            </div>

            {/* Crop Preset & Print Layout */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 mt-4">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Marketplace Crop Preset
                </label>
                <select
                  value={presetKey}
                  onChange={(e) => handlePresetChange(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800 bg-white outline-none focus:border-purple-500"
                >
                  {Object.values(CROP_PRESETS).map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Print Output Format
                </label>
                <select
                  value={outputLayout}
                  onChange={(e) => setOutputLayout(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800 bg-white outline-none focus:border-purple-500"
                >
                  <option value="4x6">4×6 Inch Thermal Printer PDF</option>
                  <option value="a4_4up">A4 Sheet — 4 Labels per Page</option>
                  <option value="a4_6up">A4 Sheet — 6 Labels per Page</option>
                  <option value="a4_9up">A4 Sheet — 9 Labels per Page</option>
                </select>
              </div>
            </div>

            {/* 4-Side Trim % Controls */}
            <div className="grid grid-cols-4 gap-2.5 mt-3.5">
              {[
                ['top', 'Top Trim (%)'],
                ['bottom', 'Bottom Trim (%)'],
                ['left', 'Left Trim (%)'],
                ['right', 'Right Trim (%)'],
              ].map(([side, label]) => (
                <div key={side}>
                  <label className="block text-[10px] font-bold text-slate-600 mb-1">{label}</label>
                  <input
                    type="number"
                    min={0}
                    max={80}
                    value={trim[side]}
                    onChange={(e) =>
                      setTrim((prev) => ({ ...prev, [side]: Number(e.target.value) || 0 }))
                    }
                    className="w-full px-2.5 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-900 outline-none focus:border-purple-500"
                  />
                </div>
              ))}
            </div>

            {/* Custom Footer Note */}
            <div className="mt-3.5">
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Custom Label Footer / Handling Note (Optional)
              </label>
              <input
                type="text"
                value={footerNote}
                onChange={(e) => setFooterNote(e.target.value)}
                placeholder="e.g. HANDLE WITH CARE • RECORD UNBOXING VIDEO FOR RETURNS"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs text-slate-800 outline-none focus:border-purple-500"
              />
            </div>
          </div>

          {/* Card 2: Thank You Card & Store QR Sticker Merger */}
          <div className="saas-card p-5 border-slate-200">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-sm font-extrabold text-slate-900">
                  2. Thank You Card &amp; Store QR Sticker Merger
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Boost 5-star reviews and repeat orders by embedding your brand card + scannable QR on every 4×6 label.
                </p>
              </div>

              <label className="inline-flex items-center gap-2 cursor-pointer shrink-0 bg-purple-50 border border-purple-200 px-3 py-1.5 rounded-xl">
                <input
                  type="checkbox"
                  checked={attachQrCard}
                  onChange={(e) => setAttachQrCard(e.target.checked)}
                  className="accent-purple-600 w-4 h-4 rounded"
                />
                <span className="text-xs font-extrabold text-purple-800">Attach QR Card</span>
              </label>
            </div>

            <div className={`space-y-3.5 mt-4 ${!attachQrCard ? 'opacity-50 pointer-events-none' : ''}`}>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Your Store / Brand Name
                  </label>
                  <input
                    type="text"
                    value={storeName}
                    onChange={(e) => setStoreName(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-900 outline-none focus:border-purple-500"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    QR Merge Placement
                  </label>
                  <select
                    value={placement}
                    onChange={(e) => setPlacement(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800 bg-white outline-none focus:border-purple-500"
                  >
                    <option value="bottom_strip">Bottom Strip on Same 4×6 Label</option>
                    <option value="separate_sticker">Separate 4×6 Thank You Sticker Page</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Thank You Headline
                  </label>
                  <input
                    type="text"
                    value={headline}
                    onChange={(e) => setHeadline(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-900 outline-none focus:border-purple-500"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    QR Link (Review / WhatsApp / Store URL)
                  </label>
                  <input
                    type="url"
                    value={qrUrl}
                    onChange={(e) => setQrUrl(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs text-slate-800 outline-none focus:border-purple-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Offer / Support Message Below Headline
                </label>
                <input
                  type="text"
                  value={subtext}
                  onChange={(e) => setSubtext(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs text-slate-800 outline-none focus:border-purple-500"
                />
              </div>

              <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                <span className="text-[11px] text-slate-500">
                  {templateSavedToast
                    ? '✓ Brand QR Template saved to device!'
                    : 'Saves locally in your browser storage'}
                </span>
                <button
                  type="button"
                  onClick={handleSaveTemplate}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 hover:border-purple-300 bg-slate-50 hover:bg-purple-50 text-xs font-bold text-slate-800 transition"
                >
                  <Save className="w-3.5 h-3.5 text-purple-600" />
                  Save Brand QR Template
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT 5 COLUMNS: LIVE 4x6 THERMAL PREVIEW (300 DPI READY) */}
        <div className="lg:col-span-5 flex flex-col justify-between">
          <div className="saas-card p-5 border-purple-200 bg-slate-50/60">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h3 className="text-sm font-extrabold text-slate-900">
                  Live 4×6 Thermal Preview
                </h3>
                <p className="text-[11px] text-slate-500">
                  Real-time visual layout before printing
                </p>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-purple-100 text-purple-700 text-[10px] font-extrabold">
                300 DPI READY
              </span>
            </div>

            {/* Simulated Thermal Label Sheet */}
            <div className="bg-white border-2 border-slate-900 rounded-xl p-3.5 shadow-md max-w-[330px] mx-auto my-3">
              {/* Courier Top Header */}
              <div className="bg-slate-900 text-white px-2.5 py-1.5 rounded flex items-center justify-between text-[10px] font-extrabold tracking-wider">
                <span>EXPRESS COURIER • PREPAID</span>
                <span>4×6 THERMAL</span>
              </div>

              {/* Recipient Address Block */}
              <div className="py-2.5 px-1 border-b border-slate-200">
                <div className="text-[9px] font-extrabold uppercase text-slate-400">
                  DELIVER TO:
                </div>
                <div className="text-xs font-extrabold text-slate-900 mt-0.5">
                  Aarav Sharma • +91 98000 00000
                </div>
                <div className="text-[10px] text-slate-600 leading-snug">
                  Flat 402, Green Valley Residency, Sector 14
                  <br />
                  Mumbai, Maharashtra — 400053
                </div>
              </div>

              {/* Barcode Graphic */}
              <div className="py-2.5 border-b border-slate-200 text-center">
                <div className="flex items-center justify-center gap-[2px] h-9 px-3">
                  {[...Array(38)].map((_, idx) => (
                    <span
                      key={idx}
                      className={`h-full bg-slate-900 ${idx % 3 === 0 ? 'w-[3px]' : 'w-[1.5px]'}`}
                    />
                  ))}
                </div>
                <div className="text-[10px] font-mono font-bold text-slate-800 mt-1">
                  AWB: VLM9823410921
                </div>
              </div>

              {/* SKU & Order Meta */}
              <div className="py-2 text-[10px] text-slate-700 space-y-0.5">
                <div className="font-extrabold text-slate-900">
                  SKU: SKU-WLC-PRO-01 &nbsp;|&nbsp; QTY: 1
                </div>
                <div>Order ID: ORD-2026-88101</div>
                <div>Weight: 0.45 KG &nbsp;|&nbsp; Surface</div>
              </div>

              {footerNote.trim() && (
                <div className="mt-1.5 px-2 py-1 rounded bg-slate-100 text-[9px] font-extrabold text-slate-700 uppercase truncate">
                  {footerNote}
                </div>
              )}

              {/* Embedded Thank You + QR Strip */}
              {attachQrCard && (
                <div className="mt-2.5 p-2.5 rounded-lg border-2 border-purple-400 bg-purple-50/60 flex items-center justify-between gap-2.5">
                  <div className="min-w-0 flex-1">
                    <div className="text-[9px] font-extrabold uppercase tracking-wider text-purple-700 truncate">
                      {storeName || 'SELLGST-PRO STORE'}
                    </div>
                    <div className="text-[11px] font-extrabold text-slate-900 leading-tight mt-0.5">
                      {headline || 'Thank You for Shopping With Us!'}
                    </div>
                    <p className="text-[9px] text-slate-600 leading-tight mt-1 line-clamp-2">
                      {subtext}
                    </p>
                    <div className="text-[9px] font-extrabold text-emerald-700 mt-1">
                      ★★★★★ Rate 5 Stars • Scan QR →
                    </div>
                  </div>

                  <div className="w-16 h-16 bg-white p-1 rounded-lg border border-purple-200 shrink-0 flex items-center justify-center">
                    {liveQrDataUrl ? (
                      <img
                        src={liveQrDataUrl}
                        alt="Live Store QR"
                        className="w-full h-full object-contain"
                      />
                    ) : (
                      <QrCode className="w-8 h-8 text-purple-700" />
                    )}
                  </div>
                </div>
              )}
            </div>

            <p className="text-[11px] text-center text-slate-500 mt-2">
              {loadedFileNames.length > 0
                ? `Ready with ${loadedFileNames.length} uploaded file(s)`
                : 'Ready • Upload a PDF/ZIP or click "Test with Sample Label PDF"'}
            </p>

            <button
              type="button"
              disabled={processing}
              onClick={handleGenerateAndDownload}
              className="mt-4 w-full py-3.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs sm:text-sm font-extrabold shadow-lg shadow-purple-200 flex items-center justify-center gap-2 transition disabled:opacity-60"
            >
              <Download className="w-4 h-4" />
              {processing ? 'Building 300 DPI PDF...' : 'Download Print-Ready PDF'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
