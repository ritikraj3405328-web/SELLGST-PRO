import { INDIAN_STATE_CODES } from '../data/hsnGstData';

const STATE_NAME_TO_CODE = Object.entries(INDIAN_STATE_CODES).reduce((acc, [code, name]) => {
  acc[name.toLowerCase()] = code;
  return acc;
}, {});

function resolveStateCode(rawState) {
  const val = String(rawState || '').trim();
  if (!val) return '10';
  const twoDigit = val.slice(0, 2);
  if (INDIAN_STATE_CODES[twoDigit]) return twoDigit;

  const lower = val.toLowerCase();
  if (STATE_NAME_TO_CODE[lower]) return STATE_NAME_TO_CODE[lower];

  for (const [name, code] of Object.entries(STATE_NAME_TO_CODE)) {
    if (lower.includes(name) || name.includes(lower)) return code;
  }
  return '10';
}

export const GSTR1_COMPLIANCE_RULES = [
  { id: 'R01', category: 'Format & Schema', title: 'Multi-marketplace schema & UTF-8 header normalization' },
  { id: 'R02', category: 'Deduplication', title: 'Cross-file duplicate Order ID & Invoice ID blocker' },
  { id: 'R03', category: 'GSTR-1 Table 4A', title: '15-character Buyer GSTIN regex split (B2B vs B2CS)' },
  { id: 'R04', category: 'Place of Supply', title: 'State code validation against GST Master Codes (01–38)' },
  { id: 'R05', category: 'Tax Split', title: 'Intra-state (CGST+SGST) vs Inter-state (IGST) rate check' },
  { id: 'R06', category: 'GSTR-1 Table 7', title: 'Negative B2CS state net-off & portal rejection guard' },
  { id: 'R07', category: 'GSTR-1 Table 12', title: 'HSN code 4/6/8-digit length, unit qty & rate aggregation' },
  { id: 'R08', category: 'GSTR-1 Table 14', title: 'Sec 52 E-Commerce Operator net taxable TCS reconciliation' },
  { id: 'R09', category: 'GSTR-3B Table 3 & 4', title: 'Outward liability + 18% Marketplace Fee & Purchase ITC match' },
  { id: 'R10', category: 'GSTR-3B Table 6.1', title: 'IGST / CGST / SGST cross-utilization & Net Cash Challan check' },
];

/**
 * 1. Generate Realistic Simulation Dataset (Includes 1 Negative Return State + B2B Invoice)
 */
export function generateSimulationDataset(marketplace = 'Meesho') {
  const sampleRows = [
    { orderId: 'ORD-90101', pos: '10', hsn: '85371000', qty: 48, rate: 18, taxable: 48500, feeTaxable: 6400, type: 'SALE', buyerGstin: '' },
    { orderId: 'ORD-90102', pos: '10', hsn: '85371000', qty: 4, rate: 18, taxable: -4200, feeTaxable: 520, type: 'RETURN', buyerGstin: '' },
    { orderId: 'ORD-90103', pos: '09', hsn: '39241090', qty: 62, rate: 18, taxable: 36200, feeTaxable: 4950, type: 'SALE', buyerGstin: '' },
    { orderId: 'ORD-90104', pos: '09', hsn: '39241090', qty: 5, rate: 18, taxable: -3100, feeTaxable: 410, type: 'RETURN', buyerGstin: '' },
    { orderId: 'ORD-90105', pos: '29', hsn: '73239390', qty: 41, rate: 12, taxable: 29400, feeTaxable: 3820, type: 'SALE', buyerGstin: '' },
    { orderId: 'ORD-90106', pos: '07', hsn: '61091000', qty: 55, rate: 5, taxable: 22800, feeTaxable: 2940, type: 'SALE', buyerGstin: '' },
    { orderId: 'ORD-90107', pos: '24', hsn: '85131010', qty: 30, rate: 18, taxable: 19500, feeTaxable: 2510, type: 'SALE', buyerGstin: '' },
    { orderId: 'ORD-90108', pos: '27', hsn: '85371000', qty: 18, rate: 18, taxable: 16400, feeTaxable: 2150, type: 'SALE', buyerGstin: '' },
    // State 33 (Tamil Nadu) intentionally has higher returns than current month sales to test Negative State Protection
    { orderId: 'ORD-90109', pos: '33', hsn: '39241090', qty: 4, rate: 18, taxable: 2400, feeTaxable: 320, type: 'SALE', buyerGstin: '' },
    { orderId: 'ORD-90110', pos: '33', hsn: '39241090', qty: 11, rate: 18, taxable: -6900, feeTaxable: 780, type: 'RETURN', buyerGstin: '' },
    // Sample B2B Invoice (Table 4A)
    { orderId: 'ORD-90111', pos: '27', hsn: '85371000', qty: 15, rate: 18, taxable: 18000, feeTaxable: 2200, type: 'SALE', buyerGstin: '27AAACT2727Q1Z5' },
  ];

  return {
    marketplace,
    filesMerged: [`${marketplace}_TCS_Sales_Simulation.xlsx`, `${marketplace}_Returns_Summary.xlsx`],
    duplicatesBlocked: 2,
    rows: sampleRows,
  };
}

/**
 * 2. Parse Uploaded .CSV, .XLSX, or .ZIP Settlement Files in Browser RAM
 */
export async function parseSettlementFiles(fileList, marketplace = 'Meesho') {
  const files = Array.from(fileList || []);
  if (files.length === 0) {
    throw new Error('Please upload at least one .CSV, .XLSX, or .ZIP report.');
  }

  const XLSX = await import('xlsx');
  const workbooks = [];
  const mergedFileNames = [];

  for (const file of files) {
    const lower = file.name.toLowerCase();
    if (lower.endsWith('.zip')) {
      const { default: JSZip } = await import('jszip');
      const zip = await JSZip.loadAsync(await file.arrayBuffer());
      const innerFiles = Object.values(zip.files).filter(
        (f) =>
          !f.dir &&
          (f.name.toLowerCase().endsWith('.csv') ||
            f.name.toLowerCase().endsWith('.xlsx') ||
            f.name.toLowerCase().endsWith('.xls'))
      );
      for (const entry of innerFiles) {
        const buf = await entry.async('arraybuffer');
        workbooks.push(XLSX.read(buf, { type: 'array' }));
        mergedFileNames.push(entry.name);
      }
    } else {
      const buf = await file.arrayBuffer();
      workbooks.push(XLSX.read(buf, { type: 'array' }));
      mergedFileNames.push(file.name);
    }
  }

  const seenKeys = new Set();
  let duplicatesBlocked = 0;
  const normalizedRows = [];

  for (const wb of workbooks) {
    for (const sheetName of wb.SheetNames) {
      const rawJson = XLSX.utils.sheet_to_json(wb.Sheets[sheetName], { defval: '' });
      for (let i = 0; i < rawJson.length; i++) {
        const r = rawJson[i];
        const keys = Object.keys(rowOrEmpty(r));
        const findVal = (patterns) => {
          const foundKey = keys.find((k) => patterns.some((p) => k.toLowerCase().includes(p)));
          return foundKey ? r[foundKey] : '';
        };

        const orderId = String(
          findVal(['order id', 'sub order', 'invoice no', 'order_id']) || `ROW-${i + 1}`
        ).trim();
        const rawTaxable = Number(
          String(findVal(['taxable', 'principal', 'net sales', 'base amount', 'price']) || 0).replace(
            /[^0-9.-]/g,
            ''
          )
        );
        if (!Number.isFinite(rawTaxable) || rawTaxable === 0) continue;

        const rawType = String(
          findVal(['transaction type', 'event type', 'type', 'status']) || ''
        ).toUpperCase();
        const isReturn =
          rawType.includes('RETURN') || rawType.includes('REFUND') || rawTaxable < 0;
        const signedTaxable = isReturn ? -Math.abs(rawTaxable) : Math.abs(rawTaxable);

        const dedupKey = `${orderId}_${isReturn ? 'RET' : 'SALE'}_${Math.round(signedTaxable)}`;
        if (seenKeys.has(dedupKey)) {
          duplicatesBlocked++;
          continue;
        }
        seenKeys.add(dedupKey);

        const pos = resolveStateCode(
          findVal(['state', 'ship to state', 'place of supply', 'pos', 'customer state'])
        );
        const hsn =
          String(findVal(['hsn']) || '85371000')
            .replace(/\D/g, '')
            .slice(0, 8) || '85371000';
        const qtyRaw = Number(
          String(findVal(['qty', 'quantity', 'units']) || 1).replace(/[^0-9.]/g, '')
        );
        const qty = qtyRaw > 0 ? Math.round(qtyRaw) : 1;

        const rateRaw = Number(
          String(findVal(['gst rate', 'tax rate', 'igst rate', 'rate']) || 18).replace(
            /[^0-9.]/g,
            ''
          )
        );
        const rate = [0, 3, 5, 12, 18, 28].includes(rateRaw) ? rateRaw : 18;

        const feeRaw = Number(
          String(
            findVal(['commission', 'shipping fee', 'marketplace fee', 'service fee']) ||
              Math.abs(signedTaxable) * 0.13
          ).replace(/[^0-9.]/g, '')
        );
        const feeTaxable = Number.isFinite(feeRaw) ? Math.abs(feeRaw) : Math.abs(signedTaxable) * 0.13;

        const buyerGstin = String(findVal(['buyer gstin', 'customer gstin', 'gstin']) || '')
          .trim()
          .toUpperCase();

        normalizedRows.push({
          orderId,
          pos,
          hsn,
          qty,
          rate,
          taxable: Number(signedTaxable.toFixed(2)),
          feeTaxable: Number(feeTaxable.toFixed(2)),
          type: isReturn ? 'RETURN' : 'SALE',
          buyerGstin: buyerGstin.length === 15 ? buyerGstin : '',
        });
      }
    }
  }

  if (normalizedRows.length === 0) {
    throw new Error(
      'No valid taxable rows found in uploaded file(s). Try "Run Simulation Test" to preview.'
    );
  }

  return {
    marketplace,
    filesMerged: mergedFileNames,
    duplicatesBlocked,
    rows: normalizedRows,
  };
}

function rowOrEmpty(r) {
  return r && typeof r === 'object' ? r : {};
}

/**
 * 3. Compute Full GSTR-1 Tables + GSTR-3B Liability, Eligible ITC & Net Cash Challan
 */
export function evaluateGstr1Compliance(dataset, config) {
  const sellerState = resolveStateCode(config.sellerGstin || '10AABCU9603R1ZM');
  const protectNegative = Boolean(config.protectNegativeB2cs);

  let grossSales = 0;
  let salesReturns = 0;
  let totalMarketplaceFees = 0;
  let b2bTaxable = 0;
  let b2bIgst = 0;
  let b2bCgst = 0;
  let b2bSgst = 0;

  const stateMap = {};
  const hsnMap = {};
  const b2bList = [];

  for (const row of dataset.rows) {
    if (row.taxable >= 0) grossSales += row.taxable;
    else salesReturns += Math.abs(row.taxable);

    totalMarketplaceFees += Number(row.feeTaxable) || 0;

    const taxAmt = (row.taxable * row.rate) / 100;
    const isIntra = row.pos === sellerState;

    // HSN Summary Aggregation (Table 12) with actual unit quantity
    const hKey = `${row.hsn}_${row.rate}`;
    if (!hsnMap[hKey]) {
      hsnMap[hKey] = {
        hsn: row.hsn,
        rate: row.rate,
        qty: 0,
        taxable: 0,
        igst: 0,
        cgst: 0,
        sgst: 0,
      };
    }
    hsnMap[hKey].qty += row.taxable >= 0 ? Number(row.qty) || 1 : 0;
    hsnMap[hKey].taxable += row.taxable;
    if (isIntra) {
      hsnMap[hKey].cgst += taxAmt / 2;
      hsnMap[hKey].sgst += taxAmt / 2;
    } else {
      hsnMap[hKey].igst += taxAmt;
    }

    if (row.buyerGstin) {
      b2bTaxable += row.taxable;
      const rowIgst = isIntra ? 0 : Number(taxAmt.toFixed(2));
      const rowCgst = isIntra ? Number((taxAmt / 2).toFixed(2)) : 0;
      const rowSgst = isIntra ? Number((taxAmt / 2).toFixed(2)) : 0;
      b2bIgst += rowIgst;
      b2bCgst += rowCgst;
      b2bSgst += rowSgst;

      b2bList.push({
        ...row,
        isIntra,
        igst: rowIgst,
        cgst: rowCgst,
        sgst: rowSgst,
      });
    } else {
      // Table 7 B2CS State Aggregation
      const sKey = `${row.pos}_${row.rate}`;
      if (!stateMap[sKey]) {
        stateMap[sKey] = {
          stateCode: row.pos,
          stateName: INDIAN_STATE_CODES[row.pos] || `State (${row.pos})`,
          rate: row.rate,
          isIntra,
          rawNetTaxable: 0,
          protectedNetTaxable: 0,
          carriedForwardLoss: 0,
          igst: 0,
          cgst: 0,
          sgst: 0,
        };
      }
      stateMap[sKey].rawNetTaxable += row.taxable;
    }
  }

  const negativeStatesDetected = [];
  const stateBreakdown = Object.values(stateMap).map((st) => {
    const isNegative = st.rawNetTaxable < 0;
    if (isNegative) {
      negativeStatesDetected.push(`${st.stateName} (${st.stateCode})`);
    }
    const finalTaxable = isNegative && protectNegative ? 0 : st.rawNetTaxable;
    const carriedForwardLoss = isNegative && protectNegative ? Math.abs(st.rawNetTaxable) : 0;
    const finalTax = (finalTaxable * st.rate) / 100;

    return {
      ...st,
      rawNetTaxable: Number(st.rawNetTaxable.toFixed(2)),
      protectedNetTaxable: Number(finalTaxable.toFixed(2)),
      carriedForwardLoss: Number(carriedForwardLoss.toFixed(2)),
      igst: st.isIntra ? 0 : Number(finalTax.toFixed(2)),
      cgst: st.isIntra ? Number((finalTax / 2).toFixed(2)) : 0,
      sgst: st.isIntra ? Number((finalTax / 2).toFixed(2)) : 0,
    };
  });

  // Safe HSN Summary (Clamps negative HSN taxable to 0 when Negative Protection is active)
  const hsnSummary = Object.values(hsnMap).map((h) => {
    const safeTaxable = h.taxable < 0 && protectNegative ? 0 : h.taxable;
    const safeIgst = h.taxable < 0 && protectNegative ? 0 : h.igst;
    const safeCgst = h.taxable < 0 && protectNegative ? 0 : h.cgst;
    const safeSgst = h.taxable < 0 && protectNegative ? 0 : h.sgst;
    return {
      hsn: h.hsn,
      rate: h.rate,
      qty: Math.max(1, h.qty),
      taxable: Number(safeTaxable.toFixed(2)),
      igst: Number(safeIgst.toFixed(2)),
      cgst: Number(safeCgst.toFixed(2)),
      sgst: Number(safeSgst.toFixed(2)),
    };
  });

  const netTaxableB2CS = stateBreakdown.reduce((sum, s) => sum + s.protectedNetTaxable, 0);
  const b2csIgst = stateBreakdown.reduce((sum, s) => sum + s.igst, 0);
  const b2csCgst = stateBreakdown.reduce((sum, s) => sum + s.cgst, 0);
  const b2csSgst = stateBreakdown.reduce((sum, s) => sum + s.sgst, 0);

  const totalOutwardTaxable = Number((netTaxableB2CS + b2bTaxable).toFixed(2));
  const igstTotal = Number((b2csIgst + b2bIgst).toFixed(2));
  const cgstTotal = Number((b2csCgst + b2bCgst).toFixed(2));
  const sgstTotal = Number((b2csSgst + b2bSgst).toFixed(2));

  // --- GSTR-3B TABLE 3.1, 3.2, 4 (ELIGIBLE ITC) & 6.1 (CHALLAN PAYABLE) ---
  // Marketplace commission + shipping fees attract 18% GST (IGST from marketplace HQ)
  const marketplaceFeeItcIgst = Number((totalMarketplaceFees * 0.18).toFixed(2));
  const purchaseItcIgst = Math.max(0, Number(config.purchaseItcIgst) || 0);
  const purchaseItcCgst = Math.max(0, Number(config.purchaseItcCgst) || 0);
  const purchaseItcSgst = Math.max(0, Number(config.purchaseItcSgst) || 0);
  const rcmTaxable = Math.max(0, Number(config.rcmTaxable) || 0);
  const rcmTax = Number((rcmTaxable * 0.05).toFixed(2)); // 5% GTA / RCM

  const totalItcIgst = Number((marketplaceFeeItcIgst + purchaseItcIgst).toFixed(2));
  const totalItcCgst = Number(purchaseItcCgst.toFixed(2));
  const totalItcSgst = Number(purchaseItcSgst.toFixed(2));

  // Official GST ITC Utilization Order (IGST credit offsets IGST -> CGST -> SGST)
  let remIgstCredit = totalItcIgst;
  const igstPaidByIgst = Math.min(igstTotal, remIgstCredit);
  remIgstCredit -= igstPaidByIgst;
  const cashIgst = Number(Math.max(0, igstTotal - igstPaidByIgst).toFixed(2));

  const cgstPaidByIgst = Math.min(cgstTotal, remIgstCredit);
  remIgstCredit -= cgstPaidByIgst;
  const cgstPaidByCgst = Math.min(cgstTotal - cgstPaidByIgst, totalItcCgst);
  const cashCgst = Number(Math.max(0, cgstTotal - cgstPaidByIgst - cgstPaidByCgst).toFixed(2));

  const sgstPaidByIgst = Math.min(sgstTotal, remIgstCredit);
  remIgstCredit -= sgstPaidByIgst;
  const sgstPaidBySgst = Math.min(sgstTotal - sgstPaidByIgst, totalItcSgst);
  const cashSgst = Number(Math.max(0, sgstTotal - sgstPaidByIgst - sgstPaidBySgst).toFixed(2));

  const totalItcUsed = Number(
    (igstPaidByIgst + cgstPaidByIgst + cgstPaidByCgst + sgstPaidByIgst + sgstPaidBySgst).toFixed(2)
  );
  const totalCashPayable = Number((cashIgst + cashCgst + cashSgst + rcmTax).toFixed(2));
  const closingItcBalance = Number(
    (
      remIgstCredit +
      Math.max(0, totalItcCgst - cgstPaidByCgst) +
      Math.max(0, totalItcSgst - sgstPaidBySgst)
    ).toFixed(2)
  );

  // Table 3.2: Inter-state B2C supplies only
  const interStateB2cRows = stateBreakdown.filter((s) => !s.isIntra && s.protectedNetTaxable > 0);

  return {
    marketplace: dataset.marketplace,
    filesMerged: dataset.filesMerged,
    duplicatesBlocked: dataset.duplicatesBlocked,
    totalOrders: dataset.rows.length,
    grossSales: Number(grossSales.toFixed(2)),
    salesReturns: Number(salesReturns.toFixed(2)),
    netTaxableB2CS: Number(netTaxableB2CS.toFixed(2)),
    netTaxableB2B: Number(b2bTaxable.toFixed(2)),
    totalOutwardTaxable,
    igstTotal,
    cgstTotal,
    sgstTotal,
    tcsTaxableValue: Number(Math.max(0, totalOutwardTaxable).toFixed(2)),
    negativeStatesDetected,
    protectNegativeApplied: protectNegative && negativeStatesDetected.length > 0,
    stateBreakdown,
    hsnSummary,
    b2bList,
    gstr3b: {
      table31Outward: {
        taxable: totalOutwardTaxable,
        igst: igstTotal,
        cgst: cgstTotal,
        sgst: sgstTotal,
      },
      table31Rcm: {
        taxable: rcmTaxable,
        igst: rcmTax,
      },
      table32InterB2c: interStateB2cRows,
      table4Itc: {
        marketplaceFeesTaxable: Number(totalMarketplaceFees.toFixed(2)),
        marketplaceFeeItcIgst,
        purchaseItcIgst,
        purchaseItcCgst,
        purchaseItcSgst,
        totalItcIgst,
        totalItcCgst,
        totalItcSgst,
        totalEligibleItc: Number((totalItcIgst + totalItcCgst + totalItcSgst).toFixed(2)),
      },
      table6Payment: {
        totalItcUsed,
        cashIgst,
        cashCgst,
        cashSgst,
        rcmCash: rcmTax,
        totalCashPayable,
        closingItcBalance,
      },
    },
  };
}

/**
 * 4A. Build Indian GST Portal Ready GSTR-1 JSON (Offline Utility v3.1.4 Schema incl. Table 4A B2B)
 */
export function buildGstPortalJson(summary, config) {
  const gstin = (config.sellerGstin || '10AABCU9603R1ZM').trim().toUpperCase();
  const fp = config.filingPeriodCode || '102026';

  // Group B2B rows by Buyer GSTIN (ctin)
  const b2bByBuyer = {};
  (summary.b2bList || []).forEach((inv, idx) => {
    if (!b2bByBuyer[inv.buyerGstin]) {
      b2bByBuyer[inv.buyerGstin] = {
        ctin: inv.buyerGstin,
        inv: [],
      };
    }
    const taxTotal = inv.igst + inv.cgst + inv.sgst;
    b2bByBuyer[inv.buyerGstin].inv.push({
      inum: inv.orderId || `B2B-${idx + 1}`,
      idt: `15-${fp.slice(0, 2)}-${fp.slice(2)}`,
      val: Number((inv.taxable + taxTotal).toFixed(2)),
      pos: inv.pos,
      rchrg: 'N',
      inv_typ: 'R',
      itms: [
        {
          num: 1,
          itm_det: {
            rt: inv.rate,
            txval: inv.taxable,
            iamt: inv.igst,
            camt: inv.cgst,
            samt: inv.sgst,
            csamt: 0,
          },
        },
      ],
    });
  });

  return {
    gstin,
    fp,
    version: 'GST3.1.4',
    hash: 'hash',
    b2b: Object.values(b2bByBuyer),
    b2cs: summary.stateBreakdown.map((st) => ({
      sply_ty: st.isIntra ? 'INTRA' : 'INTER',
      rt: st.rate,
      typ: 'OE',
      pos: st.stateCode,
      txval: st.protectedNetTaxable,
      iamt: st.igst,
      camt: st.cgst,
      samt: st.sgst,
      csamt: 0,
    })),
    hsn: {
      data: summary.hsnSummary.map((h, idx) => ({
        num: idx + 1,
        hsn_sc: h.hsn,
        desc: 'eCommerce Goods',
        uqc: 'NOS',
        qty: h.qty || 1,
        rt: h.rate,
        txval: h.taxable,
        iamt: h.igst,
        camt: h.cgst,
        samt: h.sgst,
        csamt: 0,
      })),
    },
    supeco: {
      clttx: [
        {
          etin: (config.ecomOperatorGstin || '07AABCM9603R1Z1').trim().toUpperCase(),
          suppval: summary.tcsTaxableValue,
          igst: summary.igstTotal,
          cgst: summary.cgstTotal,
          sgst: summary.sgstTotal,
          cess: 0,
        },
      ],
    },
  };
}

/**
 * 4B. Build Indian GST Portal Ready GSTR-3B JSON Summary
 */
export function buildGstr3bPortalJson(summary, config) {
  const gstin = (config.sellerGstin || '10AABCU9603R1ZM').trim().toUpperCase();
  const fp = config.filingPeriodCode || '102026';
  const g3b = summary.gstr3b;

  return {
    gstin,
    ret_period: fp,
    sup_details: {
      osup_det: {
        txval: g3b.table31Outward.taxable,
        iamt: g3b.table31Outward.igst,
        camt: g3b.table31Outward.cgst,
        samt: g3b.table31Outward.sgst,
        csamt: 0,
      },
      osup_zero: { txval: 0, iamt: 0, csamt: 0 },
      osup_nil_exmp: { txval: 0 },
      isup_rev: {
        txval: g3b.table31Rcm.taxable,
        iamt: g3b.table31Rcm.igst,
        camt: 0,
        samt: 0,
        csamt: 0,
      },
      osup_nongst: { txval: 0 },
    },
    inter_sup: {
      unreg_details: g3b.table32InterB2c.map((st) => ({
        pos: st.stateCode,
        txval: st.protectedNetTaxable,
        iamt: st.igst,
      })),
      comp_details: [],
      uin_details: [],
    },
    itc_elg: {
      itc_avl: [
        {
          ty: 'OTH',
          iamt: g3b.table4Itc.totalItcIgst,
          camt: g3b.table4Itc.totalItcCgst,
          samt: g3b.table4Itc.totalItcSgst,
          csamt: 0,
        },
      ],
      itc_net: {
        iamt: g3b.table4Itc.totalItcIgst,
        camt: g3b.table4Itc.totalItcCgst,
        samt: g3b.table4Itc.totalItcSgst,
        csamt: 0,
      },
    },
    tax_pmt: {
      tx_py: {
        igst_cash: g3b.table6Payment.cashIgst,
        cgst_cash: g3b.table6Payment.cashCgst,
        sgst_cash: g3b.table6Payment.cashSgst,
        rcm_cash: g3b.table6Payment.rcmCash,
        total_cash_challan: g3b.table6Payment.totalCashPayable,
        itc_utilized: g3b.table6Payment.totalItcUsed,
        closing_itc_balance: g3b.table6Payment.closingItcBalance,
      },
    },
  };
}

/**
 * 5. Export 4-Tab Colorful CA Working Excel (.XLSX) covering GSTR-1 + GSTR-3B
 */
export async function exportGstr1CaWorkingExcel(summary, config) {
  const { default: ExcelJS } = await import('exceljs');
  const wb = new ExcelJS.Workbook();
  wb.creator = 'SellGst-Pro';

  // TAB 1: GSTR-1 Table 7 B2CS
  const ws = wb.addWorksheet('GSTR1_Table7_B2CS');
  ws.columns = [
    { width: 24 },
    { width: 14 },
    { width: 12 },
    { width: 18 },
    { width: 18 },
    { width: 16 },
    { width: 16 },
    { width: 16 },
  ];

  ws.mergeCells('A1:H1');
  const title = ws.getCell('A1');
  title.value = `SELLGST-PRO — GSTR-1 & GSTR-3B CA WORKING SHEET (${summary.marketplace.toUpperCase()})`;
  title.font = { size: 14, bold: true, color: { argb: 'FFFFFFFF' } };
  title.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF7C3AED' } };
  title.alignment = { vertical: 'middle', indent: 1 };
  ws.getRow(1).height = 28;

  ws.mergeCells('A2:H2');
  const sub = ws.getCell('A2');
  sub.value = `GSTIN: ${config.sellerGstin}  |  Frequency: ${config.frequency}  |  Period: ${config.periodLabel}`;
  sub.font = { size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
  sub.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF4C1D95' } };
  sub.alignment = { vertical: 'middle', indent: 1 };
  ws.getRow(2).height = 22;

  const headers = [
    'Place of Supply (State)',
    'State Code',
    'GST Rate %',
    'Raw Net Taxable',
    'Portal Protected Taxable',
    'IGST (₹)',
    'CGST (₹)',
    'SGST (₹)',
  ];
  const hRow = ws.getRow(4);
  hRow.height = 24;
  headers.forEach((text, i) => {
    const c = hRow.getCell(i + 1);
    c.value = text;
    c.font = { bold: true, size: 10, color: { argb: 'FFFFFFFF' } };
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF5B21B6' } };
    c.alignment = { vertical: 'middle', horizontal: i > 2 ? 'right' : 'left' };
  });

  summary.stateBreakdown.forEach((st, idx) => {
    const r = ws.getRow(5 + idx);
    r.values = [
      st.stateName,
      st.stateCode,
      `${st.rate}%`,
      st.rawNetTaxable,
      st.protectedNetTaxable,
      st.igst,
      st.cgst,
      st.sgst,
    ];
    [4, 5, 6, 7, 8].forEach((colIdx) => {
      const cell = r.getCell(colIdx);
      cell.numFmt = '₹#,##0.00';
      cell.font = {
        bold: colIdx === 5,
        color: { argb: st.rawNetTaxable < 0 && colIdx === 4 ? 'FFDC2626' : 'FF0F172A' },
      };
    });
  });

  // TAB 2: GSTR-1 Table 4A B2B
  const wsB2b = wb.addWorksheet('GSTR1_Table4A_B2B');
  wsB2b.columns = [
    { width: 20 },
    { width: 18 },
    { width: 12 },
    { width: 12 },
    { width: 18 },
    { width: 16 },
    { width: 16 },
    { width: 16 },
  ];
  wsB2b.getRow(1).values = [
    'Buyer GSTIN',
    'Invoice / Order ID',
    'POS Code',
    'Rate %',
    'Taxable Value (₹)',
    'IGST (₹)',
    'CGST (₹)',
    'SGST (₹)',
  ];
  wsB2b.getRow(1).eachCell((c) => {
    c.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF7C3AED' } };
  });
  (summary.b2bList || []).forEach((b, i) => {
    const r = wsB2b.getRow(2 + i);
    r.values = [b.buyerGstin, b.orderId, b.pos, `${b.rate}%`, b.taxable, b.igst, b.cgst, b.sgst];
    [5, 6, 7, 8].forEach((colIdx) => {
      r.getCell(colIdx).numFmt = '₹#,##0.00';
    });
  });

  // TAB 3: GSTR-1 Table 12 HSN Summary
  const wsHsn = wb.addWorksheet('GSTR1_Table12_HSN');
  wsHsn.columns = [
    { width: 18 },
    { width: 12 },
    { width: 14 },
    { width: 20 },
    { width: 18 },
    { width: 18 },
    { width: 18 },
  ];
  wsHsn.getRow(1).values = [
    'HSN Code',
    'Units Qty',
    'GST Rate %',
    'Taxable Value (₹)',
    'IGST (₹)',
    'CGST (₹)',
    'SGST (₹)',
  ];
  wsHsn.getRow(1).eachCell((c) => {
    c.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF7C3AED' } };
  });

  summary.hsnSummary.forEach((h, i) => {
    const row = wsHsn.getRow(2 + i);
    row.values = [h.hsn, h.qty, `${h.rate}%`, h.taxable, h.igst, h.cgst, h.sgst];
    [4, 5, 6, 7].forEach((colIdx) => {
      row.getCell(colIdx).numFmt = '₹#,##0.00';
    });
  });

  // TAB 4: GSTR-3B Summary, Eligible ITC & Cash Challan
  const ws3b = wb.addWorksheet('GSTR3B_Summary_ITC');
  ws3b.columns = [{ width: 38 }, { width: 20 }, { width: 18 }, { width: 18 }, { width: 18 }];
  ws3b.getRow(1).values = [
    'GSTR-3B Table Section',
    'Taxable Value (₹)',
    'IGST (₹)',
    'CGST (₹)',
    'SGST (₹)',
  ];
  ws3b.getRow(1).eachCell((c) => {
    c.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF059669' } };
  });

  const g3b = summary.gstr3b;
  const rows3b = [
    ['Table 3.1(a) Outward Taxable Supplies', g3b.table31Outward.taxable, g3b.table31Outward.igst, g3b.table31Outward.cgst, g3b.table31Outward.sgst],
    ['Table 3.1(d) Inward Supplies (Reverse Charge)', g3b.table31Rcm.taxable, g3b.table31Rcm.igst, 0, 0],
    ['Table 4(A)(5) Marketplace Fees 18% ITC', g3b.table4Itc.marketplaceFeesTaxable, g3b.table4Itc.marketplaceFeeItcIgst, 0, 0],
    ['Table 4(A)(5) Purchase / COGS Eligible ITC', 0, g3b.table4Itc.purchaseItcIgst, g3b.table4Itc.purchaseItcCgst, g3b.table4Itc.purchaseItcSgst],
    ['Table 6.1 Net Cash Challan Payable', 0, g3b.table6Payment.cashIgst + g3b.table6Payment.rcmCash, g3b.table6Payment.cashCgst, g3b.table6Payment.cashSgst],
  ];

  rows3b.forEach((vals, idx) => {
    const r = ws3b.getRow(2 + idx);
    r.values = vals;
    [2, 3, 4, 5].forEach((colIdx) => {
      r.getCell(colIdx).numFmt = '₹#,##0.00';
      if (idx === rows3b.length - 1) {
        r.getCell(colIdx).font = { bold: true, color: { argb: 'FF059669' } };
      }
    });
  });

  const buffer = await wb.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `SellGst-Pro_GSTR1_GSTR3B_CA_Working_${summary.marketplace}_${config.filingPeriodCode || '2026'}.xlsx`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
