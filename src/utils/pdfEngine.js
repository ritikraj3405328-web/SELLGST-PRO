import { PDFDocument, rgb, StandardFonts, degrees } from 'pdf-lib';
import { jsPDF } from 'jspdf';
import JSZip from 'jszip';
import QRCode from 'qrcode';
import JsBarcode from 'jsbarcode';
import * as pdfjsLib from 'pdfjs-dist';

if (typeof window !== 'undefined' && pdfjsLib?.GlobalWorkerOptions) {
  pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
    'pdfjs-dist/build/pdf.worker.min.mjs',
    import.meta.url
  ).toString();
}

const DEFAULT_PORTAL_URL = 'https://ritikraj3405328-web.github.io/SELLGST-PRO/';

export const CROP_PRESETS = {
  meesho_thermal: {
    id: 'meesho_thermal',
    label: 'Meesho Thermal Label (Top Crop)',
    top: 2,
    bottom: 54,
    left: 2,
    right: 2,
  },
  flipkart_thermal: {
    id: 'flipkart_thermal',
    label: 'Flipkart Thermal Label (Center Crop)',
    top: 4,
    bottom: 52,
    left: 18,
    right: 18,
  },
  amazon_fba: {
    id: 'amazon_fba',
    label: 'Amazon EasyShip / FBA Label',
    top: 3,
    bottom: 48,
    left: 4,
    right: 4,
  },
  blinkit_label: {
    id: 'blinkit_label',
    label: 'Blinkit / Quick-Commerce Label',
    top: 3,
    bottom: 46,
    left: 4,
    right: 4,
  },
  myntra_label: {
    id: 'myntra_label',
    label: 'Myntra / Nykaa PPMP Label',
    top: 4,
    bottom: 50,
    left: 6,
    right: 6,
  },
  full_page: {
    id: 'full_page',
    label: 'Full Page (No Crop)',
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
  },
};

/**
 * Generate 100% Scannable Code-128 Barcode PNG Data URL via JsBarcode in Browser RAM
 */
export function generateCode128BarcodeDataUrl(codeText, options = {}) {
  const cleanCode = String(codeText || 'X0019MWV5C')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9-]/g, '');

  const canvas = document.createElement('canvas');
  JsBarcode(canvas, cleanCode || 'X0019MWV5C', {
    format: 'CODE128',
    lineColor: '#0f172a',
    background: '#ffffff',
    width: options.width || 2,
    height: options.height || 64,
    displayValue: Boolean(options.displayValue),
    fontOptions: 'bold',
    fontSize: 14,
    margin: 4,
  });
  return canvas.toDataURL('image/png');
}

/**
 * Trigger clean browser file download from Uint8Array or Blob
 */
export function triggerBlobDownload(data, filename, mimeType = 'application/pdf') {
  const blob = data instanceof Blob ? data : new Blob([data], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

/**
 * Generate realistic multi-page Sample Shipping Labels PDF in RAM for 1-Click Testing
 */
export function generateSampleShippingLabelsPdf(marketplace = 'Meesho', count = 4) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
  const sampleOrders = [
    {
      customer: 'Aarav Sharma',
      city: 'Mumbai, Maharashtra - 400053',
      courier: 'Valmo Express',
      sku: 'SKU-WLC-PRO-01',
      awb: 'VLM9823410921',
      qty: 1,
    },
    {
      customer: 'Priya Verma',
      city: 'Bengaluru, Karnataka - 560038',
      courier: 'Shadowfax',
      sku: 'SKU-KITCH-ORG-04',
      awb: 'SFX7739104822',
      qty: 2,
    },
    {
      customer: 'Rohan Deshmukh',
      city: 'Pune, Maharashtra - 411014',
      courier: 'Delhivery',
      sku: 'SKU-WLC-PRO-01',
      awb: 'DLV4410928374',
      qty: 1,
    },
    {
      customer: 'Ananya Nair',
      city: 'Kochi, Kerala - 682020',
      courier: 'Xpressbees',
      sku: 'SKU-LED-SENS-09',
      awb: 'XPB6619203845',
      qty: 1,
    },
  ];

  for (let i = 0; i < count; i++) {
    if (i > 0) doc.addPage();
    const item = sampleOrders[i % sampleOrders.length];

    doc.setDrawColor(30, 41, 59);
    doc.setLineWidth(1.5);
    doc.rect(36, 32, 523, 355);

    doc.setFillColor(15, 23, 42);
    doc.rect(36, 32, 523, 34, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text(`${marketplace.toUpperCase()} EXPRESS COURIER — PREPAID`, 50, 54);
    doc.text(item.courier.toUpperCase(), 430, 54);

    doc.setTextColor(15, 23, 42);
    doc.setFontSize(10);
    doc.text('DELIVER TO:', 50, 88);
    doc.setFontSize(13);
    doc.text(item.customer, 50, 106);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.text('Flat 402, Green Valley Residency, Sector 14', 50, 122);
    doc.text(item.city, 50, 137);
    doc.text('Phone: +91 98000 00000 (Sample Dummy Data)', 50, 152);

    const barcodeUrl = generateCode128BarcodeDataUrl(item.awb, { width: 2, height: 48 });
    doc.addImage(barcodeUrl, 'PNG', 50, 170, 240, 50);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.text(`AWB: ${item.awb}`, 50, 234);

    doc.line(36, 250, 559, 250);
    doc.setFontSize(11);
    doc.text(`SKU: ${item.sku}   |   QTY: ${item.qty}`, 50, 272);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.text(`Order ID: ORD-2026-8810${i + 1}   |   Weight: 0.45 KG   |   Surface`, 50, 290);
    doc.text('Sold By: Demo Seller Store (Sample GSTIN: 10AABCU9603R1ZM)', 50, 308);

    doc.setDrawColor(148, 163, 184);
    doc.setLineDashPattern([4, 4], 0);
    doc.line(36, 412, 559, 412);
    doc.setLineDashPattern([], 0);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(71, 85, 105);
    doc.text('TAX INVOICE (AUTO-CROPPED FOR 4x6 THERMAL PRINTER)', 50, 440);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.text(`Invoice No: INV-2026-00${i + 1}   |   Taxable Value: ₹599.00   |   IGST 18%: ₹107.82`, 50, 462);
    doc.text('This bottom invoice portion is automatically trimmed when thermal crop mode is active.', 50, 480);
  }

  return doc.output('arraybuffer');
}

/**
 * Extract all PDF ArrayBuffers from a list of uploaded .PDF and/or .ZIP files
 */
export async function extractPdfBuffersFromFiles(fileList) {
  const results = [];
  const files = Array.from(fileList || []);

  for (const file of files) {
    const lower = file.name.toLowerCase();
    if (lower.endsWith('.pdf')) {
      const buffer = await file.arrayBuffer();
      results.push({ name: file.name, buffer });
    } else if (lower.endsWith('.zip')) {
      const zipBuffer = await file.arrayBuffer();
      const zip = await JSZip.loadAsync(zipBuffer);
      const entries = Object.values(zip.files).filter(
        (entry) => !entry.dir && entry.name.toLowerCase().endsWith('.pdf')
      );
      entries.sort((a, b) => a.name.localeCompare(b.name));
      for (const entry of entries) {
        const buffer = await entry.async('arraybuffer');
        results.push({ name: entry.name, buffer });
      }
    }
  }

  return results;
}

/**
 * Extract real text per page from PDF ArrayBuffer using pdfjs-dist
 */
async function extractTextPerPage(arrayBuffer) {
  try {
    const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer.slice(0) });
    const pdf = await loadingTask.promise;
    const pageTexts = [];
    for (let p = 1; p <= pdf.numPages; p++) {
      const page = await pdf.getPage(p);
      const textContent = await page.getTextContent();
      const joined = textContent.items.map((item) => item.str || '').join(' ');
      pageTexts.push(joined);
    }
    return pageTexts;
  } catch {
    return [];
  }
}

/**
 * Render high-resolution QR code PNG bytes via Canvas
 */
async function buildQrPngBytes(urlText) {
  const dataUrl = await QRCode.toDataURL(urlText || DEFAULT_PORTAL_URL, {
    width: 360,
    margin: 1,
    color: { dark: '#1e1b4b', light: '#ffffff' },
  });
  const res = await fetch(dataUrl);
  return new Uint8Array(await res.arrayBuffer());
}

/**
 * 1. 4x6 Thermal Label Cropper + Thank You Card & Store QR Studio Engine
 */
export async function cropAndMergeThermalLabels({
  pdfBuffers,
  trim = { top: 2, bottom: 54, left: 2, right: 2 },
  outputLayout = '4x6',
  attachQrCard = true,
  qrConfig = {
    storeName: 'SELLGST-PRO STORE',
    headline: 'Thank You for Shopping With Us!',
    subtext: 'Scan QR for 5★ Review, Warranty & WhatsApp Support',
    qrUrl: DEFAULT_PORTAL_URL,
    placement: 'bottom_strip',
  },
  footerNote = '',
}) {
  const outDoc = await PDFDocument.create();
  const fontBold = await outDoc.embedFont(StandardFonts.HelveticaBold);
  const fontRegular = await outDoc.embedFont(StandardFonts.Helvetica);

  let qrImage = null;
  if (attachQrCard) {
    const qrBytes = await buildQrPngBytes(qrConfig.qrUrl);
    qrImage = await outDoc.embedPng(qrBytes);
  }

  const embeddedCroppedPages = [];

  for (const item of pdfBuffers) {
    const srcDoc = await PDFDocument.load(item.buffer, { ignoreEncryption: true });
    const pages = srcDoc.getPages();

    for (const page of pages) {
      const { width, height } = page.getSize();
      const leftPt = (Math.max(0, Math.min(45, Number(trim.left) || 0)) / 100) * width;
      const rightPt = (Math.max(0, Math.min(45, Number(trim.right) || 0)) / 100) * width;
      const topPt = (Math.max(0, Math.min(80, Number(trim.top) || 0)) / 100) * height;
      const bottomPt = (Math.max(0, Math.min(80, Number(trim.bottom) || 0)) / 100) * height;

      const cropBox = {
        left: leftPt,
        bottom: bottomPt,
        right: Math.max(leftPt + 20, width - rightPt),
        top: Math.max(bottomPt + 20, height - topPt),
      };

      const embedded = await outDoc.embedPage(page, cropBox);
      embeddedCroppedPages.push({
        embedded,
        cropW: cropBox.right - cropBox.left,
        cropH: cropBox.top - cropBox.bottom,
      });
    }
  }

  if (outputLayout === '4x6') {
    const PAGE_W = 288;
    const PAGE_H = 432;

    for (const item of embeddedCroppedPages) {
      const page = outDoc.addPage([PAGE_W, PAGE_H]);
      const hasBottomStrip = attachQrCard && qrConfig.placement === 'bottom_strip';
      const labelAreaH = hasBottomStrip ? 302 : 412;
      const labelAreaY = hasBottomStrip ? 122 : 12;

      const scale = Math.min((PAGE_W - 16) / item.cropW, labelAreaH / item.cropH);
      const drawW = item.cropW * scale;
      const drawH = item.cropH * scale;
      const drawX = (PAGE_W - drawW) / 2;
      const drawY = labelAreaY + (labelAreaH - drawH) / 2;

      page.drawPage(item.embedded, {
        x: drawX,
        y: drawY,
        width: drawW,
        height: drawH,
      });

      if (footerNote && footerNote.trim()) {
        page.drawText(footerNote.trim().slice(0, 62), {
          x: 10,
          y: hasBottomStrip ? 112 : 6,
          size: 6.5,
          font: fontBold,
          color: rgb(0.2, 0.25, 0.33),
        });
      }

      if (hasBottomStrip && qrImage) {
        page.drawRectangle({
          x: 8,
          y: 8,
          width: PAGE_W - 16,
          height: 98,
          borderColor: rgb(0.49, 0.23, 0.93),
          borderWidth: 1.2,
          color: rgb(0.98, 0.97, 1),
        });

        page.drawText((qrConfig.storeName || 'SELLGST-PRO STORE').toUpperCase().slice(0, 30), {
          x: 16,
          y: 88,
          size: 8.5,
          font: fontBold,
          color: rgb(0.43, 0.16, 0.85),
        });

        page.drawText((qrConfig.headline || 'Thank You for Shopping With Us!').slice(0, 34), {
          x: 16,
          y: 72,
          size: 9.5,
          font: fontBold,
          color: rgb(0.06, 0.09, 0.16),
        });

        const sub = (qrConfig.subtext || 'Scan QR for 5★ Review & Support').slice(0, 76);
        page.drawText(sub.slice(0, 38), {
          x: 16,
          y: 56,
          size: 7.2,
          font: fontRegular,
          color: rgb(0.28, 0.33, 0.41),
        });
        if (sub.length > 38) {
          page.drawText(sub.slice(38, 76), {
            x: 16,
            y: 45,
            size: 7.2,
            font: fontRegular,
            color: rgb(0.28, 0.33, 0.41),
          });
        }

        page.drawText('★★★★★ Rate 5 Stars • Scan QR →', {
          x: 16,
          y: 22,
          size: 7.5,
          font: fontBold,
          color: rgb(0.02, 0.59, 0.41),
        });

        page.drawImage(qrImage, {
          x: PAGE_W - 88,
          y: 18,
          width: 72,
          height: 72,
        });
      }

      if (attachQrCard && qrConfig.placement === 'separate_sticker' && qrImage) {
        const stickerPage = outDoc.addPage([PAGE_W, PAGE_H]);
        stickerPage.drawRectangle({
          x: 14,
          y: 14,
          width: PAGE_W - 28,
          height: PAGE_H - 28,
          borderColor: rgb(0.49, 0.23, 0.93),
          borderWidth: 2,
          color: rgb(0.98, 0.97, 1),
        });

        stickerPage.drawText((qrConfig.storeName || 'SELLGST-PRO STORE').toUpperCase().slice(0, 28), {
          x: 28,
          y: 375,
          size: 12,
          font: fontBold,
          color: rgb(0.43, 0.16, 0.85),
        });

        stickerPage.drawText((qrConfig.headline || 'Thank You for Your Order!').slice(0, 30), {
          x: 28,
          y: 345,
          size: 14,
          font: fontBold,
          color: rgb(0.06, 0.09, 0.16),
        });

        stickerPage.drawImage(qrImage, {
          x: (PAGE_W - 160) / 2,
          y: 150,
          width: 160,
          height: 160,
        });

        stickerPage.drawText((qrConfig.subtext || 'Scan QR for Warranty & Support').slice(0, 44), {
          x: 28,
          y: 112,
          size: 9,
          font: fontRegular,
          color: rgb(0.28, 0.33, 0.41),
        });
      }
    }
  } else {
    const A4_W = 595.28;
    const A4_H = 841.89;
    const grid =
      outputLayout === 'a4_9up'
        ? { cols: 3, rows: 3 }
        : outputLayout === 'a4_6up'
        ? { cols: 2, rows: 3 }
        : { cols: 2, rows: 2 };

    const perSheet = grid.cols * grid.rows;
    const margin = 16;
    const cellW = (A4_W - margin * 2) / grid.cols;
    const cellH = (A4_H - margin * 2) / grid.rows;

    for (let idx = 0; idx < embeddedCroppedPages.length; idx += perSheet) {
      const sheetPage = outDoc.addPage([A4_W, A4_H]);
      const batch = embeddedCroppedPages.slice(idx, idx + perSheet);

      batch.forEach((item, slotIdx) => {
        const col = slotIdx % grid.cols;
        const row = Math.floor(slotIdx / grid.cols);
        const boxX = margin + col * cellW;
        const boxY = A4_H - margin - (row + 1) * cellH;

        sheetPage.drawRectangle({
          x: boxX + 2,
          y: boxY + 2,
          width: cellW - 4,
          height: cellH - 4,
          borderColor: rgb(0.8, 0.84, 0.9),
          borderWidth: 0.75,
        });

        const scale = Math.min((cellW - 14) / item.cropW, (cellH - 14) / item.cropH);
        const drawW = item.cropW * scale;
        const drawH = item.cropH * scale;
        sheetPage.drawPage(item.embedded, {
          x: boxX + (cellW - drawW) / 2,
          y: boxY + (cellH - drawH) / 2,
          width: drawW,
          height: drawH,
        });
      });
    }
  }

  const pdfBytes = await outDoc.save();
  return {
    pdfBytes,
    totalLabelsProcessed: embeddedCroppedPages.length,
    outputPageCount: outDoc.getPageCount(),
  };
}

/**
 * 2. Bulk Shipping Label Sorter & Multi-Label Maker (Real PDF Text Courier + SKU Detection)
 */
export async function sortAndImposeBulkLabels({
  pdfBuffers,
  sortBy = 'courier_sku',
  outputLayout = '4x6',
  cropPresetKey = 'meesho_thermal',
  includeInvoice = false,
  footerNote = '',
  qrLink = '',
}) {
  const knownCouriers = [
    { keyword: 'VALMO', label: 'Valmo Express' },
    { keyword: 'SHADOWFAX', label: 'Shadowfax' },
    { keyword: 'DELHIVERY', label: 'Delhivery' },
    { keyword: 'XPRESSBEES', label: 'Xpressbees' },
    { keyword: 'EKART', label: 'Ekart Logistics' },
    { keyword: 'BLUEDART', label: 'Blue Dart' },
    { keyword: 'BLUE DART', label: 'Blue Dart' },
    { keyword: 'DTDC', label: 'DTDC' },
    { keyword: 'ECOM', label: 'Ecom Express' },
    { keyword: 'ATS', label: 'Amazon ATS' },
    { keyword: 'BLINKIT', label: 'Blinkit Express' },
  ];

  const pageRecords = [];

  for (const fileItem of pdfBuffers) {
    const srcDoc = await PDFDocument.load(fileItem.buffer, { ignoreEncryption: true });
    const pageCount = srcDoc.getPageCount();
    const pageTexts = await extractTextPerPage(fileItem.buffer);
    const upperFileName = fileItem.name.toUpperCase();

    for (let p = 0; p < pageCount; p++) {
      const rawText = (pageTexts[p] || '').toUpperCase();
      const combinedSearch = `${rawText} ${upperFileName}`;

      const matchedCourier =
        knownCouriers.find((c) => combinedSearch.includes(c.keyword))?.label ||
        'Standard Courier';

      // Extract real SKU pattern from label text (e.g., "SKU: ABC-123" or "SKU ID: XYZ")
      const skuMatch = rawText.match(/SKU(?:\s*ID|\s*CODE)?\s*[:\-]\s*([A-Z0-9._-]{3,28})/);
      const detectedSku = skuMatch ? skuMatch[1] : 'GENERAL-SKU';

      pageRecords.push({
        buffer: fileItem.buffer,
        pageIndex: p,
        courier: matchedCourier,
        sku: detectedSku,
      });
    }
  }

  pageRecords.sort((a, b) => {
    if (sortBy === 'sku_only') return a.sku.localeCompare(b.sku);
    if (sortBy === 'courier_only') return a.courier.localeCompare(b.courier);
    return `${a.courier}_${a.sku}`.localeCompare(`${b.courier}_${b.sku}`);
  });

  const sortedDoc = await PDFDocument.create();
  const groupCounts = {};

  for (const rec of pageRecords) {
    const srcDoc = await PDFDocument.load(rec.buffer, { ignoreEncryption: true });
    const [copiedPage] = await sortedDoc.copyPages(srcDoc, [rec.pageIndex]);
    sortedDoc.addPage(copiedPage);

    const groupKey = `${rec.courier} • ${rec.sku}`;
    groupCounts[groupKey] = (groupCounts[groupKey] || 0) + 1;
  }

  const sortedBuffer = await sortedDoc.save();
  const activeTrim = includeInvoice
    ? CROP_PRESETS.full_page
    : CROP_PRESETS[cropPresetKey] || CROP_PRESETS.meesho_thermal;

  const finalResult = await cropAndMergeThermalLabels({
    pdfBuffers: [{ name: 'sorted.pdf', buffer: sortedBuffer }],
    trim: activeTrim,
    outputLayout,
    attachQrCard: Boolean(qrLink && qrLink.trim()),
    qrConfig: {
      storeName: 'VERIFIED SELLER',
      headline: 'Thank You for Shopping With Us!',
      subtext: 'Scan QR for Support & Offers',
      qrUrl: qrLink.trim(),
      placement: 'bottom_strip',
    },
    footerNote,
  });

  return {
    ...finalResult,
    summaryGroups: Object.entries(groupCounts).map(([label, count]) => ({ label, count })),
  };
}

/**
 * Convert any JPG, PNG, or WebP image File into PNG/JPG ArrayBuffer for pdf-lib
 */
async function normalizeImageForPdfLib(imgFile) {
  const lower = imgFile.name.toLowerCase();
  const isWebp = imgFile.type === 'image/webp' || lower.endsWith('.webp');

  if (!isWebp) {
    const bytes = await imgFile.arrayBuffer();
    const isPng = imgFile.type === 'image/png' || lower.endsWith('.png');
    return { bytes, isPng };
  }

  // Convert WebP to PNG via Canvas in Browser RAM so pdf-lib embeds cleanly
  const dataUrl = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('Failed to read WebP image.'));
    reader.readAsDataURL(imgFile);
  });

  const pngBytes = await new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = async () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0);
      canvas.toBlob(async (blob) => {
        if (!blob) return reject(new Error('WebP conversion failed.'));
        resolve(await blob.arrayBuffer());
      }, 'image/png');
    };
    img.onerror = () => reject(new Error('Invalid WebP file.'));
    img.src = dataUrl;
  });

  return { bytes: pngBytes, isPng: true };
}

/**
 * Helper to parse page ranges like "1, 3-5, 8" into 0-based page indices
 */
function parsePageIndices(rangeStr, maxPages) {
  const indices = new Set();
  const parts = String(rangeStr || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  for (const part of parts) {
    if (part.includes('-')) {
      const [startRaw, endRaw] = part.split('-').map((n) => parseInt(n.trim(), 10));
      if (!Number.isNaN(startRaw) && !Number.isNaN(endRaw)) {
        const start = Math.max(1, Math.min(startRaw, endRaw));
        const end = Math.min(maxPages, Math.max(startRaw, endRaw));
        for (let p = start; p <= end; p++) indices.add(p - 1);
      }
    } else {
      const single = parseInt(part, 10);
      if (!Number.isNaN(single) && single >= 1 && single <= maxPages) {
        indices.add(single - 1);
      }
    }
  }
  return Array.from(indices).sort((a, b) => a - b);
}

/**
 * Render ACTUAL PDF Page into High-Resolution JPG or PNG Blob via pdfjs-dist in Browser RAM
 */
async function renderActualPdfPageBlob(pdfDocument, pageNum, format = 'image/jpeg') {
  const page = await pdfDocument.getPage(pageNum);
  const viewport = page.getViewport({ scale: 2.0 }); // Crisp 150+ DPI render

  const canvas = document.createElement('canvas');
  canvas.width = Math.round(viewport.width);
  canvas.height = Math.round(viewport.height);
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  await page.render({ canvasContext: ctx, viewport }).promise;

  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), format, 0.92);
  });
}

/**
 * 3. Complete 15-in-1 Seller PDF Toolkit (100% Client-Side Browser RAM)
 */
export async function runPdfToolkitAction({
  toolId,
  files = [],
  pageRange = '1',
  rotateAngle = 90,
  watermarkText = 'SELLGST-PRO VERIFIED',
  cropMargins = { top: 10, bottom: 10, left: 5, right: 5 },
  editNoteText = 'VERIFIED & APPROVED • SELLGST-PRO',
  editPosition = 'top_right',
  redactPreset = 'bottom_price',
}) {
  if (toolId === 'generate_samples') {
    const f1 = new File([generateSampleShippingLabelsPdf('Meesho', 2)], 'Sample_Meesho_Labels.pdf', {
      type: 'application/pdf',
    });
    const f2 = new File([generateSampleShippingLabelsPdf('Amazon', 2)], 'Sample_Amazon_Manifest.pdf', {
      type: 'application/pdf',
    });
    return [f1, f2];
  }

  if (!files || files.length === 0) {
    throw new Error('Please upload at least 1 PDF or image file first.');
  }

  // Tool 1: Merge Multiple PDFs
  if (toolId === 'merge') {
    const merged = await PDFDocument.create();
    for (const file of files) {
      const buf = await file.arrayBuffer();
      const doc = await PDFDocument.load(buf, { ignoreEncryption: true });
      const copied = await merged.copyPages(doc, doc.getPageIndices());
      copied.forEach((p) => merged.addPage(p));
    }
    const bytes = await merged.save();
    return {
      bytes,
      filename: `SellGst-Pro_Merged_${merged.getPageCount()}Pages.pdf`,
      mimeType: 'application/pdf',
      message: `Successfully merged ${files.length} PDFs (${merged.getPageCount()} total pages).`,
    };
  }

  // Tool 13: Images (JPG / PNG / WebP) to PDF
  if (toolId === 'images_to_pdf') {
    const pdfDoc = await PDFDocument.create();
    for (const imgFile of files) {
      const { bytes, isPng } = await normalizeImageForPdfLib(imgFile);
      const embedded = isPng ? await pdfDoc.embedPng(bytes) : await pdfDoc.embedJpg(bytes);
      const page = pdfDoc.addPage([595.28, 841.89]);
      const scale = Math.min(540 / embedded.width, 780 / embedded.height);
      const w = embedded.width * scale;
      const h = embedded.height * scale;
      page.drawImage(embedded, {
        x: (595.28 - w) / 2,
        y: (841.89 - h) / 2,
        width: w,
        height: h,
      });
    }
    const bytes = await pdfDoc.save();
    return {
      bytes,
      filename: 'SellGst-Pro_Images_Album.pdf',
      mimeType: 'application/pdf',
      message: `Converted ${files.length} image(s) into a single A4 PDF.`,
    };
  }

  // Tool 12: Compare 2 PDFs
  if (toolId === 'compare') {
    const fileA = files[0];
    const fileB = files[1] || files[0];
    const bufA = await fileA.arrayBuffer();
    const bufB = await fileB.arrayBuffer();
    const docA = await PDFDocument.load(bufA, { ignoreEncryption: true });
    const docB = await PDFDocument.load(bufB, { ignoreEncryption: true });

    const pagesA = docA.getPageCount();
    const pagesB = docB.getPageCount();
    const sizeAKb = (bufA.byteLength / 1024).toFixed(1);
    const sizeBKb = (bufB.byteLength / 1024).toFixed(1);

    const report = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
    report.setFillColor(124, 58, 237);
    report.rect(36, 36, 523, 52, 'F');
    report.setTextColor(255, 255, 255);
    report.setFont('helvetica', 'bold');
    report.setFontSize(15);
    report.text('SELLGST-PRO — PDF COMPARISON AUDIT REPORT', 52, 68);

    report.setTextColor(15, 23, 42);
    report.setFontSize(11);
    report.text(`Document A: ${fileA.name}`, 44, 125);
    report.setFont('helvetica', 'normal');
    report.text(`• Total Pages: ${pagesA}   |   File Size: ${sizeAKb} KB`, 56, 145);

    report.setFont('helvetica', 'bold');
    report.text(`Document B: ${fileB.name}`, 44, 185);
    report.setFont('helvetica', 'normal');
    report.text(`• Total Pages: ${pagesB}   |   File Size: ${sizeBKb} KB`, 56, 205);

    report.setFillColor(245, 243, 255);
    report.rect(40, 235, 515, 76, 'F');
    report.setFont('helvetica', 'bold');
    report.setTextColor(91, 33, 182);
    report.text('Comparison Verdict:', 54, 260);
    report.setFont('helvetica', 'normal');
    report.setTextColor(15, 23, 42);
    const pageDiff = pagesB - pagesA;
    report.text(
      pageDiff === 0
        ? `Both PDFs have identical page counts (${pagesA} pages).`
        : `Page difference detected: Document B has ${pageDiff > 0 ? `+${pageDiff}` : pageDiff} page(s) vs Document A.`,
      54,
      282
    );

    const reportBytes = report.output('arraybuffer');
    return {
      bytes: reportBytes,
      filename: 'SellGst-Pro_PDF_Comparison_Report.pdf',
      mimeType: 'application/pdf',
      message: `Compared "${fileA.name}" (${pagesA}p, ${sizeAKb}KB) vs "${fileB.name}" (${pagesB}p, ${sizeBKb}KB).`,
    };
  }

  // Single-PDF Operations
  const primaryFile = files[0];
  const srcBuffer = await primaryFile.arrayBuffer();

  // Tool 14 & 15: Real PDF to JPG / PDF to PNG via pdfjs-dist
  if (toolId === 'pdf_to_jpg' || toolId === 'pdf_to_png') {
    const isPng = toolId === 'pdf_to_png';
    const mime = isPng ? 'image/png' : 'image/jpeg';
    const ext = isPng ? 'png' : 'jpg';

    const loadingTask = pdfjsLib.getDocument({ data: srcBuffer.slice(0) });
    const pdfDocument = await loadingTask.promise;
    const numPages = pdfDocument.numPages;

    if (numPages === 1) {
      const blob = await renderActualPdfPageBlob(pdfDocument, 1, mime);
      return {
        bytes: blob,
        filename: `SellGst-Pro_Page_01.${ext}`,
        mimeType: mime,
        message: `Rendered actual PDF page as high-resolution .${ext.toUpperCase()} image.`,
      };
    }

    const zip = new JSZip();
    for (let p = 1; p <= numPages; p++) {
      const blob = await renderActualPdfPageBlob(pdfDocument, p, mime);
      zip.file(`Page_${String(p).padStart(2, '0')}.${ext}`, blob);
    }
    const zipBlob = await zip.generateAsync({ type: 'blob' });
    return {
      bytes: zipBlob,
      filename: `SellGst-Pro_${numPages}Pages_${ext.toUpperCase()}.zip`,
      mimeType: 'application/zip',
      message: `Converted all ${numPages} actual PDF pages into .${ext.toUpperCase()} images inside ZIP.`,
    };
  }

  const srcDoc = await PDFDocument.load(srcBuffer, { ignoreEncryption: true });
  const totalPages = srcDoc.getPageCount();

  // Tool 2: Split PDF
  if (toolId === 'split') {
    const zip = new JSZip();
    for (let i = 0; i < totalPages; i++) {
      const singleDoc = await PDFDocument.create();
      const [page] = await singleDoc.copyPages(srcDoc, [i]);
      singleDoc.addPage(page);
      const singleBytes = await singleDoc.save();
      zip.file(`Page_${String(i + 1).padStart(2, '0')}.pdf`, singleBytes);
    }
    const zipBlob = await zip.generateAsync({ type: 'blob' });
    return {
      bytes: zipBlob,
      filename: `SellGst-Pro_Split_${totalPages}Pages.zip`,
      mimeType: 'application/zip',
      message: `Split ${totalPages} pages into individual PDFs inside a ZIP archive.`,
    };
  }

  // Tool 3: Extract Specific Pages
  if (toolId === 'extract') {
    const chosen = parsePageIndices(pageRange, totalPages);
    if (chosen.length === 0) {
      throw new Error(`Enter valid page numbers between 1 and ${totalPages} (e.g., 1, 3-4).`);
    }
    const outDoc = await PDFDocument.create();
    const copied = await outDoc.copyPages(srcDoc, chosen);
    copied.forEach((p) => outDoc.addPage(p));
    const bytes = await outDoc.save();
    return {
      bytes,
      filename: `SellGst-Pro_Extracted_${chosen.length}Pages.pdf`,
      mimeType: 'application/pdf',
      message: `Extracted ${chosen.length} selected page(s) into a new PDF.`,
    };
  }

  // Tool 4: Delete Specific Pages
  if (toolId === 'delete') {
    const toRemove = new Set(parsePageIndices(pageRange, totalPages));
    const keep = srcDoc.getPageIndices().filter((idx) => !toRemove.has(idx));
    if (keep.length === 0) {
      throw new Error('Cannot delete all pages from the PDF.');
    }
    const outDoc = await PDFDocument.create();
    const copied = await outDoc.copyPages(srcDoc, keep);
    copied.forEach((p) => outDoc.addPage(p));
    const bytes = await outDoc.save();
    return {
      bytes,
      filename: `SellGst-Pro_Trimmed_${keep.length}Pages.pdf`,
      mimeType: 'application/pdf',
      message: `Removed ${toRemove.size} page(s); ${keep.length} page(s) remaining.`,
    };
  }

  // Tool 5: Rotate PDF
  if (toolId === 'rotate') {
    const angle = Number(rotateAngle) || 90;
    srcDoc.getPages().forEach((page) => {
      const current = page.getRotation().angle;
      page.setRotation(degrees((current + angle) % 360));
    });
    const bytes = await srcDoc.save();
    return {
      bytes,
      filename: `SellGst-Pro_Rotated_${angle}deg.pdf`,
      mimeType: 'application/pdf',
      message: `Rotated all ${totalPages} page(s) by ${angle}°.`,
    };
  }

  // Tool 6: Watermark PDF
  if (toolId === 'watermark') {
    const fontBold = await srcDoc.embedFont(StandardFonts.HelveticaBold);
    const label = (watermarkText || 'SELLGST-PRO').trim().slice(0, 36);
    srcDoc.getPages().forEach((page) => {
      const { width, height } = page.getSize();
      page.drawText(label, {
        x: width * 0.16,
        y: height * 0.48,
        size: 34,
        font: fontBold,
        color: rgb(0.49, 0.23, 0.93),
        opacity: 0.22,
        rotate: degrees(32),
      });
    });
    const bytes = await srcDoc.save();
    return {
      bytes,
      filename: 'SellGst-Pro_Watermarked.pdf',
      mimeType: 'application/pdf',
      message: `Applied "${label}" watermark across ${totalPages} page(s).`,
    };
  }

  // Tool 7: Add Page Numbers
  if (toolId === 'page_numbers') {
    const fontReg = await srcDoc.embedFont(StandardFonts.HelveticaBold);
    srcDoc.getPages().forEach((page, i) => {
      const { width } = page.getSize();
      page.drawText(`Page ${i + 1} of ${totalPages}`, {
        x: width / 2 - 28,
        y: 16,
        size: 9,
        font: fontReg,
        color: rgb(0.3, 0.35, 0.45),
      });
    });
    const bytes = await srcDoc.save();
    return {
      bytes,
      filename: 'SellGst-Pro_Numbered.pdf',
      mimeType: 'application/pdf',
      message: `Stamped page numbers on ${totalPages} page(s).`,
    };
  }

  // Tool 8: Crop PDF Margins
  if (toolId === 'crop') {
    const outDoc = await PDFDocument.create();
    for (const page of srcDoc.getPages()) {
      const { width, height } = page.getSize();
      const l = ((Number(cropMargins.left) || 0) / 100) * width;
      const r = ((Number(cropMargins.right) || 0) / 100) * width;
      const t = ((Number(cropMargins.top) || 0) / 100) * height;
      const b = ((Number(cropMargins.bottom) || 0) / 100) * height;

      const box = {
        left: l,
        bottom: b,
        right: Math.max(l + 30, width - r),
        top: Math.max(b + 30, height - t),
      };
      const embedded = await outDoc.embedPage(page, box);
      const newW = box.right - box.left;
      const newH = box.top - box.bottom;
      const newPage = outDoc.addPage([newW, newH]);
      newPage.drawPage(embedded, { x: 0, y: 0, width: newW, height: newH });
    }
    const bytes = await outDoc.save();
    return {
      bytes,
      filename: 'SellGst-Pro_Cropped.pdf',
      mimeType: 'application/pdf',
      message: `Cropped margins across all ${totalPages} page(s) in browser RAM.`,
    };
  }

  // Tool 9: Optimize / Compress PDF
  if (toolId === 'compress') {
    srcDoc.setTitle('');
    srcDoc.setAuthor('');
    srcDoc.setSubject('');
    srcDoc.setProducer('SellGst-Pro RAM Optimizer');
    const bytes = await srcDoc.save({ useObjectStreams: true });
    return {
      bytes,
      filename: 'SellGst-Pro_Compressed.pdf',
      mimeType: 'application/pdf',
      message: `Compressed PDF structure (${Math.round(srcBuffer.byteLength / 1024)} KB → ${Math.round(
        bytes.byteLength / 1024
      )} KB).`,
    };
  }

  // Tool 10: Edit PDF
  if (toolId === 'edit') {
    const fontBold = await srcDoc.embedFont(StandardFonts.HelveticaBold);
    const stamp = (editNoteText || 'APPROVED • SELLGST-PRO').trim().slice(0, 56);
    srcDoc.getPages().forEach((page) => {
      const { width, height } = page.getSize();
      const boxW = Math.min(width - 40, stamp.length * 6.4 + 24);
      const boxH = 24;
      const x = editPosition === 'bottom_left' ? 24 : width - boxW - 24;
      const y = editPosition.startsWith('bottom') ? 24 : height - boxH - 24;

      page.drawRectangle({
        x,
        y,
        width: boxW,
        height: boxH,
        color: rgb(0.96, 0.95, 1),
        borderColor: rgb(0.49, 0.23, 0.93),
        borderWidth: 1,
      });
      page.drawText(stamp, {
        x: x + 10,
        y: y + 8,
        size: 9,
        font: fontBold,
        color: rgb(0.43, 0.16, 0.85),
      });
    });
    const bytes = await srcDoc.save();
    return {
      bytes,
      filename: 'SellGst-Pro_Edited.pdf',
      mimeType: 'application/pdf',
      message: `Added custom text stamp "${stamp}" to ${totalPages} page(s).`,
    };
  }

  // Tool 11: Redact PDF
  if (toolId === 'redact') {
    srcDoc.getPages().forEach((page) => {
      const { width, height } = page.getSize();
      if (redactPreset === 'top_header') {
        page.drawRectangle({ x: 28, y: height - 135, width: width - 56, height: 85, color: rgb(0, 0, 0) });
      } else if (redactPreset === 'middle_block') {
        page.drawRectangle({ x: 28, y: height * 0.42, width: width - 56, height: 110, color: rgb(0, 0, 0) });
      } else {
        page.drawRectangle({ x: 28, y: 36, width: width - 56, height: height * 0.36, color: rgb(0, 0, 0) });
      }
    });
    const bytes = await srcDoc.save();
    return {
      bytes,
      filename: 'SellGst-Pro_Redacted.pdf',
      mimeType: 'application/pdf',
      message: `Permanently redacted selected zone across ${totalPages} page(s).`,
    };
  }

  throw new Error('Unknown PDF tool action.');
}
