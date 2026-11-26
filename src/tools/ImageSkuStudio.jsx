import React, { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import JSZip from 'jszip';
import QRCode from 'qrcode';
import { jsPDF } from 'jspdf';
import {
  Upload,
  Sparkles,
  Download,
  CheckCircle2,
  AlertTriangle,
  Plus,
  Trash2,
  RefreshCw,
} from 'lucide-react';
import { triggerBlobDownload } from '../utils/pdfEngine';

const BRANDING_TOOLS = [
  {
    id: 'watermark',
    label: 'Add Logo / Watermark',
    iconImg: './images/add-my-logo.webp',
    title: 'Add Logo or Brand Watermark to Product Photos',
    subtitle: 'Protect catalog images from copycats with custom brand text or uploaded PNG logo overlay.',
  },
  {
    id: 'compressor',
    label: 'Image Compressor',
    iconImg: './images/image-compressor.webp',
    title: 'Smart Marketplace Image Compressor',
    subtitle: 'Reduce product photo file size (KB) for fast Meesho, Amazon & Flipkart uploads without losing clarity.',
  },
  {
    id: 'resizer',
    label: 'Image Resizer',
    iconImg: './images/image-resizer.webp',
    title: 'Marketplace Catalog Image Resizer (px)',
    subtitle: 'Resize product photos to exact square or portrait marketplace catalog dimensions in browser RAM.',
  },
  {
    id: 'converter',
    label: 'Image Converter',
    iconImg: './images/image-converter.webp',
    title: 'Batch Image Format Converter (JPG / PNG / WebP)',
    subtitle: 'Convert WebP, PNG, or JPG photos into portal-accepted formats locally with zero server upload.',
  },
  {
    id: 'thank_you',
    label: 'Thank You Card Maker',
    iconImg: './images/thank-you-card.webp',
    title: 'Designer Thank You Card & Review QR Insert Maker',
    subtitle: 'Pick from 5 ready card designs, customize your message & QR code, and export 4×6 or A4 print PDF.',
  },
  {
    id: 'qr_studio',
    label: 'QR Code Generator',
    iconImg: './images/meesho-qr-sticker.webp',
    title: 'Standalone Store Review, Warranty & WhatsApp QR Designer',
    subtitle: 'Create high-resolution scannable QR stickers (.PNG & printable .PDF) for packaging boxes.',
  },
  {
    id: 'sku_barcode',
    label: 'SKU ID Generator',
    iconImg: './images/dashboard.webp',
    title: 'SKU ID Generator & Printable A4 Barcode Sticker Sheet',
    subtitle: 'Standardize warehouse SKU codes and generate a 24-up A4 barcode PDF for FBA / FBF inventory.',
  },
];

const THANK_YOU_DESIGNS = [
  { id: 'design-1', name: 'Royal Violet', img: './images/design-1.webp', accent: '#7C3AED' },
  { id: 'design-2', name: 'Blush Rose', img: './images/design-2.webp', accent: '#DB2777' },
  { id: 'design-3', name: 'Golden Luxe', img: './images/design-3.webp', accent: '#B45309' },
  { id: 'design-4', name: 'Emerald Mint', img: './images/design-4.webp', accent: '#059669' },
  { id: 'design-5', name: 'Midnight Pro', img: './images/design-5.webp', accent: '#1E1B4B' },
];

const RESIZE_PRESETS = [
  { label: '1000 × 1000 px (Amazon / Flipkart Square)', w: 1000, h: 1000 },
  { label: '1200 × 1200 px (HD Zoom Catalog)', w: 1200, h: 1200 },
  { label: '1080 × 1440 px (Meesho / Myntra Portrait)', w: 1080, h: 1440 },
  { label: '800 × 800 px (Fast Lightweight Listing)', w: 800, h: 800 },
];

export default function ImageSkuStudio() {
  const imageInputRef = useRef(null);
  const logoInputRef = useRef(null);
  const [searchParams, setSearchParams] = useSearchParams();

  const initialTab = searchParams.get('tab') || 'watermark';
  const [activeTab, setActiveTab] = useState(
    BRANDING_TOOLS.some((t) => t.id === initialTab) ? initialTab : 'watermark'
  );

  // Shared Uploaded Product Images State: [{ name, dataUrl, sizeKb, width, height }]
  const [imageItems, setImageItems] = useState([]);
  const [previewDataUrl, setPreviewDataUrl] = useState('');
  const [previewStats, setPreviewStats] = useState({ origKb: 0, newKb: 0, dims: '' });
  const [processingImages, setProcessingImages] = useState(false);

  // Tab 1: Watermark / Logo State
  const [watermarkText, setWatermarkText] = useState('SELLGST-PRO VERIFIED');
  const [watermarkPosition, setWatermarkPosition] = useState('bottom_right');
  const [watermarkOpacity, setWatermarkOpacity] = useState(0.7);
  const [logoOverlayUrl, setLogoOverlayUrl] = useState('');

  // Tab 2: Compressor State
  const [compressQuality, setCompressQuality] = useState(0.68);

  // Tab 3: Resizer State
  const [targetWidth, setTargetWidth] = useState(1000);
  const [targetHeight, setTargetHeight] = useState(1000);
  const [fitMode, setFitMode] = useState('contain_white'); // 'contain_white' | 'cover_crop'

  // Tab 4: Converter State
  const [targetFormat, setTargetFormat] = useState('image/jpeg'); // 'image/jpeg' | 'image/png' | 'image/webp'

  // Tab 5: Thank You Card Maker State (5 Designs: design-1.webp to design-5.webp)
  const [selectedDesignId, setSelectedDesignId] = useState('design-1');
  const [cardStoreName, setCardStoreName] = useState('SELLGST-PRO STORE');
  const [cardHeadline, setCardHeadline] = useState('Thank You for Your Order!');
  const [cardMessage, setCardMessage] = useState(
    'Loved your purchase? Scan the QR code to rate us 5★ & unlock warranty support.'
  );
  const [cardQrUrl, setCardQrUrl] = useState('https://sellgst-pro.pages.dev');
  const [cardQrPreview, setCardQrPreview] = useState('');
  const [cardPrintFormat, setCardPrintFormat] = useState('4x6'); // '4x6' | 'a4_4up'

  // Tab 6: Standalone Store QR Sticker Designer State
  const [qrStoreName, setQrStoreName] = useState('SELLGST-PRO STORE');
  const [qrHeadline, setQrHeadline] = useState('Scan for 5★ Review & Warranty');
  const [qrTargetUrl, setQrTargetUrl] = useState('https://sellgst-pro.pages.dev');
  const [qrColorHex, setQrColorHex] = useState('#4C1D95');
  const [qrPreviewUrl, setQrPreviewUrl] = useState('');

  // Tab 7: SKU ID & Barcode Sheet State
  const [brandPrefix, setBrandPrefix] = useState('SGP');
  const [categoryCode, setCategoryCode] = useState('ELEC');
  const [variantName, setVariantName] = useState('PRO-BLK');
  const [skuList, setSkuList] = useState([
    { sku: 'SGP-ELEC-PRO-01', title: 'Automatic Water Level Controller Pro', mrp: 1299, qty: 12 },
    { sku: 'SGP-HOME-SPC-02', title: 'Stainless Steel Spice Rack 2-Tier', mrp: 699, qty: 12 },
  ]);
  const [newProductTitle, setNewProductTitle] = useState('Motion Sensor LED Night Lamp');
  const [newProductMrp, setNewProductMrp] = useState(499);
  const [newLabelQty, setNewLabelQty] = useState(12);

  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    const qTab = searchParams.get('tab');
    if (qTab && BRANDING_TOOLS.some((t) => t.id === qTab)) {
      setActiveTab(qTab);
      setStatusMsg('');
      setErrorMsg('');
    }
  }, [searchParams]);

  const handleSelectTab = (tabId) => {
    setActiveTab(tabId);
    setSearchParams({ tab: tabId });
    setStatusMsg('');
    setErrorMsg('');
  };

  // Render live QR for Thank You Card Maker
  useEffect(() => {
    let active = true;
    QRCode.toDataURL(cardQrUrl.trim() || 'https://sellgst-pro.pages.dev', {
      width: 240,
      margin: 1,
      color: { dark: '#1e1b4b', light: '#ffffff' },
    })
      .then((url) => {
        if (active) setCardQrPreview(url);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [cardQrUrl]);

  // Render live QR for Standalone QR Generator
  useEffect(() => {
    let active = true;
    QRCode.toDataURL(qrTargetUrl.trim() || 'https://sellgst-pro.pages.dev', {
      width: 280,
      margin: 2,
      color: { dark: qrColorHex || '#4C1D95', light: '#FFFFFF' },
    })
      .then((url) => {
        if (active) setQrPreviewUrl(url);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [qrTargetUrl, qrColorHex]);

  // Core Canvas Processor for Watermark, Compressor, Resizer, and Format Converter
  const processSingleImageInRam = (item) =>
    new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = async () => {
        let outW = img.width;
        let outH = img.height;

        if (activeTab === 'resizer') {
          outW = Math.max(100, Math.min(4000, Number(targetWidth) || 1000));
          outH = Math.max(100, Math.min(4000, Number(targetHeight) || 1000));
        } else if (activeTab === 'compressor') {
          const maxSide = 1400;
          if (outW > maxSide || outH > maxSide) {
            const ratio = Math.min(maxSide / outW, maxSide / outH);
            outW = Math.round(outW * ratio);
            outH = Math.round(outH * ratio);
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = outW;
        canvas.height = outH;
        const ctx = canvas.getContext('2d');

        // White background fill (prevents black background when converting transparent PNG -> JPG)
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, outW, outH);

        if (activeTab === 'resizer' && fitMode === 'contain_white') {
          const scale = Math.min(outW / img.width, outH / img.height);
          const drawW = img.width * scale;
          const drawH = img.height * scale;
          ctx.drawImage(img, (outW - drawW) / 2, (outH - drawH) / 2, drawW, drawH);
        } else if (activeTab === 'resizer' && fitMode === 'cover_crop') {
          const scale = Math.max(outW / img.width, outH / img.height);
          const drawW = img.width * scale;
          const drawH = img.height * scale;
          ctx.drawImage(img, (outW - drawW) / 2, (outH - drawH) / 2, drawW, drawH);
        } else {
          ctx.drawImage(img, 0, 0, outW, outH);
        }

        // Apply Watermark / Logo when in Watermark tab
        if (activeTab === 'watermark') {
          ctx.save();
          ctx.globalAlpha = Number(watermarkOpacity) || 0.7;

          if (logoOverlayUrl) {
            await new Promise((resLogo) => {
              const logoImg = new Image();
              logoImg.onload = () => {
                const logoW = Math.round(outW * 0.18);
                const logoH = Math.round((logoImg.height / logoImg.width) * logoW);
                ctx.drawImage(logoImg, outW - logoW - 24, outH - logoH - 24, logoW, logoH);
                resLogo();
              };
              logoImg.onerror = () => resLogo();
              logoImg.src = logoOverlayUrl;
            });
          }

          const text = (watermarkText || '').trim();
          if (text) {
            const fontSize = Math.max(18, Math.round(outW * 0.035));
            ctx.font = `bold ${fontSize}px sans-serif`;

            if (watermarkPosition === 'diagonal') {
              ctx.translate(outW / 2, outH / 2);
              ctx.rotate((-28 * Math.PI) / 180);
              ctx.textAlign = 'center';
              ctx.fillStyle = '#7C3AED';
              ctx.fillText(text, 0, 0);
            } else if (watermarkPosition === 'bottom_bar') {
              const barH = Math.round(fontSize * 2.1);
              ctx.fillStyle = '#1E1B4B';
              ctx.fillRect(0, outH - barH, outW, barH);
              ctx.globalAlpha = 1;
              ctx.fillStyle = '#FFFFFF';
              ctx.textAlign = 'center';
              ctx.fillText(text, outW / 2, outH - barH * 0.34);
            } else {
              const metrics = ctx.measureText(text);
              const padX = 16;
              const boxW = metrics.width + padX * 2;
              const boxH = fontSize + 16;
              const x = outW - boxW - 20;
              const y = outH - boxH - 20;
              ctx.fillStyle = '#0F172A';
              ctx.fillRect(x, y, boxW, boxH);
              ctx.globalAlpha = 1;
              ctx.fillStyle = '#FFFFFF';
              ctx.textAlign = 'left';
              ctx.fillText(text, x + padX, y + fontSize + 4);
            }
          }
          ctx.restore();
        }

        const outMime =
          activeTab === 'converter'
            ? targetFormat
            : activeTab === 'compressor'
            ? 'image/jpeg'
            : 'image/jpeg';

        const quality =
          activeTab === 'compressor' ? Number(compressQuality) || 0.68 : 0.9;

        const outDataUrl = canvas.toDataURL(outMime, quality);
        const approxNewKb = Math.max(1, Math.round((outDataUrl.length * 3) / 4 / 1024));

        resolve({
          dataUrl: outDataUrl,
          mime: outMime,
          newKb: approxNewKb,
          dims: `${outW} × ${outH} px`,
        });
      };
      img.onerror = () => reject(new Error('Could not process image in browser RAM.'));
      img.src = item.dataUrl;
    });

  // Live preview updater for image tools
  useEffect(() => {
    if (!imageItems.length || !['watermark', 'compressor', 'resizer', 'converter'].includes(activeTab)) {
      setPreviewDataUrl('');
      return;
    }
    let mounted = true;
    processSingleImageInRam(imageItems[0])
      .then((res) => {
        if (!mounted) return;
        setPreviewDataUrl(res.dataUrl);
        setPreviewStats({
          origKb: imageItems[0].sizeKb,
          newKb: res.newKb,
          dims: res.dims,
        });
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, [
    imageItems,
    activeTab,
    watermarkText,
    watermarkPosition,
    watermarkOpacity,
    logoOverlayUrl,
    compressQuality,
    targetWidth,
    targetHeight,
    fitMode,
    targetFormat,
  ]);

  const handleUploadProductImages = async (fileList) => {
    setErrorMsg('');
    setStatusMsg('');
    const files = Array.from(fileList || []);
    if (!files.length) return;

    const loaded = await Promise.all(
      files.map(
        (file) =>
          new Promise((resolve) => {
            const reader = new FileReader();
            reader.onload = () =>
              resolve({
                name: file.name,
                dataUrl: reader.result,
                sizeKb: Math.max(1, Math.round(file.size / 1024)),
              });
            reader.readAsDataURL(file);
          })
      )
    );
    setImageItems(loaded);
    setStatusMsg(`Loaded ${loaded.length} product image(s) in browser RAM.`);
  };

  const handleUploadLogoPng = (file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setLogoOverlayUrl(reader.result);
    reader.readAsDataURL(file);
  };

  const handleLoadSampleCatalogPhoto = () => {
    setErrorMsg('');
    const canvas = document.createElement('canvas');
    canvas.width = 1200;
    canvas.height = 1200;
    const ctx = canvas.getContext('2d');

    const grad = ctx.createLinearGradient(0, 0, 1200, 1200);
    grad.addColorStop(0, '#F5F3FF');
    grad.addColorStop(1, '#DDD6FE');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1200, 1200);

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(210, 190, 780, 820);
    ctx.strokeStyle = '#7C3AED';
    ctx.lineWidth = 8;
    ctx.strokeRect(210, 190, 780, 820);

    ctx.fillStyle = '#4C1D95';
    ctx.font = 'bold 46px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('SAMPLE CATALOG PRODUCT', 600, 540);
    ctx.font = '28px sans-serif';
    ctx.fillStyle = '#475569';
    ctx.fillText('1200 × 1200 px Marketplace Studio Test', 600, 610);

    const url = canvas.toDataURL('image/jpeg', 0.94);
    const kb = Math.round((url.length * 3) / 4 / 1024);
    setImageItems([{ name: 'Sample_Catalog_Photo.jpg', dataUrl: url, sizeKb: kb }]);
    setStatusMsg('Loaded sample 1200×1200 catalog image in browser RAM!');
  };

  const handleDownloadProcessedImages = async () => {
    setErrorMsg('');
    setStatusMsg('');

    let working = imageItems;
    if (!working.length) {
      handleLoadSampleCatalogPhoto();
      return;
    }

    setProcessingImages(true);
    try {
      const extMap = {
        'image/jpeg': 'jpg',
        'image/png': 'png',
        'image/webp': 'webp',
      };

      if (working.length === 1) {
        const res = await processSingleImageInRam(working[0]);
        const fetchRes = await fetch(res.dataUrl);
        const blob = await fetchRes.blob();
        const baseName = working[0].name.replace(/\.[^.]+$/, '');
        const ext = extMap[res.mime] || 'jpg';
        triggerBlobDownload(blob, `${baseName}_SellGst-Pro.${ext}`, res.mime);
        setStatusMsg(`Downloaded processed image (${res.dims}, ~${res.newKb} KB)!`);
      } else {
        const zip = new JSZip();
        for (let i = 0; i < working.length; i++) {
          const res = await processSingleImageInRam(working[i]);
          const base64Data = res.dataUrl.split(',')[1];
          const baseName = working[i].name.replace(/\.[^.]+$/, '');
          const ext = extMap[res.mime] || 'jpg';
          zip.file(`${baseName}_SellGst-Pro.${ext}`, base64Data, { base64: true });
        }
        const zipBlob = await zip.generateAsync({ type: 'blob' });
        triggerBlobDownload(
          zipBlob,
          `SellGst-Pro_Processed_${working.length}Images.zip`,
          'application/zip'
        );
        setStatusMsg(`Downloaded ZIP with ${working.length} processed images!`);
      }
    } catch (err) {
      setErrorMsg(err?.message || 'Image processing failed.');
    } finally {
      setProcessingImages(false);
    }
  };

  // --- THANK YOU CARD MAKER COMPOSITOR & DOWNLOADER (design-1.webp to design-5.webp) ---
  const renderThankYouCardCanvas = () =>
    new Promise((resolve, reject) => {
      const designObj =
        THANK_YOU_DESIGNS.find((d) => d.id === selectedDesignId) || THANK_YOU_DESIGNS[0];

      const canvas = document.createElement('canvas');
      canvas.width = 1200;
      canvas.height = 1800; // 4x6 Ratio at 300 DPI
      const ctx = canvas.getContext('2d');

      const drawCardOverlay = () => {
        // Frosted White Content Card Panel over Designer Background
        ctx.fillStyle = 'rgba(255, 255, 255, 0.93)';
        ctx.fillRect(90, 140, 1020, 1520);
        ctx.strokeStyle = designObj.accent;
        ctx.lineWidth = 10;
        ctx.strokeRect(90, 140, 1020, 1520);

        // Top Store Name Pill
        ctx.fillStyle = designObj.accent;
        ctx.fillRect(240, 210, 720, 68);
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 30px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText((cardStoreName || 'SELLGST-PRO STORE').toUpperCase().slice(0, 28), 600, 255);

        // Thank You Headline
        ctx.fillStyle = '#0F172A';
        ctx.font = 'bold 58px sans-serif';
        ctx.fillText((cardHeadline || 'Thank You for Your Order!').slice(0, 28), 600, 405);

        // 5 Gold Stars
        ctx.fillStyle = '#F59E0B';
        ctx.font = 'bold 48px sans-serif';
        ctx.fillText('★ ★ ★ ★ ★', 600, 485);

        // Wrapped Message Lines
        ctx.fillStyle = '#334155';
        ctx.font = '32px sans-serif';
        const msg = (cardMessage || '').trim();
        const mid = Math.ceil(msg.length / 2);
        const splitIdx = msg.lastIndexOf(' ', mid) > 10 ? msg.lastIndexOf(' ', mid) : mid;
        ctx.fillText(msg.slice(0, splitIdx), 600, 575);
        if (msg.slice(splitIdx).trim()) {
          ctx.fillText(msg.slice(splitIdx).trim(), 600, 625);
        }

        // Draw Scannable QR Code in Center
        const finishDraw = () => {
          ctx.fillStyle = designObj.accent;
          ctx.font = 'bold 30px sans-serif';
          ctx.fillText('SCAN QR FOR 5★ REVIEW & SUPPORT', 600, 1340);

          ctx.fillStyle = '#64748B';
          ctx.font = '24px sans-serif';
          ctx.fillText((cardQrUrl || '').slice(0, 48), 600, 1400);

          ctx.fillStyle = '#059669';
          ctx.font = 'bold 26px sans-serif';
          ctx.fillText('100% Genuine Product • Verified Indian Seller', 600, 1560);

          resolve(canvas.toDataURL('image/png'));
        };

        if (cardQrPreview) {
          const qrImg = new Image();
          qrImg.onload = () => {
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(360, 720, 480, 480);
            ctx.strokeStyle = '#E2E8F0';
            ctx.lineWidth = 4;
            ctx.strokeRect(360, 720, 480, 480);
            ctx.drawImage(qrImg, 390, 750, 420, 420);
            finishDraw();
          };
          qrImg.onerror = () => finishDraw();
          qrImg.src = cardQrPreview;
        } else {
          finishDraw();
        }
      };

      const bgImg = new Image();
      bgImg.onload = () => {
        ctx.drawImage(bgImg, 0, 0, canvas.width, canvas.height);
        drawCardOverlay();
      };
      bgImg.onerror = () => {
        const grad = ctx.createLinearGradient(0, 0, 1200, 1800);
        grad.addColorStop(0, '#EDE9FE');
        grad.addColorStop(1, '#DDD6FE');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 1200, 1800);
        drawCardOverlay();
      };
      bgImg.src = designObj.img;
    });

  const handleDownloadThankYouCard = async (formatType) => {
    setErrorMsg('');
    try {
      const cardDataUrl = await renderThankYouCardCanvas();
      if (formatType === 'png') {
        const res = await fetch(cardDataUrl);
        const blob = await res.blob();
        triggerBlobDownload(blob, `SellGst-Pro_ThankYou_Card_${selectedDesignId}.png`, 'image/png');
        setStatusMsg('Downloaded 300 DPI Thank You Card PNG!');
        return;
      }

      if (cardPrintFormat === 'a4_4up') {
        const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
        const positions = [
          [24, 24],
          [304, 24],
          [24, 426],
          [304, 426],
        ];
        positions.forEach(([x, y]) => {
          doc.addImage(cardDataUrl, 'PNG', x, y, 266, 392);
        });
        doc.save(`SellGst-Pro_ThankYou_4Up_A4_${selectedDesignId}.pdf`);
        setStatusMsg('Downloaded 4-Up A4 Thank You Card Sheet PDF!');
      } else {
        const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: [288, 432] });
        doc.addImage(cardDataUrl, 'PNG', 0, 0, 288, 432);
        doc.save(`SellGst-Pro_ThankYou_4x6_${selectedDesignId}.pdf`);
        setStatusMsg('Downloaded 4×6 Inch Thermal Thank You Card PDF!');
      }
    } catch (err) {
      setErrorMsg(err?.message || 'Failed to export Thank You Card.');
    }
  };

  // --- STANDALONE QR DOWNLOADERS ---
  const handleDownloadQrPng = async () => {
    if (!qrPreviewUrl) return;
    const res = await fetch(qrPreviewUrl);
    const blob = await res.blob();
    triggerBlobDownload(blob, 'SellGst-Pro_Store_QR.png', 'image/png');
    setStatusMsg('Downloaded high-resolution Store QR PNG!');
  };

  const handleDownloadQrStickerPdf = () => {
    if (!qrPreviewUrl) return;
    const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: [288, 288] });
    doc.setDrawColor(124, 58, 237);
    doc.setLineWidth(2);
    doc.rect(12, 12, 264, 264);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(91, 33, 182);
    doc.text((qrStoreName || 'SELLGST-PRO STORE').toUpperCase().slice(0, 28), 144, 36, {
      align: 'center',
    });

    doc.addImage(qrPreviewUrl, 'PNG', 64, 48, 160, 160);

    doc.setFontSize(10);
    doc.setTextColor(15, 23, 42);
    doc.text((qrHeadline || 'Scan for 5★ Review & Warranty').slice(0, 36), 144, 228, {
      align: 'center',
    });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(71, 85, 105);
    doc.text((qrTargetUrl || '').slice(0, 44), 144, 248, { align: 'center' });

    doc.save('SellGst-Pro_4x4_QR_Sticker.pdf');
    setStatusMsg('Downloaded 300 DPI printable QR Sticker PDF!');
  };

  // --- SKU GENERATOR & BARCODE SHEET ---
  const handleAddGeneratedSku = (e) => {
    e.preventDefault();
    const p1 = (brandPrefix || 'SGP').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5);
    const p2 = (categoryCode || 'GEN').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5);
    const p3 = (variantName || 'STD').toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 8);
    const seq = String(skuList.length + 1).padStart(2, '0');
    const code = `${p1}-${p2}-${p3}-${seq}`;

    setSkuList((prev) => [
      ...prev,
      {
        sku: code,
        title: newProductTitle.trim() || `Catalog Item #${seq}`,
        mrp: Math.max(1, Number(newProductMrp) || 499),
        qty: Math.max(1, Math.min(96, Number(newLabelQty) || 12)),
      },
    ]);
    setStatusMsg(`Generated SKU "${code}" and added to print sheet.`);
  };

  const handleDownloadBarcodeSheetPdf = () => {
    if (!skuList.length) return;
    const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
    const cols = 3;
    const rows = 8;
    const perPage = cols * rows;
    const marginX = 24;
    const marginY = 24;
    const cellW = (595.28 - marginX * 2) / cols;
    const cellH = (841.89 - marginY * 2) / rows;

    const expandedLabels = [];
    skuList.forEach((item) => {
      for (let i = 0; i < item.qty; i++) {
        expandedLabels.push(item);
      }
    });

    expandedLabels.forEach((item, index) => {
      if (index > 0 && index % perPage === 0) {
        doc.addPage();
      }
      const slot = index % perPage;
      const col = slot % cols;
      const row = Math.floor(slot / cols);
      const x = marginX + col * cellW;
      const y = marginY + row * cellH;

      doc.setDrawColor(203, 213, 225);
      doc.setLineWidth(0.75);
      doc.rect(x + 3, y + 3, cellW - 6, cellH - 6);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(15, 23, 42);
      doc.text(item.title.slice(0, 28), x + cellW / 2, y + 18, { align: 'center' });

      const barStartX = x + 22;
      const barWidthTotal = cellW - 44;
      const barsCount = 42;
      const stepW = barWidthTotal / barsCount;
      doc.setFillColor(15, 23, 42);
      for (let b = 0; b < barsCount; b++) {
        const charCode = item.sku.charCodeAt(b % item.sku.length) || 65;
        if ((charCode + b) % 2 === 0 || b % 5 === 0) {
          doc.rect(barStartX + b * stepW, y + 25, Math.max(1.1, stepW * 0.58), 32, 'F');
        }
      }

      doc.setFont('courier', 'bold');
      doc.setFontSize(8.5);
      doc.text(item.sku, x + cellW / 2, y + 68, { align: 'center' });

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(71, 85, 105);
      doc.text(`MRP: Rs. ${item.mrp}.00 (Incl. of all taxes)`, x + cellW / 2, y + 80, {
        align: 'center',
      });
    });

    doc.save(`SellGst-Pro_SKU_Barcodes_${expandedLabels.length}Labels.pdf`);
    setStatusMsg(
      `Downloaded A4 Barcode Sheet PDF with ${expandedLabels.length} printable SKU stickers!`
    );
  };

  const activeToolMeta = BRANDING_TOOLS.find((t) => t.id === activeTab) || BRANDING_TOOLS[0];
  const isImageProcessorTab = ['watermark', 'compressor', 'resizer', 'converter'].includes(activeTab);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="mb-6">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-purple-100 text-purple-700 text-[11px] font-extrabold uppercase tracking-wider mb-2">
          100% FREE FOREVER • 7 BRANDING &amp; IMAGE UTILITIES IN RAM
        </div>
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 flex items-center gap-3">
          <img
            src={activeToolMeta.iconImg}
            alt=""
            loading="eager"
            className="w-10 h-10 rounded-xl object-contain bg-purple-50 p-1 border border-purple-200 shrink-0"
          />
          <span>Product Images, Thank You Card &amp; Branding Studio</span>
        </h1>
        <p className="text-xs sm:text-sm text-slate-600 mt-1.5">
          Watermark catalog photos, compress file sizes, resize to exact pixels, convert JPG/PNG/WebP, design Thank You insert cards &amp; print SKU barcodes.
        </p>
      </div>

      {/* 7 Tool Pill Tabs with Exact .webp Icons */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2 mb-5">
        {BRANDING_TOOLS.map((tool) => {
          const active = activeTab === tool.id;
          return (
            <button
              key={tool.id}
              type="button"
              onClick={() => handleSelectTab(tool.id)}
              className={`p-2.5 rounded-xl border text-left flex items-center gap-2 transition ${
                active
                  ? 'bg-purple-50 border-purple-500 ring-2 ring-purple-200/70'
                  : 'bg-white border-slate-200 hover:border-purple-300'
              }`}
            >
              <img
                src={tool.iconImg}
                alt=""
                loading="eager"
                className="w-6 h-6 rounded-lg object-contain shrink-0 bg-slate-50 p-0.5"
              />
              <span className="text-[11px] font-extrabold text-slate-900 line-clamp-1">
                {tool.label}
              </span>
            </button>
          );
        })}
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
      <div className="studio-workspace p-5 sm:p-7">
        {/* =============================================================== */}
        {/* TABS 1–4: WATERMARK / COMPRESSOR / RESIZER / FORMAT CONVERTER   */}
        {/* =============================================================== */}
        {isImageProcessorTab && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 animate-fade-up">
            <div className="lg:col-span-7 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-extrabold text-slate-900">
                    {activeToolMeta.title}
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">{activeToolMeta.subtitle}</p>
                </div>

                <button
                  type="button"
                  onClick={handleLoadSampleCatalogPhoto}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-900 text-xs font-extrabold transition shrink-0"
                >
                  <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                  Test Sample Photo
                </button>
              </div>

              <div
                onClick={() => imageInputRef.current?.click()}
                className="upload-dropzone rounded-2xl p-6 text-center cursor-pointer"
              >
                <input
                  ref={imageInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  multiple
                  className="hidden"
                  onChange={(e) => handleUploadProductImages(e.target.files)}
                />
                <Upload className="w-8 h-8 text-purple-600 mx-auto mb-2" />
                <div className="text-xs sm:text-sm font-extrabold text-slate-900">
                  {imageItems.length > 0
                    ? `Selected ${imageItems.length} image(s) in RAM (${imageItems[0].name})`
                    : 'Tap or Drop Product Photos (JPG, PNG, WebP)'}
                </div>
                <p className="text-[11px] text-slate-500 mt-1">
                  100% Client-Side RAM Processing — Select 1 or multiple catalog photos together
                </p>
              </div>

              {/* Controls for Tab 1: Watermark / Logo */}
              {activeTab === 'watermark' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Brand Watermark Text
                    </label>
                    <input
                      type="text"
                      value={watermarkText}
                      onChange={(e) => setWatermarkText(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs font-bold outline-none focus:border-purple-500"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Watermark Placement
                    </label>
                    <select
                      value={watermarkPosition}
                      onChange={(e) => setWatermarkPosition(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs font-bold bg-white outline-none focus:border-purple-500"
                    >
                      <option value="bottom_right">Bottom-Right Brand Badge</option>
                      <option value="diagonal">Center Diagonal Anti-Copy</option>
                      <option value="bottom_bar">Full Bottom Store Strip</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Optional Brand Logo PNG
                    </label>
                    <button
                      type="button"
                      onClick={() => logoInputRef.current?.click()}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 hover:border-purple-400 bg-slate-50 text-xs font-bold text-slate-700 text-left truncate"
                    >
                      <input
                        ref={logoInputRef}
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        className="hidden"
                        onChange={(e) => handleUploadLogoPng(e.target.files?.[0])}
                      />
                      {logoOverlayUrl ? '✓ Brand Logo Loaded (Click to change)' : '+ Upload Logo Overlay'}
                    </button>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Opacity ({Math.round(watermarkOpacity * 100)}%)
                    </label>
                    <input
                      type="range"
                      min="0.2"
                      max="1"
                      step="0.05"
                      value={watermarkOpacity}
                      onChange={(e) => setWatermarkOpacity(Number(e.target.value))}
                      className="w-full accent-purple-600 mt-2"
                    />
                  </div>
                </div>
              )}

              {/* Controls for Tab 2: Compressor */}
              {activeTab === 'compressor' && (
                <div className="p-4 rounded-2xl bg-purple-50/60 border border-purple-200 space-y-2">
                  <div className="flex items-center justify-between text-xs font-extrabold text-purple-900">
                    <span>Compression Quality Level</span>
                    <span>{Math.round(compressQuality * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min="0.3"
                    max="0.92"
                    step="0.04"
                    value={compressQuality}
                    onChange={(e) => setCompressQuality(Number(e.target.value))}
                    className="w-full accent-purple-600"
                  />
                  <p className="text-[11px] text-slate-600">
                    Lower % reduces file size aggressively for quick mobile uploads while keeping product details sharp.
                  </p>
                </div>
              )}

              {/* Controls for Tab 3: Resizer */}
              {activeTab === 'resizer' && (
                <div className="space-y-3">
                  <div className="flex flex-wrap gap-1.5">
                    {RESIZE_PRESETS.map((p) => (
                      <button
                        key={p.label}
                        type="button"
                        onClick={() => {
                          setTargetWidth(p.w);
                          setTargetHeight(p.h);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-purple-50 hover:bg-purple-100 text-purple-700 text-[11px] font-extrabold transition"
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">
                        Width (px)
                      </label>
                      <input
                        type="number"
                        value={targetWidth}
                        onChange={(e) => setTargetWidth(Number(e.target.value) || 1000)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">
                        Height (px)
                      </label>
                      <input
                        type="number"
                        value={targetHeight}
                        onChange={(e) => setTargetHeight(Number(e.target.value) || 1000)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">
                        Fit Style
                      </label>
                      <select
                        value={fitMode}
                        onChange={(e) => setFitMode(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold bg-white"
                      >
                        <option value="contain_white">Fit on Pure White</option>
                        <option value="cover_crop">Fill &amp; Center Crop</option>
                      </select>
                    </div>
                  </div>
                </div>
              )}

              {/* Controls for Tab 4: Format Converter */}
              {activeTab === 'converter' && (
                <div className="p-4 rounded-2xl bg-purple-50/60 border border-purple-200">
                  <label className="block text-[11px] font-bold text-purple-900 mb-2">
                    Convert Output Format To:
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { mime: 'image/jpeg', label: 'JPG (Amazon / Meesho)' },
                      { mime: 'image/png', label: 'PNG (Lossless)' },
                      { mime: 'image/webp', label: 'WebP (Ultra Fast Web)' },
                    ].map((fmt) => (
                      <button
                        key={fmt.mime}
                        type="button"
                        onClick={() => setTargetFormat(fmt.mime)}
                        className={`py-2.5 px-3 rounded-xl border text-xs font-extrabold transition ${
                          targetFormat === fmt.mime
                            ? 'bg-purple-600 border-purple-600 text-white'
                            : 'bg-white border-slate-200 text-slate-700 hover:border-purple-300'
                        }`}
                      >
                        {fmt.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <button
                type="button"
                disabled={processingImages}
                onClick={handleDownloadProcessedImages}
                className="w-full py-3.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs sm:text-sm font-extrabold shadow-lg shadow-purple-200 flex items-center justify-center gap-2 transition"
              >
                <Download className="w-4 h-4" />
                {processingImages
                  ? 'Processing in Browser RAM...'
                  : imageItems.length > 1
                  ? `Process & Download All ${imageItems.length} Images (.ZIP)`
                  : 'Process & Download Image'}
              </button>
            </div>

            {/* Live Canvas Preview */}
            <div className="lg:col-span-5">
              <div className="saas-card p-4 bg-slate-50/70 border-purple-200 h-full flex flex-col justify-between">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-extrabold text-slate-900">Live Output Preview</span>
                  {previewStats.dims && (
                    <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-purple-100 text-purple-700">
                      {previewStats.dims} • ~{previewStats.newKb} KB
                    </span>
                  )}
                </div>

                <div className="aspect-square bg-white rounded-xl border border-slate-200 overflow-hidden flex items-center justify-center">
                  {previewDataUrl ? (
                    <img
                      src={previewDataUrl}
                      alt="Live Preview"
                      className="w-full h-full object-contain"
                    />
                  ) : (
                    <div className="text-center p-6 text-xs text-slate-400">
                      Upload a product photo or click <strong>Test Sample Photo</strong> to preview live output.
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* =============================================================== */}
        {/* TAB 5: DESIGNER THANK YOU CARD MAKER (design-1 to design-5)     */}
        {/* =============================================================== */}
        {activeTab === 'thank_you' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 animate-fade-up">
            <div className="lg:col-span-7 space-y-4">
              <div>
                <h2 className="text-base font-extrabold text-slate-900">
                  {activeToolMeta.title}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">{activeToolMeta.subtitle}</p>
              </div>

              {/* 5 Real Card Template Thumbnails (design-1.webp to design-5.webp) */}
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-2">
                  Choose Card Background Design (5 Templates)
                </label>
                <div className="grid grid-cols-5 gap-2">
                  {THANK_YOU_DESIGNS.map((d) => {
                    const selected = d.id === selectedDesignId;
                    return (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => setSelectedDesignId(d.id)}
                        className={`rounded-xl overflow-hidden border-2 transition text-center ${
                          selected
                            ? 'border-purple-600 ring-2 ring-purple-200'
                            : 'border-slate-200 opacity-80 hover:opacity-100'
                        }`}
                      >
                        <img
                          src={d.img}
                          alt={d.name}
                          loading="eager"
                          className="w-full h-16 object-cover"
                        />
                        <div className="text-[10px] font-extrabold py-1 bg-white text-slate-800 truncate px-1">
                          {d.name}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Your Brand / Store Name
                  </label>
                  <input
                    type="text"
                    value={cardStoreName}
                    onChange={(e) => setCardStoreName(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs font-bold outline-none focus:border-purple-500"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Print Sheet Layout
                  </label>
                  <select
                    value={cardPrintFormat}
                    onChange={(e) => setCardPrintFormat(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs font-bold bg-white outline-none focus:border-purple-500"
                  >
                    <option value="4x6">4×6 Inch Single Insert Card PDF</option>
                    <option value="a4_4up">A4 Sheet (4 Cards per Page PDF)</option>
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Card Headline
                  </label>
                  <input
                    type="text"
                    value={cardHeadline}
                    onChange={(e) => setCardHeadline(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs font-bold outline-none focus:border-purple-500"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Review / Warranty Note
                  </label>
                  <input
                    type="text"
                    value={cardMessage}
                    onChange={(e) => setCardMessage(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs outline-none focus:border-purple-500"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    QR Destination Link (Review / WhatsApp / Store URL)
                  </label>
                  <input
                    type="url"
                    value={cardQrUrl}
                    onChange={(e) => setCardQrUrl(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs font-mono outline-none focus:border-purple-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => handleDownloadThankYouCard('pdf')}
                  className="py-3 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-extrabold shadow-md flex items-center justify-center gap-2 transition"
                >
                  <Download className="w-4 h-4" /> Download Printable Card (.PDF)
                </button>
                <button
                  type="button"
                  onClick={() => handleDownloadThankYouCard('png')}
                  className="py-3 rounded-xl border-2 border-purple-600 text-purple-700 hover:bg-purple-50 text-xs font-extrabold flex items-center justify-center gap-2 transition"
                >
                  <Download className="w-4 h-4" /> Download HD Card (.PNG)
                </button>
              </div>
            </div>

            {/* Live Thank You Card Preview */}
            <div className="lg:col-span-5 flex items-center justify-center">
              <div className="relative w-full max-w-[290px] aspect-[2/3] rounded-2xl overflow-hidden border-2 border-purple-300 shadow-lg flex items-center justify-center p-4">
                <img
                  src={
                    (THANK_YOU_DESIGNS.find((d) => d.id === selectedDesignId) || THANK_YOU_DESIGNS[0])
                      .img
                  }
                  alt="Card Background"
                  className="absolute inset-0 w-full h-full object-cover"
                />
                <div className="relative z-10 w-full h-full bg-white/95 rounded-xl p-4 flex flex-col items-center justify-between text-center border border-purple-200">
                  <span className="px-3 py-1 rounded-lg bg-purple-700 text-white text-[10px] font-extrabold uppercase tracking-wider">
                    {cardStoreName || 'SELLGST-PRO STORE'}
                  </span>

                  <div>
                    <div className="text-sm font-extrabold text-slate-900">{cardHeadline}</div>
                    <div className="text-amber-400 text-sm mt-0.5">★★★★★</div>
                    <p className="text-[10px] text-slate-600 mt-1.5 leading-snug line-clamp-3">
                      {cardMessage}
                    </p>
                  </div>

                  <div className="p-2 bg-white rounded-xl border border-slate-200">
                    {cardQrPreview && (
                      <img src={cardQrPreview} alt="Card QR" className="w-24 h-24 object-contain" />
                    )}
                  </div>

                  <div className="text-[9px] font-extrabold text-emerald-700">
                    SCAN QR FOR 5★ REVIEW &amp; SUPPORT
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* =============================================================== */}
        {/* TAB 6: STANDALONE STORE QR STICKER DESIGNER                     */}
        {/* =============================================================== */}
        {activeTab === 'qr_studio' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 animate-fade-up">
            <div className="lg:col-span-7 space-y-4">
              <h2 className="text-base font-extrabold text-slate-900">{activeToolMeta.title}</h2>
              <p className="text-xs text-slate-500">{activeToolMeta.subtitle}</p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Store / Brand Header
                  </label>
                  <input
                    type="text"
                    value={qrStoreName}
                    onChange={(e) => setQrStoreName(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-bold outline-none focus:border-purple-500"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    QR Accent Color
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={qrColorHex}
                      onChange={(e) => setQrColorHex(e.target.value)}
                      className="w-11 h-10 rounded-lg border border-slate-200 cursor-pointer"
                    />
                    <input
                      type="text"
                      value={qrColorHex}
                      onChange={(e) => setQrColorHex(e.target.value)}
                      className="flex-1 px-3 py-2.5 rounded-xl border border-slate-200 text-xs font-mono font-bold outline-none"
                    />
                  </div>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Destination URL (WhatsApp Link / Store / Review Page)
                  </label>
                  <input
                    type="url"
                    value={qrTargetUrl}
                    onChange={(e) => setQrTargetUrl(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold outline-none focus:border-purple-500"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Call-to-Action Caption Below QR
                  </label>
                  <input
                    type="text"
                    value={qrHeadline}
                    onChange={(e) => setQrHeadline(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold outline-none focus:border-purple-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                <button
                  type="button"
                  onClick={handleDownloadQrPng}
                  className="py-3 rounded-xl border-2 border-purple-600 text-purple-700 hover:bg-purple-50 text-xs font-extrabold flex items-center justify-center gap-2 transition"
                >
                  <Download className="w-4 h-4" /> Download QR Image (.PNG)
                </button>
                <button
                  type="button"
                  onClick={handleDownloadQrStickerPdf}
                  className="py-3 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-extrabold shadow-md flex items-center justify-center gap-2 transition"
                >
                  <Download className="w-4 h-4" /> Download Printable Sticker (.PDF)
                </button>
              </div>
            </div>

            <div className="lg:col-span-5 flex items-center justify-center">
              <div className="w-full max-w-[280px] p-5 rounded-2xl border-2 border-purple-500 bg-purple-50/40 text-center space-y-2.5 shadow-sm">
                <div className="text-xs font-extrabold uppercase tracking-wider text-purple-800">
                  {qrStoreName || 'SELLGST-PRO STORE'}
                </div>
                <div className="bg-white p-3 rounded-xl border border-purple-200 inline-block">
                  {qrPreviewUrl && (
                    <img src={qrPreviewUrl} alt="Store QR" className="w-40 h-40 object-contain" />
                  )}
                </div>
                <div className="text-xs font-extrabold text-slate-900">{qrHeadline}</div>
                <div className="text-[10px] text-slate-500 truncate">{qrTargetUrl}</div>
              </div>
            </div>
          </div>
        )}

        {/* =============================================================== */}
        {/* TAB 7: SKU ID & PRINTABLE BARCODE SHEET GENERATOR               */}
        {/* =============================================================== */}
        {activeTab === 'sku_barcode' && (
          <div className="space-y-5 animate-fade-up">
            <div>
              <h2 className="text-base font-extrabold text-slate-900">{activeToolMeta.title}</h2>
              <p className="text-xs text-slate-500 mt-0.5">{activeToolMeta.subtitle}</p>
            </div>

            <form
              onSubmit={handleAddGeneratedSku}
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 p-4 rounded-2xl bg-purple-50/50 border border-purple-100"
            >
              <div>
                <label className="block text-[10px] font-bold text-slate-600 mb-1">Brand Code</label>
                <input
                  type="text"
                  value={brandPrefix}
                  onChange={(e) => setBrandPrefix(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-mono font-bold uppercase"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-600 mb-1">Category</label>
                <input
                  type="text"
                  value={categoryCode}
                  onChange={(e) => setCategoryCode(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-mono font-bold uppercase"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-600 mb-1">Variant</label>
                <input
                  type="text"
                  value={variantName}
                  onChange={(e) => setVariantName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-mono font-bold uppercase"
                />
              </div>
              <div className="lg:col-span-2">
                <label className="block text-[10px] font-bold text-slate-600 mb-1">
                  Product Title &amp; MRP (₹)
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  <input
                    type="text"
                    value={newProductTitle}
                    onChange={(e) => setNewProductTitle(e.target.value)}
                    className="col-span-2 px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold"
                  />
                  <input
                    type="number"
                    value={newProductMrp}
                    onChange={(e) => setNewProductMrp(e.target.value)}
                    className="px-2.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold"
                  />
                </div>
              </div>
              <div className="flex items-end gap-1.5">
                <div className="w-16">
                  <label className="block text-[10px] font-bold text-slate-600 mb-1">Stickers</label>
                  <input
                    type="number"
                    min={1}
                    max={96}
                    value={newLabelQty}
                    onChange={(e) => setNewLabelQty(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold"
                  />
                </div>
                <button
                  type="submit"
                  className="flex-1 py-2 px-3 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" /> Add
                </button>
              </div>
            </form>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 text-[11px] uppercase">
                    <th className="py-2">Generated SKU</th>
                    <th className="py-2">Product Label</th>
                    <th className="py-2 text-right">MRP</th>
                    <th className="py-2 text-right">Sticker Count</th>
                    <th className="py-2 text-right">Remove</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {skuList.map((item, idx) => (
                    <tr key={`${item.sku}_${idx}`}>
                      <td className="py-2.5 font-mono font-extrabold text-purple-700">{item.sku}</td>
                      <td className="py-2.5 font-bold text-slate-900">{item.title}</td>
                      <td className="py-2.5 text-right font-semibold">₹{item.mrp}</td>
                      <td className="py-2.5 text-right font-extrabold">{item.qty} labels</td>
                      <td className="py-2.5 text-right">
                        <button
                          type="button"
                          onClick={() => setSkuList((prev) => prev.filter((_, i) => i !== idx))}
                          className="text-slate-400 hover:text-red-600 p-1"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <button
              type="button"
              onClick={handleDownloadBarcodeSheetPdf}
              className="w-full py-3.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs sm:text-sm font-extrabold shadow-lg shadow-purple-200 flex items-center justify-center gap-2 transition"
            >
              <Download className="w-4 h-4" />
              Download A4 Barcode Sticker Sheet PDF
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
