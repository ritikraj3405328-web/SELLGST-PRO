import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  Layers,
  Lock,
  Zap,
  AlertTriangle,
  Star,
} from 'lucide-react';
import {
  HERO_SLIDES,
  MARKETPLACES_LIST,
  MARKETPLACE_ANALYTICS,
  SELLER_TESTIMONIALS,
  FAQ_ITEMS,
} from '../data/mockAnalytics';
import { DEFAULT_PRICING_PLANS, DEFAULT_SYSTEM_CONFIG, fetchLivePricing } from '../firebase/config';

const HERO_CHARACTER_IMAGES = [
  './images/anika-thinking.webp',
  './images/anika-happy.webp',
  './images/anika-laptop.webp',
];

const PASTEL_CARD_THEMES = {
  amazon: {
    cardBg: 'bg-amber-50/80 hover:bg-amber-50',
    border: 'border-amber-200/80 hover:border-amber-300',
    pillBg: 'bg-amber-100 text-amber-800',
  },
  flipkart: {
    cardBg: 'bg-sky-50/80 hover:bg-sky-50',
    border: 'border-sky-200/80 hover:border-sky-300',
    pillBg: 'bg-sky-100 text-sky-800',
  },
  meesho: {
    cardBg: 'bg-pink-50/80 hover:bg-pink-50',
    border: 'border-pink-200/80 hover:border-pink-300',
    pillBg: 'bg-pink-100 text-pink-800',
  },
  myntra: {
    cardBg: 'bg-rose-50/80 hover:bg-rose-50',
    border: 'border-rose-200/80 hover:border-rose-300',
    pillBg: 'bg-rose-100 text-rose-800',
  },
  nykaa: {
    cardBg: 'bg-fuchsia-50/80 hover:bg-fuchsia-50',
    border: 'border-fuchsia-200/80 hover:border-fuchsia-300',
    pillBg: 'bg-fuchsia-100 text-fuchsia-800',
  },
  snapdeal: {
    cardBg: 'bg-red-50/80 hover:bg-red-50',
    border: 'border-red-200/80 hover:border-red-300',
    pillBg: 'bg-red-100 text-red-800',
  },
  firstcry: {
    cardBg: 'bg-orange-50/80 hover:bg-orange-50',
    border: 'border-orange-200/80 hover:border-orange-300',
    pillBg: 'bg-orange-100 text-orange-800',
  },
  blinkit: {
    cardBg: 'bg-yellow-50/80 hover:bg-yellow-50',
    border: 'border-yellow-200/80 hover:border-yellow-300',
    pillBg: 'bg-yellow-100 text-yellow-800',
  },
};

const TOOL_CATEGORY_GROUPS = [
  {
    title: 'Ecommerce Tools',
    subtitle: 'FBA, Meesho, Flipkart & Blinkit studios',
    headerImg: './images/cat-ecommerce.webp',
    viewAllPath: '/tools/thermal-qr-studio',
    totalCountLabel: 'View all 7 →',
    tools: [
      { name: 'Amazon FBA Label Generator', path: '/tools/amazon-fba-label', img: './images/amazon-fba-label.webp' },
      { name: 'Amazon & Blinkit Label Cropper', path: '/tools/flipkart-amazon-cropper', img: './images/amazon-label-cropper.webp' },
      { name: 'Flipkart Label Sorter', path: '/tools/flipkart-amazon-cropper', img: './images/flipkart-label-sorter.webp' },
      { name: 'Meesho Label Sorter & Crop', path: '/tools/meesho-cropper', img: './images/meesho-label-sorter.webp' },
      { name: 'Meesho Multi-Label Generator', path: '/tools/thermal-qr-studio', img: './images/meesho-multi-label.webp' },
      { name: 'Meesho Store QR Sticker', path: '/tools/meesho-qr-sticker', img: './images/meesho-qr-sticker.webp' },
      { name: 'MultiLabel Maker (4/6/9 per A4)', path: '/tools/bulk-label-sorter', img: './images/multi-label-maker.webp' },
    ],
  },
  {
    title: 'GSTR-1, GSTR-3B & Finance',
    subtitle: 'Calculate profit, ITC, GST & JSON',
    headerImg: './images/cat-finance.webp',
    viewAllPath: '/tools/gstr1-filing',
    totalCountLabel: 'Open GSTR-1 & 3B →',
    tools: [
      { name: '4-Step GSTR-1 & 3B Filing Studio', path: '/tools/gstr1-filing', img: './images/excel.webp' },
      { name: 'Profit Margin Calculator', path: '/tools/finance-gst-suite?tab=margin', img: './images/estimate-profit-margin.webp' },
      { name: 'GST & Sec 52 TCS Calculator', path: '/tools/finance-gst-suite?tab=gst_tcs', img: './images/gst-calculator.webp' },
      { name: 'GST Tax Invoice Generator', path: '/tools/finance-gst-suite?tab=invoice_pdf', img: './images/invoice-generator.webp' },
    ],
  },
  {
    title: 'Product Images & Branding',
    subtitle: 'Watermarks, thank-you cards & QR',
    headerImg: './images/add-my-logo.webp',
    viewAllPath: '/tools/image-sku-studio',
    totalCountLabel: 'View all 7 →',
    tools: [
      { name: 'Add Logo / Watermark to Images', path: '/tools/image-sku-studio?tab=watermark', img: './images/add-my-logo.webp' },
      { name: 'Image Compressor', path: '/tools/image-sku-studio?tab=compressor', img: './images/image-compressor.webp' },
      { name: 'Image Resizer', path: '/tools/image-sku-studio?tab=resizer', img: './images/image-resizer.webp' },
      { name: 'Image Converter (JPG / PNG / WebP)', path: '/tools/image-sku-studio?tab=converter', img: './images/image-converter.webp' },
      { name: 'Thank You Card Maker', path: '/tools/image-sku-studio?tab=thank_you', img: './images/thank-you-card.webp' },
      { name: 'QR Code Generator', path: '/tools/image-sku-studio?tab=qr_studio', img: './images/meesho-qr-sticker.webp' },
      { name: 'SKU ID & Scannable Barcode Sheet', path: '/tools/image-sku-studio?tab=sku_barcode', img: './images/dashboard.webp' },
    ],
  },
  {
    title: 'PDF & Document Tools',
    subtitle: '15 browser-RAM PDF utilities',
    headerImg: './images/cat-pdf.webp',
    viewAllPath: '/tools/pdf-toolkit',
    totalCountLabel: 'View all 15 →',
    tools: [
      { name: 'Merge & Split PDF', path: '/tools/pdf-toolkit?tool=merge', img: './images/pdf-merge.webp' },
      { name: 'Extract & Delete PDF Pages', path: '/tools/pdf-toolkit?tool=extract', img: './images/pdf-extract.webp' },
      { name: 'Rotate, Crop & Watermark PDF', path: '/tools/pdf-toolkit?tool=crop', img: './images/pdf-crop.webp' },
      { name: 'Compress, Edit & Redact PDF', path: '/tools/pdf-toolkit?tool=compress', img: './images/pdf-compress.webp' },
      { name: 'Compare PDF & Page Numbers', path: '/tools/pdf-toolkit?tool=compare', img: './images/pdf-compare.webp' },
      { name: 'Image (JPG/PNG/WebP) to PDF', path: '/tools/pdf-toolkit?tool=images_to_pdf', img: './images/image-to-pdf.webp' },
      { name: 'PDF to JPG & PDF to PNG', path: '/tools/pdf-toolkit?tool=pdf_to_jpg', img: './images/pdf-to-jpg.webp' },
    ],
  },
];

const PROFIT_VELOCITY_BARS = [
  { month: 'Apr', heightPct: 44, profit: '₹1.12L' },
  { month: 'May', heightPct: 56, profit: '₹1.38L' },
  { month: 'Jun', heightPct: 50, profit: '₹1.24L' },
  { month: 'Jul', heightPct: 68, profit: '₹1.64L' },
  { month: 'Aug', heightPct: 62, profit: '₹1.51L' },
  { month: 'Sep', heightPct: 78, profit: '₹1.89L' },
  { month: 'Oct', heightPct: 86, profit: '₹2.14L' },
  { month: 'Nov', heightPct: 100, profit: '₹2.48L' },
];

export default function HomePage({ onOpenAuth, systemConfig }) {
  const navigate = useNavigate();
  const [slideIdx, setSlideIdx] = useState(0);
  const [selectedMpKey, setSelectedMpKey] = useState('all');
  const [openFaqIdx, setOpenFaqIdx] = useState(0);
  const [pricingPlans, setPricingPlans] = useState(DEFAULT_PRICING_PLANS);
  const isFreeLaunch = (systemConfig?.isFreeLaunchMode ?? DEFAULT_SYSTEM_CONFIG.isFreeLaunchMode) !== false;

  // Reset auto-advance timer whenever user manually switches slide
  useEffect(() => {
    const timer = setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 5500);
    return () => clearInterval(timer);
  }, [slideIdx]);

  useEffect(() => {
    fetchLivePricing().then((plans) => {
      if (Array.isArray(plans) && plans.length > 0) setPricingPlans(plans);
    });
  }, []);

  const currentSlide = HERO_SLIDES[slideIdx];
  const currentHeroImg = HERO_CHARACTER_IMAGES[slideIdx % HERO_CHARACTER_IMAGES.length];
  const previewData = MARKETPLACE_ANALYTICS[selectedMpKey] || MARKETPLACE_ANALYTICS.all;

  const formatINR = (num) =>
    `₹${Number(num || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;

  return (
    <div className="bg-white w-full">
      {/* 1. CENTERED HERO CAROUSEL */}
      <section className="hero-purple-glow border-b border-purple-100/80 overflow-hidden">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-12 sm:pt-14 sm:pb-14 text-center">
          <div key={currentSlide.id} className="space-y-4 animate-fade-up">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-purple-100/90 border border-purple-200 text-purple-700 text-[11px] font-extrabold uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              <span>{currentSlide.eyebrow}</span>
            </div>

            <h1 className="font-display text-3xl sm:text-5xl lg:text-[54px] font-extrabold text-slate-900 leading-[1.12] tracking-tight">
              {currentSlide.titlePrefix}{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-purple-600 to-purple-800">
                {currentSlide.titleHighlight}
              </span>
            </h1>

            <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-2xl mx-auto">
              {currentSlide.subtitle}
            </p>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => navigate(currentSlide.primaryRoute)}
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-sm font-extrabold shadow-lg shadow-purple-200 transition"
              >
                {currentSlide.primaryCta}
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() =>
                  navigate(
                    isFreeLaunch && currentSlide.secondaryRoute === '/pricing'
                      ? '/sample-report'
                      : currentSlide.secondaryRoute
                  )
                }
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-white hover:bg-purple-50 text-slate-800 border border-slate-200 hover:border-purple-300 text-sm font-extrabold shadow-sm transition"
              >
                {isFreeLaunch && currentSlide.secondaryRoute === '/pricing'
                  ? 'Open Sample Report'
                  : currentSlide.secondaryCta}
              </button>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-[270px] sm:max-w-[330px] mt-6 mb-2 animate-float-slow">
            <div className="absolute inset-6 rounded-full bg-purple-400/25 blur-2xl pointer-events-none" />
            <img
              src={currentHeroImg}
              alt="SellGst-Pro Seller Assistant Anika helping Indian eCommerce sellers"
              loading="eager"
              fetchpriority="high"
              decoding="async"
              className="relative z-10 w-full h-auto mx-auto drop-shadow-[0_18px_28px_rgba(109,40,217,0.22)] transition-all duration-300"
            />
          </div>

          <div className="flex items-center justify-center gap-3 mt-2">
            <button
              type="button"
              onClick={() =>
                setSlideIdx((prev) => (prev - 1 + HERO_SLIDES.length) % HERO_SLIDES.length)
              }
              aria-label="Previous slide"
              className="p-1.5 rounded-lg bg-white/90 border border-slate-200 hover:border-purple-300 text-slate-600 hover:text-purple-700 transition"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-1.5">
              {HERO_SLIDES.map((s, idx) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setSlideIdx(idx)}
                  aria-label={`Slide ${idx + 1}`}
                  className={`h-2 rounded-full transition-all ${
                    idx === slideIdx ? 'w-7 bg-purple-600' : 'w-2 bg-purple-200 hover:bg-purple-300'
                  }`}
                />
              ))}
            </div>

            <button
              type="button"
              onClick={() => setSlideIdx((prev) => (prev + 1) % HERO_SLIDES.length)}
              aria-label="Next slide"
              className="p-1.5 rounded-lg bg-white/90 border border-slate-200 hover:border-purple-300 text-slate-600 hover:text-purple-700 transition"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>

      {/* 2. GEOMETRIC PURPLE STATS BAND + 8 MARKETPLACE CARDS */}
      <section className="purple-band-gradient text-white py-10 relative overflow-hidden">
        <svg
          className="absolute inset-0 w-full h-full opacity-10 pointer-events-none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <pattern id="diamondGrid" width="60" height="60" patternUnits="userSpaceOnUse">
              <path
                d="M30 0 L60 30 L30 60 L0 30 Z"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="1.2"
              />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#diamondGrid)" />
        </svg>

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-3 sm:grid-cols-5 gap-4 sm:gap-5 text-center">
            <div>
              <div className="font-display text-xl sm:text-3xl font-extrabold">1,000+</div>
              <div className="text-[11px] sm:text-xs text-purple-200 font-medium mt-0.5">
                Active Sellers
              </div>
            </div>
            <div>
              <div className="font-display text-xl sm:text-3xl font-extrabold">₹150 Cr+</div>
              <div className="text-[11px] sm:text-xs text-purple-200 font-medium mt-0.5">
                Payouts Reconciled
              </div>
            </div>
            <div>
              <div className="font-display text-xl sm:text-3xl font-extrabold">GSTR-1 &amp; 3B</div>
              <div className="text-[11px] sm:text-xs text-purple-200 font-medium mt-0.5">
                Dual Return Engine
              </div>
            </div>
            <div className="col-span-3 sm:col-span-2 grid grid-cols-2 gap-4">
              <div>
                <div className="font-display text-xl sm:text-3xl font-extrabold">8+</div>
                <div className="text-[11px] sm:text-xs text-purple-200 font-medium mt-0.5">
                  Marketplaces
                </div>
              </div>
              <div>
                <div className="font-display text-xl sm:text-3xl font-extrabold">32+</div>
                <div className="text-[11px] sm:text-xs text-purple-200 font-medium mt-0.5">
                  Free RAM Tools
                </div>
              </div>
            </div>
          </div>

          <div className="text-center text-[10px] font-bold uppercase tracking-widest text-purple-200 mt-7 mb-3">
            Reconcile All Major Indian Marketplaces
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5">
            {MARKETPLACES_LIST.map((mp) => (
              <Link
                key={mp.id}
                to={`/marketplace/${mp.id}`}
                className="bg-white hover:bg-purple-50 text-slate-900 rounded-xl px-3 py-2.5 shadow-sm flex items-center justify-center gap-2 transition transform hover:-translate-y-0.5"
              >
                <span
                  className="w-5 h-5 rounded-md text-white text-[10px] font-extrabold flex items-center justify-center shrink-0"
                  style={{ backgroundColor: mp.badgeHex }}
                >
                  {mp.name.slice(0, 1)}
                </span>
                <span className="text-xs font-extrabold tracking-tight">{mp.name}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 3. INTERACTIVE MULTI-MARKETPLACE DASHBOARD PREVIEW */}
      <section className="py-14 sm:py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-7">
          <span className="text-xs font-extrabold uppercase tracking-wider text-purple-600">
            LIVE INTERACTIVE PREVIEW
          </span>
          <h2 className="font-display text-2xl sm:text-4xl font-extrabold text-slate-900 mt-1">
            All your marketplaces, <span className="text-purple-600">one clean dashboard</span>
          </h2>
          <p className="text-sm text-slate-600 mt-2">
            Switch between marketplaces below to inspect net bank settlement, COGS, return rate, and true SKU profit.
          </p>
        </div>

        <div className="flex items-center justify-start sm:justify-center gap-2 overflow-x-auto no-scrollbar pb-3 mb-5">
          <button
            type="button"
            onClick={() => setSelectedMpKey('all')}
            className={`px-4 py-2 rounded-xl text-xs font-extrabold shrink-0 transition ${
              selectedMpKey === 'all'
                ? 'bg-purple-600 text-white shadow-sm'
                : 'bg-slate-100 text-slate-700 hover:bg-purple-50 hover:text-purple-700'
            }`}
          >
            All Marketplaces
          </button>
          {MARKETPLACES_LIST.map((mp) => (
            <button
              key={mp.id}
              type="button"
              onClick={() => setSelectedMpKey(mp.id)}
              className={`px-4 py-2 rounded-xl text-xs font-extrabold shrink-0 transition ${
                selectedMpKey === mp.id
                  ? 'bg-purple-600 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-700 hover:bg-purple-50 hover:text-purple-700'
              }`}
            >
              {mp.name}
            </button>
          ))}
        </div>

        <div className="saas-card p-5 sm:p-7 border-purple-200">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
            <div className="flex items-center gap-3">
              <img
                src="./images/dashboard.webp"
                alt="SellGst-Pro Multi-Marketplace Profit Dashboard Preview"
                loading="lazy"
                decoding="async"
                className="w-9 h-9 rounded-xl object-contain bg-purple-50 p-1"
              />
              <div>
                <h3 className="font-display text-lg font-extrabold text-slate-900">
                  {previewData.label}
                </h3>
                <p className="text-xs text-slate-500">{previewData.period}</p>
              </div>
            </div>
            <Link
              to="/sample-report"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold transition"
            >
              Open Full Sample Report <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5 my-5">
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
              <div className="text-[11px] font-bold text-slate-500 uppercase">Net Settlement</div>
              <div className="text-lg sm:text-xl font-extrabold text-slate-900 mt-1">
                {formatINR(previewData.kpis.netSettlement)}
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                {previewData.kpis.totalOrders.toLocaleString('en-IN')} orders
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200">
              <div className="text-[11px] font-bold text-emerald-700 uppercase">True Net Profit</div>
              <div className="text-lg sm:text-xl font-extrabold text-emerald-700 mt-1">
                {formatINR(previewData.kpis.netProfit)}
              </div>
              <div className="text-[11px] text-emerald-700 font-semibold mt-0.5">
                {previewData.kpis.netMarginPct}% net margin
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
              <div className="text-[11px] font-bold text-slate-500 uppercase">Product COGS</div>
              <div className="text-lg sm:text-xl font-extrabold text-slate-900 mt-1">
                {formatINR(previewData.kpis.totalCogs)}
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">Purchase &amp; packing</div>
            </div>

            <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200">
              <div className="text-[11px] font-bold text-amber-700 uppercase">Return Rate</div>
              <div className="text-lg sm:text-xl font-extrabold text-amber-700 mt-1">
                {previewData.kpis.returnRate}%
              </div>
              <div className="text-[11px] text-amber-700 mt-0.5">RTO + Customer returns</div>
            </div>

            <div className="col-span-2 sm:col-span-1 p-3.5 rounded-xl bg-purple-50/80 border border-purple-200">
              <div className="text-[11px] font-bold text-purple-700 uppercase">Avg Profit / Order</div>
              <div className="text-lg sm:text-xl font-extrabold text-purple-700 mt-1">
                ₹{previewData.kpis.avgProfitPerOrder}
              </div>
              <div className="text-[11px] text-purple-700 mt-0.5">
                AOV: ₹{previewData.kpis.avgOrderValue}
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 uppercase text-[11px]">
                  <th className="py-2.5 pr-4">SKU &amp; Product</th>
                  <th className="py-2.5 px-3 text-right">Units</th>
                  <th className="py-2.5 px-3 text-right">Settlement</th>
                  <th className="py-2.5 px-3 text-right">Return %</th>
                  <th className="py-2.5 pl-3 text-right">Net Profit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {previewData.skuPerformance.slice(0, 4).map((row) => (
                  <tr key={row.sku} className="hover:bg-purple-50/40">
                    <td className="py-2.5 pr-4">
                      <div className="font-bold text-slate-900">{row.title}</div>
                      <div className="text-[11px] text-slate-500">{row.sku}</div>
                    </td>
                    <td className="py-2.5 px-3 text-right font-semibold">{row.unitsSold}</td>
                    <td className="py-2.5 px-3 text-right font-semibold">
                      {formatINR(row.settlement)}
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <span
                        className={`px-2 py-0.5 rounded-full font-bold ${
                          row.returnPct > 15
                            ? 'bg-red-100 text-red-700'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {row.returnPct}%
                      </span>
                    </td>
                    <td
                      className={`py-2.5 pl-3 text-right font-extrabold ${
                        row.netProfit >= 0 ? 'text-emerald-600' : 'text-red-600'
                      }`}
                    >
                      {row.netProfit >= 0 ? '+' : ''}
                      {formatINR(row.netProfit)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* 4. TRACK EVERY MARKETPLACE */}
      <section className="py-14 bg-slate-50/60 border-y border-slate-200/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900">
              Track <span className="text-purple-600">every marketplace</span>
            </h2>
            <p className="text-sm text-slate-600 mt-2">
              Dedicated reconciliation rules for every Indian portal’s commission, shipping slab, and TCS structure.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {MARKETPLACES_LIST.map((mp) => {
              const pastel = PASTEL_CARD_THEMES[mp.id] || PASTEL_CARD_THEMES.amazon;
              return (
                <Link
                  key={mp.id}
                  to={`/marketplace/${mp.id}`}
                  className={`rounded-2xl p-5 border transition-all duration-200 hover:-translate-y-1 shadow-sm flex flex-col justify-between ${pastel.cardBg} ${pastel.border}`}
                >
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <span
                        className="px-2.5 py-1 rounded-lg text-white text-xs font-extrabold shadow-xs"
                        style={{ backgroundColor: mp.badgeHex }}
                      >
                        {mp.name}
                      </span>
                      <span
                        className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full ${pastel.pillBg}`}
                      >
                        {mp.settlementCycle}
                      </span>
                    </div>
                    <h3 className="text-sm font-extrabold text-slate-900">
                      {mp.name} Payment Reconciliation
                    </h3>
                    <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">{mp.summary}</p>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-900/5 text-xs font-extrabold text-purple-700 inline-flex items-center gap-1">
                    Explore reconciliation <ArrowRight className="w-3.5 h-3.5" />
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* 5. SELLER REVIEWS */}
      <section className="py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-xl mx-auto mb-10">
          <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900">
            Sellers <span className="text-purple-600">love it</span>
          </h2>
          <p className="text-sm text-slate-600 mt-1.5">
            Trusted by growing Indian D2C &amp; marketplace sellers across all 8+ portals.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {SELLER_TESTIMONIALS.map((t) => (
            <div key={t.name} className="saas-card p-6">
              <div className="flex items-center gap-1 text-amber-400 mb-3">
                {[...Array(5)].map((_, i) => (
                  <Star key={i} className="w-4 h-4 fill-current" />
                ))}
              </div>
              <p className="text-sm text-slate-700 leading-relaxed">“{t.quote}”</p>
              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                <div>
                  <div className="font-extrabold text-slate-900">{t.name}</div>
                  <div className="text-slate-500">{t.city}</div>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-purple-50 text-purple-700 font-bold">
                  {t.marketplaces}
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 6. WHAT IS SELLGST-PRO? */}
      <section className="py-14 bg-purple-50/40 border-y border-purple-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-6 space-y-5">
              <div className="flex items-center gap-3">
                <img
                  src="./images/anika.webp"
                  alt="Anika SellGst-Pro GST and Profit Assistant"
                  loading="lazy"
                  decoding="async"
                  className="w-11 h-11 rounded-2xl object-cover border border-purple-200 shadow-xs"
                />
                <h2 className="font-display text-2xl sm:text-4xl font-extrabold text-slate-900">
                  What is <span className="text-purple-600">SellGst-Pro?</span>
                </h2>
              </div>
              <p className="text-sm text-slate-600 leading-relaxed">
                SellGst-Pro is an all-in-one reconciliation, GSTR-1 &amp; GSTR-3B compliance, and thermal shipping utility suite built specifically for Indian marketplace sellers.
              </p>

              <div className="space-y-3.5 pt-1">
                <div className="flex items-start gap-3.5">
                  <img
                    src="./images/overcharges.webp"
                    alt=""
                    loading="lazy"
                    decoding="async"
                    className="w-9 h-9 rounded-xl object-contain bg-white p-1 border border-purple-100 shrink-0 mt-0.5"
                  />
                  <div>
                    <h3 className="text-sm font-extrabold text-slate-900">
                      Catch Marketplace Overcharges &amp; Fee Leaks
                    </h3>
                    <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                      Verify every NEFT bank payout against commissions, reverse shipping slabs, and TCS deductions.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3.5">
                  <img
                    src="./images/profit.webp"
                    alt=""
                    loading="lazy"
                    decoding="async"
                    className="w-9 h-9 rounded-xl object-contain bg-white p-1 border border-purple-100 shrink-0 mt-0.5"
                  />
                  <div>
                    <h3 className="text-sm font-extrabold text-slate-900">
                      True SKU Net Profit &amp; COGS Costing
                    </h3>
                    <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                      Combine COGS, ad spend, and RTO losses to spot unprofitable SKUs before they burn cash.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3.5">
                  <img
                    src="./images/india.webp"
                    alt=""
                    loading="lazy"
                    decoding="async"
                    className="w-9 h-9 rounded-xl object-contain bg-white p-1 border border-purple-100 shrink-0 mt-0.5"
                  />
                  <div>
                    <h3 className="text-sm font-extrabold text-slate-900">
                      Built for Indian GSTR-1 &amp; GSTR-3B + Browser RAM Privacy
                    </h3>
                    <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                      Generate portal-ready GSTR-1 &amp; 3B JSON with Negative B2CS Protection plus 32+ free label &amp; PDF tools.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6 space-y-4">
              <div className="saas-card p-6 border-purple-200 bg-white">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-100">
                  <div className="flex items-center gap-3">
                    <img
                      src="./images/anika-trust.webp"
                      alt="Trusted 8-Marketplace Cashflow Growth Analytics"
                      loading="lazy"
                      decoding="async"
                      className="w-12 h-12 rounded-2xl object-contain bg-purple-50 p-1"
                    />
                    <div>
                      <div className="text-[11px] font-extrabold uppercase tracking-wider text-purple-600">
                        Monthly Net Profit Growth
                      </div>
                      <h3 className="text-base font-extrabold text-slate-900">
                        Combined 8-Marketplace Cashflow
                      </h3>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 text-right">
                    <div>
                      <div className="text-[10px] font-bold text-slate-400 uppercase">Net Margin</div>
                      <div className="text-sm font-extrabold text-emerald-600">37.2%</div>
                    </div>
                    <div>
                      <div className="text-[10px] font-bold text-slate-400 uppercase">Recovered</div>
                      <div className="text-sm font-extrabold text-purple-700">₹2.48L</div>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-8 gap-2 sm:gap-3 items-end h-44 pt-6 px-2 mt-3 bg-purple-50/50 rounded-2xl border border-purple-100/80">
                  {PROFIT_VELOCITY_BARS.map((bar) => (
                    <div
                      key={bar.month}
                      className="flex flex-col items-center justify-end h-full pb-2 group"
                    >
                      <span className="text-[9px] font-extrabold text-purple-700 opacity-0 group-hover:opacity-100 transition mb-1">
                        {bar.profit}
                      </span>
                      <div
                        style={{ height: `${bar.heightPct}%` }}
                        className="w-full max-w-[28px] rounded-t-lg bg-gradient-to-t from-purple-700 via-purple-600 to-purple-400 group-hover:from-purple-800 group-hover:to-purple-500 transition-all shadow-xs"
                      />
                      <span className="text-[10px] font-bold text-slate-600 mt-2">
                        {bar.month}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="mt-4 flex items-center justify-between text-xs text-slate-500">
                  <span>Auto-synced across Amazon, Flipkart, Meesho &amp; Blinkit</span>
                  <Link
                    to="/sample-report"
                    className="font-extrabold text-purple-700 hover:underline inline-flex items-center gap-1"
                  >
                    Inspect Sample <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 7. HOW SELLGST-PRO WORKS */}
      <section className="py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900">
            How <span className="text-purple-600">SellGst-Pro</span> works
          </h2>
          <p className="text-sm text-slate-600 mt-2">
            From raw marketplace ZIP/CSV files to GSTR-1 &amp; GSTR-3B JSON and Executive Profit Excel in 3 simple steps.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-14">
          {[
            {
              step: '01',
              title: 'Upload Settlement or Label Files',
              desc: 'Drop Meesho, Flipkart, Amazon, or Blinkit CSV/XLSX/ZIP reports. Everything processes locally in browser RAM.',
            },
            {
              step: '02',
              title: 'Auto-Audit Fees & 20+ GST Rules',
              desc: 'Spot overcharged shipping slabs, loss-making SKUs, 18% fee ITC, and negative B2CS states automatically.',
            },
            {
              step: '03',
              title: 'Export Portal JSON, Excel & Labels',
              desc: 'Download GSTN-ready GSTR-1 & 3B JSON, colored Executive Excel, or 300 DPI 4x6 thermal labels with QR cards.',
            },
          ].map((item) => (
            <div key={item.step} className="saas-card p-6 border-purple-100">
              <span className="inline-block px-3 py-1 rounded-lg bg-purple-100 text-purple-700 font-display font-extrabold text-sm mb-3">
                {item.step}
              </span>
              <h3 className="text-base font-extrabold text-slate-900">{item.title}</h3>
              <p className="text-xs text-slate-600 leading-relaxed mt-2">{item.desc}</p>
            </div>
          ))}
        </div>

        <div className="text-center max-w-xl mx-auto mb-8">
          <h3 className="font-display text-xl sm:text-2xl font-extrabold text-slate-900">
            Why sellers use <span className="text-purple-600">SellGst-Pro</span>
          </h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              img: './images/fee-audit.webp',
              title: 'Automated Fee & Slab Audit',
              desc: 'Catch overcharged weight slabs and uncredited customer return refunds fast.',
            },
            {
              img: './images/costing.webp',
              title: 'Exact SKU COGS & Margin Costing',
              desc: 'Track net profit per SKU after packaging, ads, and marketplace fees.',
            },
            {
              img: './images/excel.webp',
              title: 'Colored CA & Executive Excel',
              desc: 'Multi-tab workbooks styled for instant GST & profit decisions.',
            },
            {
              img: './images/meesho-multi-label.webp',
              title: '300 DPI Thermal + QR Studio',
              desc: 'Crop labels and attach review/WhatsApp QR strips on every package.',
            },
            {
              icon: Layers,
              title: 'Real-Text Courier + SKU Sorter',
              desc: 'Reads actual PDF text to group labels by Valmo, Shadowfax, Delhivery & SKU.',
            },
            {
              icon: AlertTriangle,
              title: 'Negative B2CS Protection',
              desc: 'Prevents GST portal JSON rejection when returns exceed monthly state sales.',
            },
            {
              icon: Lock,
              title: isFreeLaunch ? '100% Free Seller Access' : 'Auto Plan Lock (Zero Auto-Debit)',
              desc: isFreeLaunch
                ? 'All 32+ tools, reconciliation & GSTR-1/3B JSON exports completely free.'
                : '30-day & 365-day plans lock cleanly on expiry with zero hidden charges.',
            },
            {
              icon: Zap,
              title: '100% Browser RAM Speed',
              desc: 'Runs locally on mobile, laptop & MacBook with zero server upload wait.',
            },
          ].map((feat) => {
            const Icon = feat.icon;
            return (
              <div key={feat.title} className="saas-card saas-card-hover p-4">
                {feat.img ? (
                  <img
                    src={feat.img}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    className="w-9 h-9 rounded-xl object-contain bg-purple-50 p-1 mb-3"
                  />
                ) : (
                  <div className="w-9 h-9 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center mb-3">
                    <Icon className="w-4 h-4" />
                  </div>
                )}
                <h4 className="text-sm font-extrabold text-slate-900">{feat.title}</h4>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">{feat.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* 8. 32+ FREE SELLER TOOLS */}
      <section className="py-16 bg-purple-50/40 border-y border-purple-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <span className="text-xs font-extrabold uppercase tracking-wider text-purple-700 bg-purple-100 px-3 py-1 rounded-full">
              100% FREE FOREVER • NO SIGNUP NEEDED
            </span>
            <h2 className="font-display text-2xl sm:text-4xl font-extrabold text-slate-900 mt-3">
              32+ free <span className="text-purple-600">seller tools</span>
            </h2>
            <p className="text-sm text-slate-600 mt-2">
              Every utility runs inside browser RAM with a 1-click Sample Test button and live preview.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {TOOL_CATEGORY_GROUPS.map((group) => (
              <div
                key={group.title}
                className="saas-card p-5 flex flex-col justify-between border-slate-200/90"
              >
                <div>
                  <div className="flex items-center gap-3 pb-3.5 border-b border-slate-100">
                    <img
                      src={group.headerImg}
                      alt=""
                      loading="lazy"
                      decoding="async"
                      className="w-11 h-11 rounded-xl object-contain bg-purple-50 p-1.5 border border-purple-100 shrink-0"
                    />
                    <div>
                      <h3 className="text-sm font-extrabold text-slate-900 leading-tight">
                        {group.title}
                      </h3>
                      <p className="text-[11px] text-slate-500 mt-0.5">{group.subtitle}</p>
                    </div>
                  </div>

                  <ul className="mt-3.5 space-y-1.5">
                    {group.tools.map((tool) => (
                      <li key={tool.name}>
                        <Link
                          to={tool.path}
                          className="flex items-center gap-2.5 p-2 rounded-xl hover:bg-purple-50/80 text-xs font-semibold text-slate-700 hover:text-purple-700 transition group"
                        >
                          <img
                            src={tool.img}
                            alt=""
                            loading="lazy"
                            decoding="async"
                            className="w-6 h-6 rounded-lg object-contain shrink-0 bg-slate-50 p-0.5 border border-slate-100"
                          />
                          <span className="line-clamp-1">{tool.name}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100">
                  <Link
                    to={group.viewAllPath}
                    className="text-xs font-extrabold text-purple-700 hover:underline inline-flex items-center gap-1"
                  >
                    {group.totalCountLabel}
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 9. ALL 5 TRANSPARENT PRICING PLANS (Only visible when Paid Mode is enabled in Admin Panel) */}
      {!isFreeLaunch && (
      <section className="py-16 bg-white border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <h2 className="font-display text-2xl sm:text-4xl font-extrabold text-slate-900">
              Simple, <span className="text-purple-600">honest pricing</span>
            </h2>
            <p className="text-sm text-slate-600 mt-2">
              Pick a 30-day cycle or our <strong>₹8,000 Full-Year (365 Days)</strong> Enterprise plan — zero surprise auto-renewals.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-5">
            {pricingPlans.map((plan) => {
              const isAnnual = plan.id === 'enterprise_annual' || Number(plan.durationDays) >= 365;
              return (
                <div
                  key={plan.id}
                  className={`rounded-2xl p-5 flex flex-col justify-between transition ${
                    plan.popular
                      ? 'bg-white border-2 border-purple-600 shadow-saas-lg relative'
                      : isAnnual
                      ? 'bg-white border-2 border-amber-400 shadow-saas-lg relative'
                      : 'bg-white border border-slate-200 shadow-saas'
                  }`}
                >
                  {plan.popular && (
                    <span className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-0.5 rounded-full bg-purple-600 text-white text-[10px] font-extrabold uppercase tracking-wider whitespace-nowrap">
                      Most Popular
                    </span>
                  )}
                  {isAnnual && !plan.popular && (
                    <span className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-0.5 rounded-full bg-amber-500 text-slate-950 text-[10px] font-extrabold uppercase tracking-wider whitespace-nowrap">
                      Full Year • 365 Days
                    </span>
                  )}

                  <div>
                    <div
                      className={`text-[10px] font-extrabold uppercase tracking-wider ${
                        isAnnual ? 'text-amber-700' : 'text-purple-600'
                      }`}
                    >
                      {plan.badge}
                    </div>
                    <h3 className="font-display text-lg font-extrabold text-slate-900 mt-1">
                      {plan.name}
                    </h3>
                    <div className="mt-2.5 flex items-baseline gap-1 flex-wrap">
                      <span className="font-display text-3xl font-extrabold text-slate-900">
                        ₹{Number(plan.price).toLocaleString('en-IN')}
                      </span>
                      <span className="text-[11px] text-slate-500 font-medium">
                        {plan.periodLabel || `/ ${plan.durationDays || 30} days`}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 mt-2">{plan.description}</p>

                    <ul className="mt-5 space-y-2.5 text-xs text-slate-700">
                      {(plan.features || []).map((f) => (
                        <li key={f} className="flex items-start gap-2">
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                          <span>{f}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <button
                    type="button"
                    onClick={() => navigate('/pricing')}
                    className={`mt-6 w-full py-2.5 rounded-xl text-xs font-extrabold transition ${
                      plan.popular
                        ? 'bg-purple-600 hover:bg-purple-700 text-white shadow-sm'
                        : isAnnual
                        ? 'bg-slate-950 hover:bg-purple-700 text-white'
                        : 'bg-purple-50 hover:bg-purple-100 text-purple-700'
                    }`}
                  >
                    {plan.ctaText || 'Get Started'}
                  </button>
                </div>
              );
            })}
          </div>

          <div className="text-center mt-8">
            <Link
              to="/pricing"
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-extrabold text-purple-700 hover:underline"
            >
              View Full 5-Plan Side-by-Side Comparison Chart &amp; UPI Activation →
            </Link>
          </div>
        </div>
      </section>
      )}

      {/* 10. FAQ ACCORDION & BOTTOM PURPLE CTA BANNER */}
      <section className="py-16 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 text-center mb-8">
          Frequently asked questions
        </h2>

        <div className="space-y-3">
          {FAQ_ITEMS.map((item, idx) => {
            const isOpen = openFaqIdx === idx;
            return (
              <div
                key={item.q}
                className="saas-card overflow-hidden border border-slate-200"
              >
                <button
                  type="button"
                  onClick={() => setOpenFaqIdx(isOpen ? -1 : idx)}
                  className="w-full px-5 py-4 text-left flex items-center justify-between gap-3 text-sm font-bold text-slate-900 hover:bg-purple-50/40 transition"
                >
                  <span>{item.q}</span>
                  <ChevronDown
                    className={`w-4 h-4 text-purple-600 shrink-0 transition-transform ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="px-5 pb-4 text-xs text-slate-600 leading-relaxed border-t border-slate-100 pt-3">
                    {item.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="purple-band-gradient rounded-3xl p-8 sm:p-12 text-center text-white shadow-saas-lg">
          <h2 className="font-display text-2xl sm:text-4xl font-extrabold">
            Ready to know your true profit?
          </h2>
          <p className="text-sm text-purple-100 max-w-xl mx-auto mt-2.5">
            Start with our {isFreeLaunch ? 'free seller workspace' : 'free 30-day seller workspace'}, run your first GSTR-1 &amp; GSTR-3B compliance scan, and download colored Executive Excel reports in seconds.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => (onOpenAuth ? onOpenAuth('signup') : navigate('/sample-report'))}
              className="px-6 py-3.5 rounded-xl bg-white text-purple-700 hover:bg-purple-50 text-sm font-extrabold shadow-md transition inline-flex items-center gap-2"
            >
              Create Free Account <ArrowRight className="w-4 h-4" />
            </button>
            <Link
              to="/tools/gstr1-filing"
              className="px-6 py-3.5 rounded-xl bg-purple-900/40 hover:bg-purple-900/60 border border-white/25 text-white text-sm font-bold transition"
            >
              Try GSTR-1 &amp; 3B Studio
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
