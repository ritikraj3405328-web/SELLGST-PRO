import React, { useRef, useState } from 'react';
import {
  Scissors,
  Sparkles,
  Download,
  CheckCircle2,
  AlertTriangle,
  Package,
} from 'lucide-react';
import {
  CROP_PRESETS,
  extractPdfBuffersFromFiles,
  generateSampleShippingLabelsPdf,
  cropAndMergeThermalLabels,
  triggerBlobDownload,
} from '../utils/pdfEngine';
import { validateUploadedFiles } from '../utils/security';

export default function FlipkartAmazonCrop() {
  const fileInputRef = useRef(null);

  const [portalMode, setPortalMode] = useState('flipkart'); // 'flipkart' | 'amazon' | 'blinkit'
  const [pdfBuffers, setPdfBuffers] = useState([]);
  const [loadedNames, setLoadedNames] = useState([]);
  const [outputLayout, setOutputLayout] = useState('4x6');
  const [trim, setTrim] = useState({
    top: CROP_PRESETS.flipkart_thermal.top,
    bottom: CROP_PRESETS.flipkart_thermal.bottom,
    left: CROP_PRESETS.flipkart_thermal.left,
    right: CROP_PRESETS.flipkart_thermal.right,
  });
  const [footerNote, setFooterNote] = useState('Handle With Care • Thank You for Your Order!');
  const [attachQr, setAttachQr] = useState(false);
  const [storeName, setStoreName] = useState('SELLGST-PRO SELLER');
  const [qrLink, setQrLink] = useState('https://sellgst-pro.pages.dev/');

  const [processing, setProcessing] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const handlePortalSwitch = (nextPortal) => {
    setPortalMode(nextPortal);
    const preset =
      nextPortal === 'amazon'
        ? CROP_PRESETS.amazon_fba
        : nextPortal === 'blinkit'
        ? CROP_PRESETS.blinkit_label
        : CROP_PRESETS.flipkart_thermal;
    setTrim({
      top: preset.top,
      bottom: preset.bottom,
      left: preset.left,
      right: preset.right,
    });
    setStatusMsg('');
    setErrorMsg('');
  };

  const portalDisplayName =
    portalMode === 'amazon' ? 'Amazon' : portalMode === 'blinkit' ? 'Blinkit' : 'Flipkart';

  const handleFilesSelected = async (fileList) => {
    setErrorMsg('');
    setStatusMsg('');
    const check = validateUploadedFiles(fileList, {
      allowedExtensions: ['pdf', 'zip'],
      maxSizeMb: 25,
    });
    if (!check.valid) {
      setErrorMsg(check.error);
      return;
    }
    try {
      const extracted = await extractPdfBuffersFromFiles(check.files);
      if (!extracted.length) {
        setErrorMsg(`Please select a valid ${portalDisplayName} shipping label .PDF or .ZIP.`);
        return;
      }
      setPdfBuffers(extracted);
      setLoadedNames(extracted.map((f) => f.name));
      setStatusMsg(`Loaded ${extracted.length} label file(s) in browser RAM.`);
    } catch (err) {
      setErrorMsg(err?.message || 'Unable to read label file.');
    }
  };

  const handleLoadSample = () => {
    setErrorMsg('');
    const buf = generateSampleShippingLabelsPdf(portalDisplayName, 3);
    setPdfBuffers([{ name: `${portalDisplayName}_Sample_Labels.pdf`, buffer: buf }]);
    setLoadedNames([`${portalDisplayName}_Sample_Labels.pdf (3 Labels)`]);
    setStatusMsg(`Sample ${portalDisplayName} 3-label PDF loaded in RAM! Click Crop & Download below.`);
  };

  const handleCropAndDownload = async () => {
    setErrorMsg('');
    setStatusMsg('');

    let activeBuffers = pdfBuffers;
    if (!activeBuffers.length) {
      const buf = generateSampleShippingLabelsPdf(portalDisplayName, 3);
      activeBuffers = [{ name: `${portalDisplayName}_Sample.pdf`, buffer: buf }];
      setPdfBuffers(activeBuffers);
      setLoadedNames([`${portalDisplayName}_Sample.pdf`]);
    }

    setProcessing(true);
    try {
      const res = await cropAndMergeThermalLabels({
        pdfBuffers: activeBuffers,
        trim,
        outputLayout,
        attachQrCard: attachQr,
        qrConfig: {
          storeName,
          headline: 'Thank You for Shopping With Us!',
          subtext: 'Scan QR for 5★ Review & Support',
          qrUrl: qrLink,
          placement: 'bottom_strip',
        },
        footerNote,
      });

      triggerBlobDownload(
        res.pdfBytes,
        `SellGst-Pro_${portalDisplayName}_Cropped_${res.totalLabelsProcessed}Labels.pdf`,
        'application/pdf'
      );
      setStatusMsg(
        `Cropped ${res.totalLabelsProcessed} ${portalDisplayName} labels into ${res.outputPageCount} printable page(s)!`
      );
    } catch (err) {
      setErrorMsg(err?.message || 'Failed to crop shipping labels.');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-3 sm:px-6 lg:px-8 py-8 w-full">
      <div className="mb-6">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-100 text-blue-700 text-[11px] font-extrabold uppercase tracking-wider mb-2">
          100% FREE FOREVER • FLIPKART, AMAZON FBA &amp; BLINKIT
        </div>
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 flex items-center gap-2.5">
          <span className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0">
            <Scissors className="w-5 h-5" />
          </span>
          Flipkart, Amazon FBA &amp; Blinkit Label Cropper
        </h1>
        <p className="text-xs sm:text-sm text-slate-600 mt-1.5">
          Auto-trim Flipkart center shipping labels, Amazon EasyShip/FBA PDFs, and Blinkit manifests for 4×6 thermal printers or A4 sheets.
        </p>

        {/* Portal Switcher + Sample Button */}
        <div className="flex flex-wrap items-center gap-2.5 mt-4">
          <div className="inline-flex flex-wrap p-1 rounded-xl bg-slate-100 border border-slate-200 gap-1">
            <button
              type="button"
              onClick={() => handlePortalSwitch('flipkart')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-extrabold transition ${
                portalMode === 'flipkart'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-700 hover:text-blue-700'
              }`}
            >
              Flipkart Preset
            </button>
            <button
              type="button"
              onClick={() => handlePortalSwitch('amazon')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-extrabold transition ${
                portalMode === 'amazon'
                  ? 'bg-amber-600 text-white shadow-sm'
                  : 'text-slate-700 hover:text-amber-700'
              }`}
            >
              Amazon FBA / EasyShip
            </button>
            <button
              type="button"
              onClick={() => handlePortalSwitch('blinkit')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-extrabold transition ${
                portalMode === 'blinkit'
                  ? 'bg-yellow-500 text-slate-950 shadow-sm'
                  : 'text-slate-700 hover:text-amber-700'
              }`}
            >
              Blinkit / Myntra
            </button>
          </div>

          <button
            type="button"
            onClick={handleLoadSample}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-900 text-xs font-extrabold transition"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-600" />
            Test with Sample {portalDisplayName} PDF
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="mb-4 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {statusMsg && (
        <div className="mb-4 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{statusMsg}</span>
        </div>
      )}

      <div className="studio-workspace p-4 sm:p-7 space-y-5">
        <div
          onClick={() => fileInputRef.current?.click()}
          className="upload-dropzone rounded-2xl p-8 text-center cursor-pointer"
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.zip"
            multiple
            className="hidden"
            onChange={(e) => handleFilesSelected(e.target.files)}
          />
          <Package className="w-10 h-10 text-blue-600 mx-auto mb-2.5" />
          <div className="text-sm font-extrabold text-slate-900">
            {loadedNames.length > 0
              ? `Loaded: ${loadedNames.join(', ')}`
              : `Tap or Drop ${portalDisplayName} Label .PDF or .ZIP`}
          </div>
          <p className="text-xs text-slate-500 mt-1">
            100% Browser RAM Processing — Zero server upload
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              Print Paper Format
            </label>
            <select
              value={outputLayout}
              onChange={(e) => setOutputLayout(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800 bg-white outline-none focus:border-purple-500"
            >
              <option value="4x6">4×6 Inch Thermal Printer PDF</option>
              <option value="a4_4up">A4 Sheet (4 Labels per Page)</option>
              <option value="a4_6up">A4 Sheet (6 Labels per Page)</option>
              <option value="a4_9up">A4 Sheet (9 Labels per Page)</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              Custom Label Footer Note
            </label>
            <input
              type="text"
              value={footerNote}
              onChange={(e) => setFooterNote(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs text-slate-800 outline-none focus:border-purple-500"
            />
          </div>
        </div>

        <div className="grid grid-cols-4 gap-3">
          {[
            ['top', 'Top Trim (%)'],
            ['bottom', 'Bottom Trim (%)'],
            ['left', 'Left Trim (%)'],
            ['right', 'Right Trim (%)'],
          ].map(([side, label]) => (
            <div key={side}>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">{label}</label>
              <input
                type="number"
                min={0}
                max={80}
                value={trim[side]}
                onChange={(e) =>
                  setTrim((prev) => ({ ...prev, [side]: Number(e.target.value) || 0 }))
                }
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-900 outline-none focus:border-purple-500"
              />
            </div>
          ))}
        </div>

        <div className="p-4 rounded-2xl bg-purple-50/60 border border-purple-100 space-y-3">
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={attachQr}
              onChange={(e) => setAttachQr(e.target.checked)}
              className="accent-purple-600 w-4 h-4 rounded"
            />
            <span className="text-xs font-extrabold text-purple-900">
              Attach Thank You + Store Review QR Strip on 4×6 Labels
            </span>
          </label>

          {attachQr && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <input
                type="text"
                value={storeName}
                onChange={(e) => setStoreName(e.target.value)}
                placeholder="Your Store Name"
                className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold outline-none focus:border-purple-500"
              />
              <input
                type="url"
                value={qrLink}
                onChange={(e) => setQrLink(e.target.value)}
                placeholder="https://sellgst-pro.pages.dev/"
                className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs outline-none focus:border-purple-500"
              />
            </div>
          )}
        </div>

        <button
          type="button"
          disabled={processing}
          onClick={handleCropAndDownload}
          className="w-full py-3.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs sm:text-sm font-extrabold shadow-lg shadow-purple-200 flex items-center justify-center gap-2 transition disabled:opacity-60"
        >
          <Download className="w-4 h-4" />
          {processing
            ? 'Cropping Labels in Browser RAM...'
            : `Crop & Download ${portalDisplayName} Labels PDF`}
        </button>
      </div>
    </div>
  );
}
