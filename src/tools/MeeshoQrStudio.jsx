import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { PDFDocument, rgb, StandardFonts } from 'pdf-lib';
import QRCode from 'qrcode';
import * as pdfjsLib from 'pdfjs-dist';
import {
  Plus,
  Save,
  Trash2,
  Upload,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  ArrowLeft,
  QrCode,
  ChevronDown,
} from 'lucide-react';
import {
  extractPdfBuffersFromFiles,
  generateSampleShippingLabelsPdf,
  triggerBlobDownload,
} from '../utils/pdfEngine';
import { validateUploadedFiles } from '../utils/security';

const SAVED_MEESHO_STORES_KEY = 'sellgst_pro_meesho_stores_v2';

function slugifyStoreName(name) {
  return String(name || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

async function extractPageTextsFromPdf(buffer) {
  try {
    const task = pdfjsLib.getDocument({ data: buffer.slice(0) });
    const pdf = await task.promise;
    const out = [];
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const tc = await page.getTextContent();
      out.push(tc.items.map((it) => it.str || '').join(' ').toLowerCase());
    }
    return out;
  } catch {
    return [];
  }
}

export default function MeeshoQrStudio() {
  const fileInputRef = useRef(null);

  const [stores, setStores] = useState(() => {
    try {
      const raw = localStorage.getItem(SAVED_MEESHO_STORES_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore
    }
    return [
      {
        id: 'store_1',
        storeName: 'Agni Volt Store',
        storeUrl: 'https://www.meesho.com/agnivoltstore',
        customUrlEdited: false,
      },
    ];
  });

  const [removeExtraInvoicePages, setRemoveExtraInvoicePages] = useState(true);
  const [pdfBuffers, setPdfBuffers] = useState([]);
  const [loadedFileNames, setLoadedFileNames] = useState([]);
  const [liveQrPreviewUrl, setLiveQrPreviewUrl] = useState('');

  const [processing, setProcessing] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [openFaqIdx, setOpenFaqIdx] = useState(0);

  const primaryStore = stores[0] || {
    storeName: 'My Meesho Store',
    storeUrl: 'https://www.meesho.com/',
  };

  useEffect(() => {
    let mounted = true;
    QRCode.toDataURL(primaryStore.storeUrl || 'https://www.meesho.com/', {
      width: 220,
      margin: 1,
      color: { dark: '#1e1b4b', light: '#ffffff' },
    })
      .then((url) => {
        if (mounted) setLiveQrPreviewUrl(url);
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, [primaryStore.storeUrl]);

  const handleStoreNameChange = (id, nextName) => {
    setStores((prev) =>
      prev.map((st) => {
        if (st.id !== id) return st;
        const slug = slugifyStoreName(nextName);
        return {
          ...st,
          storeName: nextName,
          storeUrl: st.customUrlEdited
            ? st.storeUrl
            : `https://www.meesho.com/${slug}`,
        };
      })
    );
  };

  const handleStoreUrlChange = (id, nextUrl) => {
    setStores((prev) =>
      prev.map((st) =>
        st.id === id ? { ...st, storeUrl: nextUrl, customUrlEdited: true } : st
      )
    );
  };

  const handleAddAccount = () => {
    setStores((prev) => [
      ...prev,
      {
        id: `store_${Date.now()}`,
        storeName: '',
        storeUrl: 'https://www.meesho.com/',
        customUrlEdited: false,
      },
    ]);
  };

  const handleRemoveAccount = (id) => {
    if (stores.length <= 1) {
      setStores([
        {
          id: 'store_1',
          storeName: '',
          storeUrl: 'https://www.meesho.com/',
          customUrlEdited: false,
        },
      ]);
      return;
    }
    setStores((prev) => prev.filter((st) => st.id !== id));
  };

  const handleSaveLinks = () => {
    localStorage.setItem(SAVED_MEESHO_STORES_KEY, JSON.stringify(stores));
    setStatusMsg(`Saved ${stores.length} Meesho store link(s) on your device for future sessions!`);
  };

  const handleClearStores = () => {
    const reset = [
      {
        id: 'store_1',
        storeName: '',
        storeUrl: 'https://www.meesho.com/',
        customUrlEdited: false,
      },
    ];
    setStores(reset);
    localStorage.removeItem(SAVED_MEESHO_STORES_KEY);
    setStatusMsg('Cleared saved store links.');
  };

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
        setErrorMsg('Please drop a valid Meesho shipping label .PDF or .ZIP bundle.');
        return;
      }
      setPdfBuffers(extracted);
      setLoadedFileNames(extracted.map((f) => f.name));
      setStatusMsg(`Loaded ${extracted.length} Meesho label file(s) into browser RAM.`);
    } catch (err) {
      setErrorMsg(err?.message || 'Unable to read Meesho label PDF.');
    }
  };

  const handleLoadSampleMeeshoPdf = () => {
    setErrorMsg('');
    const sampleBuf = generateSampleShippingLabelsPdf('Meesho', 4);
    setPdfBuffers([{ name: 'Meesho_Supplier_Labels_Sample.pdf', buffer: sampleBuf }]);
    setLoadedFileNames(['Meesho_Supplier_Labels_Sample.pdf (4 Labels)']);
    setStatusMsg('Sample Meesho 4-label PDF loaded in RAM! Click "Stamp, Merge & Download" below.');
  };

  const handleStampMergeAndDownload = async () => {
    setErrorMsg('');
    setStatusMsg('');

    const validStores = stores.filter((s) => s.storeUrl && s.storeUrl.trim());
    if (!validStores.length) {
      setErrorMsg('Please enter at least one Meesho store name or link in Step 1.');
      return;
    }

    let activeBuffers = pdfBuffers;
    if (!activeBuffers.length) {
      const sampleBuf = generateSampleShippingLabelsPdf('Meesho', 4);
      activeBuffers = [{ name: 'Meesho_Sample.pdf', buffer: sampleBuf }];
      setPdfBuffers(activeBuffers);
      setLoadedFileNames(['Meesho_Sample.pdf']);
    }

    setProcessing(true);
    try {
      const outDoc = await PDFDocument.create();
      const fontBold = await outDoc.embedFont(StandardFonts.HelveticaBold);
      const fontRegular = await outDoc.embedFont(StandardFonts.Helvetica);

      const storeQrAssets = await Promise.all(
        validStores.map(async (st) => {
          const dataUrl = await QRCode.toDataURL(st.storeUrl.trim(), {
            width: 300,
            margin: 1,
            color: { dark: '#1e1b4b', light: '#ffffff' },
          });
          const res = await fetch(dataUrl);
          const pngBytes = new Uint8Array(await res.arrayBuffer());
          const qrImage = await outDoc.embedPng(pngBytes);
          return {
            storeName: (st.storeName || 'MEESHO VERIFIED STORE').trim(),
            matchKey: String(st.storeName || '').trim().toLowerCase(),
            storeUrl: st.storeUrl.trim(),
            qrImage,
          };
        })
      );

      let stampedCount = 0;

      for (const fileItem of activeBuffers) {
        const srcDoc = await PDFDocument.load(fileItem.buffer, { ignoreEncryption: true });
        const pages = srcDoc.getPages();
        const pageTexts = await extractPageTextsFromPdf(fileItem.buffer);

        for (let pIdx = 0; pIdx < pages.length; pIdx++) {
          const page = pages[pIdx];
          const rawPageText = pageTexts[pIdx] || '';

          // Skip continuation invoice-only pages if "Removes extra invoice pages" is enabled
          if (
            removeExtraInvoicePages &&
            rawPageText.includes('tax invoice') &&
            !rawPageText.includes('deliver to') &&
            !rawPageText.includes('awb') &&
            !rawPageText.includes('courier')
          ) {
            continue;
          }

          const { width, height } = page.getSize();

          const cropBox = removeExtraInvoicePages
            ? {
                left: width * 0.02,
                bottom: height * 0.52,
                right: width * 0.98,
                top: height * 0.98,
              }
            : {
                left: 0,
                bottom: 0,
                right: width,
                top: height,
              };

          const embedded = await outDoc.embedPage(page, cropBox);
          const cropW = cropBox.right - cropBox.left;
          const cropH = cropBox.top - cropBox.bottom;

          const PAGE_W = 288;
          const PAGE_H = 432;
          const outPage = outDoc.addPage([PAGE_W, PAGE_H]);

          const labelAreaH = 316;
          const labelAreaY = 108;
          const scale = Math.min((PAGE_W - 16) / cropW, labelAreaH / cropH);
          const drawW = cropW * scale;
          const drawH = cropH * scale;

          outPage.drawPage(embedded, {
            x: (PAGE_W - drawW) / 2,
            y: labelAreaY + (labelAreaH - drawH) / 2,
            width: drawW,
            height: drawH,
          });

          // Auto-match store name from label text; fallback to primary configured store
          const matchedStore =
            storeQrAssets.find((st) => st.matchKey && rawPageText.includes(st.matchKey)) ||
            storeQrAssets[0];

          outPage.drawRectangle({
            x: 10,
            y: 10,
            width: PAGE_W - 20,
            height: 90,
            color: rgb(0.98, 0.97, 1),
            borderColor: rgb(0.49, 0.23, 0.93),
            borderWidth: 1.2,
          });

          outPage.drawImage(matchedStore.qrImage, {
            x: 18,
            y: 18,
            width: 74,
            height: 74,
          });

          outPage.drawText(matchedStore.storeName.toUpperCase().slice(0, 26), {
            x: 102,
            y: 74,
            size: 9.5,
            font: fontBold,
            color: rgb(0.43, 0.16, 0.85),
          });

          outPage.drawText('Scan QR to Visit Our Meesho Store', {
            x: 102,
            y: 58,
            size: 8.5,
            font: fontBold,
            color: rgb(0.06, 0.09, 0.16),
          });

          outPage.drawText(matchedStore.storeUrl.slice(0, 34), {
            x: 102,
            y: 44,
            size: 7,
            font: fontRegular,
            color: rgb(0.28, 0.33, 0.41),
          });

          outPage.drawText('★★★★★ Thank You for Your Order!', {
            x: 102,
            y: 24,
            size: 7.5,
            font: fontBold,
            color: rgb(0.02, 0.59, 0.41),
          });

          stampedCount++;
        }
      }

      const finalBytes = await outDoc.save();
      triggerBlobDownload(
        finalBytes,
        `SellGst-Pro_Meesho_QR_Stamped_${stampedCount}Labels.pdf`,
        'application/pdf'
      );
      setStatusMsg(
        `Stamped store QR + name onto ${stampedCount} Meesho labels and downloaded print-ready PDF!`
      );
    } catch (err) {
      setErrorMsg(err?.message || 'Failed to stamp Meesho labels.');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-3 sm:px-6 lg:px-8 py-8 w-full">
      <div className="text-center max-w-2xl mx-auto mb-7">
        <Link
          to="/tools/thermal-qr-studio"
          className="inline-flex items-center gap-1 text-xs font-bold text-purple-600 hover:underline mb-3"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> All tools
        </Link>

        <div className="w-16 h-16 rounded-2xl bg-pink-50 border border-pink-200 p-2 mx-auto mb-3 shadow-xs flex items-center justify-center">
          <img
            src="./images/meesho-qr-sticker.webp"
            alt="Meesho Store QR Sticker"
            loading="eager"
            className="w-full h-full object-contain"
          />
        </div>

        <h1 className="font-display text-2xl sm:text-4xl font-extrabold text-slate-900">
          Meesho Store QR Sticker
        </h1>
        <p className="text-xs sm:text-sm text-slate-600 mt-1.5">
          Turn your Meesho shop link into a QR sticker — free.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-2.5 mt-3 text-[11px] font-extrabold">
          <span className="text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
            ✓ 100% Free
          </span>
          <span className="bg-slate-100 text-slate-700 px-2.5 py-0.5 rounded-full">
            🔒 No signup
          </span>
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

      <div className="studio-workspace p-4 sm:p-7 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
          <div>
            <h2 className="text-sm sm:text-base font-extrabold text-slate-900 flex items-center gap-2">
              <QrCode className="w-4 h-4 text-purple-600" />
              Meesho Store QR Sticker
            </h2>
            <p className="text-xs text-slate-500">
              Auto-stamp a store QR + name on every Meesho label, and drop extra invoice pages.
            </p>
          </div>

          <button
            type="button"
            onClick={handleLoadSampleMeeshoPdf}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-900 text-xs font-extrabold transition"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-600" />
            Test with Sample Meesho PDF
          </button>
        </div>

        <div className="flex flex-wrap gap-2 text-[11px] font-bold">
          <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
            ● 100% free &amp; private
          </span>
          <span className="px-3 py-1 rounded-full bg-purple-50 text-purple-700 border border-purple-200">
            ● Auto-detects store from each label
          </span>
          <label className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200 cursor-pointer">
            <input
              type="checkbox"
              checked={removeExtraInvoicePages}
              onChange={(e) => setRemoveExtraInvoicePages(e.target.checked)}
              className="accent-purple-600 rounded"
            />
            <span>Removes extra invoice pages (2/3/4+ item orders)</span>
          </label>
        </div>

        <div className="saas-card p-4 sm:p-5 border-slate-200 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-purple-600 text-white text-xs font-extrabold flex items-center justify-center shrink-0">
                  1
                </span>
                <h3 className="text-sm font-extrabold text-slate-900">
                  Add your Meesho store accounts
                </h3>
              </div>
              <p className="text-xs text-slate-500 mt-1">
                Just type each store name — the Meesho link builds automatically as{' '}
                <code className="text-purple-700 font-semibold">meesho.com/&lt;name&gt;</code> (you can edit it).
              </p>
            </div>

            {liveQrPreviewUrl && (
              <div className="print-safe-white hidden sm:flex flex-col items-center p-2 rounded-xl border border-purple-200 shrink-0">
                <img
                  src={liveQrPreviewUrl}
                  alt="Live Meesho QR"
                  className="w-14 h-14 object-contain"
                />
                <span className="text-[9px] font-extrabold text-purple-700 mt-1">LIVE QR</span>
              </div>
            )}
          </div>

          <div className="space-y-3">
            {stores.map((st, idx) => (
              <div
                key={st.id}
                className="p-3.5 rounded-xl bg-slate-50/80 border border-slate-200 space-y-2"
              >
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={st.storeName}
                    onChange={(e) => handleStoreNameChange(st.id, e.target.value)}
                    placeholder={`Your store name #${idx + 1} (e.g. Agni Volt Store)`}
                    className="flex-1 px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm font-bold outline-none focus:border-purple-500"
                  />
                  <button
                    type="button"
                    onClick={() => handleRemoveAccount(st.id)}
                    title="Remove store"
                    className="p-2 rounded-xl border border-slate-200 bg-white text-slate-400 hover:text-red-600 hover:border-red-200 transition"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex items-center gap-2 text-xs">
                  <span className="text-[11px] font-bold text-slate-500 shrink-0">
                    QR opens:
                  </span>
                  <input
                    type="url"
                    value={st.storeUrl}
                    onChange={(e) => handleStoreUrlChange(st.id, e.target.value)}
                    className="flex-1 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-mono text-purple-700 font-semibold outline-none focus:border-purple-500"
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={handleAddAccount}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 hover:border-purple-300 bg-white text-xs font-extrabold text-slate-800 transition"
            >
              <Plus className="w-3.5 h-3.5 text-purple-600" /> Add another account
            </button>

            <button
              type="button"
              onClick={handleSaveLinks}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 hover:border-purple-300 bg-white text-xs font-extrabold text-slate-800 transition"
            >
              <Save className="w-3.5 h-3.5 text-purple-600" /> Save links
            </button>

            <button
              type="button"
              onClick={handleClearStores}
              className="px-3 py-2 text-xs font-bold text-slate-500 hover:text-red-600"
            >
              Clear
            </button>
          </div>
        </div>

        <div className="saas-card p-4 sm:p-5 border-slate-200 space-y-3.5">
          <div className="flex items-center gap-2">
            <span className="w-6 h-6 rounded-full bg-purple-600 text-white text-xs font-extrabold flex items-center justify-center shrink-0">
              2
            </span>
            <div>
              <h3 className="text-sm font-extrabold text-slate-900">Upload your labels</h3>
              <p className="text-xs text-slate-500">
                Drop your Meesho label PDF or ZIP — processed 100% inside browser RAM.
              </p>
            </div>
          </div>

          <div
            onClick={() => fileInputRef.current?.click()}
            className="upload-dropzone rounded-2xl p-7 text-center cursor-pointer"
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
                : 'Click or drag & drop your Meesho label PDF / ZIP'}
            </div>
            <p className="text-[11px] text-slate-500 mt-1">
              Meesho label PDF (from Supplier Panel → Orders → Download Labels)
            </p>
          </div>

          <p className="text-[11px] text-slate-500">
            Placement is fixed — bottom-center of every label, lifted slightly above the edge so manual positioning is never needed.
          </p>
        </div>

        <div className="saas-card p-4 sm:p-5 border-purple-200 bg-purple-50/40 space-y-3.5">
          <div className="flex items-center gap-2">
            <span className="w-6 h-6 rounded-full bg-purple-600 text-white text-xs font-extrabold flex items-center justify-center shrink-0">
              3
            </span>
            <div>
              <h3 className="text-sm font-extrabold text-slate-900">Apply, merge &amp; download</h3>
              <p className="text-xs text-slate-500">
                Every label is stamped with its store’s QR + name and merged into one 4×6 PDF ready to print.
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={processing}
            onClick={handleStampMergeAndDownload}
            className="w-full sm:w-auto px-6 py-3.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs sm:text-sm font-extrabold shadow-lg shadow-purple-200 inline-flex items-center justify-center gap-2 transition disabled:opacity-60"
          >
            <Sparkles className="w-4 h-4" />
            {processing ? 'Stamping Store QR & Merging...' : 'Stamp, Merge & Download'}
          </button>
        </div>
      </div>

      <div className="mt-10 space-y-6">
        <div className="saas-card p-6">
          <h2 className="font-display text-base font-extrabold text-slate-900 mb-3">
            How to use Meesho Store QR Sticker
          </h2>
          <ol className="space-y-2 text-xs sm:text-sm text-slate-600 list-decimal list-inside">
            <li>Type your Meesho store name (auto-builds meesho.com/&lt;store&gt;) and click Save links.</li>
            <li>Upload your bulk shipping label PDF or ZIP downloaded from Meesho Supplier Panel.</li>
            <li>Keep "Removes extra invoice pages" checked to drop 2/3/4+ continuation invoice pages automatically.</li>
            <li>Click Stamp, Merge &amp; Download to get a print-ready 4×6 thermal PDF with your QR code on every label.</li>
          </ol>
        </div>

        <div className="saas-card overflow-hidden">
          <button
            type="button"
            onClick={() => setOpenFaqIdx(openFaqIdx === 0 ? -1 : 0)}
            className="w-full px-5 py-3.5 text-left flex items-center justify-between text-xs sm:text-sm font-bold text-slate-900"
          >
            <span>Can I add multiple Meesho supplier store links?</span>
            <ChevronDown
              className={`w-4 h-4 text-purple-600 transition-transform ${
                openFaqIdx === 0 ? 'rotate-180' : ''
              }`}
            />
          </button>
          {openFaqIdx === 0 && (
            <div className="px-5 pb-4 text-xs text-slate-600 border-t border-slate-100 pt-2.5">
              Yes! Click "+ Add another account" to save multiple Meesho shop links on your device.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
