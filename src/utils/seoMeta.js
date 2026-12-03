import { useEffect } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';

export const CANONICAL_BASE_URL = 'https://sellgst-pro.pages.dev';

const ROUTE_SEO_MAP = {
  '/': {
    title: 'SellGst-Pro — Marketplace Reconciliation & GSTR-1 Tools',
    description:
      'Reconcile Amazon, Flipkart, Meesho & Blinkit payouts, generate GSTR-1 & GSTR-3B JSON, and use 32+ free browser-RAM seller tools.',
    keyword: 'Indian eCommerce payment reconciliation and GSTR-1 JSON tool',
    canonical: `${CANONICAL_BASE_URL}/`,
  },
  '/sample-report': {
    title: 'Live Seller Reconciliation Sample Report | SellGst-Pro',
    description:
      'Inspect interactive 8-marketplace reconciliation KPIs, SKU net profit margins, return drain audits, and download colored Excel reports.',
    keyword: 'marketplace settlement reconciliation sample report',
    canonical: `${CANONICAL_BASE_URL}/sample-report`,
  },
  '/pricing': {
    title: 'Seller Pricing Plans — Launch Free & UPI Packs | SellGst-Pro',
    description:
      'Compare 5 transparent plans from Free Launch Offer to ₹8,000 Annual. Zero auto-debit, UPI UTR activation, and 32+ free RAM tools.',
    keyword: 'SellGst-Pro seller pricing and GSTR-1 filing plans',
    canonical: `${CANONICAL_BASE_URL}/pricing`,
  },
  '/dashboard': {
    title: 'Seller Reconciliation Dashboard & Profit Audit | SellGst-Pro',
    description:
      'Upload Meesho, Amazon, Flipkart & Blinkit settlement CSV or XLSX files in browser RAM to view net profit and SKU margins.',
    keyword: 'eCommerce seller profit dashboard and CSV reconciliation',
    canonical: `${CANONICAL_BASE_URL}/dashboard`,
  },
  '/login': {
    title: 'Seller Login — Secure OTP & Workspace Access | SellGst-Pro',
    description:
      'Sign in to your SellGst-Pro seller account protected by unique salted hashing, rate limiting, and 6-digit Gmail OTP verification.',
    keyword: 'SellGst-Pro seller login',
    canonical: `${CANONICAL_BASE_URL}/login`,
  },
  '/signup': {
    title: 'Create Free Seller Account (OTP Verified) | SellGst-Pro',
    description:
      'Register your Indian seller workspace on SellGst-Pro with 6-digit Gmail OTP verification and instant browser-RAM tools.',
    keyword: 'SellGst-Pro seller signup',
    canonical: `${CANONICAL_BASE_URL}/signup`,
  },
  '/tools/gstr1-filing': {
    title: 'Free GSTR-1 & GSTR-3B JSON Generator for Sellers | SellGst-Pro',
    description:
      'Convert Meesho, Amazon MTR, Flipkart & Blinkit reports into GSTN portal GSTR-1 & GSTR-3B JSON with negative B2CS protection.',
    keyword: 'free GSTR-1 and GSTR-3B JSON generator for eCommerce sellers',
    canonical: `${CANONICAL_BASE_URL}/tools/gstr1-filing`,
  },
  '/tools/thermal-qr-studio': {
    title: '4x6 Thermal Label Cropper & Review QR Studio | SellGst-Pro',
    description:
      'Crop Meesho, Flipkart & Amazon shipping labels to 4x6 thermal 300 DPI PDFs with custom Thank You & Review QR stickers in RAM.',
    keyword: '4x6 thermal shipping label cropper with QR code',
    canonical: `${CANONICAL_BASE_URL}/tools/thermal-qr-studio`,
  },
  '/tools/bulk-label-sorter': {
    title: 'Bulk Shipping Label Sorter (4/6/9 per A4) | SellGst-Pro',
    description:
      'Auto-sort Meesho, Flipkart & Amazon PDF labels by courier partner (Valmo, Delhivery, Shadowfax) and SKU into 4x6 or A4 sheets.',
    keyword: 'bulk shipping label sorter by courier and SKU',
    canonical: `${CANONICAL_BASE_URL}/tools/bulk-label-sorter`,
  },
  '/tools/meesho-cropper': {
    title: 'Free Meesho Shipping Label Sorter & Cropper | SellGst-Pro',
    description:
      'Auto-crop Meesho thermal shipping labels, sort by courier and SKU, and add custom thank-you notes 100% locally in browser RAM.',
    keyword: 'Meesho shipping label cropper and sorter free',
    canonical: `${CANONICAL_BASE_URL}/tools/meesho-cropper`,
  },
  '/tools/flipkart-amazon-cropper': {
    title: 'Flipkart, Amazon & Blinkit Label Cropper Free | SellGst-Pro',
    description:
      'Crop Flipkart, Amazon EasyShip and Blinkit shipping labels cleanly to 4x6 thermal or A4 pages in browser RAM with zero uploads.',
    keyword: 'Flipkart Amazon Blinkit shipping label cropper',
    canonical: `${CANONICAL_BASE_URL}/tools/flipkart-amazon-cropper`,
  },
  '/tools/amazon-fba-label': {
    title: 'Free Amazon FBA FNSKU Barcode Label Generator | SellGst-Pro',
    description:
      'Generate scannable Code-128 Amazon FBA FNSKU barcode sheets with 12 A4 & thermal templates right inside your browser RAM.',
    keyword: 'Amazon FBA FNSKU barcode label generator free',
    canonical: `${CANONICAL_BASE_URL}/tools/amazon-fba-label`,
  },
  '/tools/meesho-qr-sticker': {
    title: 'Meesho Store QR Sticker Label Stamper Free | SellGst-Pro',
    description:
      'Auto-stamp your Meesho shop QR sticker on every shipping label and remove extra continuation invoice pages in one click.',
    keyword: 'Meesho store QR sticker label generator',
    canonical: `${CANONICAL_BASE_URL}/tools/meesho-qr-sticker`,
  },
  '/tools/pdf-toolkit': {
    title: '15-in-1 Free Seller PDF Toolkit (Merge, Split, Crop) | SellGst-Pro',
    description:
      'Merge, split, extract, rotate, watermark, compress, redact and convert PDFs to JPG/PNG in browser RAM with zero server upload.',
    keyword: 'free browser PDF merge split crop compress toolkit',
    canonical: `${CANONICAL_BASE_URL}/tools/pdf-toolkit`,
  },
  '/tools/finance-gst-suite': {
    title: 'Profit Margin, GST, TCS & Invoice Generator | SellGst-Pro',
    description:
      'Calculate marketplace profit margin, Section 52 TCS, GSTIN state details, HSN tax rates, and generate GST tax invoice PDFs free.',
    keyword: 'eCommerce profit margin GST TCS calculator and invoice maker',
    canonical: `${CANONICAL_BASE_URL}/tools/finance-gst-suite`,
  },
  '/tools/image-sku-studio': {
    title: 'Product Image Watermark, Compressor & SKU Barcode | SellGst-Pro',
    description:
      'Batch watermark, compress, resize and convert catalog images, design Thank You cards, and print A4 SKU Code-128 barcodes free.',
    keyword: 'eCommerce product image resizer watermark and SKU barcode generator',
    canonical: `${CANONICAL_BASE_URL}/tools/image-sku-studio`,
  },
  '/admin': {
    title: 'Master Admin Console | SellGst-Pro',
    description: 'Protected 4-layer administration portal for SellGst-Pro.',
    keyword: 'SellGst-Pro Admin',
    canonical: `${CANONICAL_BASE_URL}/admin`,
    noindex: true,
  },
};

function upsertMetaTag(selector, attrName, attrValue, contentValue) {
  let el = document.head.querySelector(selector);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attrName, attrValue);
    document.head.appendChild(el);
  }
  el.setAttribute('content', contentValue);
}

function upsertLinkCanonical(href) {
  let link = document.head.querySelector('link[rel="canonical"]');
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', href);
}

export function useRouteSeo() {
  const location = useLocation();
  const [searchParams] = useSearchParams();

  useEffect(() => {
    const pathname = location.pathname || '/';
    let meta = ROUTE_SEO_MAP[pathname];

    if (!meta && pathname.startsWith('/marketplace/')) {
      const mpRaw = pathname.replace('/marketplace/', '').trim();
      const mpName = mpRaw ? mpRaw.charAt(0).toUpperCase() + mpRaw.slice(1) : 'Marketplace';
      meta = {
        title: `${mpName} Seller Payment Reconciliation & GSTR-1 | SellGst-Pro`,
        description: `Reconcile ${mpName} payouts, catch reverse shipping overcharges, compute SKU profit, and export GSTR-1 & GSTR-3B JSON in browser RAM.`,
        keyword: `${mpName} payment reconciliation and GSTR-1 tool India`,
        canonical: `${CANONICAL_BASE_URL}/marketplace/${mpRaw}`,
      };
    }

    if (!meta) {
      meta = ROUTE_SEO_MAP['/'];
    }

    // Refine title slightly for deep-linked tool tabs while preserving canonical
    const activeSubTool = searchParams.get('tool') || searchParams.get('tab');
    const title = activeSubTool && pathname.startsWith('/tools/')
      ? meta.title
      : meta.title;

    document.title = title;
    upsertMetaTag('meta[name="description"]', 'name', 'description', meta.description);
    upsertMetaTag('meta[name="keywords"]', 'name', 'keywords', meta.keyword);
    upsertMetaTag('meta[property="og:title"]', 'property', 'og:title', title);
    upsertMetaTag('meta[property="og:description"]', 'property', 'og:description', meta.description);
    upsertMetaTag('meta[property="og:url"]', 'property', 'og:url', meta.canonical);
    upsertMetaTag('meta[name="twitter:title"]', 'name', 'twitter:title', title);
    upsertMetaTag('meta[name="twitter:description"]', 'name', 'twitter:description', meta.description);
    upsertMetaTag(
      'meta[name="robots"]',
      'name',
      'robots',
      meta.noindex ? 'noindex, nofollow' : 'index, follow, max-image-preview:large'
    );
    upsertLinkCanonical(meta.canonical);
  }, [location.pathname, searchParams]);
}
