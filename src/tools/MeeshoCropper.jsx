import React, { useRef, useState } from 'react';
import {
  Scissors,
  Package,
  Sparkles,
  Download,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import {
  extractPdfBuffersFromFiles,
  generateSampleShippingLabelsPdf,
  sortAndImposeBulkLabels,
  triggerBlobDownload,
} from '../utils/pdfEngine';
import { validateUploadedFiles } from '../utils/security';

export default function MeeshoCropper() {
  const fileInputRef = useRef(null);

  const [pdfBuffers, setPdfBuffers] = useState([]);
  const [loadedNames, setLoadedNames] = useState([]);
  const [outputLayout, setOutputLayout] = useState('4x6');
  const [includeInvoice, setIncludeInvoice] = useState(false);
  const [sortBy, setSortBy] = useState('courier_sku');
  const [footerNote, setFooterNote] = useState('Thank you for shopping with us!');
  const [qrLink, setQrLink] = useState('https://sellgst-pro.pages.dev/');

  const [processing, setProcessing] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const handleFiles = async (fileList) => {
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
        setErrorMsg('Please select a valid Meesho shipping label .PDF or .ZIP file.');
        return;
      }
      setPdfBuffers(extracted);
      setLoadedNames(extracted.map((f) => f.name));
      setStatusMsg(`Loaded ${extracted.length} Meesho label file(s) in browser RAM.`);
    } catch (err) {
      setErrorMsg(err?.message || 'Unable to read Meesho file.');
    }
  };

  const handleSampleTest = () => {
    setErrorMsg('');
    const sampleBuf = generateSampleShippingLabelsPdf('Meesho', 4);
    setPdfBuffers([{ name: 'Meesho_Orders_Sample.pdf', buffer: sampleBuf }]);
    setLoadedNames(['Meesho_Orders_Sample.pdf (4 Labels)']);
    setStatusMsg('Sample Meesho 4-label PDF loaded in RAM! Click Crop & Download below.');
  };

  const handleCropAndDownload = async () => {
    setErrorMsg('');
    setStatusMsg('');

    let activeBuffers = pdfBuffers;
    if (!activeBuffers.length) {
      const sampleBuf = generateSampleShippingLabelsPdf('Meesho', 3);
      activeBuffers = [{ name: 'Meesho_Sample.pdf', buffer: sampleBuf }];
      setPdfBuffers(activeBuffers);
      setLoadedNames(['Meesho_Sample.pdf']);
    }

    setProcessing(true);
    try {
      const res = await sortAndImposeBulkLabels({
        pdfBuffers: activeBuffers,
        sortBy,
        outputLayout,
        cropPresetKey: 'meesho_thermal',
        includeInvoice,
        footerNote,
        qrLink,
      });

      triggerBlobDownload(
        res.pdfBytes,
        `SellGst-Pro_Meesho_Cropped_${res.totalLabelsProcessed}Labels.pdf`,
        'application/pdf'
      );
      setStatusMsg(
        `Cropped & sorted ${res.totalLabelsProcessed} Meesho labels (${res.outputPageCount} pages) in browser RAM!`
      );
    } catch (err) {
      setErrorMsg(err?.message || 'Failed to crop Meesho labels.');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-3 sm:px-6 lg:px-8 py-8 w-full">
      <div className="mb-6">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-pink-100 text-pink-700 text-[11px] font-extrabold uppercase tracking-wider mb-2">
          100% FREE FOREVER • MEESHO .PDF &amp; .ZIP SUPPORT
        </div>
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 flex items-center gap-2.5">
          <span className="w-9 h-9 rounded-xl bg-pink-600 text-white flex items-center justify-center shrink-0">
            <Scissors className="w-5 h-5" />
          </span>
          Meesho Label Sorter &amp; Cropper
        </h1>
        <p className="text-xs sm:text-sm text-slate-600 mt-1.5">
          Auto-crop Meesho shipping labels for 4×6 Thermal or A4 sheets &amp; sort by Courier Partner (Valmo, Shadowfax, Delhivery) + SKU.
        </p>

        <div className="mt-4">
          <button
            type="button"
            onClick={handleSampleTest}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-900 text-xs font-extrabold transition"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-600" />
            Test with Sample Label PDF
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
            onChange={(e) => handleFiles(e.target.files)}
          />
          <Package className="w-10 h-10 text-amber-600 mx-auto mb-2.5" />
          <div className="text-sm font-extrabold text-slate-900">
            {loadedNames.length > 0
              ? `Loaded: ${loadedNames.join(', ')}`
              : 'Tap or Drop Meesho Shipping Label .PDF or .ZIP File'}
          </div>
          <p className="text-xs text-slate-500 mt-1">
            100% Browser RAM Processing — Your Meesho label file never leaves your device
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              Printer Format
            </label>
            <select
              value={outputLayout}
              onChange={(e) => setOutputLayout(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800 bg-white outline-none focus:border-purple-500"
            >
              <option value="4x6">Thermal Printer (4×6 Inch)</option>
              <option value="a4_4up">A4 Sheet (4 Labels per Page)</option>
              <option value="a4_6up">A4 Sheet (6 Labels per Page)</option>
              <option value="a4_9up">A4 Sheet (9 Labels per Page)</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              Include Tax Invoice
            </label>
            <select
              value={includeInvoice ? 'yes' : 'no'}
              onChange={(e) => setIncludeInvoice(e.target.value === 'yes')}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800 bg-white outline-none focus:border-purple-500"
            >
              <option value="no">No (Shipping Label Only — Recommended)</option>
              <option value="yes">Yes (Keep Full Page with Invoice)</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              Sort Labels By
            </label>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800 bg-white outline-none focus:border-purple-500"
            >
              <option value="courier_sku">Courier Partner + SKU</option>
              <option value="courier_only">Courier Partner Only</option>
              <option value="sku_only">SKU Code Only</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              Custom Footer Text on Label
            </label>
            <input
              type="text"
              value={footerNote}
              onChange={(e) => setFooterNote(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs text-slate-800 outline-none focus:border-purple-500"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              Embed Store / Review QR Link (Optional)
            </label>
            <input
              type="url"
              value={qrLink}
              onChange={(e) => setQrLink(e.target.value)}
              placeholder="https://sellgst-pro.pages.dev/"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs text-slate-800 outline-none focus:border-purple-500"
            />
          </div>
        </div>

        <button
          type="button"
          disabled={processing}
          onClick={handleCropAndDownload}
          className="w-full py-3.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs sm:text-sm font-extrabold shadow-lg shadow-purple-200 flex items-center justify-center gap-2 transition disabled:opacity-60"
        >
          <Download className="w-4 h-4" />
          {processing ? 'Cropping & Sorting Meesho Labels...' : 'Crop, Sort & Download Meesho Labels PDF'}
        </button>
      </div>
    </div>
  );
}
