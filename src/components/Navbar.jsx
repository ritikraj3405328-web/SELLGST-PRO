import React, { useEffect, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  ChevronDown,
  Menu,
  X,
  Sparkles,
  LayoutDashboard,
  LogOut,
  Lock,
  ArrowRight,
  MessageCircle,
  FileCheck2,
} from 'lucide-react';
import { MARKETPLACES_LIST } from '../data/mockAnalytics';
import { evaluatePlanLockStatus, DEFAULT_SYSTEM_CONFIG } from '../firebase/config';

const THEME_STORAGE_KEY = 'sellgst_pro_theme_mode_v1';

export const MEGA_TOOLS_CATEGORIES = [
  {
    id: 'ecommerce',
    category: 'ECOMMERCE TOOLS (ALL 8+ PORTALS)',
    catIcon: './images/cat-ecommerce.webp',
    items: [
      {
        title: 'Amazon FBA Label Generator',
        desc: 'Print-ready scannable FNSKU labels with 12 templates',
        path: '/tools/amazon-fba-label',
        iconImg: './images/amazon-fba-label.webp',
      },
      {
        title: 'Amazon & Blinkit Label Cropper',
        desc: 'Crop, sort & clean Amazon / Blinkit shipping labels',
        path: '/tools/flipkart-amazon-cropper',
        iconImg: './images/amazon-label-cropper.webp',
      },
      {
        title: 'Flipkart Label Sorter & Crop',
        desc: 'Group Flipkart labels by SKU & remove invoice',
        path: '/tools/flipkart-amazon-cropper',
        iconImg: './images/flipkart-label-sorter.webp',
      },
      {
        title: 'Meesho Label Sorter & Crop',
        desc: 'Crop & sort Meesho thermal PDFs & ZIPs',
        path: '/tools/meesho-cropper',
        iconImg: './images/meesho-label-sorter.webp',
      },
      {
        title: 'Meesho Multi-Label Generator',
        desc: '4x6 thermal + Thank You & Review QR studio',
        path: '/tools/thermal-qr-studio',
        iconImg: './images/meesho-multi-label.webp',
      },
      {
        title: 'Meesho Store QR Sticker',
        desc: 'Auto-stamp store QR + name on Meesho labels',
        path: '/tools/meesho-qr-sticker',
        iconImg: './images/meesho-qr-sticker.webp',
      },
      {
        title: 'MultiLabel Maker (4/6/9 per A4)',
        desc: 'Fit 4, 6 or 9 shipping labels on one A4 page',
        path: '/tools/bulk-label-sorter',
        iconImg: './images/multi-label-maker.webp',
      },
    ],
  },
  {
    id: 'finance',
    category: 'GSTR-1, GSTR-3B & FINANCE',
    catIcon: './images/cat-finance.webp',
    items: [
      {
        title: 'GSTR-1 + GSTR-3B Filing Studio',
        desc: '20+ rules scan, Negative B2CS guard & 3B ITC summary',
        path: '/tools/gstr1-filing',
        iconImg: './images/excel.webp',
        badge: 'GSTR-1 & 3B',
      },
      {
        title: 'Profit Margin Calculator',
        desc: 'See your true net profit & ROI per order',
        path: '/tools/finance-gst-suite?tab=margin',
        iconImg: './images/estimate-profit-margin.webp',
      },
      {
        title: 'GST & Sec 52 TCS Calculator',
        desc: 'Add/remove GST & compute eCommerce TCS',
        path: '/tools/finance-gst-suite?tab=gst_tcs',
        iconImg: './images/gst-calculator.webp',
      },
      {
        title: 'GST Tax Invoice Generator',
        desc: 'Make GST-ready tax invoices as PDF',
        path: '/tools/finance-gst-suite?tab=invoice_pdf',
        iconImg: './images/invoice-generator.webp',
      },
    ],
  },
  {
    id: 'branding',
    category: 'PRODUCT IMAGES & BRANDING',
    catIcon: './images/add-my-logo.webp',
    items: [
      {
        title: 'Add Logo / Watermark to Images',
        desc: 'Protect catalog photos with batch watermarks',
        path: '/tools/image-sku-studio?tab=watermark',
        iconImg: './images/add-my-logo.webp',
      },
      {
        title: 'Image Compressor',
        desc: 'Shrink image KB size for fast portal uploads',
        path: '/tools/image-sku-studio?tab=compressor',
        iconImg: './images/image-compressor.webp',
      },
      {
        title: 'Image Resizer',
        desc: 'Resize product images to exact marketplace px',
        path: '/tools/image-sku-studio?tab=resizer',
        iconImg: './images/image-resizer.webp',
      },
      {
        title: 'Image Converter (JPG / PNG / WebP)',
        desc: 'Convert between WebP, PNG & JPG in RAM',
        path: '/tools/image-sku-studio?tab=converter',
        iconImg: './images/image-converter.webp',
      },
      {
        title: 'Thank You Card Maker',
        desc: '5 designer insert templates + custom QR',
        path: '/tools/image-sku-studio?tab=thank_you',
        iconImg: './images/thank-you-card.webp',
      },
      {
        title: 'QR Code Generator',
        desc: 'High-res review, WhatsApp & store QR stickers',
        path: '/tools/image-sku-studio?tab=qr_studio',
        iconImg: './images/meesho-qr-sticker.webp',
      },
      {
        title: 'SKU ID & Scannable Barcode Sheet',
        desc: 'Standardize SKU codes & print barcode sheets',
        path: '/tools/image-sku-studio?tab=sku_barcode',
        iconImg: './images/dashboard.webp',
      },
    ],
  },
  {
    id: 'pdf',
    category: '15-IN-1 PDF & DOCUMENT TOOLS',
    catIcon: './images/cat-pdf.webp',
    items: [
      { title: 'Merge PDF', desc: 'Combine multiple invoices into one PDF', path: '/tools/pdf-toolkit?tool=merge', iconImg: './images/pdf-merge.webp' },
      { title: 'Split PDF', desc: 'Burst PDF into single-page files (ZIP)', path: '/tools/pdf-toolkit?tool=split', iconImg: './images/pdf-split.webp' },
      { title: 'Extract PDF Pages', desc: 'Keep selected pages in a new PDF', path: '/tools/pdf-toolkit?tool=extract', iconImg: './images/pdf-extract.webp' },
      { title: 'Delete PDF Pages', desc: 'Remove unwanted pages from any PDF', path: '/tools/pdf-toolkit?tool=delete', iconImg: './images/pdf-delete.webp' },
      { title: 'Rotate PDF', desc: 'Fix sideways labels (90°/180°/270°)', path: '/tools/pdf-toolkit?tool=rotate', iconImg: './images/pdf-rotate.webp' },
      { title: 'Watermark PDF', desc: 'Stamp diagonal text across PDF pages', path: '/tools/pdf-toolkit?tool=watermark', iconImg: './images/pdf-watermark.webp' },
      { title: 'Add Page Numbers to PDF', desc: 'Stamp Page X of Y on manifests', path: '/tools/pdf-toolkit?tool=page_numbers', iconImg: './images/pdf-page-numbers.webp' },
      { title: 'Crop PDF', desc: 'Trim custom margins on any PDF page', path: '/tools/pdf-toolkit?tool=crop', iconImg: './images/pdf-crop.webp' },
      { title: 'Compress PDF', desc: 'Optimize PDF file size in browser RAM', path: '/tools/pdf-toolkit?tool=compress', iconImg: './images/pdf-compress.webp' },
      { title: 'Edit PDF', desc: 'Stamp text notes & labels onto PDFs', path: '/tools/pdf-toolkit?tool=edit', iconImg: './images/pdf-edit.webp' },
      { title: 'Redact PDF', desc: 'Black-out sensitive text or prices', path: '/tools/pdf-toolkit?tool=redact', iconImg: './images/pdf-redact.webp' },
      { title: 'Compare PDF', desc: 'Compare page counts & size of 2 PDFs', path: '/tools/pdf-toolkit?tool=compare', iconImg: './images/pdf-compare.webp' },
      { title: 'Image to PDF', desc: 'Bundle JPG/PNG/WebP photos into A4 PDF', path: '/tools/pdf-toolkit?tool=images_to_pdf', iconImg: './images/image-to-pdf.webp' },
      { title: 'PDF to JPG', desc: 'Render PDF pages as JPG images', path: '/tools/pdf-toolkit?tool=pdf_to_jpg', iconImg: './images/pdf-to-jpg.webp' },
      { title: 'PDF to PNG', desc: 'Render PDF pages as crisp PNGs', path: '/tools/pdf-toolkit?tool=pdf_to_png', iconImg: './images/pdf-to-png.webp' },
    ],
  },
];

export default function Navbar({ currentUser, systemConfig, onOpenAuth, onLogout }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeDropdown, setActiveDropdown] = useState(null);
  const [isDarkMode, setIsDarkMode] = useState(() => {
    try {
      return localStorage.getItem(THEME_STORAGE_KEY) === 'dark';
    } catch {
      return false;
    }
  });

  const navigate = useNavigate();
  const activeCfg = { ...DEFAULT_SYSTEM_CONFIG, ...(systemConfig || {}) };
  const isFreeLaunch = activeCfg.isFreeLaunchMode !== false;
  const lockStatus = currentUser
    ? evaluatePlanLockStatus(currentUser, { requirePaidPlan: !isFreeLaunch })
    : null;
  const whatsappNumber = String(activeCfg.supportWhatsapp || '919661692365').replace(/\D/g, '');

  useEffect(() => {
    const root = document.documentElement;
    if (isDarkMode) {
      root.classList.add('dark');
      localStorage.setItem(THEME_STORAGE_KEY, 'dark');
    } else {
      root.classList.remove('dark');
      localStorage.setItem(THEME_STORAGE_KEY, 'light');
    }
  }, [isDarkMode]);

  const toggleThemeMode = () => {
    setIsDarkMode((prev) => !prev);
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/80 w-full">
      {/* Top Promo Strip */}
      <div className="purple-band-gradient text-white text-center px-3 py-1.5 text-[11px] sm:text-xs font-semibold">
        <span className="inline-flex items-center gap-1.5 flex-wrap justify-center">
          <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0" aria-hidden="true" />
          <span>
            {isFreeLaunch
              ? '100% Free Seller Suite: All 32+ Tools, GSTR-1/3B JSON & Excel Reports — Zero Fees'
              : '32+ Browser RAM Tools • GSTR-1 & GSTR-3B • 30-Day & 365-Day Plans Active'}
          </span>
          <button
            type="button"
            onClick={() => navigate('/sample-report')}
            className="px-2 py-0.5 rounded bg-amber-400 text-slate-950 hover:bg-amber-300 font-extrabold text-[10px] sm:text-[11px] ml-1 transition"
          >
            {isFreeLaunch ? 'Open Tools' : 'Start Now'}
          </button>
        </span>
      </div>

      {/* Main Navigation Row */}
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2">
        {/* Brand Logo */}
        <Link
          to="/"
          onClick={() => {
            setActiveDropdown(null);
            setMobileOpen(false);
          }}
          className="flex items-center gap-2 sm:gap-2.5 shrink-0"
        >
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-purple-600 to-purple-800 text-white flex items-center justify-center font-display font-extrabold text-lg shadow-sm">
            S
          </div>
          <span className="font-display font-extrabold text-lg sm:text-xl text-slate-900 tracking-tight">
            SellGst<span className="text-purple-600">-Pro</span>
          </span>
        </Link>

        {/* Desktop Mega-Menu Links */}
        <nav
          className="hidden lg:flex items-center gap-1"
          onMouseLeave={() => setActiveDropdown(null)}
        >
          {/* Marketplaces Dropdown */}
          <div
            className="relative"
            onMouseEnter={() => setActiveDropdown('marketplaces')}
          >
            <button
              type="button"
              onClick={() =>
                setActiveDropdown(activeDropdown === 'marketplaces' ? null : 'marketplaces')
              }
              className="px-3 py-2 rounded-xl text-sm font-semibold text-slate-700 hover:text-purple-700 hover:bg-purple-50/70 inline-flex items-center gap-1 transition"
            >
              Marketplaces <ChevronDown className="w-4 h-4 opacity-75" />
            </button>

            {activeDropdown === 'marketplaces' && (
              <div className="absolute left-0 top-full pt-2 w-[min(540px,calc(100vw-2rem))] z-50 animate-fade-up">
                <div className="bg-white rounded-2xl border border-purple-100 shadow-saas-lg p-4">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-purple-600 px-2 mb-2.5">
                    Automated Payment &amp; Return Reconciliation (8 Marketplaces)
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {MARKETPLACES_LIST.map((mp) => (
                      <Link
                        key={mp.id}
                        to={`/marketplace/${mp.id}`}
                        onClick={() => setActiveDropdown(null)}
                        className="flex items-start gap-3 p-2.5 rounded-xl hover:bg-purple-50/80 border border-transparent hover:border-purple-100 transition"
                      >
                        <span
                          className="w-8 h-8 rounded-lg flex items-center justify-center text-white font-bold text-xs shrink-0 mt-0.5"
                          style={{ backgroundColor: mp.badgeHex }}
                        >
                          {mp.name.slice(0, 2).toUpperCase()}
                        </span>
                        <div>
                          <div className="text-xs font-bold text-slate-900">{mp.name}</div>
                          <div className="text-[11px] text-slate-500 line-clamp-1">
                            Cycle: {mp.settlementCycle}
                          </div>
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Viewport-Safe Full 32-Tool Mega-Menu */}
          <div
            className="relative"
            onMouseEnter={() => setActiveDropdown('tools')}
          >
            <button
              type="button"
              onClick={() => setActiveDropdown(activeDropdown === 'tools' ? null : 'tools')}
              className="px-3 py-2 rounded-xl text-sm font-semibold text-slate-700 hover:text-purple-700 hover:bg-purple-50/70 inline-flex items-center gap-1 transition"
            >
              Free Tools{' '}
              <span className="text-[10px] font-extrabold bg-purple-100 text-purple-700 px-1.5 py-0.5 rounded-full">
                32+
              </span>
              <ChevronDown className="w-4 h-4 opacity-75" />
            </button>

            {activeDropdown === 'tools' && (
              <div className="fixed left-1/2 -translate-x-1/2 top-[96px] w-[min(920px,calc(100vw-2rem))] z-50 animate-fade-up">
                <div className="bg-white rounded-2xl border border-purple-200 shadow-saas-lg p-5 max-h-[80vh] overflow-y-auto">
                  <div className="grid grid-cols-3 gap-5">
                    {/* Column 1: Ecommerce Tools + Product Images & Branding */}
                    <div className="space-y-4">
                      {MEGA_TOOLS_CATEGORIES.filter(
                        (c) => c.id === 'ecommerce' || c.id === 'branding'
                      ).map((group) => (
                        <div key={group.id}>
                          <div className="flex items-center gap-2 text-[10px] font-extrabold uppercase tracking-wider text-purple-700 mb-2 px-1.5">
                            <img
                              src={group.catIcon}
                              alt=""
                              loading="eager"
                              className="w-4 h-4 rounded object-contain"
                            />
                            <span>{group.category}</span>
                          </div>
                          <div className="space-y-1">
                            {group.items.map((tool) => (
                              <Link
                                key={tool.title}
                                to={tool.path}
                                onClick={() => setActiveDropdown(null)}
                                className="flex items-center gap-2.5 p-1.5 rounded-xl hover:bg-purple-50/80 transition group"
                              >
                                <img
                                  src={tool.iconImg}
                                  alt=""
                                  loading="eager"
                                  className="w-6 h-6 rounded-lg object-contain shrink-0 bg-slate-50 p-0.5 border border-slate-100"
                                />
                                <span className="text-xs font-semibold text-slate-800 group-hover:text-purple-700 truncate">
                                  {tool.title}
                                </span>
                              </Link>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Column 2 & 3: Finance + All 15 PDF Tools */}
                    <div className="col-span-2 space-y-4">
                      {MEGA_TOOLS_CATEGORIES.filter((c) => c.id === 'finance').map((group) => (
                        <div key={group.id}>
                          <div className="flex items-center gap-2 text-[10px] font-extrabold uppercase tracking-wider text-purple-700 mb-2 px-1.5">
                            <img
                              src={group.catIcon}
                              alt=""
                              loading="eager"
                              className="w-4 h-4 rounded object-contain"
                            />
                            <span>{group.category}</span>
                          </div>
                          <div className="grid grid-cols-2 gap-1.5">
                            {group.items.map((tool) => (
                              <Link
                                key={tool.title}
                                to={tool.path}
                                onClick={() => setActiveDropdown(null)}
                                className="flex items-center gap-2.5 p-2 rounded-xl hover:bg-purple-50/80 transition group"
                              >
                                <img
                                  src={tool.iconImg}
                                  alt=""
                                  loading="eager"
                                  className="w-6 h-6 rounded-lg object-contain shrink-0 bg-slate-50 p-0.5 border border-slate-100"
                                />
                                <div className="min-w-0">
                                  <div className="text-xs font-bold text-slate-800 group-hover:text-purple-700 truncate flex items-center gap-1.5">
                                    <span>{tool.title}</span>
                                    {tool.badge && (
                                      <span className="text-[9px] font-extrabold bg-emerald-100 text-emerald-700 px-1.5 rounded shrink-0">
                                        {tool.badge}
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </Link>
                            ))}
                          </div>
                        </div>
                      ))}

                      {MEGA_TOOLS_CATEGORIES.filter((c) => c.id === 'pdf').map((group) => (
                        <div key={group.id}>
                          <div className="flex items-center gap-2 text-[10px] font-extrabold uppercase tracking-wider text-purple-700 mb-2 px-1.5">
                            <img
                              src={group.catIcon}
                              alt=""
                              loading="eager"
                              className="w-4 h-4 rounded object-contain"
                            />
                            <span>{group.category}</span>
                          </div>
                          <div className="grid grid-cols-2 gap-1">
                            {group.items.map((tool) => (
                              <Link
                                key={tool.title}
                                to={tool.path}
                                onClick={() => setActiveDropdown(null)}
                                className="flex items-center gap-2.5 p-1.5 rounded-xl hover:bg-purple-50/80 transition group"
                              >
                                <img
                                  src={tool.iconImg}
                                  alt=""
                                  loading="eager"
                                  className="w-6 h-6 rounded-lg object-contain shrink-0 bg-slate-50 p-0.5 border border-slate-100"
                                />
                                <span className="text-xs font-semibold text-slate-800 group-hover:text-purple-700 truncate">
                                  {tool.title}
                                </span>
                              </Link>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Bottom Mega-Menu Trust Strip */}
                  <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                    <span>
                      ✓ 100% free &nbsp;•&nbsp; 🔒 No signup &nbsp;•&nbsp; 🇮🇳 Made for Indian sellers
                    </span>
                    <Link
                      to="/tools/gstr1-filing"
                      onClick={() => setActiveDropdown(null)}
                      className="font-extrabold text-purple-700 hover:underline"
                    >
                      Open GSTR-1 &amp; GSTR-3B Studio →
                    </Link>
                  </div>
                </div>
              </div>
            )}
          </div>

          <NavLink
            to="/tools/gstr1-filing"
            className={({ isActive }) =>
              `px-3 py-2 rounded-xl text-sm font-semibold transition inline-flex items-center gap-1.5 ${
                isActive
                  ? 'text-purple-700 bg-purple-50'
                  : 'text-slate-700 hover:text-purple-700 hover:bg-purple-50/70'
              }`
            }
          >
            <FileCheck2 className="w-3.5 h-3.5 text-purple-600" />
            GSTR-1 &amp; 3B
          </NavLink>

          <NavLink
            to="/sample-report"
            className={({ isActive }) =>
              `px-3 py-2 rounded-xl text-sm font-semibold transition ${
                isActive
                  ? 'text-purple-700 bg-purple-50'
                  : 'text-slate-700 hover:text-purple-700 hover:bg-purple-50/70'
              }`
            }
          >
            Sample Report
          </NavLink>

          {!isFreeLaunch && (
            <NavLink
              to="/pricing"
              className={({ isActive }) =>
                `px-3 py-2 rounded-xl text-sm font-semibold transition ${
                  isActive
                    ? 'text-purple-700 bg-purple-50'
                    : 'text-slate-700 hover:text-purple-700 hover:bg-purple-50/70'
                }`
              }
            >
              Pricing
            </NavLink>
          )}
        </nav>

        {/* Right Actions: Theme Toggle + Live WhatsApp + Auth */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={toggleThemeMode}
            title={isDarkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            aria-label="Toggle color theme"
            className="w-9 h-9 rounded-xl border border-slate-200 hover:border-purple-300 bg-slate-50 hover:bg-purple-50 flex items-center justify-center transition overflow-hidden shrink-0"
          >
            <img
              src="./images/theme-toggle.png"
              alt="Theme Toggle"
              loading="eager"
              className="w-5 h-5 object-contain"
            />
          </button>

          <a
            href={`https://wa.me/${whatsappNumber}`}
            target="_blank"
            rel="noopener noreferrer"
            title="WhatsApp Support"
            className="hidden sm:inline-flex w-9 h-9 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 items-center justify-center transition shrink-0"
          >
            <MessageCircle className="w-4 h-4" />
          </a>

          {/* Desktop Auth Buttons */}
          <div className="hidden lg:flex items-center gap-2">
            {currentUser ? (
              <>
                <Link
                  to="/dashboard"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold shadow-sm transition"
                >
                  {!isFreeLaunch && lockStatus?.isLocked ? (
                    <Lock className="w-3.5 h-3.5 text-amber-300" />
                  ) : (
                    <LayoutDashboard className="w-3.5 h-3.5" />
                  )}
                  <span>Dashboard</span>
                </Link>
                <button
                  type="button"
                  onClick={onLogout}
                  title="Logout"
                  className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:text-red-600 hover:border-red-200 transition"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => onOpenAuth('login')}
                  className="px-3.5 py-2 rounded-xl text-sm font-bold text-slate-700 hover:text-purple-700 hover:bg-purple-50 transition"
                >
                  Login
                </button>
                <button
                  type="button"
                  onClick={() => onOpenAuth('signup')}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold shadow-sm shadow-purple-200 transition"
                >
                  Signup <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </>
            )}
          </div>

          {/* Mobile Hamburger Button */}
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle Menu"
            className="lg:hidden p-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-purple-50 shrink-0"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile & Tablet Navigation Drawer */}
      {mobileOpen && (
        <div className="lg:hidden bg-white border-t border-slate-200 px-4 py-4 space-y-5 max-h-[82vh] overflow-y-auto shadow-2xl">
          <div className="flex flex-wrap gap-2">
            {currentUser ? (
              <>
                <Link
                  to="/dashboard"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-purple-600 text-white text-xs font-bold"
                >
                  <LayoutDashboard className="w-4 h-4" /> Open Dashboard
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    onLogout();
                    setMobileOpen(false);
                  }}
                  className="py-2.5 px-3.5 rounded-xl border border-slate-200 text-xs font-bold text-red-600"
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onOpenAuth('login');
                  }}
                  className="flex-1 py-2.5 rounded-xl border border-purple-200 text-purple-700 text-xs font-bold"
                >
                  Seller Login
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onOpenAuth('signup');
                  }}
                  className="flex-1 py-2.5 rounded-xl bg-purple-600 text-white text-xs font-bold"
                >
                  Create Free Account
                </button>
              </>
            )}
          </div>

          <div className={`grid gap-2 ${isFreeLaunch ? 'grid-cols-2' : 'grid-cols-3'}`}>
            <Link
              to="/tools/gstr1-filing"
              onClick={() => setMobileOpen(false)}
              className="p-2.5 rounded-xl bg-purple-600 text-white text-xs font-extrabold text-center"
            >
              📑 GSTR-1 &amp; 3B
            </Link>
            <Link
              to="/sample-report"
              onClick={() => setMobileOpen(false)}
              className="p-2.5 rounded-xl bg-purple-50 text-purple-800 text-xs font-bold text-center"
            >
              📊 Sample Report
            </Link>
            {!isFreeLaunch && (
              <Link
                to="/pricing"
                onClick={() => setMobileOpen(false)}
                className="p-2.5 rounded-xl bg-purple-50 text-purple-800 text-xs font-bold text-center"
              >
                💎 Pricing
              </Link>
            )}
          </div>

          {MEGA_TOOLS_CATEGORIES.map((group) => (
            <div key={group.id}>
              <div className="flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-wider text-purple-700 mb-2">
                <img src={group.catIcon} alt="" className="w-4 h-4 object-contain" />
                <span>{group.category}</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                {group.items.map((tool) => (
                  <Link
                    key={tool.title}
                    to={tool.path}
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center gap-3 p-2 rounded-xl border border-slate-100 hover:border-purple-200 hover:bg-purple-50/50"
                  >
                    <img
                      src={tool.iconImg}
                      alt=""
                      className="w-7 h-7 rounded-lg object-contain shrink-0 bg-slate-50 p-0.5"
                    />
                    <span className="text-xs font-bold text-slate-900">{tool.title}</span>
                  </Link>
                ))}
              </div>
            </div>
          ))}

          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
              8 Marketplaces
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
              {MARKETPLACES_LIST.map((mp) => (
                <Link
                  key={mp.id}
                  to={`/marketplace/${mp.id}`}
                  onClick={() => setMobileOpen(false)}
                  className="px-3 py-2 rounded-lg border border-slate-100 text-xs font-semibold text-slate-700 hover:bg-purple-50"
                >
                  {mp.name}
                </Link>
              ))}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
