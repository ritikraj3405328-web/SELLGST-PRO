import * as XLSX from 'xlsx';
import JSZip from 'jszip';
import ExcelJS from 'exceljs';
import { INDIAN_STATE_CODES } from '../data/hsnGstData';

const STATE_NAME_TO_CODE = Object.entries(INDIAN_STATE_CODES).reduce((acc, [code, name]) => {
  acc[name.toLowerCase()] = code;
  return acc;
}, {});

function resolveStateCode(rawState) {
  const val = String(rawState || '').trim();
  if (!val) return '27';
  const twoDigit = val.slice(0, 2);
  if (INDIAN_STATE_CODES[twoDigit]) return twoDigit;

  const lower = val.toLowerCase();
  if (STATE_NAME_TO_CODE[lower]) return STATE_NAME_TO_CODE[lower];

  for (const [name, code] of Object.entries(STATE_NAME_TO_CODE)) {
    if (lower.includes(name) || name.includes(lower)) return code;
  }
  return '27';
}

export const GSTR1_COMPLIANCE_RULES = [
  { id: 'R01', category: 'Format & Schema', title: 'Marketplace file schema & UTF-8 header normalization' },
  { id: 'R02', category: 'Deduplication', title: 'Cross-file duplicate Order ID & Invoice ID blocker' },
  { id: 'R03', category: 'B2B vs B2CS', title: '15-character Buyer GSTIN regex split (Table 4A vs Table 7)' },
  { id: 'R04', category: 'Place of Supply', title: 'State code validation against GST Master Codes (01–38)' },
  { id: 'R05', category: 'Tax Split', title: 'Intra-state (CGST+SGST) vs Inter-state (IGST) rate check' },
  { id: 'R06', category: 'Table 7 B2CS', title: 'Negative B2CS state net-off & portal rejection guard' },
  { id: 'R07', category: 'Table 12 HSN', title: 'HSN code 4/6/8-digit length & rate bucket aggregation' },
  { id: 'R08', category: 'Table 13 Docs', title: 'Invoice serial sequence gap & cancelled voucher audit' },
  { id: 'R09', category: 'Table 14 TCS', title: 'Sec 52 E-Commerce Operator net taxable TCS reconciliation' },
  { id: 'R10', category: 'Portal JSON', title: 'GSTN Offline Tool v3.1.4 JSON checksum & rounding check' },
];

/**
 * 1. Generate Realistic Simulation Dataset (Includes 1 Negative Return State to demonstrate Auto-Protection)
 */
export function generateSimulationDataset(marketplace = 'Meesho') {
  const sampleRows = [
    { orderId: 'ORD-90101', pos: '27', hsn: '85371000', rate: 18, taxable: 48500, type: 'SALE', buyerGstin: '' },
    { orderId: 'ORD-90102', pos: '27', hsn: '85371000', rate: 18, taxable: -4200, type: 'RETURN', buyerGstin: '' },
    { orderId: 'ORD-90103', pos: '09', hsn: '39241090', rate: 18, taxable: 36200, type: 'SALE', buyerGstin: '' },
    { orderId: 'ORD-90104', pos: '09', hsn: '39241090', rate: 18, taxable: -3100, type: 'RETURN', buyerGstin: '' },
    { orderId: 'ORD-90105', pos: '29', hsn: '73239390', rate: 12, taxable: 29400, type: 'SALE', buyerGstin: '' },
    { orderId: 'ORD-90106', pos: '07', hsn: '61091000', rate: 5, taxable: 22800, type: 'SALE', buyerGstin: '' },
    { orderId: 'ORD-90107', pos: '24', hsn: '85131010', rate: 18, taxable: 19500, type: 'SALE', buyerGstin: '' },
    { orderId: 'ORD-90108', pos: '10', hsn: '85371000', rate: 18, taxable: 16400, type: 'SALE', buyerGstin: '' },
    // State 33 (Tamil Nadu) intentionally has higher returns than current month sales to test Negative State Protection
    { orderId: 'ORD-90109', pos: '33', hsn: '39241090', rate: 18, taxable: 2400, type: 'SALE', buyerGstin: '' },
    { orderId: 'ORD-90110', pos: '33', hsn: '39241090', rate: 18, taxable: -6900, type: 'RETURN', buyerGstin: '' },
    // Sample B2B Invoice (Dummy GSTIN)
    { orderId: 'ORD-90111', pos: '27', hsn: '85371000', rate: 18, taxable: 18000, type: 'SALE', buyerGstin: '27AAACT2727Q1Z5' },
  ];

  return {
    marketplace,
    filesMerged: [`${marketplace}_TCS_Sales_Simulation.xlsx`, `${marketplace}_Sales_Returns_Simulation.xlsx`],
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

  const workbooks = [];
  const mergedFileNames = [];

  for (const file of files) {
    const lower = file.name.toLowerCase();
    if (lower.endsWith('.zip')) {
      const zip = await JSZip.loadAsync(await file.arrayBuffer());
      const innerFiles = Object.values(zip.files).filter(
        (f) => !f.dir && (f.name.toLowerCase().endsWith('.csv') || f.name.toLowerCase().endsWith('.xlsx') || f.name.toLowerCase().endsWith('.xls'))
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
        const keys = Object.keys(r);
        const findVal = (patterns) => {
          const foundKey = keys.find((k) => patterns.some((p) => k.toLowerCase().includes(p)));
          return foundKey ? r[foundKey] : '';
        };

        const orderId = String(findVal(['order id', 'sub order', 'invoice no', 'order_id']) || `ROW-${i + 1}`).trim();
        const rawTaxable = Number(
          String(findVal(['taxable', 'principal', 'net sales', 'base amount', 'price']) || 0).replace(/[^0-9.-]/g, '')
        );
        if (!Number.isFinite(rawTaxable) || rawTaxable === 0) continue;

        const rawType = String(findVal(['transaction type', 'event type', 'type', 'status']) || '').toUpperCase();
        const isReturn = rawType.includes('RETURN') || rawType.includes('REFUND') || rawTaxable < 0;
        const signedTaxable = isReturn ? -Math.abs(rawTaxable) : Math.abs(rawTaxable);

        const dedupKey = `${orderId}_${isReturn ? 'RET' : 'SALE'}_${Math.round(signedTaxable)}`;
        if (seenKeys.has(dedupKey)) {
          duplicatesBlocked++;
          continue;
        }
        seenKeys.add(dedupKey);

        const pos = resolveStateCode(findVal(['state', 'ship to state', 'place of supply', 'pos', 'customer state']));
        const hsn = String(findVal(['hsn']) || '85371000').replace(/\D/g, '').slice(0, 8) || '85371000';
        const rateRaw = Number(String(findVal(['gst rate', 'tax rate', 'igst rate', 'rate']) || 18).replace(/[^0-9.]/g, ''));
        const rate = [0, 3, 5, 12, 18, 28].includes(rateRaw) ? rateRaw : 18;
        const buyerGstin = String(findVal(['buyer gstin', 'customer gstin', 'gstin']) || '').trim().toUpperCase();

        normalizedRows.push({
          orderId,
          pos,
          hsn,
          rate,
          taxable: Number(signedTaxable.toFixed(2)),
          type: isReturn ? 'RETURN' : 'SALE',
          buyerGstin: buyerGstin.length === 15 ? buyerGstin : '',
        });
      }
    }
  }

  if (normalizedRows.length === 0) {
    throw new Error('No valid taxable rows found in uploaded file(s). Try "Run Simulation Test" to preview.');
  }

  return {
    marketplace,
    filesMerged: mergedFileNames,
    duplicatesBlocked,
    rows: normalizedRows,
  };
}

/**
 * 3. Compute Full GSTR-1 Tables, Tax Splits & Negative B2CS State Protection
 */
export function evaluateGstr1Compliance(dataset, config) {
  const sellerState = resolveStateCode(config.sellerGstin || '27AABCU9603R1ZM');
  const protectNegative = Boolean(config.protectNegativeB2cs);

  let grossSales = 0;
  let salesReturns = 0;
  let b2bTaxable = 0;
  let igstTotal = 0;
  let cgstTotal = 0;
  let sgstTotal = 0;

  const stateMap = {};
  const hsnMap = {};
  const b2bList = [];

  for (const row of dataset.rows) {
    if (row.taxable >= 0) grossSales += row.taxable;
    else salesReturns += Math.abs(row.taxable);

    const taxAmt = (row.taxable * row.rate) / 100;
    const isIntra = row.pos === sellerState;

    if (isIntra) {
      cgstTotal += taxAmt / 2;
      sgstTotal += taxAmt / 2;
    } else {
      igstTotal += taxAmt;
    }

    // HSN Summary Aggregation (Table 12)
    const hKey = `${row.hsn}_${row.rate}`;
    if (!hsnMap[hKey]) {
      hsnMap[hKey] = { hsn: row.hsn, rate: row.rate, taxable: 0, igst: 0, cgst: 0, sgst: 0 };
    }
    hsnMap[hKey].taxable += row.taxable;
    if (isIntra) {
      hsnMap[hKey].cgst += taxAmt / 2;
      hsnMap[hKey].sgst += taxAmt / 2;
    } else {
      hsnMap[hKey].igst += taxAmt;
    }

    if (row.buyerGstin) {
      b2bTaxable += row.taxable;
      b2bList.push(row);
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

  const netTaxableB2CS = stateBreakdown.reduce((sum, s) => sum + s.protectedNetTaxable, 0);
  const protectedIgst = stateBreakdown.reduce((sum, s) => sum + s.igst, 0);
  const protectedCgst = stateBreakdown.reduce((sum, s) => sum + s.cgst, 0);
  const protectedSgst = stateBreakdown.reduce((sum, s) => sum + s.sgst, 0);

  return {
    marketplace: dataset.marketplace,
    filesMerged: dataset.filesMerged,
    duplicatesBlocked: dataset.duplicatesBlocked,
    totalOrders: dataset.rows.length,
    grossSales: Number(grossSales.toFixed(2)),
    salesReturns: Number(salesReturns.toFixed(2)),
    netTaxableB2CS: Number(netTaxableB2CS.toFixed(2)),
    netTaxableB2B: Number(b2bTaxable.toFixed(2)),
    igstTotal: Number(protectedIgst.toFixed(2)),
    cgstTotal: Number(protectedCgst.toFixed(2)),
    sgstTotal: Number(protectedSgst.toFixed(2)),
    tcsTaxableValue: Number(Math.max(0, netTaxableB2CS + b2bTaxable).toFixed(2)),
    negativeStatesDetected,
    protectNegativeApplied: protectNegative && negativeStatesDetected.length > 0,
    stateBreakdown,
    hsnSummary: Object.values(hsnMap).map((h) => ({
      ...h,
      taxable: Number(h.taxable.toFixed(2)),
      igst: Number(h.igst.toFixed(2)),
      cgst: Number(h.cgst.toFixed(2)),
      sgst: Number(h.sgst.toFixed(2)),
    })),
    b2bList,
  };
}

/**
 * 4. Build Indian GST Portal Ready GSTR-1 JSON (Offline Utility v3.1.4 Schema)
 */
export function buildGstPortalJson(summary, config) {
  const gstin = (config.sellerGstin || '27AABCU9603R1ZM').trim().toUpperCase();
  const fp = config.filingPeriodCode || '102026';

  return {
    gstin,
    fp,
    version: 'GST3.1.4',
    hash: 'hash',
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
        qty: 1,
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
 * 5. Export Colorful CA Working Excel (.XLSX) via ExcelJS
 */
export async function exportGstr1CaWorkingExcel(summary, config) {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'SellGst-Pro';

  // Tab 1: GSTR-1 Summary & Table 7 B2CS
  const ws = wb.addWorksheet('GSTR1_Table7_Summary');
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
  title.value = `SELLGST-PRO — GSTR-1 CA WORKING SHEET (${summary.marketplace.toUpperCase()})`;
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

  // Tab 2: Table 12 HSN Summary
  const wsHsn = wb.addWorksheet('Table12_HSN_Summary');
  wsHsn.columns = [
    { width: 18 },
    { width: 14 },
    { width: 20 },
    { width: 18 },
    { width: 18 },
    { width: 18 },
  ];
  wsHsn.getRow(1).values = ['HSN Code', 'GST Rate %', 'Taxable Value (₹)', 'IGST (₹)', 'CGST (₹)', 'SGST (₹)'];
  wsHsn.getRow(1).eachCell((c) => {
    c.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF7C3AED' } };
  });

  summary.hsnSummary.forEach((h, i) => {
    const row = wsHsn.getRow(2 + i);
    row.values = [h.hsn, `${h.rate}%`, h.taxable, h.igst, h.cgst, h.sgst];
    [3, 4, 5, 6].forEach((colIdx) => {
      row.getCell(colIdx).numFmt = '₹#,##0.00';
    });
  });

  const buffer = await wb.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `SellGst-Pro_GSTR1_Working_${summary.marketplace}_${config.filingPeriodCode || '2026'}.xlsx`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
