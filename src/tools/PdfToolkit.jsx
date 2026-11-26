import React, { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Sparkles,
  Upload,
  Download,
  CheckCircle2,
  AlertTriangle,
  X,
} from 'lucide-react';
import { runPdfToolkitAction, triggerBlobDownload } from '../utils/pdfEngine';

const ALL_15_PDF_TOOLS = [
  {
    id: 'merge',
    label: 'Merge PDF',
    iconImg: './images/pdf-merge.webp',
    title: 'Merge Multiple PDFs into One',
    subtitle: 'Combine multiple marketplace tax invoices, shipping manifests, or GST reports into a single PDF.',
    cta: 'Merge & Download Combined PDF',
    multiple: true,
    accept: '.pdf',
  },
  {
    id: 'split',
    label: 'Split PDF',
    iconImg: './images/pdf-split.webp',
    title: 'Split PDF into Individual Single-Page PDFs',
    subtitle: 'Burst a multi-page manifest or invoice PDF into separate 1-page files bundled inside a ZIP.',
    cta: 'Split & Download ZIP Archive',
    multiple: false,
    accept: '.pdf',
  },
  {
    id: 'extract',
    label: 'Extract PDF Pages',
    iconImg: './images/pdf-extract.webp',
    title: 'Extract Specific Pages into a New PDF',
    subtitle: 'Keep only the exact invoice or summary pages you need (e.g., 1, 3-5).',
    cta: 'Extract & Download Selected Pages',
    multiple: false,
    accept: '.pdf',
  },
  {
    id: 'delete',
    label: 'Delete PDF Pages',
    iconImg: './images/pdf-delete.webp',
    title: 'Remove Unwanted Pages from PDF',
    subtitle: 'Delete blank pages, terms sheets, or duplicate labels from any PDF in RAM.',
    cta: 'Delete Pages & Download Clean PDF',
    multiple: false,
    accept: '.pdf',
  },
  {
    id: 'rotate',
    label: 'Rotate PDF',
    iconImg: './images/pdf-rotate.webp',
    title: 'Rotate All PDF Pages (90° / 180° / 270°)',
    subtitle: 'Fix sideways thermal shipping labels or scanned supplier bills permanently.',
    cta: 'Rotate & Download Fixed PDF',
    multiple: false,
    accept: '.pdf',
  },
  {
    id: 'watermark',
    label: 'Watermark PDF',
    iconImg: './images/pdf-watermark.webp',
    title: 'Stamp Custom Text Watermark on PDF',
    subtitle: 'Add "PAID", "ORIGINAL FOR RECIPIENT", or your store name diagonally across every page.',
    cta: 'Apply Watermark & Download PDF',
    multiple: false,
    accept: '.pdf',
  },
  {
    id: 'page_numbers',
    label: 'Add Page Numbers to PDF',
    iconImg: './images/pdf-page-numbers.webp',
    title: 'Add Automatic Page Numbers (Page X of Y)',
    subtitle: 'Number multi-page CA working papers, stock manifests, and GST annexures cleanly.',
    cta: 'Stamp Page Numbers & Download PDF',
    multiple: false,
    accept: '.pdf',
  },
  {
    id: 'crop',
    label: 'Crop PDF',
    iconImg: './images/pdf-crop.webp',
    title: 'Trim Custom Margins from Any PDF',
    subtitle: 'Crop extra whitespace, headers, or bottom invoice sections across every page in RAM.',
    cta: 'Crop Margins & Download PDF',
    multiple: false,
    accept: '.pdf',
  },
  {
    id: 'compress',
    label: 'Compress PDF',
    iconImg: './images/pdf-compress.webp',
    title: 'Optimize & Compress PDF File Size',
    subtitle: 'Strip heavy metadata and compress object streams for fast marketplace portal uploads.',
    cta: 'Compress & Download Compact PDF',
    multiple: false,
    accept: '.pdf',
  },
  {
    id: 'edit',
    label: 'Edit PDF',
    iconImg: './images/pdf-edit.webp',
    title: 'Stamp Custom Notes & Badges onto PDF',
    subtitle: 'Add verification badges, dispatch notes, or store stamps onto PDF pages locally.',
    cta: 'Save Edits & Download PDF',
    multiple: false,
    accept: '.pdf',
  },
  {
    id: 'redact',
    label: 'Redact PDF',
    iconImg: './images/pdf-redact.webp',
    title: 'Redact Sensitive Prices or Customer Info',
    subtitle: 'Permanently black-out sensitive invoice amounts or address blocks before sharing.',
    cta: 'Apply Redaction & Download PDF',
    multiple: false,
    accept: '.pdf',
  },
  {
    id: 'compare',
    label: 'Compare PDF',
    iconImg: './images/pdf-compare.webp',
    title: 'Compare Two PDF Documents Side-by-Side',
    subtitle: 'Upload 2 PDFs to audit page count differences, file sizes & generate a comparison certificate.',
    cta: 'Compare PDFs & Download Audit Report',
    multiple: true,
    accept: '.pdf',
  },
  {
    id: 'images_to_pdf',
    label: 'Image to PDF',
    iconImg: './images/image-to-pdf.webp',
    title: 'Convert Product / POD Photos (JPG / PNG) to PDF',
    subtitle: 'Bundle damaged-return unboxing photos or courier POD images into one A4 claim PDF.',
    cta: 'Convert Images & Download PDF',
    multiple: true,
    accept: 'image/jpeg,image/png,.jpg,.jpeg,.png',
  },
  {
    id: 'pdf_to_jpg',
    label: 'PDF to JPG',
    iconImg: './images/pdf-to-jpg.webp',
    title: 'Convert PDF Pages to High-Res JPG Images',
    subtitle: 'Export PDF pages into crisp JPG images for WhatsApp sharing or listing uploads.',
    cta: 'Convert & Download JPG Images',
    multiple: false,
    accept: '.pdf',
  },
  {
    id: 'pdf_to_png',
    label: 'PDF to PNG',
    iconImg: './images/pdf-to-png.webp',
    title: 'Convert PDF Pages to Lossless PNG Images',
    subtitle: 'Render crisp lossless PNG page snapshots inside browser RAM with zero server upload.',
    cta: 'Convert & Download PNG Images',
    multiple: false,
    accept: '.pdf',
  },
];

export default function PdfToolkit() {
  const fileInputRef = useRef(null);
  const [searchParams, setSearchParams] = useSearchParams();

  const initialTool = searchParams.get('tool') || 'merge';
  const [activeToolId, setActiveToolId] = useState(
    ALL_15_PDF_TOOLS.some((t) => t.id === initialTool) ? initialTool : 'merge'
  );
  const [files, setFiles] = useState([]);

  // Tool-Specific Parameter States
  const [pageRange, setPageRange] = useState('1, 2');
  const [rotateAngle, setRotateAngle] = useState(90);
  const [watermarkText, setWatermarkText] = useState('ORIGINAL FOR RECIPIENT');
  const [cropMargins, setCropMargins] = useState({ top: 5, bottom: 45, left: 4, right: 4 });
  const [editNoteText, setEditNoteText] = useState('VERIFIED • SELLGST-PRO');
  const [editPosition, setEditPosition] = useState('top_right');
  const [redactPreset, setRedactPreset] = useState('bottom_price');

  const [processing, setProcessing] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    const qTool = searchParams.get('tool');
    if (qTool && ALL_15_PDF_TOOLS.some((t) => t.id === qTool)) {
      setActiveToolId(qTool);
      setErrorMsg('');
      setStatusMsg('');
    }
  }, [searchParams]);

  const activeTool = ALL_15_PDF_TOOLS.find((t) => t.id === activeToolId) || ALL_15_PDF_TOOLS[0];

  const handleSelectTool = (toolId) => {
    setActiveToolId(toolId);
    setSearchParams({ tool: toolId });
    setErrorMsg('');
    setStatusMsg('');
    if (toolId === 'images_to_pdf') {
      setFiles([]);
    }
  };

  const handleFilesAdded = (fileList) => {
    setErrorMsg('');
    setStatusMsg('');
    const incoming = Array.from(fileList || []);
    if (!incoming.length) return;
    if (activeTool.multiple) {
      setFiles((prev) => [...prev, ...incoming]);
    } else {
      setFiles([incoming[0]]);
    }
  };

  const handleLoadTwoSamples = async () => {
    setErrorMsg('');
    if (activeToolId === 'images_to_pdf') {
      handleSelectTool('merge');
    }
    const samples = await runPdfToolkitAction({ toolId: 'generate_samples' });
    setFiles(samples);
    setStatusMsg('Loaded 2 sample PDFs in browser RAM! Click the purple action button below.');
  };

  const handleExecuteTool = async () => {
    setErrorMsg('');
    setStatusMsg('');

    let workingFiles = files;
    if (!workingFiles.length && activeToolId !== 'images_to_pdf') {
      workingFiles = await runPdfToolkitAction({ toolId: 'generate_samples' });
      setFiles(workingFiles);
    }

    setProcessing(true);
    try {
      const result = await runPdfToolkitAction({
        toolId: activeToolId,
        files: workingFiles,
        pageRange,
        rotateAngle,
        watermarkText,
        cropMargins,
        editNoteText,
        editPosition,
        redactPreset,
      });

      triggerBlobDownload(result.bytes, result.filename, result.mimeType);
      setStatusMsg(result.message);
    } catch (err) {
      setErrorMsg(err?.message || 'PDF processing failed.');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header with Real Category Icon */}
      <div className="mb-6">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-100 text-rose-700 text-[11px] font-extrabold uppercase tracking-wider mb-2">
          100% FREE FOREVER • NO SIGNUP NEEDED • BROWSER RAM
        </div>
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 flex items-center gap-3">
          <img
            src="./images/cat-pdf.webp"
            alt="PDF Toolkit"
            loading="eager"
            className="w-10 h-10 rounded-xl object-contain bg-rose-50 p-1 border border-rose-200 shrink-0"
          />
          <span>Complete 15-in-1 Seller PDF &amp; Document Toolkit</span>
        </h1>
        <p className="text-xs sm:text-sm text-slate-600 mt-1.5">
          Merge, split, extract, delete, rotate, watermark, number, crop, compress, edit, redact, compare &amp; convert PDFs locally in browser RAM.
        </p>

        <div className="mt-4">
          <button
            type="button"
            onClick={handleLoadTwoSamples}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-900 text-xs font-extrabold transition"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-600" />
            Test with 2 Sample PDFs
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

      {/* Marked-Box 15-Tool Studio Workspace */}
      <div className="studio-workspace p-5 sm:p-7 space-y-6">
        {/* 15-Tool Grid with Exact .webp Icons */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
          {ALL_15_PDF_TOOLS.map((tool) => {
            const isSelected = tool.id === activeToolId;
            return (
              <button
                key={tool.id}
                type="button"
                onClick={() => handleSelectTool(tool.id)}
                className={`p-2.5 rounded-xl border text-left flex items-center gap-2.5 transition ${
                  isSelected
                    ? 'bg-purple-50 border-purple-500 ring-2 ring-purple-200/70'
                    : 'bg-white border-slate-200 hover:border-purple-300 hover:bg-slate-50/70'
                }`}
              >
                <img
                  src={tool.iconImg}
                  alt=""
                  loading="eager"
                  className="w-7 h-7 rounded-lg object-contain shrink-0 bg-slate-50 p-0.5"
                />
                <span className="text-xs font-extrabold text-slate-900 line-clamp-1">
                  {tool.label}
                </span>
              </button>
            );
          })}
        </div>

        {/* Active Tool Header + Clear Files */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100">
          <div className="flex items-center gap-3">
            <img
              src={activeTool.iconImg}
              alt=""
              loading="eager"
              className="w-10 h-10 rounded-xl object-contain bg-purple-50 p-1 border border-purple-100 shrink-0"
            />
            <div>
              <h2 className="text-base font-extrabold text-slate-900">{activeTool.title}</h2>
              <p className="text-xs text-slate-500 mt-0.5">{activeTool.subtitle}</p>
            </div>
          </div>

          {files.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setFiles([]);
                setStatusMsg('');
                setErrorMsg('');
              }}
              className="px-3 py-1.5 rounded-xl border border-slate-200 hover:border-red-200 hover:text-red-600 text-xs font-bold text-slate-600 transition"
            >
              Clear Files ({files.length})
            </button>
          )}
        </div>

        {/* Conditional Tool Parameter Inputs */}
        {(activeToolId === 'extract' || activeToolId === 'delete') && (
          <div className="p-3.5 rounded-xl bg-purple-50/60 border border-purple-200">
            <label className="block text-[11px] font-bold text-purple-900 mb-1">
              {activeToolId === 'extract'
                ? 'Page Numbers to Extract (e.g., 1, 2-4)'
                : 'Page Numbers to Delete (e.g., 2, 4)'}
            </label>
            <input
              type="text"
              value={pageRange}
              onChange={(e) => setPageRange(e.target.value)}
              placeholder="1, 2"
              className="w-full sm:w-72 px-3 py-2 rounded-xl border border-purple-200 bg-white text-xs font-bold text-slate-900 outline-none focus:border-purple-600"
            />
          </div>
        )}

        {activeToolId === 'rotate' && (
          <div className="p-3.5 rounded-xl bg-purple-50/60 border border-purple-200">
            <label className="block text-[11px] font-bold text-purple-900 mb-1">
              Rotation Angle (Clockwise)
            </label>
            <select
              value={rotateAngle}
              onChange={(e) => setRotateAngle(Number(e.target.value))}
              className="w-full sm:w-64 px-3 py-2 rounded-xl border border-purple-200 bg-white text-xs font-bold text-slate-900 outline-none focus:border-purple-600"
            >
              <option value={90}>90° Clockwise</option>
              <option value={180}>180° Upside Down</option>
              <option value={270}>270° (90° Counter-Clockwise)</option>
            </select>
          </div>
        )}

        {activeToolId === 'watermark' && (
          <div className="p-3.5 rounded-xl bg-purple-50/60 border border-purple-200">
            <label className="block text-[11px] font-bold text-purple-900 mb-1">
              Diagonal Watermark Text
            </label>
            <input
              type="text"
              value={watermarkText}
              onChange={(e) => setWatermarkText(e.target.value)}
              placeholder="ORIGINAL FOR RECIPIENT"
              className="w-full sm:w-96 px-3 py-2 rounded-xl border border-purple-200 bg-white text-xs font-bold text-slate-900 outline-none focus:border-purple-600"
            />
          </div>
        )}

        {activeToolId === 'crop' && (
          <div className="p-3.5 rounded-xl bg-purple-50/60 border border-purple-200">
            <div className="text-[11px] font-bold text-purple-900 mb-2">
              Trim Margins (%) from Each Edge
            </div>
            <div className="grid grid-cols-4 gap-2.5 max-w-lg">
              {[
                ['top', 'Top %'],
                ['bottom', 'Bottom %'],
                ['left', 'Left %'],
                ['right', 'Right %'],
              ].map(([side, lbl]) => (
                <div key={side}>
                  <label className="block text-[10px] font-bold text-slate-600 mb-1">{lbl}</label>
                  <input
                    type="number"
                    min={0}
                    max={80}
                    value={cropMargins[side]}
                    onChange={(e) =>
                      setCropMargins((prev) => ({ ...prev, [side]: Number(e.target.value) || 0 }))
                    }
                    className="w-full px-2.5 py-2 rounded-xl border border-purple-200 bg-white text-xs font-bold"
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        {activeToolId === 'edit' && (
          <div className="p-3.5 rounded-xl bg-purple-50/60 border border-purple-200 grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-2xl">
            <div>
              <label className="block text-[11px] font-bold text-purple-900 mb-1">
                Custom Stamp / Note Text
              </label>
              <input
                type="text"
                value={editNoteText}
                onChange={(e) => setEditNoteText(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-purple-200 bg-white text-xs font-bold"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-purple-900 mb-1">
                Stamp Placement
              </label>
              <select
                value={editPosition}
                onChange={(e) => setEditPosition(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-purple-200 bg-white text-xs font-bold"
              >
                <option value="top_right">Top-Right Corner</option>
                <option value="bottom_right">Bottom-Right Corner</option>
                <option value="bottom_left">Bottom-Left Corner</option>
              </select>
            </div>
          </div>
        )}

        {activeToolId === 'redact' && (
          <div className="p-3.5 rounded-xl bg-purple-50/60 border border-purple-200 max-w-md">
            <label className="block text-[11px] font-bold text-purple-900 mb-1">
              Select Region to Permanently Black-Out
            </label>
            <select
              value={redactPreset}
              onChange={(e) => setRedactPreset(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-purple-200 bg-white text-xs font-bold"
            >
              <option value="bottom_price">Bottom Tax Invoice &amp; Price Block</option>
              <option value="top_header">Top Seller Header &amp; GSTIN Block</option>
              <option value="middle_block">Center Barcode / AWB Section</option>
            </select>
          </div>
        )}

        {/* Dropzone */}
        <div
          onClick={() => fileInputRef.current?.click()}
          className="upload-dropzone rounded-2xl p-8 text-center cursor-pointer"
        >
          <input
            ref={fileInputRef}
            type="file"
            accept={activeTool.accept}
            multiple={activeTool.multiple}
            className="hidden"
            onChange={(e) => handleFilesAdded(e.target.files)}
          />
          <Upload className="w-9 h-9 text-purple-600 mx-auto mb-2" />
          <div className="text-sm font-extrabold text-slate-900">
            {activeToolId === 'images_to_pdf'
              ? 'Tap or Drop JPG / PNG Product Photos Here'
              : activeToolId === 'compare'
              ? 'Tap or Drop 2 PDF Files to Compare Side-by-Side'
              : activeTool.multiple
              ? 'Tap or Drop 2 or More PDF Files'
              : 'Tap or Drop Your PDF File Here'}
          </div>
          <p className="text-xs text-slate-500 mt-1">
            100% Client-Side Browser RAM Processing — Zero server upload
          </p>
        </div>

        {/* Queued File Chips */}
        {files.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {files.map((f, idx) => (
              <span
                key={`${f.name}_${idx}`}
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-purple-50 border border-purple-200 text-xs font-bold text-purple-900"
              >
                <span>
                  {idx + 1}. {f.name}
                </span>
                <button
                  type="button"
                  onClick={() => setFiles((prev) => prev.filter((_, i) => i !== idx))}
                  className="text-purple-500 hover:text-red-600"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </span>
            ))}
          </div>
        )}

        {/* Primary Purple CTA */}
        <button
          type="button"
          disabled={processing}
          onClick={handleExecuteTool}
          className="w-full py-3.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs sm:text-sm font-extrabold shadow-lg shadow-purple-200 flex items-center justify-center gap-2 transition disabled:opacity-60"
        >
          <Download className="w-4 h-4" />
          {processing ? 'Processing in Browser RAM...' : activeTool.cta}
        </button>
      </div>
    </div>
  );
}
