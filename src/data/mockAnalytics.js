export const MARKETPLACES_LIST = [
  {
    id: 'amazon',
    name: 'Amazon',
    shortName: 'Amazon.in',
    accentBg: 'bg-amber-50',
    accentBorder: 'border-amber-200',
    accentText: 'text-amber-700',
    badgeHex: '#D97706',
    settlementCycle: '7 Days',
    summary: 'Reconcile referral fees, FBA weight handling, Easy Ship charges & customer returns.',
  },
  {
    id: 'flipkart',
    name: 'Flipkart',
    shortName: 'Flipkart',
    accentBg: 'bg-blue-50',
    accentBorder: 'border-blue-200',
    accentText: 'text-blue-700',
    badgeHex: '#2563EB',
    settlementCycle: '7–10 Days',
    summary: 'Track fixed fees, collection fees, reverse shipping penalties & SPF claim eligibility.',
  },
  {
    id: 'meesho',
    name: 'Meesho',
    shortName: 'Meesho',
    accentBg: 'bg-pink-50',
    accentBorder: 'border-pink-200',
    accentText: 'text-pink-700',
    badgeHex: '#DB2777',
    settlementCycle: '7 Days',
    summary: 'Audit 0% commission claims, RTO vs customer return deductions & TCS credit splits.',
  },
  {
    id: 'myntra',
    name: 'Myntra',
    shortName: 'Myntra',
    accentBg: 'bg-rose-50',
    accentBorder: 'border-rose-200',
    accentText: 'text-rose-700',
    badgeHex: '#E11D48',
    settlementCycle: '15 Days',
    summary: 'Match PPMP/JIT fashion settlements, high apparel return ratios & logistics slabs.',
  },
  {
    id: 'nykaa',
    name: 'Nykaa',
    shortName: 'Nykaa',
    accentBg: 'bg-fuchsia-50',
    accentBorder: 'border-fuchsia-200',
    accentText: 'text-fuchsia-700',
    badgeHex: '#C026D3',
    settlementCycle: '15 Days',
    summary: 'Verify beauty & personal care margin payouts, marketing deductions & batch returns.',
  },
  {
    id: 'snapdeal',
    name: 'Snapdeal',
    shortName: 'Snapdeal',
    accentBg: 'bg-red-50',
    accentBorder: 'border-red-200',
    accentText: 'text-red-700',
    badgeHex: '#DC2626',
    settlementCycle: '10 Days',
    summary: 'Track value-segment COD settlements, courier weight disputes & net SKU margins.',
  },
  {
    id: 'firstcry',
    name: 'FirstCry',
    shortName: 'FirstCry',
    accentBg: 'bg-orange-50',
    accentBorder: 'border-orange-200',
    accentText: 'text-orange-700',
    badgeHex: '#EA580C',
    settlementCycle: '15 Days',
    summary: 'Reconcile SOR/JIT baby-care payouts, warehouse inwarding & credit note adjustments.',
  },
  {
    id: 'blinkit',
    name: 'Blinkit',
    shortName: 'Blinkit',
    accentBg: 'bg-yellow-50',
    accentBorder: 'border-yellow-200',
    accentText: 'text-yellow-700',
    badgeHex: '#CA8A04',
    settlementCycle: '7 Days',
    summary: 'Monitor quick-commerce dark-store inwarding, storage fees & rapid replenishment ROI.',
  },
];

export const HERO_SLIDES = [
  {
    id: 'payment-leak',
    eyebrow: 'AUTOMATED PAYMENT RECONCILIATION',
    titlePrefix: 'Where did your',
    titleHighlight: 'payment go?',
    subtitle:
      'Every marketplace deducts 15–35% across commissions, shipping slabs & hidden return fees. SellGst-Pro matches every order ID to your bank settlement in seconds.',
    primaryCta: 'View Live Sample Report',
    primaryRoute: '/sample-report',
    secondaryCta: 'Try GSTR-1 & 3B Studio',
    secondaryRoute: '/tools/gstr1-filing',
    statPill: '₹42,850 avg. hidden fee leakage caught per seller',
  },
  {
    id: 'product-profit',
    eyebrow: 'SKU-LEVEL TRUE PROFIT & ROI',
    titlePrefix: 'Know which products',
    titleHighlight: 'really make money',
    subtitle:
      'Stop guessing from gross sales. Combine net marketplace payouts, product COGS, packaging, and ad spend to spot loss-making SKUs immediately.',
    primaryCta: 'Explore 32+ Free Tools',
    primaryRoute: '/tools/thermal-qr-studio',
    secondaryCta: 'Compare 5 Plans',
    secondaryRoute: '/pricing',
    statPill: '32+ Browser RAM Tools • Zero Server Upload',
  },
  {
    id: 'gstr1-gstr3b-filing',
    eyebrow: 'DUAL GSTR-1 & GSTR-3B COMPLIANCE ENGINE',
    titlePrefix: 'File GSTR-1 & 3B JSON in',
    titleHighlight: 'under 2 minutes',
    subtitle:
      'Upload Meesho, Amazon MTR, Flipkart, or Blinkit reports. Auto-scan GST rules, protect negative B2CS states, compute 18% fee ITC & download portal-ready JSON.',
    primaryCta: 'Launch GSTR-1 & 3B Studio',
    primaryRoute: '/tools/gstr1-filing',
    secondaryCta: 'Open Sample Dashboard',
    secondaryRoute: '/sample-report',
    statPill: 'Supports Monthly & QRMP (Q1–Q4) Returns',
  },
];

export const MARKETPLACE_ANALYTICS = {
  all: {
    key: 'all',
    label: 'All Marketplaces (Combined)',
    period: 'Last 30 Days • Sample Dataset',
    kpis: {
      totalOrders: 4820,
      grossSales: 2894500,
      netSettlement: 2146800,
      totalCogs: 1185000,
      adSpend: 164200,
      grossProfit: 961800,
      netProfit: 797600,
      returnRate: 11.4,
      avgOrderValue: 600.52,
      avgProfitPerOrder: 165.48,
      grossMarginPct: 44.8,
      netMarginPct: 37.15,
      cogsPct: 55.2,
      adSpendPct: 7.65,
      lossMakingSkuDrain: 38450,
      top10SkuSharePct: 68.4,
      revenueConcentrationPct: 34.2,
      activeMarketplacesCount: 8,
      profitableSkusCount: 34,
      lossMakingSkusCount: 5,
    },
    monthlyTrend: [
      { label: 'Wk 1', revenue: 512000, settlement: 378900, profit: 141200 },
      { label: 'Wk 2', revenue: 568400, settlement: 421500, profit: 158900 },
      { label: 'Wk 3', revenue: 619000, settlement: 459200, profit: 171400 },
      { label: 'Wk 4', revenue: 684100, settlement: 507400, profit: 189300 },
      { label: 'Bonus', revenue: 511000, settlement: 379800, profit: 136800 },
    ],
    feeBreakdown: [
      { label: 'Marketplace Commission & Fixed Fee', amount: 342100, pct: 11.8 },
      { label: 'Forward & Reverse Shipping Slabs', amount: 238900, pct: 8.3 },
      { label: 'GST on Marketplace Fees (18%)', amount: 104580, pct: 3.6 },
      { label: 'TCS / TDS Deducted at Source', amount: 62120, pct: 2.1 },
    ],
    stateWise: [
      { state: 'Maharashtra (27)', orders: 940, netSales: 584200, returnsPct: 9.8, netProfit: 172400 },
      { state: 'Uttar Pradesh (09)', orders: 760, netSales: 442800, returnsPct: 13.5, netProfit: 118900 },
      { state: 'Karnataka (29)', orders: 690, netSales: 431500, returnsPct: 8.9, netProfit: 134600 },
      { state: 'Delhi (07)', orders: 610, netSales: 378900, returnsPct: 11.2, netProfit: 106800 },
      { state: 'Gujarat (24)', orders: 540, netSales: 319400, returnsPct: 10.4, netProfit: 92100 },
      { state: 'Bihar (10)', orders: 420, netSales: 248600, returnsPct: 14.1, netProfit: 64300 },
    ],
    skuPerformance: [
      {
        sku: 'SKU-WLC-PRO-01',
        title: 'Automatic Water Level Controller Pro',
        marketplace: 'Amazon',
        unitsSold: 640,
        settlement: 468400,
        cogs: 211200,
        ads: 28500,
        returnPct: 6.2,
        netProfit: 228700,
        status: 'Star Winner',
      },
      {
        sku: 'SKU-KITCH-ORG-04',
        title: 'Stainless Steel Spice Rack 2-Tier',
        marketplace: 'Meesho',
        unitsSold: 910,
        settlement: 342100,
        cogs: 172900,
        ads: 19400,
        returnPct: 9.4,
        netProfit: 149800,
        status: 'Healthy',
      },
      {
        sku: 'SKU-LED-SENS-09',
        title: 'Motion Sensor Rechargeable Night Lamp',
        marketplace: 'Flipkart',
        unitsSold: 780,
        settlement: 318600,
        cogs: 163800,
        ads: 24100,
        returnPct: 11.1,
        netProfit: 130700,
        status: 'Healthy',
      },
      {
        sku: 'SKU-BOT-INS-12',
        title: 'Vacuum Insulated Flask 1000ml',
        marketplace: 'Myntra',
        unitsSold: 430,
        settlement: 184200,
        cogs: 159100,
        ads: 41200,
        returnPct: 22.8,
        netProfit: -16100,
        status: 'Loss Alert',
      },
      {
        sku: 'SKU-TRV-ORG-19',
        title: '7-Set Waterproof Travel Pouch Kit',
        marketplace: 'Flipkart',
        unitsSold: 520,
        settlement: 146800,
        cogs: 135200,
        ads: 33950,
        returnPct: 24.5,
        netProfit: -22350,
        status: 'Loss Alert',
      },
    ],
    actionItems: [
      {
        priority: 'HIGH',
        skuOrArea: 'SKU-TRV-ORG-19 (Flipkart)',
        issue: '24.5% reverse logistics return rate + ₹33,950 ad spend caused -₹22,350 net loss.',
        recommendedAction: 'Pause Flipkart PLA ads immediately & increase selling price by ₹45.',
      },
      {
        priority: 'HIGH',
        skuOrArea: 'SKU-BOT-INS-12 (Myntra)',
        issue: 'High apparel/lifestyle return ratio eroded gross margin (-₹16,100 net loss).',
        recommendedAction: 'Switch to tighter size/dimension packaging to drop volumetric weight slab.',
      },
      {
        priority: 'MEDIUM',
        skuOrArea: 'Shipping Weight Slab Audit',
        issue: '18 orders billed in 1.0kg slab instead of 500g slab across Amazon & Flipkart.',
        recommendedAction: 'Raise seller support weight-recheck tickets using packed dimension photos.',
      },
      {
        priority: 'GROWTH',
        skuOrArea: 'SKU-WLC-PRO-01 (Amazon)',
        issue: '48.8% net profit margin with ultra-low 6.2% return rate.',
        recommendedAction: 'Scale daily ad budget by 25% & launch 2-unit combo pack on Blinkit/Flipkart.',
      },
    ],
  },
};

const MARKETPLACE_MULTIPLIERS = {
  amazon: { scale: 0.34, returnRate: 8.6, label: 'Amazon.in Reconciliation' },
  flipkart: { scale: 0.28, returnRate: 12.4, label: 'Flipkart Reconciliation' },
  meesho: { scale: 0.22, returnRate: 13.8, label: 'Meesho Reconciliation' },
  myntra: { scale: 0.06, returnRate: 18.2, label: 'Myntra Reconciliation' },
  nykaa: { scale: 0.03, returnRate: 7.4, label: 'Nykaa Reconciliation' },
  snapdeal: { scale: 0.03, returnRate: 14.1, label: 'Snapdeal Reconciliation' },
  firstcry: { scale: 0.02, returnRate: 9.2, label: 'FirstCry Reconciliation' },
  blinkit: { scale: 0.02, returnRate: 4.1, label: 'Blinkit Reconciliation' },
};

Object.entries(MARKETPLACE_MULTIPLIERS).forEach(([key, cfg]) => {
  const base = MARKETPLACE_ANALYTICS.all;
  const s = cfg.scale;
  const totalOrders = Math.max(85, Math.round(base.kpis.totalOrders * s));
  const grossSales = Math.round(base.kpis.grossSales * s);
  const netSettlement = Math.round(base.kpis.netSettlement * s);
  const totalCogs = Math.round(base.kpis.totalCogs * s);
  const adSpend = Math.round(base.kpis.adSpend * s);
  const grossProfit = netSettlement - totalCogs;
  const netProfit = grossProfit - adSpend;

  MARKETPLACE_ANALYTICS[key] = {
    key,
    label: cfg.label,
    period: 'Last 30 Days • Sample Dataset',
    kpis: {
      ...base.kpis,
      totalOrders,
      grossSales,
      netSettlement,
      totalCogs,
      adSpend,
      grossProfit,
      netProfit,
      returnRate: cfg.returnRate,
      avgOrderValue: Number((grossSales / totalOrders).toFixed(2)),
      avgProfitPerOrder: Number((netProfit / totalOrders).toFixed(2)),
      grossMarginPct: Number(((grossProfit / Math.max(1, netSettlement)) * 100).toFixed(1)),
      netMarginPct: Number(((netProfit / Math.max(1, netSettlement)) * 100).toFixed(1)),
      lossMakingSkuDrain: Math.round(base.kpis.lossMakingSkuDrain * s),
      activeMarketplacesCount: 1,
    },
    monthlyTrend: base.monthlyTrend.map((pt) => ({
      label: pt.label,
      revenue: Math.round(pt.revenue * s),
      settlement: Math.round(pt.settlement * s),
      profit: Math.round(pt.profit * s),
    })),
    feeBreakdown: base.feeBreakdown.map((f) => ({
      ...f,
      amount: Math.round(f.amount * s),
    })),
    stateWise: base.stateWise.map((st) => ({
      ...st,
      orders: Math.max(12, Math.round(st.orders * s)),
      netSales: Math.round(st.netSales * s),
      netProfit: Math.round(st.netProfit * s),
    })),
    skuPerformance: base.skuPerformance.map((sku) => ({
      ...sku,
      marketplace: cfg.label.replace(' Reconciliation', ''),
      unitsSold: Math.max(15, Math.round(sku.unitsSold * s)),
      settlement: Math.round(sku.settlement * s),
      cogs: Math.round(sku.cogs * s),
      ads: Math.round(sku.ads * s),
      netProfit: Math.round(sku.netProfit * s),
    })),
    actionItems: base.actionItems,
  };
});

export const SELLER_TESTIMONIALS = [
  {
    name: 'Raghavendra Kulkarni',
    city: 'Pune, Maharashtra',
    marketplaces: 'Amazon + Flipkart',
    quote:
      'We thought our top home-organizer SKU was profitable until SellGst-Pro showed reverse shipping was eating ₹48 per unit. Repricing saved us ₹31,000 in the very first month.',
  },
  {
    name: 'Sneha Agarwal',
    city: 'Jaipur, Rajasthan',
    marketplaces: 'Meesho + Myntra',
    quote:
      'The 4-step GSTR-1 & GSTR-3B JSON studio with negative B2CS protection cut our monthly GST prep from 2 full evenings down to 5 minutes.',
  },
  {
    name: 'Mohammed Tariq',
    city: 'Bengaluru, Karnataka',
    marketplaces: 'Amazon + Blinkit',
    quote:
      'The 4x6 Thermal Label + Thank You QR studio runs right in browser RAM without uploading customer addresses anywhere. Super fast on mobile too.',
  },
  {
    name: 'Vikramjit Singh',
    city: 'Ludhiana, Punjab',
    marketplaces: 'Flipkart + Meesho',
    quote:
      'Executive Excel export with Overview and Action Plan tabs makes weekly margin reviews effortless. Zero messy formulas to fix manually.',
  },
];

export const FAQ_ITEMS = [
  {
    q: 'Are my shipping labels, PDFs, and settlement CSVs uploaded to your server?',
    a: 'No. All 32+ label croppers, PDF tools, and GSTR-1/3B JSON scanners run 100% locally inside your browser RAM. Your customer addresses and GST files never leave your device.',
  },
  {
    q: 'Does SellGst-Pro generate both GSTR-1 and GSTR-3B returns?',
    a: 'Yes! Step 4 of our Filing Studio generates portal-ready GSTR-1 JSON (Table 4A B2B, Table 7 B2CS with Negative Guard, Table 12 HSN & Table 14 TCS), GSTR-3B JSON (Outward Liability, 18% Marketplace Fee ITC & Net Cash Challan), and a 4-Tab CA Working Excel workbook.',
  },
  {
    q: 'How do the 30-day plans and the ₹8,000 Full-Year (365 Days) plan work?',
    a: 'You can pay via UPI and submit your 12-digit UTR number for fast Admin approval. Every plan locks cleanly at the end of its 30-day or 365-day cycle with zero surprise auto-debits.',
  },
  {
    q: 'Which Indian marketplaces are supported?',
    a: 'SellGst-Pro supports Amazon.in, Flipkart, Meesho, Myntra, Nykaa, Snapdeal, FirstCry, and Blinkit — including multi-month ZIP/CSV auto-merging.',
  },
  {
    q: 'What is Negative B2CS State Protection in the GSTR-1 tool?',
    a: 'When customer returns in a state exceed gross sales during a month, the GST portal rejects negative Table 7 B2CS entries. SellGst-Pro automatically detects and protects those states so your JSON uploads cleanly.',
  },
  {
    q: 'Can I use the Free Seller Tools without paying?',
    a: 'Yes! The 4x6 Thermal Label Cropper, Thank You QR Studio, Bulk Label Sorter, Scannable FBA & SKU Barcode Makers, 15-in-1 PDF Toolkit, and Profit/GST Calculators are 100% free forever.',
  },
];
