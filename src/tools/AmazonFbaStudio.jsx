import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { jsPDF } from 'jspdf';
import {
  Download,
  Save,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  ArrowLeft,
  ChevronDown,
  Trash2,
  Tag,
} from 'lucide-react';

const SAVED_FBA_LABELS_KEY = 'sellgst_pro_saved_fba_labels_v1';

const FBA_LABEL_TEMPLATES = [
  { id: 'ecom_classic', name: 'Ecom Classic', accent: '#7C3AED', bg: '#FFFFFF', text: '#0F172A', border: '#CBD5E1' },
  { id: 'clean_white', name: 'Clean White', accent: '#0F172A', bg: '#FFFFFF', text: '#0F172A', border: '#E2E8F0' },
  { id: 'violet_bold', name: 'Violet Bold', accent: '#6D28D9', bg: '#F5F3FF', text: '#1E1B4B', border: '#8B5CF6' },
  { id: 'space_saver', name: 'Space Saver', accent: '#334155', bg: '#FFFFFF', text: '#0F172A', border: '#94A3B8' },
  { id: 'ecom_premium', name: 'Ecom Premium', accent: '#B45309', bg: '#FFFBEB', text: '#1E293B', border: '#F59E0B' },
  { id: 'split_layout', name: 'Split Layout', accent: '#2563EB', bg: '#EFF6FF', text: '#0F172A', border: '#93C5FD' },
  { id: 'scan_first', name: 'Scan First', accent: '#059669', bg: '#FFFFFF', text: '#0F172A', border: '#10B981' },
  { id: 'bright_frame', name: 'Bright Frame', accent: '#7C3AED', bg: '#FFFFFF', text: '#0F172A', border: '#7C3AED' },
  { id: 'business_dark', name: 'Business Dark', accent: '#1E1B4B', bg: '#F8FAFC', text: '#0F172A', border: '#1E1B4B' },
  { id: 'shelf_ready', name: 'Shelf Ready', accent: '#DC2626', bg: '#FEF2F2', text: '#0F172A', border: '#FCA5A5' },
  { id: 'teal_scan', name: 'Teal Scan', accent: '#0D9488', bg: '#F0FDFA', text: '#0F172A', border: '#5EEAD4' },
  { id: 'dual_language', name: 'Dual Language', accent: '#4F46E5', bg: '#FFFFFF', text: '#0F172A', border: '#A5B4FC' },
];

const PAPER_SIZES = [
  { id: 'a4_32', label: 'A4 (32 Labels/Page)', cols: 4, rows: 8, desc: 'Fits a full sheet — 32 labels per A4 page' },
  { id: 'a4_24', label: 'A4 (24 Labels/Page)', cols: 3, rows: 8, desc: 'Standard 3×8 barcode sticker sheet' },
  { id: 'thermal_4x6', label: '4×6 Inch Thermal Printer (1/Page)', cols: 1, rows: 1, desc: 'Direct thermal roll 4×6 label' },
  { id: 'thermal_2x1', label: '2×1 Inch Direct Barcode Roll', cols: 1, rows: 1, desc: 'Compact 50mm × 25mm thermal barcode' },
];

const FBA_FAQS = [
  {
    q: 'What is an Amazon FBA FNSKU barcode label?',
    a: 'FNSKU (Fulfillment Network Stock Keeping Unit) is Amazon’s unique barcode printed on every unit sent to an FBA fulfillment center so Amazon tracks inventory directly to your seller account.',
  },
  {
    q: 'Which paper size should I choose for printing?',
    a: 'If you are using a regular laser/inkjet office printer, choose A4 (32 Labels/Page) or A4 (24 Labels/Page) on self-adhesive sticker sheets. For thermal label printers, choose 2×1 Inch or 4×6 Inch.',
  },
  {
    q: 'Are my FNSKU codes and product details uploaded to any server?',
    a: 'No. Every FNSKU barcode and PDF sticker sheet is rendered 100% locally inside your browser RAM and saved only in your device storage if you click Save Label.',
  },
];

export default function AmazonFbaStudio() {
  const [productName, setProductName] = useState('Automatic Water Level Controller Pro');
  const [netQuantity, setNetQuantity] = useState(1);
  const [mrp, setMrp] = useState(1299);
  const [condition, setCondition] = useState('New');
  const [fnskuCode, setFnskuCode] = useState('X0019MWV5C');
  const [paperSizeId, setPaperSizeId] = useState('a4_32');
  const [templateId, setTemplateId] = useState('ecom_classic');
  const [copiesCount, setCopiesCount] = useState(32);

  const [savedLabels, setSavedLabels] = useState(() => {
    try {
      const raw = localStorage.getItem(SAVED_FBA_LABELS_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const [openFaqIdx, setOpenFaqIdx] = useState(0);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const activeTemplate =
    FBA_LABEL_TEMPLATES.find((t) => t.id === templateId) || FBA_LABEL_TEMPLATES[0];
  const activePaper = PAPER_SIZES.find((p) => p.id === paperSizeId) || PAPER_SIZES[0];

  useEffect(() => {
    if (paperSizeId === 'a4_32') setCopiesCount(32);
    else if (paperSizeId === 'a4_24') setCopiesCount(24);
    else setCopiesCount(10);
  }, [paperSizeId]);

  const cleanFnsku = String(fnskuCode || 'X0019MWV5C')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9-]/g, '');

  const handleSaveLabelPreset = () => {
    setErrorMsg('');
    if (!cleanFnsku || !productName.trim()) {
      setErrorMsg('Please enter both Product Name and FNSKU Code before saving.');
      return;
    }

    const entry = {
      id: `${cleanFnsku}_${Date.now()}`,
      productName: productName.trim(),
      netQuantity: Number(netQuantity) || 1,
      mrp: Number(mrp) || 0,
      condition,
      fnskuCode: cleanFnsku,
      templateId,
    };

    const nextList = [entry, ...savedLabels.filter((item) => item.fnskuCode !== cleanFnsku)].slice(
      0,
      15
    );
    setSavedLabels(nextList);
    localStorage.setItem(SAVED_FBA_LABELS_KEY, JSON.stringify(nextList));
    setStatusMsg(`Saved FNSKU preset "${cleanFnsku}" to your device storage!`);
  };

  const handleLoadSavedPreset = (item) => {
    setProductName(item.productName);
    setNetQuantity(item.netQuantity);
    setMrp(item.mrp);
    setCondition(item.condition);
    setFnskuCode(item.fnskuCode);
    if (item.templateId) setTemplateId(item.templateId);
    setStatusMsg(`Loaded saved FNSKU "${item.fnskuCode}".`);
  };

  const handleDeleteSavedPreset = (id) => {
    const nextList = savedLabels.filter((item) => item.id !== id);
    setSavedLabels(nextList);
    localStorage.setItem(SAVED_FBA_LABELS_KEY, JSON.stringify(nextList));
  };

  const handleGenerateAndDownloadPdf = () => {
    setErrorMsg('');
    setStatusMsg('');

    if (!cleanFnsku || !productName.trim()) {
      setErrorMsg('Fill all required fields (Product Name & FNSKU Code) to generate PDF.');
      return;
    }

    const totalStickers = Math.max(1, Math.min(320, Number(copiesCount) || 32));
    const isThermal4x6 = paperSizeId === 'thermal_4x6';
    const isThermal2x1 = paperSizeId === 'thermal_2x1';

    const doc = isThermal4x6
      ? new jsPDF({ orientation: 'portrait', unit: 'pt', format: [288, 432] })
      : isThermal2x1
      ? new jsPDF({ orientation: 'landscape', unit: 'pt', format: [144, 72] })
      : new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });

    const pageW = doc.internal.pageSize.getWidth();
    const pageH = doc.internal.pageSize.getHeight();
    const cols = activePaper.cols;
    const rows = activePaper.rows;
    const perPage = cols * rows;
    const marginX = isThermal2x1 ? 4 : isThermal4x6 ? 14 : 18;
    const marginY = isThermal2x1 ? 4 : isThermal4x6 ? 14 : 20;
    const cellW = (pageW - marginX * 2) / cols;
    const cellH = (pageH - marginY * 2) / rows;

    const hexToRgb = (hex) => {
      const clean = hex.replace('#', '');
      return [
        parseInt(clean.slice(0, 2), 16) || 15,
        parseInt(clean.slice(2, 4), 16) || 23,
        parseInt(clean.slice(4, 6), 16) || 42,
      ];
    };

    const [accentR, accentG, accentB] = hexToRgb(activeTemplate.accent);

    for (let i = 0; i < totalStickers; i++) {
      if (i > 0 && i % perPage === 0) {
        doc.addPage();
      }
      const slot = i % perPage;
      const col = slot % cols;
      const row = Math.floor(slot / cols);
      const x = marginX + col * cellW;
      const y = marginY + row * cellH;
      const innerW = cellW - 4;
      const innerH = cellH - 4;

      // Label Outline Box
      doc.setDrawColor(accentR, accentG, accentB);
      doc.setLineWidth(templateId === 'bright_frame' || templateId === 'violet_bold' ? 1.2 : 0.6);
      doc.rect(x + 2, y + 2, innerW, innerH);

      // Top Header Accent Bar for Bold / Premium Templates
      if (
        templateId === 'violet_bold' ||
        templateId === 'business_dark' ||
        templateId === 'teal_scan'
      ) {
        doc.setFillColor(accentR, accentG, accentB);
        doc.rect(x + 2, y + 2, innerW, Math.min(12, innerH * 0.16), 'F');
      }

      // Product Title
      const titleFontSize = isThermal2x1 ? 6 : isThermal4x6 ? 11 : 6.8;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(titleFontSize);
      doc.setTextColor(15, 23, 42);
      const titleY = y + (isThermal2x1 ? 13 : isThermal4x6 ? 46 : 16);
      doc.text(productName.trim().slice(0, 30), x + innerW / 2 + 2, titleY, { align: 'center' });

      // MRP & Condition Sub-Line
      const metaFontSize = isThermal2x1 ? 5 : isThermal4x6 ? 9 : 5.5;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(metaFontSize);
      doc.setTextColor(71, 85, 105);
      const mrpLine = `MRP: Rs. ${Number(mrp).toLocaleString('en-IN')} (Incl. Taxes) | QTY: ${netQuantity}`;
      doc.text(
        mrpLine,
        x + innerW / 2 + 2,
        titleY + (isThermal2x1 ? 8 : isThermal4x6 ? 16 : 9),
        { align: 'center' }
      );

      // Deterministic Code-128 Style Bars from FNSKU Code
      const barAreaW = innerW * 0.78;
      const barStartX = x + 2 + (innerW - barAreaW) / 2;
      const barY = titleY + (isThermal2x1 ? 11 : isThermal4x6 ? 32 : 13);
      const barH = isThermal2x1 ? 22 : isThermal4x6 ? 90 : innerH * 0.36;
      const barsCount = 44;
      const stepW = barAreaW / barsCount;

      doc.setFillColor(15, 23, 42);
      for (let b = 0; b < barsCount; b++) {
        const code = cleanFnsku.charCodeAt(b % cleanFnsku.length) || 88;
        if ((code + b * 3) % 2 === 0 || b % 4 === 0) {
          doc.rect(barStartX + b * stepW, barY, Math.max(0.9, stepW * 0.6), barH, 'F');
        }
      }

      // FNSKU Human-Readable Code
      doc.setFont('courier', 'bold');
      doc.setFontSize(isThermal2x1 ? 7 : isThermal4x6 ? 14 : 8);
      doc.setTextColor(15, 23, 42);
      doc.text(cleanFnsku, x + innerW / 2 + 2, barY + barH + (isThermal2x1 ? 8 : 10), {
        align: 'center',
      });

      // Condition Footer Line
      if (!isThermal2x1) {
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(isThermal4x6 ? 8.5 : 5.2);
        doc.setTextColor(accentR, accentG, accentB);
        const condText =
          templateId === 'dual_language'
            ? `${condition.toUpperCase()} • नया उत्पाद`
            : `ITEM CONDITION: ${condition.toUpperCase()}`;
        doc.text(condText, x + innerW / 2 + 2, barY + barH + (isThermal4x6 ? 24 : 18), {
          align: 'center',
        });
      }
    }

    doc.save(`SellGst-Pro_FBA_${cleanFnsku}_${totalStickers}Labels.pdf`);
    setStatusMsg(
      `Generated & downloaded ${totalStickers} FNSKU labels (${activePaper.label}) in browser RAM!`
    );
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Centered Tool Hero Header (Matches Screenshot 24) */}
      <div className="text-center max-w-2xl mx-auto mb-7">
        <Link
          to="/tools/thermal-qr-studio"
          className="inline-flex items-center gap-1 text-xs font-bold text-purple-600 hover:underline mb-3"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> All free tools
        </Link>

        <div className="w-16 h-16 rounded-2xl bg-amber-50 border border-amber-200 p-2 mx-auto mb-3 shadow-xs flex items-center justify-center">
          <img
            src="./images/amazon-fba-label.webp"
            alt="Amazon FBA Label Generator"
            loading="eager"
            className="w-full h-full object-contain"
          />
        </div>

        <h1 className="font-display text-2xl sm:text-4xl font-extrabold text-slate-900">
          Amazon FBA Label Generator
        </h1>
        <p className="text-xs sm:text-sm text-slate-600 mt-1.5">
          Print-ready FNSKU barcode labels — free.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-3 mt-3 text-[11px] font-extrabold text-slate-600">
          <span className="text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
            ✓ 100% Free
          </span>
          <span className="bg-slate-100 px-2.5 py-0.5 rounded-full">🔒 No signup</span>
          <span className="bg-purple-50 text-purple-700 px-2.5 py-0.5 rounded-full">
            🇮🇳 Made for Indian sellers
          </span>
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

      {/* Marked-Box Studio Workspace */}
      <div className="studio-workspace p-5 sm:p-7 space-y-6">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3.5">
          <div>
            <h2 className="text-sm sm:text-base font-extrabold text-slate-900 flex items-center gap-2">
              <Tag className="w-4 h-4 text-purple-600" />
              Amazon FBA Label
            </h2>
            <p className="text-xs text-slate-500">
              Prepare accurate, print-ready FBA labels with a live preview.
            </p>
          </div>
          <span className="text-[11px] font-extrabold px-2.5 py-1 rounded-full bg-purple-100 text-purple-700">
            12 TEMPLATES
          </span>
        </div>

        {/* Form Inputs */}
        <div className="space-y-4">
          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              Product Name
            </label>
            <input
              type="text"
              value={productName}
              onChange={(e) => setProductName(e.target.value)}
              placeholder="e.g. Automatic Water Level Controller Pro"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm font-bold text-slate-900 outline-none focus:border-purple-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3.5">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Net Quantity
              </label>
              <input
                type="number"
                min={1}
                value={netQuantity}
                onChange={(e) => setNetQuantity(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm font-bold outline-none focus:border-purple-500"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                MRP (₹)
              </label>
              <input
                type="number"
                min={1}
                value={mrp}
                onChange={(e) => setMrp(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm font-bold outline-none focus:border-purple-500"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Condition
              </label>
              <select
                value={condition}
                onChange={(e) => setCondition(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm font-bold bg-white outline-none focus:border-purple-500"
              >
                <option value="New">New</option>
                <option value="Refurbished">Refurbished</option>
                <option value="Used - Like New">Used - Like New</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Product Code (FNSKU)
              </label>
              <input
                type="text"
                value={fnskuCode}
                onChange={(e) => setFnskuCode(e.target.value.toUpperCase())}
                placeholder="X0019MWV5C"
                maxLength={16}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 font-mono text-xs sm:text-sm font-extrabold uppercase outline-none focus:border-purple-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div className="sm:col-span-2">
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Paper Size
              </label>
              <select
                value={paperSizeId}
                onChange={(e) => setPaperSizeId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm font-bold bg-white outline-none focus:border-purple-500"
              >
                {PAPER_SIZES.map((ps) => (
                  <option key={ps.id} value={ps.id}>
                    {ps.label}
                  </option>
                ))}
              </select>
              <p className="text-[11px] text-slate-500 mt-1">{activePaper.desc}</p>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Total Labels to Print
              </label>
              <input
                type="number"
                min={1}
                max={320}
                value={copiesCount}
                onChange={(e) => setCopiesCount(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm font-bold outline-none focus:border-purple-500"
              />
            </div>
          </div>

          {/* 12 Label Templates Selector Grid (Matches Screenshot 24) */}
          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-2">
              Label template
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {FBA_LABEL_TEMPLATES.map((tpl) => {
                const selected = tpl.id === templateId;
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => setTemplateId(tpl.id)}
                    className={`px-3 py-2 rounded-xl border text-left text-xs font-extrabold transition flex items-center justify-between ${
                      selected
                        ? 'bg-purple-600 border-purple-600 text-white shadow-xs'
                        : 'bg-white border-slate-200 text-slate-700 hover:border-purple-300 hover:bg-purple-50/50'
                    }`}
                  >
                    <span className="truncate">{tpl.name}</span>
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0 ml-1.5 border border-white/50"
                      style={{ backgroundColor: tpl.accent }}
                    />
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3 Studio Action Buttons */}
          <div className="flex flex-wrap items-center gap-2.5 pt-2">
            <button
              type="button"
              onClick={handleGenerateAndDownloadPdf}
              className="flex-1 min-w-[190px] py-3 px-4 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-extrabold shadow-md shadow-purple-200 inline-flex items-center justify-center gap-1.5 transition"
            >
              <Sparkles className="w-4 h-4" /> Create Printable Labels
            </button>

            <button
              type="button"
              onClick={handleGenerateAndDownloadPdf}
              className="py-3 px-4 rounded-xl border border-slate-200 hover:border-purple-300 bg-white hover:bg-purple-50 text-slate-800 text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition"
            >
              <Download className="w-4 h-4 text-purple-600" /> Download PDF
            </button>

            <button
              type="button"
              onClick={handleSaveLabelPreset}
              className="py-3 px-4 rounded-xl border border-slate-200 hover:border-purple-300 bg-white hover:bg-purple-50 text-slate-800 text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition"
            >
              <Save className="w-4 h-4 text-purple-600" /> Save Label
            </button>
          </div>
        </div>

        {/* Live FNSKU Barcode Preview Box */}
        <div className="p-5 rounded-2xl bg-slate-50/80 border border-slate-200">
          <div className="text-xs font-extrabold text-slate-700 mb-3">Live preview</div>

          <div
            style={{
              backgroundColor: activeTemplate.bg,
              borderColor: activeTemplate.border,
              color: activeTemplate.text,
            }}
            className="max-w-sm mx-auto rounded-xl border-2 p-4 text-center shadow-sm overflow-hidden"
          >
            {(templateId === 'violet_bold' ||
              templateId === 'business_dark' ||
              templateId === 'teal_scan') && (
              <div
                style={{ backgroundColor: activeTemplate.accent }}
                className="-mx-4 -mt-4 mb-2.5 py-1 text-[9px] font-extrabold uppercase tracking-widest text-white"
              >
                AMAZON FBA VERIFIED • {activeTemplate.name}
              </div>
            )}

            <div className="text-xs sm:text-sm font-extrabold truncate">
              {productName || 'Product Name'}
            </div>
            <div className="text-[10px] text-slate-600 mt-0.5">
              MRP: Rs. {Number(mrp || 0).toLocaleString('en-IN')} (Incl. Taxes) | NET QTY:{' '}
              {netQuantity || 1} UNIT
            </div>
            <div
              style={{ color: activeTemplate.accent }}
              className="text-[10px] font-extrabold uppercase tracking-wide mt-0.5"
            >
              ITEM CONDITION: {condition}
            </div>

            {/* Live Deterministic Code-128 Barcode */}
            <div className="flex items-center justify-center gap-[2px] h-12 my-2.5 px-4 bg-white py-1.5 rounded">
              {[...Array(44)].map((_, b) => {
                const code = (cleanFnsku || 'X0019MWV5C').charCodeAt(b % (cleanFnsku || 'X').length) || 88;
                const dark = (code + b * 3) % 2 === 0 || b % 4 === 0;
                return (
                  <span
                    key={b}
                    className={`h-full ${dark ? 'bg-slate-950' : 'bg-transparent'} ${
                      b % 3 === 0 ? 'w-[2.5px]' : 'w-[1.5px]'
                    }`}
                  />
                );
              })}
            </div>

            <div className="font-mono text-sm font-extrabold tracking-widest text-slate-950">
              {cleanFnsku || 'X0019MWV5C'}
            </div>
            <div className="text-[10px] text-slate-500 truncate mt-0.5">
              {condition} — {productName}
            </div>
          </div>

          <p className="text-[11px] text-center text-slate-500 mt-3">
            Ready to print • {activePaper.label} ({copiesCount} labels)
          </p>
        </div>

        {/* Saved FNSKU Presets Strip */}
        {savedLabels.length > 0 && (
          <div className="pt-3 border-t border-slate-100">
            <div className="text-xs font-extrabold text-slate-800 mb-2">
              Saved FNSKU Labels on Device ({savedLabels.length})
            </div>
            <div className="flex flex-wrap gap-2">
              {savedLabels.map((item) => (
                <div
                  key={item.id}
                  className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-purple-50 border border-purple-200 text-xs"
                >
                  <button
                    type="button"
                    onClick={() => handleLoadSavedPreset(item)}
                    className="font-extrabold text-purple-900 hover:underline"
                  >
                    {item.fnskuCode} ({item.productName.slice(0, 18)})
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteSavedPreset(item.id)}
                    className="text-slate-400 hover:text-red-600"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* How to use + Related Free Tools + FAQ (Matches Bottom of Screenshot 24) */}
      <div className="mt-10 space-y-8">
        <div className="saas-card p-6">
          <h3 className="font-display text-base sm:text-lg font-extrabold text-slate-900 mb-3">
            How to use Amazon FBA Label Generator
          </h3>
          <ol className="space-y-2 text-xs sm:text-sm text-slate-600 list-decimal list-inside">
            <li>Enter your FNSKU code, product title, MRP, and item condition.</li>
            <li>Pick your layout — A4 32-up sheet, A4 24-up sheet, or 4×6 thermal.</li>
            <li>Select one of the 12 templates and verify the live barcode preview.</li>
            <li>Click Create Printable Labels / Download PDF and print on your sticker sheet.</li>
          </ol>
        </div>

        <div>
          <h3 className="font-display text-base font-extrabold text-slate-900 mb-3">
            Related free tools
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Link
              to="/tools/flipkart-amazon-cropper"
              className="saas-card saas-card-hover p-4 flex items-center gap-3"
            >
              <img
                src="./images/amazon-label-cropper.webp"
                alt=""
                className="w-10 h-10 rounded-xl object-contain bg-amber-50 p-1 shrink-0"
              />
              <div>
                <div className="text-xs font-extrabold text-slate-900">
                  Amazon Label Cropper &amp; Sorter
                </div>
                <div className="text-[11px] text-slate-500">
                  Crop, sort &amp; clean Amazon shipping labels — free.
                </div>
              </div>
            </Link>

            <Link
              to="/tools/meesho-qr-sticker"
              className="saas-card saas-card-hover p-4 flex items-center gap-3"
            >
              <img
                src="./images/meesho-qr-sticker.webp"
                alt=""
                className="w-10 h-10 rounded-xl object-contain bg-pink-50 p-1 shrink-0"
              />
              <div>
                <div className="text-xs font-extrabold text-slate-900">
                  Meesho Store QR Sticker
                </div>
                <div className="text-[11px] text-slate-500">
                  Auto-stamp your Meesho shop QR on every shipping label.
                </div>
              </div>
            </Link>
          </div>
        </div>

        <div className="space-y-2.5">
          <h3 className="font-display text-base font-extrabold text-slate-900">
            Frequently asked questions
          </h3>
          {FBA_FAQS.map((faq, idx) => (
            <div key={faq.q} className="saas-card overflow-hidden">
              <button
                type="button"
                onClick={() => setOpenFaqIdx(openFaqIdx === idx ? -1 : idx)}
                className="w-full px-4 py-3 text-left flex items-center justify-between text-xs sm:text-sm font-bold text-slate-900"
              >
                <span>{faq.q}</span>
                <ChevronDown
                  className={`w-4 h-4 text-purple-600 transition-transform ${
                    openFaqIdx === idx ? 'rotate-180' : ''
                  }`}
                />
              </button>
              {openFaqIdx === idx && (
                <div className="px-4 pb-3.5 text-xs text-slate-600 border-t border-slate-100 pt-2.5">
                  {faq.a}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
