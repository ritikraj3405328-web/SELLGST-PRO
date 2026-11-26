import ExcelJS from 'exceljs';

const COLORS = {
  purpleDark: 'FF4C1D95',
  purpleMain: 'FF7C3AED',
  purpleSoft: 'FFF5F3FF',
  purpleBorder: 'FFDDD6FE',
  emeraldText: 'FF059669',
  emeraldBg: 'FFDCFCE7',
  redText: 'FFDC2626',
  redBg: 'FFFEE2E2',
  amberText: 'FFD97706',
  amberBg: 'FFFEF3C7',
  slateDark: 'FF0F172A',
  slateMuted: 'FF475569',
  slateLight: 'FFF8FAFC',
  borderGray: 'FFE2E8F0',
  white: 'FFFFFFFF',
};

function styleThinBorder(cell, color = COLORS.borderGray) {
  cell.border = {
    top: { style: 'thin', color: { argb: color } },
    left: { style: 'thin', color: { argb: color } },
    bottom: { style: 'thin', color: { argb: color } },
    right: { style: 'thin', color: { argb: color } },
  };
}

/**
 * Export 2-Tab Colorful Executive Workbook (Tab 1: Overview, Tab 2: Action Plan)
 */
export async function exportExecutiveExcelReport(analyticsData, brandName = 'SellGst-Pro') {
  const wb = new ExcelJS.Workbook();
  wb.creator = brandName;
  wb.created = new Date();

  const k = analyticsData.kpis;

  // =========================================================================
  // TAB 1: OVERVIEW (Matches Google Sheets Screenshot Layout & Colors)
  // =========================================================================
  const wsOverview = wb.addWorksheet('Overview', {
    views: [{ showGridLines: true }],
  });

  wsOverview.columns = [
    { width: 28 },
    { width: 16 },
    { width: 22 },
    { width: 16 },
    { width: 22 },
    { width: 16 },
    { width: 22 },
    { width: 18 },
  ];

  // Row 1 & 2: Top Brand Purple Banner
  wsOverview.mergeCells('A1:H1');
  const titleCell = wsOverview.getCell('A1');
  titleCell.value = `${brandName.toUpperCase()} — EXECUTIVE RECONCILIATION REPORT`;
  titleCell.font = { name: 'Calibri', size: 15, bold: true, color: { argb: COLORS.white } };
  titleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.purpleMain } };
  titleCell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
  wsOverview.getRow(1).height = 30;

  wsOverview.mergeCells('A2:H2');
  const subCell = wsOverview.getCell('A2');
  subCell.value = `Executive Overview • ${analyticsData.label} • ${analyticsData.period}`;
  subCell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: COLORS.white } };
  subCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.purpleDark } };
  subCell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
  wsOverview.getRow(2).height = 22;

  // Row 4: Section Header - Key Metrics
  wsOverview.getCell('A4').value = 'Key Metrics';
  wsOverview.getCell('A4').font = { name: 'Calibri', size: 12, bold: true, color: { argb: COLORS.purpleMain } };

  // Helper to build 2-column KPI Card blocks across Rows 6-8 and 10-12
  const renderKpiCard = (startCol, endCol, labelRow, label, value, numFmt, colorArgb, subNote) => {
    wsOverview.mergeCells(`${startCol}${labelRow}:${endCol}${labelRow}`);
    wsOverview.mergeCells(`${startCol}${labelRow + 1}:${endCol}${labelRow + 1}`);
    wsOverview.mergeCells(`${startCol}${labelRow + 2}:${endCol}${labelRow + 2}`);

    const cLabel = wsOverview.getCell(`${startCol}${labelRow}`);
    cLabel.value = label;
    cLabel.font = { size: 9, bold: true, color: { argb: COLORS.slateMuted } };
    cLabel.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.slateLight } };

    const cVal = wsOverview.getCell(`${startCol}${labelRow + 1}`);
    cVal.value = value;
    if (numFmt) cVal.numFmt = numFmt;
    cVal.font = { size: 14, bold: true, color: { argb: colorArgb } };
    cVal.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.slateLight } };

    const cSub = wsOverview.getCell(`${startCol}${labelRow + 2}`);
    cSub.value = subNote;
    cSub.font = { size: 8, italic: true, color: { argb: COLORS.slateMuted } };
    cSub.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.slateLight } };

    [cLabel, cVal, cSub].forEach((c) => styleThinBorder(c));
  };

  renderKpiCard('A', 'B', 6, 'TOTAL ORDERS', k.totalOrders, '#,##0', COLORS.slateDark, 'Processed orders');
  renderKpiCard('C', 'D', 6, 'NET SETTLEMENT', k.netSettlement, '₹#,##0.00', COLORS.slateDark, 'Paid by marketplaces');
  renderKpiCard(
    'E',
    'F',
    6,
    'NET PROFIT',
    k.netProfit,
    '₹#,##0.00',
    k.netProfit >= 0 ? COLORS.emeraldText : COLORS.redText,
    `${k.netMarginPct}% net margin`
  );
  renderKpiCard(
    'G',
    'H',
    6,
    'RETURN RATE',
    k.returnRate / 100,
    '0.0%',
    k.returnRate > 15 ? COLORS.redText : COLORS.amberText,
    'RTO + Customer returns'
  );

  renderKpiCard('A', 'B', 10, 'TOTAL COGS', k.totalCogs, '₹#,##0.00', COLORS.slateDark, 'Product purchase cost');
  renderKpiCard('C', 'D', 10, 'AD SPEND', k.adSpend, '₹#,##0.00', COLORS.amberText, `${k.adSpendPct}% of revenue`);
  renderKpiCard('E', 'F', 10, 'GROSS PROFIT', k.grossProfit, '₹#,##0.00', COLORS.emeraldText, 'Settlement minus COGS');
  renderKpiCard(
    'G',
    'H',
    10,
    'AVG PROFIT / ORDER',
    k.avgProfitPerOrder,
    '₹#,##0.00',
    COLORS.emeraldText,
    'Per shipped order'
  );

  // Row 14-18: Combined Profit & Loss
  wsOverview.getCell('A14').value = 'Combined Profit & Loss';
  wsOverview.getCell('A14').font = { size: 12, bold: true, color: { argb: COLORS.purpleMain } };

  const pnlRows = [
    ['Revenue (net settlement paid by marketplaces)', k.netSettlement, COLORS.slateDark, false],
    ['Product cost (COGS)', -k.totalCogs, COLORS.redText, false],
    ['Advertising spend (incl. GST)', -k.adSpend, COLORS.amberText, false],
    ['Net Profit', k.netProfit, k.netProfit >= 0 ? COLORS.emeraldText : COLORS.redText, true],
  ];

  pnlRows.forEach(([label, val, color, isTotal], idx) => {
    const r = 15 + idx;
    wsOverview.mergeCells(`A${r}:F${r}`);
    wsOverview.mergeCells(`G${r}:H${r}`);

    const left = wsOverview.getCell(`A${r}`);
    left.value = label;
    left.font = { size: 10, bold: isTotal, color: { argb: isTotal ? COLORS.purpleDark : COLORS.slateDark } };

    const right = wsOverview.getCell(`G${r}`);
    right.value = val;
    right.numFmt = '₹#,##0.00';
    right.alignment = { horizontal: 'right' };
    right.font = { size: 10, bold: true, color: { argb: color } };

    if (isTotal) {
      left.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.purpleSoft } };
      right.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.purpleSoft } };
    }
    styleThinBorder(left);
    styleThinBorder(right);
  });

  // Row 20-31: Business Health Ratios
  wsOverview.getCell('A20').value = 'Business Health — the ratios an analyst reads first';
  wsOverview.getCell('A20').font = { size: 12, bold: true, color: { argb: COLORS.purpleMain } };

  const healthRatios = [
    ['Average Order Value (AOV)', k.avgOrderValue, '₹#,##0.00', COLORS.slateDark],
    ['Net profit per order', k.avgProfitPerOrder, '₹#,##0.00', COLORS.emeraldText],
    ['Gross margin (settlement - COGS)', k.grossMarginPct / 100, '0.0%', COLORS.emeraldText],
    ['Net margin', k.netMarginPct / 100, '0.0%', COLORS.emeraldText],
    ['COGS as % of settlement', k.cogsPct / 100, '0.0%', COLORS.slateDark],
    ['Ad spend as % of settlement', k.adSpendPct / 100, '0.0%', COLORS.amberText],
    ['Overall return rate', k.returnRate / 100, '0.0%', k.returnRate > 15 ? COLORS.redText : COLORS.amberText],
    ['Loss-making SKU drain (₹ lost on unprofitable SKUs)', -k.lossMakingSkuDrain, '₹#,##0.00', COLORS.redText],
    ['Top-10 SKUs share of all SKU profit', k.top10SkuSharePct / 100, '0.0%', COLORS.purpleMain],
    ['Revenue concentration (biggest SKU)', k.revenueConcentrationPct / 100, '0.0%', COLORS.slateDark],
    ['Active marketplaces / Profitable SKUs', `${k.activeMarketplacesCount} MPs / ${k.profitableSkusCount} SKUs`, null, COLORS.emeraldText],
  ];

  healthRatios.forEach(([metricLabel, metricVal, fmt, color], idx) => {
    const r = 21 + idx;
    wsOverview.mergeCells(`A${r}:F${r}`);
    wsOverview.mergeCells(`G${r}:H${r}`);

    const left = wsOverview.getCell(`A${r}`);
    left.value = metricLabel;
    left.font = { size: 10, color: { argb: COLORS.slateDark } };

    const right = wsOverview.getCell(`G${r}`);
    right.value = metricVal;
    if (fmt) right.numFmt = fmt;
    right.alignment = { horizontal: 'right' };
    right.font = { size: 10, bold: true, color: { argb: color } };

    if (idx % 2 === 1) {
      left.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.slateLight } };
      right.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.slateLight } };
    }
    styleThinBorder(left);
    styleThinBorder(right);
  });

  // Row 33-35: What this means for you
  wsOverview.getCell('A33').value = 'What this means for you';
  wsOverview.getCell('A33').font = { size: 12, bold: true, color: { argb: COLORS.purpleMain } };

  wsOverview.mergeCells('A34:H34');
  wsOverview.getCell('A34').value = `• Profitable SKUs: ${k.profitableSkusCount}   |   Loss-making SKUs: ${k.lossMakingSkusCount} (Drain: ₹${k.lossMakingSkuDrain.toLocaleString('en-IN')})`;
  wsOverview.getCell('A34').font = { size: 10, bold: true, color: { argb: COLORS.emeraldText } };

  wsOverview.mergeCells('A35:H35');
  wsOverview.getCell('A35').value = `• Advertising is ${k.adSpendPct}% of your net settlement — switch to Tab 2 ("Action Plan") for SKU-level fixes.`;
  wsOverview.getCell('A35').font = { size: 10, color: { argb: COLORS.slateMuted } };

  // =========================================================================
  // TAB 2: ACTION PLAN (SKU Performance & Priority Fixes)
  // =========================================================================
  const wsAction = wb.addWorksheet('Action Plan', {
    views: [{ showGridLines: true }],
  });

  wsAction.columns = [
    { width: 14 },
    { width: 28 },
    { width: 46 },
    { width: 48 },
  ];

  wsAction.mergeCells('A1:D1');
  const actBanner = wsAction.getCell('A1');
  actBanner.value = `${brandName.toUpperCase()} — PRIORITY PROFIT & RETURN ACTION PLAN`;
  actBanner.font = { size: 14, bold: true, color: { argb: COLORS.white } };
  actBanner.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.purpleMain } };
  actBanner.alignment = { vertical: 'middle', indent: 1 };
  wsAction.getRow(1).height = 28;

  const headers = ['Priority', 'SKU / Area', 'Detected Issue', 'Recommended Seller Action'];
  const headerRow = wsAction.getRow(3);
  headerRow.height = 24;
  headers.forEach((h, i) => {
    const cell = headerRow.getCell(i + 1);
    cell.value = h;
    cell.font = { size: 10, bold: true, color: { argb: COLORS.white } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.purpleDark } };
    cell.alignment = { vertical: 'middle', horizontal: i === 0 ? 'center' : 'left', indent: i === 0 ? 0 : 1 };
    styleThinBorder(cell, COLORS.purpleDark);
  });

  (analyticsData.actionItems || []).forEach((item, idx) => {
    const row = wsAction.getRow(4 + idx);
    row.height = 34;

    const pCell = row.getCell(1);
    pCell.value = item.priority;
    pCell.alignment = { vertical: 'middle', horizontal: 'center' };
    const pStyle =
      item.priority === 'HIGH'
        ? { fg: COLORS.redBg, text: COLORS.redText }
        : item.priority === 'MEDIUM'
        ? { fg: COLORS.amberBg, text: COLORS.amberText }
        : { fg: COLORS.emeraldBg, text: COLORS.emeraldText };
    pCell.font = { size: 10, bold: true, color: { argb: pStyle.text } };
    pCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: pStyle.fg } };

    const skuCell = row.getCell(2);
    skuCell.value = item.skuOrArea;
    skuCell.font = { size: 10, bold: true, color: { argb: COLORS.slateDark } };
    skuCell.alignment = { vertical: 'middle', wrapText: true };

    const issueCell = row.getCell(3);
    issueCell.value = item.issue;
    issueCell.font = { size: 10, color: { argb: COLORS.slateMuted } };
    issueCell.alignment = { vertical: 'middle', wrapText: true };

    const actCell = row.getCell(4);
    actCell.value = item.recommendedAction;
    actCell.font = { size: 10, bold: true, color: { argb: COLORS.emeraldText } };
    actCell.alignment = { vertical: 'middle', wrapText: true };

    [pCell, skuCell, issueCell, actCell].forEach((c) => styleThinBorder(c));
  });

  // Generate & trigger browser download
  const buffer = await wb.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const safeSlug = (analyticsData.key || 'combined').toUpperCase();
  link.href = url;
  link.download = `SellGst-Pro_Executive_${safeSlug}_${new Date().toISOString().slice(0, 10)}.xlsx`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
