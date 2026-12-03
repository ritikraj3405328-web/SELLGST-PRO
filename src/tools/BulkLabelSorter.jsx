import React, { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Layers,
  FolderUp,
  Sparkles,
  Printer,
  Download,
  CheckCircle2,
  AlertTriangle,
  PackageCheck,
} from 'lucide-react';
import {
  extractPdfBuffersFromFiles,
  generateSampleShippingLabelsPdf,
  sortAndImposeBulkLabels,
  triggerBlobDownload,
} from '../utils/pdfEngine';
import { validateUploadedFiles } from '../utils/security';

export default function BulkLabelSorter() {
  const fileInputRef = useRef(null);

  const [pdfBuffers, setPdfBuffers] = useState([]);
  const [fileNames, setFileNames] = useState([]);
  const [cropPresetKey, setCropPresetKey] = useState('meesho_thermal');
  const [sortBy, setSortBy] = useState('courier_sku');
  const [outputLayout, setOutputLayout] = useState('4x6');
  const [includeInvoice, setIncludeInvoice] = useState(false);

  const [processing, setProcessing] = useState(false);
  const [groupSummary, setGroupSummary] = useState([]);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const handleFilesSelected = async (fileList) => {
    setErrorMsg('');
    setStatusMsg('');
    setGroupSummary([]);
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
        setErrorMsg('Please drop marketplace .ZIP bundles or .PDF label files.');
        return;
      }
      setPdfBuffers(extracted);
      setFileNames(extracted.map((f) => f.name));
      setStatusMsg(`Extracted ${extracted.length} PDF file(s) into browser RAM.`);
    } catch (err) {
      setErrorMsg(err?.message || 'Could not extract uploaded files.');
    }
  };

  const handleLoadSampleMultiCourier = () => {
    setErrorMsg('');
    setGroupSummary([]);
    const buf1 = generateSampleShippingLabelsPdf('Meesho', 4);
    const buf2 = generateSampleShippingLabelsPdf('Flipkart', 2);
    setPdfBuffers([
      { name: 'Valmo_Meesho_Batch.pdf', buffer: buf1 },
      { name: 'Delhivery_Flipkart_Batch.pdf', buffer: buf2 },
    ]);
    setFileNames(['Valmo_Meesho_Batch.pdf (4 labels)', 'Delhivery_Flipkart_Batch.pdf (2 labels)']);
    setStatusMsg('Loaded 6 multi-courier sample labels in RAM! Click Sort & Download below.');
  };

  const handleSortAndDownload = async () => {
    setErrorMsg('');
    setStatusMsg('');

    let activeBuffers = pdfBuffers;
    if (!activeBuffers.length) {
      const buf = generateSampleShippingLabelsPdf('Meesho', 4);
      activeBuffers = [{ name: 'Sample_Bulk_Labels.pdf', buffer: buf }];
      setPdfBuffers(activeBuffers);
      setFileNames(['Sample_Bulk_Labels.pdf (4 labels)']);
    }

    setProcessing(true);
    try {
      const res = await sortAndImposeBulkLabels({
        pdfBuffers: activeBuffers,
        sortBy,
        outputLayout,
        cropPresetKey,
        includeInvoice,
      });

      setGroupSummary(res.summaryGroups || []);
      const filename =
        outputLayout === '4x6'
          ? `SellGst-Pro_Sorted_4x6_${res.totalLabelsProcessed}Labels.pdf`
          : `SellGst-Pro_Sorted_${outputLayout.toUpperCase()}_${res.outputPageCount}Sheets.pdf`;

      triggerBlobDownload(res.pdfBytes, filename, 'application/pdf');
      setStatusMsg(
        `Sorted ${res.totalLabelsProcessed} labels into ${res.outputPageCount} printable page(s) and downloaded PDF!`
      );
    } catch (err) {
      setErrorMsg(err?.message || 'Sorting failed. Please check your label PDFs.');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-3 sm:px-6 lg:px-8 py-8 w-full">
      <div className="mb-6">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-purple-100 text-purple-700 text-[11px] font-extrabold uppercase tracking-wider mb-2">
          100% FREE FOREVER • REAL PDF TEXT COURIER &amp; SKU AUTO-SORTER
        </div>
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 flex items-center gap-2.5">
          <span className="w-9 h-9 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
            <Layers className="w-5 h-5" />
          </span>
          Bulk Shipping Label Sorter &amp; Multi-Label Maker (4 / 6 / 9 per A4)
        </h1>
        <p className="text-xs sm:text-sm text-slate-600 mt-1.5">
          Auto-extract Meesho, Flipkart, Amazon &amp; Blinkit .ZIP / .PDF files, read actual Courier Partners &amp; SKUs from PDF text, and print on 4×6 Thermal or A4 sheets.
        </p>

        <div className="flex flex-wrap items-center gap-2.5 mt-4">
          <button
            type="button"
            onClick={handleLoadSampleMultiCourier}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-900 text-xs font-extrabold transition"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-600" />
            Load 1-Click Sample Multi-Courier PDF
          </button>

          <Link
            to="/tools/thermal-qr-studio"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white hover:bg-purple-50 border border-slate-200 text-slate-700 text-xs font-bold transition"
          >
            <Printer className="w-3.5 h-3.5 text-purple-600" />
            4×6 Thermal + QR Studio
          </Link>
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
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              Marketplace Crop Mode
            </label>
            <select
              value={cropPresetKey}
              onChange={(e) => setCropPresetKey(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800 bg-white outline-none focus:border-purple-500"
            >
              <option value="meesho_thermal">Meesho (Auto-Crop Thermal)</option>
              <option value="flipkart_thermal">Flipkart (Center Label Crop)</option>
              <option value="amazon_fba">Amazon EasyShip / FBA</option>
              <option value="blinkit_label">Blinkit / Quick-Commerce</option>
              <option value="myntra_label">Myntra / Nykaa Label</option>
              <option value="full_page">No Crop (Full Page)</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              Auto-Sort Labels By
            </label>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800 bg-white outline-none focus:border-purple-500"
            >
              <option value="courier_sku">Courier Partner + SKU</option>
              <option value="courier_only">Courier Partner Only</option>
              <option value="sku_only">SKU Code Only (Batch Pick)</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              Print Paper Layout
            </label>
            <select
              value={outputLayout}
              onChange={(e) => setOutputLayout(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800 bg-white outline-none focus:border-purple-500"
            >
              <option value="4x6">4×6 Inch Thermal Printer</option>
              <option value="a4_4up">A4 Sheet (4 Labels / Page)</option>
              <option value="a4_6up">A4 Sheet (6 Labels / Page)</option>
              <option value="a4_9up">A4 Sheet (9 Labels / Page)</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              Tax Invoice Handling
            </label>
            <select
              value={includeInvoice ? 'keep' : 'crop'}
              onChange={(e) => setIncludeInvoice(e.target.value === 'keep')}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800 bg-white outline-none focus:border-purple-500"
            >
              <option value="crop">Crop Shipping Label Only</option>
              <option value="keep">Keep Shipping Label + Invoice</option>
            </select>
          </div>
        </div>

        <div
          onClick={() => fileInputRef.current?.click()}
          className="upload-dropzone rounded-2xl p-8 sm:p-10 text-center cursor-pointer"
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.zip"
            multiple
            className="hidden"
            onChange={(e) => handleFilesSelected(e.target.files)}
          />
          <FolderUp className="w-10 h-10 text-amber-500 mx-auto mb-2.5" />
          <div className="text-sm font-extrabold text-slate-900">
            {fileNames.length > 0
              ? `Ready: ${fileNames.join(' • ')}`
              : 'Drop Marketplace .ZIP Bundles or Multiple .PDF Label Files Here'}
          </div>
          <p className="text-xs text-slate-500 mt-1">
            100% Browser RAM Processing — Reads actual Courier Partners (Valmo, Shadowfax, Delhivery, Xpressbees, Ekart, Blue Dart) &amp; SKUs from PDF text
          </p>
        </div>

        {groupSummary.length > 0 && (
          <div className="p-4 rounded-2xl bg-purple-50/70 border border-purple-200">
            <div className="text-xs font-extrabold text-purple-900 mb-2 flex items-center gap-1.5">
              <PackageCheck className="w-4 h-4 text-purple-600" />
              Auto-Grouped Packing Manifest Summary:
            </div>
            <div className="flex flex-wrap gap-2">
              {groupSummary.map((g) => (
                <span
                  key={g.label}
                  className="px-3 py-1.5 rounded-xl bg-white border border-purple-200 text-xs font-bold text-slate-800"
                >
                  {g.label}: <strong className="text-purple-700">{g.count}</strong>
                </span>
              ))}
            </div>
          </div>
        )}

        <button
          type="button"
          disabled={processing}
          onClick={handleSortAndDownload}
          className="w-full py-3.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs sm:text-sm font-extrabold shadow-lg shadow-purple-200 flex items-center justify-center gap-2 transition disabled:opacity-60"
        >
          <Download className="w-4 h-4" />
          {processing
            ? 'Extracting, Sorting & Imposing Labels...'
            : 'Sort, Group & Download Printable Labels PDF'}
        </button>
      </div>
    </div>
  );
}
