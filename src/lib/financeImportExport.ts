import * as XLSX from 'xlsx';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { jsPDF } from 'jspdf';
import {
  cellId,
  evaluateWorkbook,
  formatCellValue,
  type FinanceSheet,
  type SheetCell,
} from './financeFormula';
import {
  computeFinanceAnalytics,
  formatMoney,
  type FinanceStore,
  type FinanceTransaction,
  type TransactionType,
} from './financeStore';

// Configure offline bundled PDF.js worker
pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

export interface ParsedSheetPreview {
  name: string;
  headers: string[];
  rows: string[][];
  sheet: FinanceSheet;
}

export interface DetectedColumnMap {
  dateCol: number;
  descriptionCol: number;
  amountCol: number;
  debitCol: number;
  creditCol: number;
  categoryCol: number;
  typeCol: number;
}

export interface ParsedImportResult {
  fileName: string;
  fileType: 'excel' | 'pdf';
  sheets: ParsedSheetPreview[];
  suggestedMap: DetectedColumnMap;
  rawPdfTransactions: Array<{
    date: string;
    description: string;
    amount: number;
    type: TransactionType;
    category: string;
  }>;
  pageCount?: number;
}

function normalizeDateString(raw: string): string {
  const s = String(raw ?? '').trim();
  if (!s) return new Date().toISOString().slice(0, 10);

  // Already YYYY-MM-DD
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;

  // Excel serial number (e.g., 45678)
  if (/^\d{5}(\.\d+)?$/.test(s)) {
    const serial = Number(s);
    const utcMs = Math.round((serial - 25569) * 86400 * 1000);
    const d = new Date(utcMs);
    if (!Number.isNaN(d.getTime())) return d.toISOString().slice(0, 10);
  }

  // DD/MM/YYYY or DD-MM-YYYY or MM/DD/YYYY
  const dmy = s.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})$/);
  if (dmy) {
    const a = Number(dmy[1]);
    const b = Number(dmy[2]);
    let y = Number(dmy[3]);
    if (y < 100) y += 2000;
    const day = a > 12 ? a : b > 12 ? b : a;
    const month = a > 12 ? b : b > 12 ? a : b;
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      return `${y}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    }
  }

  const parsed = new Date(s);
  if (!Number.isNaN(parsed.getTime())) {
    return `${parsed.getFullYear()}-${String(parsed.getMonth() + 1).padStart(2, '0')}-${String(parsed.getDate()).padStart(2, '0')}`;
  }
  return new Date().toISOString().slice(0, 10);
}

function parseAmount(raw: string): number {
  const cleaned = String(raw ?? '')
    .replace(/[$€£৳₹,\s]/g, '')
    .replace(/\(([\d.]+)\)/, '-$1');
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : NaN;
}

export function guessCategory(description: string, type: TransactionType): string {
  const d = description.toLowerCase();
  if (type === 'income') {
    if (/salary|payroll|wage/.test(d)) return 'Salary';
    if (/freelance|upwork|fiverr|client|invoice/.test(d)) return 'Freelance';
    if (/dividend|interest|profit|yield/.test(d)) return 'Dividends';
    if (/refund|cashback|reversal/.test(d)) return 'Refund';
    if (/gift|bonus|eid/.test(d)) return 'Gift';
    return 'Other Income';
  }
  if (/rent|landlord|apartment|mortgage|housing/.test(d)) return 'Housing';
  if (/grocery|supermarket|bazaar|shwapno|chaldal|meat|fish|vegetable|market/.test(d)) return 'Groceries';
  if (/restaurant|cafe|coffee|food|pizza|burger|dining|lunch|dinner|pathao food|foodpanda/.test(d)) return 'Dining';
  if (/uber|pathao|bus|train|flight|fuel|gas|petrol|transport|metro|rickshaw/.test(d)) return 'Transport';
  if (/electric|water|desco|wasa|internet|wifi|phone|mobile|recharge|utility|bill/.test(d)) return 'Utilities';
  if (/hospital|doctor|clinic|pharmacy|medicine|health|lab/.test(d)) return 'Health';
  if (/school|college|university|tuition|course|book|exam|study|udemy/.test(d)) return 'Education';
  if (/netflix|spotify|youtube|icloud|google|subscription|domain|hosting|software/.test(d)) return 'Subscriptions';
  if (/sadaqah|zakat|charity|donation|mosque|masjid|raudatul|orphan/.test(d)) return 'Sadaqah & Charity';
  if (/daraz|amazon|shop|store|clothes|mall|fashion/.test(d)) return 'Shopping';
  if (/loan|emi|credit card|debt|installment/.test(d)) return 'Debt Payment';
  return 'Other Expense';
}

export function detectColumnMap(headers: string[]): DetectedColumnMap {
  const map: DetectedColumnMap = {
    dateCol: -1,
    descriptionCol: -1,
    amountCol: -1,
    debitCol: -1,
    creditCol: -1,
    categoryCol: -1,
    typeCol: -1,
  };
  headers.forEach((h, i) => {
    const k = h.toLowerCase().trim();
    if (map.dateCol === -1 && /date|day|time|posted/.test(k)) map.dateCol = i;
    else if (map.descriptionCol === -1 && /desc|detail|narr|memo|note|merchant|title|item|particular/.test(k)) map.descriptionCol = i;
    else if (map.debitCol === -1 && /debit|withdraw|expense|paid|out/.test(k)) map.debitCol = i;
    else if (map.creditCol === -1 && /credit|deposit|income|received|in\b/.test(k)) map.creditCol = i;
    else if (map.amountCol === -1 && /amount|total|value|sum|price/.test(k)) map.amountCol = i;
    else if (map.categoryCol === -1 && /cat|group|tag|class/.test(k)) map.categoryCol = i;
    else if (map.typeCol === -1 && /type|kind|dr\/cr|direction/.test(k)) map.typeCol = i;
  });
  return map;
}

export function buildTransactionsFromSheet(
  headers: string[],
  rows: string[][],
  map: DetectedColumnMap,
  defaultAccountId: string,
  source: 'excel' | 'pdf'
): FinanceTransaction[] {
  const out: FinanceTransaction[] = [];
  const nowTs = Date.now();
  rows.forEach((row, rIdx) => {
    if (!row.some((c) => String(c ?? '').trim() !== '')) return;
    const rawDesc = map.descriptionCol >= 0 ? row[map.descriptionCol] ?? '' : row[1] ?? row[0] ?? '';
    const desc = String(rawDesc).trim();
    if (!desc || /^(total|subtotal|opening balance|closing balance|balance brought)/i.test(desc)) {
      return;
    }

    let amount = NaN;
    let type: TransactionType = 'expense';

    if (map.debitCol >= 0 || map.creditCol >= 0) {
      const debitVal = map.debitCol >= 0 ? parseAmount(row[map.debitCol] ?? '') : NaN;
      const creditVal = map.creditCol >= 0 ? parseAmount(row[map.creditCol] ?? '') : NaN;
      if (Number.isFinite(creditVal) && creditVal > 0) {
        amount = creditVal;
        type = 'income';
      } else if (Number.isFinite(debitVal) && debitVal > 0) {
        amount = debitVal;
        type = 'expense';
      }
    }

    if (!Number.isFinite(amount) && map.amountCol >= 0) {
      const rawAmt = parseAmount(row[map.amountCol] ?? '');
      if (Number.isFinite(rawAmt) && rawAmt !== 0) {
        amount = Math.abs(rawAmt);
        type = rawAmt >= 0 ? 'income' : 'expense';
        if (map.typeCol >= 0) {
          const tStr = String(row[map.typeCol] ?? '').toLowerCase();
          if (/inc|cr|credit|deposit|in/.test(tStr)) type = 'income';
          else if (/exp|dr|debit|withdraw|out/.test(tStr)) type = 'expense';
        } else if (rawAmt > 0 && /expense|paid|debit|rent|grocery|bill|food|uber/i.test(desc)) {
          type = 'expense';
        }
      }
    }

    if (!Number.isFinite(amount) || amount <= 0) return;

    const rawDate = map.dateCol >= 0 ? row[map.dateCol] ?? '' : '';
    const rawCat = map.categoryCol >= 0 ? String(row[map.categoryCol] ?? '').trim() : '';
    const category = rawCat || guessCategory(desc, type);

    out.push({
      id: `tx-${source}-${nowTs}-${rIdx}`,
      date: normalizeDateString(rawDate),
      description: desc.slice(0, 140),
      amount: Math.round(amount * 100) / 100,
      type,
      category,
      accountId: defaultAccountId,
      status: 'cleared',
      source,
      createdAt: nowTs + rIdx,
    });
  });
  void headers;
  return out;
}

export async function parseExcelWorkbookFile(file: File): Promise<ParsedImportResult> {
  const buf = await file.arrayBuffer();
  const wb = XLSX.read(buf, { type: 'array', cellFormula: true, cellNF: true, cellDates: false });

  const sheets: ParsedSheetPreview[] = wb.SheetNames.map((sheetName, sIdx) => {
    const ws = wb.Sheets[sheetName];
    const ref = ws['!ref'] ?? 'A1:A1';
    const range = XLSX.utils.decode_range(ref);
    const maxR = Math.min(range.e.r, 250);
    const maxC = Math.min(range.e.c, 26);

    const cells: Record<string, SheetCell> = {};
    const rowsMatrix: string[][] = [];

    for (let r = 0; r <= maxR; r += 1) {
      const rowArr: string[] = [];
      for (let c = 0; c <= maxC; c += 1) {
        const addr = XLSX.utils.encode_cell({ r, c });
        const cellObj = ws[addr] as XLSX.CellObject | undefined;
        let rawStr = '';
        let displayStr = '';
        if (cellObj) {
          if (cellObj.f) {
            rawStr = `=${cellObj.f}`;
            displayStr = cellObj.w ?? String(cellObj.v ?? rawStr);
          } else if (cellObj.v !== undefined && cellObj.v !== null) {
            rawStr = String(cellObj.v);
            displayStr = cellObj.w ?? rawStr;
          }
        }
        rowArr.push(displayStr);
        if (rawStr !== '') {
          cells[cellId(c, r)] = {
            raw: rawStr,
            bold: r === 0,
            align: typeof cellObj?.v === 'number' && !cellObj.f ? 'right' : 'left',
            bgColor: r === 0 ? 'rgba(16,185,129,0.14)' : undefined,
          };
        }
      }
      rowsMatrix.push(rowArr);
    }

    const headers = rowsMatrix[0] ?? [];
    const dataRows = rowsMatrix.slice(1).filter((r) => r.some((v) => v.trim() !== ''));
    const financeSheet: FinanceSheet = {
      id: `sheet-imp-${Date.now()}-${sIdx}`,
      name: sheetName.slice(0, 28) || `Sheet ${sIdx + 1}`,
      rowCount: Math.max(20, maxR + 6),
      colCount: Math.max(8, maxC + 2),
      colWidths: {},
      cells,
      frozenHeader: true,
    };

    return {
      name: sheetName,
      headers,
      rows: dataRows,
      sheet: financeSheet,
    };
  });

  const primary = sheets[0] ?? { headers: [], rows: [], name: 'Sheet1', sheet: { id: 's', name: 'Sheet1', rowCount: 15, colCount: 6, colWidths: {}, cells: {} } };
  return {
    fileName: file.name,
    fileType: 'excel',
    sheets,
    suggestedMap: detectColumnMap(primary.headers),
    rawPdfTransactions: [],
  };
}

export async function parsePdfStatementFile(file: File): Promise<ParsedImportResult> {
  const buf = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buf) });
  const pdf = await loadingTask.promise;

  const reconstructedLines: string[] = [];
  const extractedTx: ParsedImportResult['rawPdfTransactions'] = [];

  const dateRegex = /\b(\d{4}[-/]\d{1,2}[-/]\d{1,2}|\d{1,2}[-/.]\d{1,2}[-/.]\d{2,4}|\d{1,2}\s+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{2,4})\b/i;
  const amountRegex = /[-+]?(?:[$€£৳₹]\s*)?\d{1,3}(?:,\d{3})*(?:\.\d{2})|\b\d+\.\d{2}\b/g;

  for (let p = 1; p <= Math.min(pdf.numPages, 25); p += 1) {
    const page = await pdf.getPage(p);
    const content = await page.getTextContent();
    const byY = new Map<number, Array<{ x: number; text: string }>>();

    for (const item of content.items) {
      if (!('str' in item) || !item.str.trim()) continue;
      const yBucket = Math.round(item.transform[5] / 4) * 4;
      const x = item.transform[4];
      const bucket = byY.get(yBucket) ?? [];
      bucket.push({ x, text: item.str.trim() });
      byY.set(yBucket, bucket);
    }

    const sortedYs = [...byY.keys()].sort((a, b) => b - a);
    for (const y of sortedYs) {
      const segments = (byY.get(y) ?? []).sort((a, b) => a.x - b.x);
      const lineText = segments.map((s) => s.text).join('  ').trim();
      if (!lineText) continue;
      reconstructedLines.push(lineText);

      const dMatch = lineText.match(dateRegex);
      const amtMatches = [...lineText.matchAll(amountRegex)];
      if (dMatch && amtMatches.length > 0) {
        // Prefer the first transaction amount (last is often running balance when >=2 numbers exist)
        const chosenRaw =
          amtMatches.length >= 2 ? amtMatches[amtMatches.length - 2][0] : amtMatches[amtMatches.length - 1][0];
        const numeric = parseAmount(chosenRaw);
        if (!Number.isFinite(numeric) || numeric === 0) continue;

        const descCleaned = lineText
          .replace(dMatch[0], '')
          .replace(/\s{2,}/g, ' ')
          .replace(chosenRaw, '')
          .replace(/[$€£৳₹]/g, '')
          .trim()
          .slice(0, 110);
        if (!descCleaned || descCleaned.length < 2) continue;

        let type: TransactionType = numeric < 0 ? 'expense' : 'income';
        if (/\b(DR|DEBIT|WITHDRAWAL|PURCHASE|POS|ATM|FEE|CHARGE|PAYMENT)\b/i.test(lineText)) {
          type = 'expense';
        } else if (/\b(CR|CREDIT|DEPOSIT|SALARY|TRANSFER IN|REFUND)\b/i.test(lineText)) {
          type = 'income';
        } else if (numeric > 0 && !/salary|deposit|credit|refund|dividend/i.test(descCleaned)) {
          type = 'expense';
        }

        const absAmt = Math.abs(numeric);
        extractedTx.push({
          date: normalizeDateString(dMatch[0]),
          description: descCleaned,
          amount: Math.round(absAmt * 100) / 100,
          type,
          category: guessCategory(descCleaned, type),
        });
      }
    }
  }

  // Build an editable spreadsheet sheet from extracted transactions (or raw lines if none detected)
  const cells: Record<string, SheetCell> = {
    A1: { raw: 'Date', bold: true, bgColor: 'rgba(16,185,129,0.16)' },
    B1: { raw: 'Description', bold: true, bgColor: 'rgba(16,185,129,0.16)' },
    C1: { raw: 'Category', bold: true, bgColor: 'rgba(16,185,129,0.16)' },
    D1: { raw: 'Type', bold: true, align: 'center', bgColor: 'rgba(16,185,129,0.16)' },
    E1: { raw: 'Amount', bold: true, align: 'right', bgColor: 'rgba(16,185,129,0.16)' },
  };
  const rows: string[][] = [];

  if (extractedTx.length > 0) {
    extractedTx.forEach((tx, i) => {
      const r = i + 1;
      cells[cellId(0, r)] = { raw: tx.date };
      cells[cellId(1, r)] = { raw: tx.description };
      cells[cellId(2, r)] = { raw: tx.category };
      cells[cellId(3, r)] = { raw: tx.type, align: 'center' };
      cells[cellId(4, r)] = { raw: String(tx.amount), format: 'currency', align: 'right' };
      rows.push([tx.date, tx.description, tx.category, tx.type, String(tx.amount)]);
    });
    const totR = extractedTx.length + 1;
    cells[cellId(0, totR)] = { raw: 'Total Extracted', bold: true, bgColor: 'rgba(229,162,53,0.15)' };
    cells[cellId(4, totR)] = {
      raw: `=SUM(E2:E${totR})`,
      bold: true,
      format: 'currency',
      align: 'right',
      bgColor: 'rgba(229,162,53,0.15)',
    };
  } else {
    cells.A1 = { raw: 'Extracted PDF Text Line', bold: true, bgColor: 'rgba(79,134,232,0.16)' };
    reconstructedLines.slice(0, 120).forEach((line, i) => {
      cells[cellId(0, i + 1)] = { raw: line };
      rows.push([line, '', '', '', '']);
    });
  }

  const sheet: FinanceSheet = {
    id: `sheet-pdf-${Date.now()}`,
    name: file.name.replace(/\.pdf$/i, '').slice(0, 26) || 'PDF Import',
    rowCount: Math.max(20, rows.length + 6),
    colCount: 6,
    colWidths: { 0: 120, 1: 260, 2: 140, 3: 100, 4: 130 },
    cells,
    frozenHeader: true,
  };

  return {
    fileName: file.name,
    fileType: 'pdf',
    pageCount: pdf.numPages,
    sheets: [
      {
        name: sheet.name,
        headers: ['Date', 'Description', 'Category', 'Type', 'Amount'],
        rows,
        sheet,
      },
    ],
    suggestedMap: {
      dateCol: 0,
      descriptionCol: 1,
      categoryCol: 2,
      typeCol: 3,
      amountCol: 4,
      debitCol: -1,
      creditCol: -1,
    },
    rawPdfTransactions: extractedTx,
  };
}

export function downloadExcelTemplateXlsx(): void {
  const wb = XLSX.utils.book_new();
  const rows = [
    ['Date', 'Description', 'Category', 'Type', 'Amount', 'Note'],
    ['2027-01-01', 'Monthly Salary', 'Salary', 'income', 65000, 'Main deposit'],
    ['2027-01-03', 'Apartment Rent', 'Housing', 'expense', 18000, 'January rent'],
    ['2027-01-06', 'Weekly Groceries', 'Groceries', 'expense', 4500, 'Supermarket'],
    ['2027-01-10', 'Raudatul Quran Sadaqah', 'Sadaqah & Charity', 'expense', 3000, 'Monthly charity'],
  ];
  const ws = XLSX.utils.aoa_to_sheet(rows);
  ws['!cols'] = [{ wch: 14 }, { wch: 28 }, { wch: 18 }, { wch: 10 }, { wch: 12 }, { wch: 22 }];
  XLSX.utils.book_append_sheet(wb, ws, 'Transactions');
  XLSX.writeFile(wb, 'EchoFlow-Finance-Template.xlsx');
}

export function exportFinanceWorkbookXlsx(store: FinanceStore, selectedMonth: string): void {
  const wb = XLSX.utils.book_new();
  const analytics = computeFinanceAnalytics(store, selectedMonth);

  // Sheet 1: Summary
  const summaryRows = [
    ['EchoFlow Finance Summary', selectedMonth],
    ['Currency', store.currencyCode],
    [],
    ['Metric', 'Value'],
    ['Net Worth (All Accounts)', analytics.netWorth],
    ['Monthly Income', analytics.totalIncome],
    ['Monthly Expense', analytics.totalExpense],
    ['Net Cashflow', { f: 'B6-B7' }],
    ['Savings Rate (%)', analytics.savingsRate],
    ['Total Budget Limit', analytics.totalBudget],
  ];
  const wsSum = XLSX.utils.aoa_to_sheet(summaryRows);
  wsSum['!cols'] = [{ wch: 26 }, { wch: 18 }];
  XLSX.utils.book_append_sheet(wb, wsSum, 'Summary');

  // Sheet 2: Transactions Ledger
  const accMap = new Map(store.accounts.map((a) => [a.id, a.name]));
  const txRows: Array<Array<string | number>> = [
    ['Date', 'Description', 'Type', 'Category', 'Account', 'Amount', 'Status', 'Source', 'Note'],
    ...store.transactions.map((t) => [
      t.date,
      t.description,
      t.type,
      t.category,
      accMap.get(t.accountId) ?? t.accountId,
      t.type === 'expense' ? -t.amount : t.amount,
      t.status,
      t.source,
      t.note ?? '',
    ]),
  ];
  const wsTx = XLSX.utils.aoa_to_sheet(txRows);
  wsTx['!cols'] = [
    { wch: 13 },
    { wch: 28 },
    { wch: 10 },
    { wch: 18 },
    { wch: 16 },
    { wch: 14 },
    { wch: 10 },
    { wch: 10 },
    { wch: 22 },
  ];
  XLSX.utils.book_append_sheet(wb, wsTx, 'Transactions');

  // Sheet 3: Budgets
  const budgetRows: Array<Array<string | number>> = [
    ['Category', 'Monthly Limit', 'Spent This Month'],
    ...Object.entries(store.budgets).map(([cat, limit]) => {
      const spent = analytics.monthTx
        .filter((t) => t.type === 'expense' && t.category === cat)
        .reduce((a, b) => a + b.amount, 0);
      return [cat, limit, spent];
    }),
  ];
  const wsBud = XLSX.utils.aoa_to_sheet(budgetRows);
  wsBud['!cols'] = [{ wch: 22 }, { wch: 16 }, { wch: 18 }];
  XLSX.utils.book_append_sheet(wb, wsBud, 'Budgets');

  // Sheet 4+: Every custom Spreadsheet Sheet with formulas preserved!
  const evaluated = evaluateWorkbook(store.sheets);
  for (const sheet of store.sheets) {
    const ws: XLSX.WorkSheet = {};
    let maxR = 0;
    let maxC = 0;
    for (const [ref, cell] of Object.entries(sheet.cells)) {
      const decoded = XLSX.utils.decode_cell(ref);
      maxR = Math.max(maxR, decoded.r);
      maxC = Math.max(maxC, decoded.c);
      if (cell.raw.startsWith('=')) {
        const val = evaluated[sheet.id]?.[ref];
        ws[ref] = {
          t: typeof val === 'number' ? 'n' : 's',
          f: cell.raw.slice(1),
          v: val ?? '',
        };
      } else {
        const num = Number(cell.raw);
        const isNum = cell.raw.trim() !== '' && Number.isFinite(num);
        ws[ref] = isNum ? { t: 'n', v: num } : { t: 's', v: cell.raw };
      }
    }
    ws['!ref'] = XLSX.utils.encode_range({ s: { r: 0, c: 0 }, e: { r: maxR, c: maxC } });
    const safeName = sheet.name.replace(/[:\\/?*[\]]/g, '').slice(0, 31) || 'Sheet';
    XLSX.utils.book_append_sheet(wb, ws, wb.SheetNames.includes(safeName) ? `${safeName}_2`.slice(0, 31) : safeName);
  }

  XLSX.writeFile(wb, `EchoFlow-Finance-${selectedMonth}.xlsx`);
}

export function exportFinanceReportPdf(store: FinanceStore, selectedMonth: string): void {
  const analytics = computeFinanceAnalytics(store, selectedMonth);
  const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
  const sym = store.currencyCode === 'BDT' ? 'BDT ' : store.currencySymbol;

  doc.setFillColor(11, 20, 23);
  doc.rect(0, 0, 595, 110, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(22);
  doc.text('EchoFlow Finance Report', 40, 54);
  doc.setFontSize(11);
  doc.setTextColor(180, 210, 200);
  doc.text(`Period: ${selectedMonth}   ·   Currency: ${store.currencyCode}   ·   Local Private Vault`, 40, 78);

  doc.setTextColor(20, 24, 30);
  doc.setFontSize(13);
  doc.text('Monthly Snapshot', 40, 148);
  doc.setFontSize(11);
  doc.text(`Net Worth: ${formatMoney(analytics.netWorth, sym)}`, 40, 174);
  doc.text(`Income: ${formatMoney(analytics.totalIncome, sym)}`, 210, 174);
  doc.text(`Expense: ${formatMoney(analytics.totalExpense, sym)}`, 360, 174);
  doc.text(`Net Cashflow: ${formatMoney(analytics.netCashflow, sym)}`, 40, 198);
  doc.text(`Savings Rate: ${analytics.savingsRate}%`, 210, 198);
  doc.text(`Transactions: ${analytics.monthTx.length}`, 360, 198);

  doc.setFontSize(13);
  doc.text('Top Expense Categories', 40, 240);
  let y = 264;
  doc.setFontSize(10.5);
  analytics.sortedCategories.slice(0, 10).forEach((cat) => {
    doc.text(`${cat.name}`, 46, y);
    doc.text(`${formatMoney(cat.amount, sym)} (${cat.share.toFixed(1)}%)`, 380, y);
    y += 18;
  });

  doc.setFontSize(13);
  y += 18;
  doc.text('Recent Transactions', 40, y);
  y += 22;
  doc.setFontSize(9.5);
  analytics.monthTx.slice(0, 18).forEach((tx) => {
    if (y > 780) return;
    doc.text(tx.date, 46, y);
    doc.text(tx.description.slice(0, 36), 120, y);
    doc.text(tx.category, 330, y);
    doc.text(`${tx.type === 'expense' ? '-' : '+'}${formatMoney(tx.amount, sym)}`, 450, y);
    y += 16;
  });

  doc.save(`EchoFlow-Finance-Report-${selectedMonth}.pdf`);
}

// Re-export helper for quick UI previews
export { formatCellValue };
