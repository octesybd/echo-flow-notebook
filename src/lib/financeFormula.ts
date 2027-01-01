// Safe, offline Excel-grade formula engine (zero eval / zero new Function)

export type CellFormatKind = 'general' | 'currency' | 'accounting' | 'number' | 'percent' | 'date' | 'text';

export interface SheetCell {
  raw: string; // Either plain value or formula starting with "="
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  wrap?: boolean;
  align?: 'left' | 'center' | 'right';
  format?: CellFormatKind;
  bgColor?: string;
  textColor?: string;
}

export interface FinanceSheet {
  id: string;
  name: string;
  rowCount: number;
  colCount: number;
  colWidths: Record<number, number>;
  cells: Record<string, SheetCell>; // keyed by "A1", "B2", etc.
  frozenHeader?: boolean;
}

export type CellScalar = number | string | boolean | null;

export interface FormulaFunctionDoc {
  name: string;
  category: 'Math & Stats' | 'Financial' | 'Logic' | 'Lookup' | 'Text' | 'Date';
  syntax: string;
  description: string;
  example: string;
}

export const FORMULA_CATALOG: FormulaFunctionDoc[] = [
  { name: 'SUM', category: 'Math & Stats', syntax: 'SUM(range | val1, ...)', description: 'Adds all numbers in a range or list.', example: '=SUM(B2:B10)' },
  { name: 'AVERAGE', category: 'Math & Stats', syntax: 'AVERAGE(range | val1, ...)', description: 'Arithmetic mean of numeric values.', example: '=AVERAGE(B2:B10)' },
  { name: 'MEDIAN', category: 'Math & Stats', syntax: 'MEDIAN(range)', description: 'Middle numeric value in a range.', example: '=MEDIAN(B2:B10)' },
  { name: 'MIN', category: 'Math & Stats', syntax: 'MIN(range | val1, ...)', description: 'Smallest numeric value.', example: '=MIN(B2:B10)' },
  { name: 'MAX', category: 'Math & Stats', syntax: 'MAX(range | val1, ...)', description: 'Largest numeric value.', example: '=MAX(B2:B10)' },
  { name: 'COUNT', category: 'Math & Stats', syntax: 'COUNT(range)', description: 'Counts cells containing numbers.', example: '=COUNT(B2:B10)' },
  { name: 'COUNTA', category: 'Math & Stats', syntax: 'COUNTA(range)', description: 'Counts non-empty cells.', example: '=COUNTA(A2:A10)' },
  { name: 'PRODUCT', category: 'Math & Stats', syntax: 'PRODUCT(range | val1, ...)', description: 'Multiplies all numbers together.', example: '=PRODUCT(B2:C2)' },
  { name: 'SUMPRODUCT', category: 'Math & Stats', syntax: 'SUMPRODUCT(range1, range2)', description: 'Sum of element-wise products.', example: '=SUMPRODUCT(B2:B5, C2:C5)' },
  { name: 'STDEV', category: 'Math & Stats', syntax: 'STDEV(range)', description: 'Sample standard deviation.', example: '=STDEV(B2:B10)' },
  { name: 'ROUND', category: 'Math & Stats', syntax: 'ROUND(number, digits)', description: 'Rounds to a specified decimal count.', example: '=ROUND(B2, 2)' },
  { name: 'ROUNDUP', category: 'Math & Stats', syntax: 'ROUNDUP(number, digits)', description: 'Rounds away from zero.', example: '=ROUNDUP(B2, 0)' },
  { name: 'ROUNDDOWN', category: 'Math & Stats', syntax: 'ROUNDDOWN(number, digits)', description: 'Rounds toward zero.', example: '=ROUNDDOWN(B2, 0)' },
  { name: 'ABS', category: 'Math & Stats', syntax: 'ABS(number)', description: 'Absolute value.', example: '=ABS(B2-C2)' },
  { name: 'POWER', category: 'Math & Stats', syntax: 'POWER(number, power)', description: 'Raises number to a power.', example: '=POWER(1.08, 5)' },
  { name: 'SQRT', category: 'Math & Stats', syntax: 'SQRT(number)', description: 'Square root of a number.', example: '=SQRT(144)' },
  { name: 'MOD', category: 'Math & Stats', syntax: 'MOD(number, divisor)', description: 'Remainder after division.', example: '=MOD(17, 5)' },
  { name: 'INT', category: 'Math & Stats', syntax: 'INT(number)', description: 'Rounds down to nearest integer.', example: '=INT(B2)' },
  { name: 'PMT', category: 'Financial', syntax: 'PMT(rate, nper, pv, [fv], [type])', description: 'Periodic loan or EMI payment.', example: '=PMT(0.09/12, 60, -500000)' },
  { name: 'FV', category: 'Financial', syntax: 'FV(rate, nper, pmt, [pv], [type])', description: 'Future value of investment/SIP.', example: '=FV(0.08/12, 120, -10000, 0)' },
  { name: 'PV', category: 'Financial', syntax: 'PV(rate, nper, pmt, [fv], [type])', description: 'Present value of future payments.', example: '=PV(0.08/12, 60, -15000)' },
  { name: 'NPV', category: 'Financial', syntax: 'NPV(rate, value1, ...)', description: 'Net present value of cash flows.', example: '=NPV(0.10, B2:B6)' },
  { name: 'IRR', category: 'Financial', syntax: 'IRR(range, [guess])', description: 'Internal rate of return for cash flows.', example: '=IRR(B2:B6)' },
  { name: 'COMPOUND', category: 'Financial', syntax: 'COMPOUND(principal, rate, years, [n])', description: 'Compound growth ending balance.', example: '=COMPOUND(100000, 0.09, 10, 12)' },
  { name: 'IF', category: 'Logic', syntax: 'IF(cond, true_val, false_val)', description: 'Conditional branching.', example: '=IF(B2>C2, "Over", "OK")' },
  { name: 'IFS', category: 'Logic', syntax: 'IFS(cond1, val1, cond2, val2, ...)', description: 'Multiple conditional branches.', example: '=IFS(B2>=90, "A", B2>=75, "B", TRUE, "C")' },
  { name: 'IFERROR', category: 'Logic', syntax: 'IFERROR(value, fallback)', description: 'Returns fallback if formula errors.', example: '=IFERROR(B2/C2, 0)' },
  { name: 'SUMIF', category: 'Logic', syntax: 'SUMIF(range, criteria, [sum_range])', description: 'Sums cells matching a condition.', example: '=SUMIF(A2:A10, "Food", C2:C10)' },
  { name: 'COUNTIF', category: 'Logic', syntax: 'COUNTIF(range, criteria)', description: 'Counts cells matching a condition.', example: '=COUNTIF(A2:A10, ">500")' },
  { name: 'AVERAGEIF', category: 'Logic', syntax: 'AVERAGEIF(range, criteria, [avg_range])', description: 'Averages cells matching a condition.', example: '=AVERAGEIF(A2:A10, "Food", C2:C10)' },
  { name: 'AND', category: 'Logic', syntax: 'AND(cond1, cond2, ...)', description: 'TRUE if every argument is true.', example: '=AND(B2>0, C2>0)' },
  { name: 'OR', category: 'Logic', syntax: 'OR(cond1, cond2, ...)', description: 'TRUE if any argument is true.', example: '=OR(B2>100, C2>100)' },
  { name: 'NOT', category: 'Logic', syntax: 'NOT(cond)', description: 'Inverts a logical value.', example: '=NOT(B2=0)' },
  { name: 'VLOOKUP', category: 'Lookup', syntax: 'VLOOKUP(lookup, range, col_idx, [exact])', description: 'Finds value in first column and returns column.', example: '=VLOOKUP("Rent", A2:C10, 2, FALSE)' },
  { name: 'INDEX', category: 'Lookup', syntax: 'INDEX(range, row_num, [col_num])', description: 'Returns value at row/col position.', example: '=INDEX(A2:C10, 2, 3)' },
  { name: 'MATCH', category: 'Lookup', syntax: 'MATCH(lookup, range, [match_type])', description: 'Returns 1-based position in range.', example: '=MATCH("Rent", A2:A10, 0)' },
  { name: 'CONCAT', category: 'Text', syntax: 'CONCAT(text1, text2, ...)', description: 'Joins text values together.', example: '=CONCAT(A2, " - ", B2)' },
  { name: 'UPPER', category: 'Text', syntax: 'UPPER(text)', description: 'Converts text to uppercase.', example: '=UPPER(A2)' },
  { name: 'LOWER', category: 'Text', syntax: 'LOWER(text)', description: 'Converts text to lowercase.', example: '=LOWER(A2)' },
  { name: 'TRIM', category: 'Text', syntax: 'TRIM(text)', description: 'Removes extra spaces.', example: '=TRIM(A2)' },
  { name: 'LEN', category: 'Text', syntax: 'LEN(text)', description: 'Character length of text.', example: '=LEN(A2)' },
  { name: 'LEFT', category: 'Text', syntax: 'LEFT(text, count)', description: 'First N characters.', example: '=LEFT(A2, 4)' },
  { name: 'RIGHT', category: 'Text', syntax: 'RIGHT(text, count)', description: 'Last N characters.', example: '=RIGHT(A2, 4)' },
  { name: 'MID', category: 'Text', syntax: 'MID(text, start, count)', description: 'Substring starting at 1-based index.', example: '=MID(A2, 2, 3)' },
  { name: 'TODAY', category: 'Date', syntax: 'TODAY()', description: 'Current date (YYYY-MM-DD).', example: '=TODAY()' },
  { name: 'YEAR', category: 'Date', syntax: 'YEAR(date)', description: 'Extracts 4-digit year.', example: '=YEAR(A2)' },
  { name: 'MONTH', category: 'Date', syntax: 'MONTH(date)', description: 'Extracts month number (1–12).', example: '=MONTH(A2)' },
  { name: 'DAY', category: 'Date', syntax: 'DAY(date)', description: 'Extracts day of month (1–31).', example: '=DAY(A2)' },
  // ── Expanded Math & Stats ──
  { name: 'VAR', category: 'Math & Stats', syntax: 'VAR(range)', description: 'Sample variance of values.', example: '=VAR(B2:B10)' },
  { name: 'SUMSQ', category: 'Math & Stats', syntax: 'SUMSQ(val1, ...)', description: 'Sum of squares of arguments.', example: '=SUMSQ(B2:B6)' },
  { name: 'LARGE', category: 'Math & Stats', syntax: 'LARGE(range, k)', description: 'k-th largest number in a range.', example: '=LARGE(B2:B10, 2)' },
  { name: 'SMALL', category: 'Math & Stats', syntax: 'SMALL(range, k)', description: 'k-th smallest number in a range.', example: '=SMALL(B2:B10, 2)' },
  { name: 'RANK', category: 'Math & Stats', syntax: 'RANK(number, range, [order])', description: 'Rank of a number (0=desc, 1=asc).', example: '=RANK(B2, B2:B10, 0)' },
  { name: 'PERCENTILE', category: 'Math & Stats', syntax: 'PERCENTILE(range, k)', description: 'k-th percentile (0 to 1).', example: '=PERCENTILE(B2:B10, 0.9)' },
  { name: 'QUARTILE', category: 'Math & Stats', syntax: 'QUARTILE(range, q)', description: 'Quartile (0–4) of a dataset.', example: '=QUARTILE(B2:B10, 3)' },
  { name: 'LN', category: 'Math & Stats', syntax: 'LN(number)', description: 'Natural logarithm (base e).', example: '=LN(10)' },
  { name: 'LOG', category: 'Math & Stats', syntax: 'LOG(number, [base])', description: 'Logarithm to specified base.', example: '=LOG(100, 10)' },
  { name: 'LOG10', category: 'Math & Stats', syntax: 'LOG10(number)', description: 'Base-10 logarithm.', example: '=LOG10(1000)' },
  { name: 'EXP', category: 'Math & Stats', syntax: 'EXP(number)', description: 'Raises e to a power.', example: '=EXP(1)' },
  { name: 'PI', category: 'Math & Stats', syntax: 'PI()', description: 'Returns constant π (3.14159…).', example: '=PI()' },
  { name: 'SIGN', category: 'Math & Stats', syntax: 'SIGN(number)', description: 'Returns 1, 0, or -1 for sign.', example: '=SIGN(B2-C2)' },
  { name: 'EVEN', category: 'Math & Stats', syntax: 'EVEN(number)', description: 'Rounds away from zero to even.', example: '=EVEN(3.2)' },
  { name: 'ODD', category: 'Math & Stats', syntax: 'ODD(number)', description: 'Rounds away from zero to odd.', example: '=ODD(4.1)' },
  { name: 'MROUND', category: 'Math & Stats', syntax: 'MROUND(number, multiple)', description: 'Rounds to nearest multiple.', example: '=MROUND(127, 5)' },
  { name: 'CEILING', category: 'Math & Stats', syntax: 'CEILING(number, [sig])', description: 'Rounds up to nearest multiple.', example: '=CEILING(122, 10)' },
  { name: 'FLOOR', category: 'Math & Stats', syntax: 'FLOOR(number, [sig])', description: 'Rounds down to nearest multiple.', example: '=FLOOR(129, 10)' },
  { name: 'RANDBETWEEN', category: 'Math & Stats', syntax: 'RANDBETWEEN(min, max)', description: 'Random integer in range.', example: '=RANDBETWEEN(100, 999)' },
  // ── Expanded Financial ──
  { name: 'RATE', category: 'Financial', syntax: 'RATE(nper, pmt, pv, [fv])', description: 'Periodic interest rate of a loan.', example: '=RATE(60, -10379, 500000)' },
  { name: 'NPER', category: 'Financial', syntax: 'NPER(rate, pmt, pv, [fv])', description: 'Number of periods to pay off loan.', example: '=NPER(0.09/12, -15000, 500000)' },
  { name: 'SLN', category: 'Financial', syntax: 'SLN(cost, salvage, life)', description: 'Straight-line depreciation.', example: '=SLN(100000, 10000, 5)' },
  { name: 'DB', category: 'Financial', syntax: 'DB(cost, salvage, life, period)', description: 'Declining balance depreciation.', example: '=DB(100000, 10000, 5, 1)' },
  { name: 'EFFECT', category: 'Financial', syntax: 'EFFECT(nominal_rate, npery)', description: 'Effective annual interest rate.', example: '=EFFECT(0.09, 12)' },
  { name: 'NOMINAL', category: 'Financial', syntax: 'NOMINAL(effect_rate, npery)', description: 'Nominal annual interest rate.', example: '=NOMINAL(0.0938, 12)' },
  { name: 'CAGR', category: 'Financial', syntax: 'CAGR(start, end, years)', description: 'Compound annual growth rate.', example: '=CAGR(100000, 250000, 5)' },
  { name: 'ROI', category: 'Financial', syntax: 'ROI(gain, cost)', description: 'Return on investment ratio.', example: '=ROI(125000, 100000)' },
  { name: 'PCTCHANGE', category: 'Financial', syntax: 'PCTCHANGE(old_val, new_val)', description: 'Percentage change between values.', example: '=PCTCHANGE(B2, C2)' },
  { name: 'SIP', category: 'Financial', syntax: 'SIP(monthly, annual_rate, years)', description: 'Future value of monthly SIP.', example: '=SIP(10000, 0.10, 10)' },
  { name: 'EMI', category: 'Financial', syntax: 'EMI(principal, annual_rate, months)', description: 'Positive monthly loan EMI.', example: '=EMI(500000, 0.09, 60)' },
  // ── Expanded Logic ──
  { name: 'IFNA', category: 'Logic', syntax: 'IFNA(value, fallback)', description: 'Fallback only if value is #N/A.', example: '=IFNA(VLOOKUP("Rent",A2:B9,2), 0)' },
  { name: 'SWITCH', category: 'Logic', syntax: 'SWITCH(expr, k1, v1, ..., [def])', description: 'Matches expression against cases.', example: '=SWITCH(A2, "Paid", 1, "Pending", 0, -1)' },
  { name: 'XOR', category: 'Logic', syntax: 'XOR(cond1, cond2, ...)', description: 'TRUE if odd count are true.', example: '=XOR(B2>0, C2>0)' },
  { name: 'ISBLANK', category: 'Logic', syntax: 'ISBLANK(value)', description: 'TRUE if cell is empty.', example: '=ISBLANK(B2)' },
  { name: 'ISNUMBER', category: 'Logic', syntax: 'ISNUMBER(value)', description: 'TRUE if value is numeric.', example: '=ISNUMBER(B2)' },
  { name: 'ISTEXT', category: 'Logic', syntax: 'ISTEXT(value)', description: 'TRUE if value is text.', example: '=ISTEXT(A2)' },
  { name: 'ISERROR', category: 'Logic', syntax: 'ISERROR(value)', description: 'TRUE if formula errored.', example: '=ISERROR(B2/C2)' },
  // ── Expanded Lookup ──
  { name: 'XLOOKUP', category: 'Lookup', syntax: 'XLOOKUP(val, lookup_arr, return_arr, [not_found])', description: 'Modern flexible column lookup.', example: '=XLOOKUP("Rent", A2:A10, C2:C10, 0)' },
  { name: 'HLOOKUP', category: 'Lookup', syntax: 'HLOOKUP(val, range, row_idx)', description: 'Horizontal lookup across row 1.', example: '=HLOOKUP("Total", A1:F5, 3)' },
  { name: 'CHOOSE', category: 'Lookup', syntax: 'CHOOSE(index, v1, v2, ...)', description: 'Picks item by 1-based index.', example: '=CHOOSE(2, "Low", "Medium", "High")' },
  // ── Expanded Text ──
  { name: 'PROPER', category: 'Text', syntax: 'PROPER(text)', description: 'Capitalizes Each Word.', example: '=PROPER(A2)' },
  { name: 'SUBSTITUTE', category: 'Text', syntax: 'SUBSTITUTE(text, old, new)', description: 'Replaces occurrences of text.', example: '=SUBSTITUTE(A2, " ", "-")' },
  { name: 'FIND', category: 'Text', syntax: 'FIND(sub, text, [start])', description: '1-based position (case-sensitive).', example: '=FIND("a", A2)' },
  { name: 'SEARCH', category: 'Text', syntax: 'SEARCH(sub, text, [start])', description: '1-based position (ignore case).', example: '=SEARCH("rent", A2)' },
  { name: 'REPT', category: 'Text', syntax: 'REPT(text, times)', description: 'Repeats text N times.', example: '=REPT("★", 5)' },
  { name: 'TEXTJOIN', category: 'Text', syntax: 'TEXTJOIN(delim, ignore_empty, range)', description: 'Joins cells with delimiter.', example: '=TEXTJOIN(", ", TRUE, A2:A5)' },
  { name: 'VALUE', category: 'Text', syntax: 'VALUE(text)', description: 'Converts numeric text to number.', example: '=VALUE("1,250.50")' },
  { name: 'TEXT', category: 'Text', syntax: 'TEXT(val, format)', description: 'Formats number ("0.00", "0%", "$#,##0").', example: '=TEXT(B2, "$#,##0")' },
  // ── Expanded Date ──
  { name: 'DATE', category: 'Date', syntax: 'DATE(year, month, day)', description: 'Builds ISO date string.', example: '=DATE(2027, 2, 8)' },
  { name: 'DAYS', category: 'Date', syntax: 'DAYS(end_date, start_date)', description: 'Number of days between dates.', example: '=DAYS("2027-02-08", TODAY())' },
  { name: 'EDATE', category: 'Date', syntax: 'EDATE(start_date, months)', description: 'Adds/subtracts N months.', example: '=EDATE(TODAY(), 3)' },
  { name: 'EOMONTH', category: 'Date', syntax: 'EOMONTH(start_date, months)', description: 'Last day of month offset.', example: '=EOMONTH(TODAY(), 0)' },
  { name: 'WEEKDAY', category: 'Date', syntax: 'WEEKDAY(date)', description: 'Day of week (1=Sun to 7=Sat).', example: '=WEEKDAY(TODAY())' },
  { name: 'NETWORKDAYS', category: 'Date', syntax: 'NETWORKDAYS(start, end)', description: 'Weekdays between two dates.', example: '=NETWORKDAYS("2027-01-01", "2027-01-31")' },
];

export function colIndexToLabel(idx: number): string {
  let n = idx;
  let label = '';
  while (n >= 0) {
    label = String.fromCharCode((n % 26) + 65) + label;
    n = Math.floor(n / 26) - 1;
  }
  return label;
}

export function labelToColIndex(label: string): number {
  const clean = label.toUpperCase().replace(/\$/g, '');
  let idx = 0;
  for (let i = 0; i < clean.length; i += 1) {
    idx = idx * 26 + (clean.charCodeAt(i) - 64);
  }
  return idx - 1;
}

export function cellId(colIdx: number, rowIdx: number): string {
  return `${colIndexToLabel(colIdx)}${rowIdx + 1}`;
}

export function parseCellId(id: string): { col: number; row: number } | null {
  const m = id.replace(/\$/g, '').match(/^([A-Z]+)(\d+)$/i);
  if (!m) return null;
  const col = labelToColIndex(m[1]);
  const row = Number(m[2]) - 1;
  if (col < 0 || row < 0) return null;
  return { col, row };
}

function toNum(v: CellScalar): number {
  if (typeof v === 'number') return Number.isFinite(v) ? v : 0;
  if (typeof v === 'boolean') return v ? 1 : 0;
  if (v === null || v === '') return 0;
  const cleaned = String(v).replace(/[,$€£৳₹\s]/g, '').replace(/%$/, '');
  const n = Number(cleaned);
  return Number.isFinite(n) ? (String(v).trim().endsWith('%') ? n / 100 : n) : 0;
}

function isStrictNumeric(v: CellScalar): boolean {
  if (typeof v === 'number') return Number.isFinite(v);
  if (typeof v === 'string' && v.trim() !== '') {
    const cleaned = v.replace(/[,$€£৳₹\s]/g, '').replace(/%$/, '');
    return cleaned !== '' && Number.isFinite(Number(cleaned));
  }
  return false;
}

function isFormulaError(v: CellScalar): boolean {
  return typeof v === 'string' && /^#(DIV\/0!|VALUE!|REF!|NAME\?|CIRC!|N\/A|ERROR!)$/.test(v);
}

function matchesCriteria(value: CellScalar, criteria: CellScalar): boolean {
  if (typeof criteria === 'number') return toNum(value) === criteria && isStrictNumeric(value);
  const c = String(criteria ?? '').trim();
  const opMatch = c.match(/^(>=|<=|<>|>|<|=)(.*)$/);
  if (opMatch) {
    const [, op, rhsRaw] = opMatch;
    const rhsTrim = rhsRaw.trim();
    const rhsNum = Number(rhsTrim);
    const valNum = isStrictNumeric(value) ? toNum(value) : NaN;
    if (Number.isFinite(rhsNum) && Number.isFinite(valNum)) {
      if (op === '>') return valNum > rhsNum;
      if (op === '>=') return valNum >= rhsNum;
      if (op === '<') return valNum < rhsNum;
      if (op === '<=') return valNum <= rhsNum;
      if (op === '<>') return valNum !== rhsNum;
      return valNum === rhsNum;
    }
    const lv = String(value ?? '').toLowerCase();
    const rv = rhsTrim.toLowerCase();
    if (op === '<>') return lv !== rv;
    if (op === '=') return lv === rv;
    return false;
  }
  return String(value ?? '').toLowerCase() === c.toLowerCase();
}

// Financial math helpers (also exported for Calculators)
export function calcPMT(rate: number, nper: number, pv: number, fv = 0, type = 0): number {
  if (nper === 0) return 0;
  if (Math.abs(rate) < 1e-10) return -(pv + fv) / nper;
  const pvif = Math.pow(1 + rate, nper);
  let pmt = (rate / (pvif - 1)) * -(pv * pvif + fv);
  if (type === 1) pmt /= 1 + rate;
  return pmt;
}

export function calcFV(rate: number, nper: number, pmt: number, pv = 0, type = 0): number {
  if (Math.abs(rate) < 1e-10) return -(pv + pmt * nper);
  const term = Math.pow(1 + rate, nper);
  const adj = type === 1 ? 1 + rate : 1;
  return -(pv * term + (pmt * adj * (term - 1)) / rate);
}

export function calcPV(rate: number, nper: number, pmt: number, fv = 0, type = 0): number {
  if (Math.abs(rate) < 1e-10) return -(fv + pmt * nper);
  const term = Math.pow(1 + rate, nper);
  const adj = type === 1 ? 1 + rate : 1;
  return -((fv + (pmt * adj * (term - 1)) / rate) / term);
}

export function calcIRR(values: number[], guess = 0.1): number {
  let rate = guess;
  for (let iter = 0; iter < 60; iter += 1) {
    let npv = 0;
    let dnpv = 0;
    for (let i = 0; i < values.length; i += 1) {
      const denom = Math.pow(1 + rate, i);
      npv += values[i] / denom;
      if (i > 0) dnpv -= (i * values[i]) / Math.pow(1 + rate, i + 1);
    }
    if (Math.abs(npv) < 1e-7) return rate;
    if (Math.abs(dnpv) < 1e-12) break;
    const next = rate - npv / dnpv;
    if (!Number.isFinite(next) || next <= -0.9999) break;
    rate = next;
  }
  return rate;
}

export function calcNPER(rate: number, pmt: number, pv: number, fv = 0): number {
  if (Math.abs(rate) < 1e-10) return pmt === 0 ? 0 : -(pv + fv) / pmt;
  const num = pmt - fv * rate;
  const den = pmt + pv * rate;
  if (num / den <= 0) return NaN;
  return Math.log(num / den) / Math.log(1 + rate);
}

export function calcRATE(nper: number, pmt: number, pv: number, fv = 0, guess = 0.05): number {
  let r = guess;
  for (let i = 0; i < 60; i += 1) {
    if (Math.abs(r) < 1e-9) r = 1e-5;
    const t = Math.pow(1 + r, nper);
    const f = pv * t + pmt * ((t - 1) / r) + fv;
    const df = nper * pv * Math.pow(1 + r, nper - 1) + pmt * ((nper * r * Math.pow(1 + r, nper - 1) - (t - 1)) / (r * r));
    if (Math.abs(f) < 1e-7) return r;
    if (Math.abs(df) < 1e-12) break;
    const next = r - f / df;
    if (!Number.isFinite(next) || next <= -0.9999) break;
    r = next;
  }
  return r;
}

// Tokenizer for safe recursive-descent Excel expression parser
type TokenType =
  | 'num'
  | 'str'
  | 'bool'
  | 'ref'
  | 'range'
  | 'ident'
  | 'op'
  | 'lparen'
  | 'rparen'
  | 'comma'
  | 'colon'
  | 'eof';

interface Token {
  type: TokenType;
  value: string;
}

function tokenize(input: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  const len = input.length;

  while (i < len) {
    const ch = input[i];
    if (/\s/.test(ch)) {
      i += 1;
      continue;
    }
    if (ch === '"') {
      let s = '';
      i += 1;
      while (i < len) {
        if (input[i] === '"' && input[i + 1] === '"') {
          s += '"';
          i += 2;
        } else if (input[i] === '"') {
          i += 1;
          break;
        } else {
          s += input[i];
          i += 1;
        }
      }
      tokens.push({ type: 'str', value: s });
      continue;
    }
    if (ch === '(') {
      tokens.push({ type: 'lparen', value: '(' });
      i += 1;
      continue;
    }
    if (ch === ')') {
      tokens.push({ type: 'rparen', value: ')' });
      i += 1;
      continue;
    }
    if (ch === ',') {
      tokens.push({ type: 'comma', value: ',' });
      i += 1;
      continue;
    }
    // 2-char comparison operators
    const two = input.slice(i, i + 2);
    if (two === '<=' || two === '>=' || two === '<>') {
      tokens.push({ type: 'op', value: two });
      i += 2;
      continue;
    }
    if ('+-*/^&=<>{}%'.includes(ch)) {
      tokens.push({ type: 'op', value: ch });
      i += 1;
      continue;
    }
    // Numbers
    if (/[0-9]/.test(ch) || (ch === '.' && /[0-9]/.test(input[i + 1] ?? ''))) {
      let num = '';
      while (i < len && /[0-9.]/.test(input[i])) {
        num += input[i];
        i += 1;
      }
      tokens.push({ type: 'num', value: num });
      continue;
    }
    // Quoted sheet name reference e.g. 'My Sheet'!A1:B5
    if (ch === "'") {
      let sheetName = '';
      i += 1;
      while (i < len && input[i] !== "'") {
        sheetName += input[i];
        i += 1;
      }
      i += 1; // closing '
      if (input[i] === '!') {
        i += 1;
        let refPart = '';
        while (i < len && /[A-Za-z0-9$:]/.test(input[i])) {
          refPart += input[i];
          i += 1;
        }
        const full = `${sheetName}!${refPart}`;
        tokens.push({ type: refPart.includes(':') ? 'range' : 'ref', value: full });
        continue;
      }
      tokens.push({ type: 'str', value: sheetName });
      continue;
    }
    // Identifiers, functions, cell refs, Sheet!A1:B2
    if (/[A-Za-z_$]/.test(ch)) {
      let word = '';
      while (i < len && /[A-Za-z0-9_$.!:]/.test(input[i])) {
        word += input[i];
        i += 1;
      }
      const upper = word.toUpperCase();
      if (upper === 'TRUE' || upper === 'FALSE') {
        tokens.push({ type: 'bool', value: upper });
      } else if (word.includes(':')) {
        tokens.push({ type: 'range', value: word });
      } else if (/^([^!]+!)?\$?[A-Za-z]+\$?\d+$/.test(word)) {
        tokens.push({ type: 'ref', value: word });
      } else {
        tokens.push({ type: 'ident', value: upper });
      }
      continue;
    }
    i += 1;
  }

  tokens.push({ type: 'eof', value: '' });
  return tokens;
}

type EvalArg = { isMatrix: false; value: CellScalar } | { isMatrix: true; matrix: CellScalar[][] };

function flattenArgs(args: EvalArg[]): CellScalar[] {
  const out: CellScalar[] = [];
  for (const a of args) {
    if (a.isMatrix) {
      for (const row of a.matrix) {
        for (const v of row) out.push(v);
      }
    } else {
      out.push(a.value);
    }
  }
  return out;
}

function asScalar(a?: EvalArg): CellScalar {
  if (!a) return null;
  if (!a.isMatrix) return a.value;
  return a.matrix[0]?.[0] ?? null;
}

export function evaluateWorkbook(sheets: FinanceSheet[]): Record<string, Record<string, CellScalar>> {
  const sheetById = new Map(sheets.map((s) => [s.id, s]));
  const sheetByName = new Map(sheets.map((s) => [s.name.toLowerCase(), s]));
  const cache: Record<string, Record<string, CellScalar>> = {};
  const visiting = new Set<string>();

  function resolveSheet(prefix: string | undefined, currentSheet: FinanceSheet): FinanceSheet | null {
    if (!prefix) return currentSheet;
    return sheetByName.get(prefix.toLowerCase()) ?? null;
  }

  function evalCell(sheetId: string, refId: string): CellScalar {
    const cleanRef = refId.replace(/\$/g, '').toUpperCase();
    const visitKey = `${sheetId}!${cleanRef}`;
    if (cache[sheetId] && cleanRef in cache[sheetId]) {
      return cache[sheetId][cleanRef];
    }
    if (visiting.has(visitKey)) return '#CIRC!';

    const sheet = sheetById.get(sheetId);
    if (!sheet) return '#REF!';
    const cell = sheet.cells[cleanRef];
    if (!cell || cell.raw === '') {
      cache[sheetId] = cache[sheetId] ?? {};
      cache[sheetId][cleanRef] = '';
      return '';
    }

    const raw = String(cell.raw);
    if (!raw.startsWith('=')) {
      const trimmed = raw.trim();
      let scalar: CellScalar = raw;
      if (trimmed.toUpperCase() === 'TRUE') scalar = true;
      else if (trimmed.toUpperCase() === 'FALSE') scalar = false;
      else {
        const cleaned = trimmed.replace(/[,$€£৳₹\s]/g, '');
        if (cleaned.endsWith('%') && cleaned.length > 1 && Number.isFinite(Number(cleaned.slice(0, -1)))) {
          scalar = Number(cleaned.slice(0, -1)) / 100;
        } else if (cleaned !== '' && Number.isFinite(Number(cleaned)) && !/^0\d+$/.test(cleaned)) {
          scalar = Number(cleaned);
        }
      }
      cache[sheetId] = cache[sheetId] ?? {};
      cache[sheetId][cleanRef] = scalar;
      return scalar;
    }

    visiting.add(visitKey);
    let result: CellScalar = '#ERROR!';
    try {
      result = evalExpression(raw.slice(1), sheet);
    } catch {
      result = '#VALUE!';
    } finally {
      visiting.delete(visitKey);
    }
    cache[sheetId] = cache[sheetId] ?? {};
    cache[sheetId][cleanRef] = result;
    return result;
  }

  function resolveRangeMatrix(rangeToken: string, currentSheet: FinanceSheet): CellScalar[][] | null {
    const [sheetPrefix, rangeBody] = rangeToken.includes('!')
      ? rangeToken.split('!')
      : [undefined, rangeToken];
    const targetSheet = resolveSheet(sheetPrefix, currentSheet);
    if (!targetSheet) return null;
    const parts = rangeBody.split(':');
    if (parts.length !== 2) return null;
    const start = parseCellId(parts[0]);
    const end = parseCellId(parts[1]);
    if (!start || !end) return null;
    const r0 = Math.min(start.row, end.row);
    const r1 = Math.max(start.row, end.row);
    const c0 = Math.min(start.col, end.col);
    const c1 = Math.max(start.col, end.col);
    const matrix: CellScalar[][] = [];
    for (let r = r0; r <= r1; r += 1) {
      const row: CellScalar[] = [];
      for (let c = c0; c <= c1; c += 1) {
        row.push(evalCell(targetSheet.id, cellId(c, r)));
      }
      matrix.push(row);
    }
    return matrix;
  }

  function callFunction(name: string, args: EvalArg[], currentSheet: FinanceSheet): CellScalar {
    const fn = name.toUpperCase();
    // Suppress unused parameter warning
    void currentSheet;

    if (fn === 'IFERROR') {
      const primary = asScalar(args[0]);
      if (isFormulaError(primary)) return asScalar(args[1] ?? { isMatrix: false, value: 0 });
      return primary;
    }
    if (fn === 'IF') {
      const cond = asScalar(args[0]);
      const truthy = typeof cond === 'boolean' ? cond : typeof cond === 'number' ? cond !== 0 : Boolean(cond);
      return truthy ? asScalar(args[1]) : args[2] ? asScalar(args[2]) : false;
    }
    if (fn === 'IFS') {
      for (let i = 0; i < args.length - 1; i += 2) {
        const cond = asScalar(args[i]);
        const truthy = typeof cond === 'boolean' ? cond : Boolean(toNum(cond));
        if (truthy) return asScalar(args[i + 1]);
      }
      return '#N/A';
    }
    if (fn === 'AND') {
      return flattenArgs(args).every((v) => (typeof v === 'boolean' ? v : Boolean(toNum(v))));
    }
    if (fn === 'OR') {
      return flattenArgs(args).some((v) => (typeof v === 'boolean' ? v : Boolean(toNum(v))));
    }
    if (fn === 'NOT') {
      const v = asScalar(args[0]);
      return !(typeof v === 'boolean' ? v : Boolean(toNum(v)));
    }

    const flat = flattenArgs(args);
    const nums = flat.filter((v) => isStrictNumeric(v)).map((v) => toNum(v));

    switch (fn) {
      case 'SUM':
        return nums.reduce((a, b) => a + b, 0);
      case 'AVERAGE':
      case 'AVG':
        return nums.length ? nums.reduce((a, b) => a + b, 0) / nums.length : '#DIV/0!';
      case 'MEDIAN': {
        if (!nums.length) return 0;
        const s = [...nums].sort((a, b) => a - b);
        const mid = Math.floor(s.length / 2);
        return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
      }
      case 'MIN':
        return nums.length ? Math.min(...nums) : 0;
      case 'MAX':
        return nums.length ? Math.max(...nums) : 0;
      case 'COUNT':
        return nums.length;
      case 'COUNTA':
        return flat.filter((v) => v !== null && v !== '').length;
      case 'PRODUCT':
        return nums.length ? nums.reduce((a, b) => a * b, 1) : 0;
      case 'SUMPRODUCT': {
        if (args.length < 2) return '#VALUE!';
        const lists = args.map((a) => flattenArgs([a]).map((v) => toNum(v)));
        const n = Math.min(...lists.map((l) => l.length));
        let sum = 0;
        for (let i = 0; i < n; i += 1) {
          let prod = 1;
          for (const l of lists) prod *= l[i];
          sum += prod;
        }
        return sum;
      }
      case 'STDEV':
      case 'STDEV.S': {
        if (nums.length < 2) return 0;
        const mean = nums.reduce((a, b) => a + b, 0) / nums.length;
        const variance = nums.reduce((acc, x) => acc + Math.pow(x - mean, 2), 0) / (nums.length - 1);
        return Math.sqrt(variance);
      }
      case 'ROUND': {
        const val = toNum(asScalar(args[0]));
        const digits = Math.round(toNum(asScalar(args[1])));
        const f = Math.pow(10, digits);
        return Math.round(val * f) / f;
      }
      case 'ROUNDUP': {
        const val = toNum(asScalar(args[0]));
        const digits = Math.round(toNum(asScalar(args[1])));
        const f = Math.pow(10, digits);
        return val >= 0 ? Math.ceil(val * f) / f : Math.floor(val * f) / f;
      }
      case 'ROUNDDOWN': {
        const val = toNum(asScalar(args[0]));
        const digits = Math.round(toNum(asScalar(args[1])));
        const f = Math.pow(10, digits);
        return Math.trunc(val * f) / f;
      }
      case 'ABS':
        return Math.abs(toNum(asScalar(args[0])));
      case 'SQRT': {
        const x = toNum(asScalar(args[0]));
        return x < 0 ? '#VALUE!' : Math.sqrt(x);
      }
      case 'POWER':
        return Math.pow(toNum(asScalar(args[0])), toNum(asScalar(args[1])));
      case 'MOD': {
        const d = toNum(asScalar(args[1]));
        return d === 0 ? '#DIV/0!' : toNum(asScalar(args[0])) % d;
      }
      case 'INT':
        return Math.floor(toNum(asScalar(args[0])));
      case 'CEIL':
      case 'CEILING':
        return Math.ceil(toNum(asScalar(args[0])));
      case 'FLOOR':
        return Math.floor(toNum(asScalar(args[0])));
      case 'PMT':
        return calcPMT(
          toNum(asScalar(args[0])),
          toNum(asScalar(args[1])),
          toNum(asScalar(args[2])),
          args[3] ? toNum(asScalar(args[3])) : 0,
          args[4] ? toNum(asScalar(args[4])) : 0
        );
      case 'FV':
        return calcFV(
          toNum(asScalar(args[0])),
          toNum(asScalar(args[1])),
          toNum(asScalar(args[2])),
          args[3] ? toNum(asScalar(args[3])) : 0,
          args[4] ? toNum(asScalar(args[4])) : 0
        );
      case 'PV':
        return calcPV(
          toNum(asScalar(args[0])),
          toNum(asScalar(args[1])),
          toNum(asScalar(args[2])),
          args[3] ? toNum(asScalar(args[3])) : 0,
          args[4] ? toNum(asScalar(args[4])) : 0
        );
      case 'NPV': {
        const rate = toNum(asScalar(args[0]));
        const cashflows = flattenArgs(args.slice(1)).map((v) => toNum(v));
        return cashflows.reduce((acc, cf, i) => acc + cf / Math.pow(1 + rate, i + 1), 0);
      }
      case 'IRR': {
        const cashflows = flattenArgs([args[0]]).map((v) => toNum(v));
        const guess = args[1] ? toNum(asScalar(args[1])) : 0.1;
        return calcIRR(cashflows, guess);
      }
      case 'COMPOUND': {
        const p = toNum(asScalar(args[0]));
        const r = toNum(asScalar(args[1]));
        const t = toNum(asScalar(args[2]));
        const n = args[3] ? Math.max(1, toNum(asScalar(args[3]))) : 12;
        return p * Math.pow(1 + r / n, n * t);
      }
      case 'SUMIF': {
        const range = flattenArgs([args[0]]);
        const criteria = asScalar(args[1]);
        const sumRange = args[2] ? flattenArgs([args[2]]) : range;
        let total = 0;
        for (let i = 0; i < range.length; i += 1) {
          if (matchesCriteria(range[i], criteria)) total += toNum(sumRange[i] ?? 0);
        }
        return total;
      }
      case 'COUNTIF': {
        const range = flattenArgs([args[0]]);
        const criteria = asScalar(args[1]);
        return range.filter((v) => matchesCriteria(v, criteria)).length;
      }
      case 'AVERAGEIF': {
        const range = flattenArgs([args[0]]);
        const criteria = asScalar(args[1]);
        const avgRange = args[2] ? flattenArgs([args[2]]) : range;
        const matched: number[] = [];
        for (let i = 0; i < range.length; i += 1) {
          if (matchesCriteria(range[i], criteria) && isStrictNumeric(avgRange[i] ?? null)) {
            matched.push(toNum(avgRange[i] ?? 0));
          }
        }
        return matched.length ? matched.reduce((a, b) => a + b, 0) / matched.length : '#DIV/0!';
      }
      case 'VLOOKUP': {
        const key = asScalar(args[0]);
        const matrixArg = args[1];
        const colIdx = Math.max(1, Math.round(toNum(asScalar(args[2])))) - 1;
        if (!matrixArg || !matrixArg.isMatrix) return '#REF!';
        for (const row of matrixArg.matrix) {
          if (String(row[0] ?? '').toLowerCase() === String(key ?? '').toLowerCase()) {
            return row[colIdx] ?? '#REF!';
          }
        }
        return '#N/A';
      }
      case 'INDEX': {
        const matrixArg = args[0];
        const rowNum = Math.max(1, Math.round(toNum(asScalar(args[1])))) - 1;
        const colNum = args[2] ? Math.max(1, Math.round(toNum(asScalar(args[2])))) - 1 : 0;
        if (!matrixArg || !matrixArg.isMatrix) return '#REF!';
        return matrixArg.matrix[rowNum]?.[colNum] ?? '#REF!';
      }
      case 'MATCH': {
        const key = asScalar(args[0]);
        const arr = flattenArgs([args[1]]);
        const idx = arr.findIndex((v) => String(v ?? '').toLowerCase() === String(key ?? '').toLowerCase());
        return idx >= 0 ? idx + 1 : '#N/A';
      }
      case 'CONCAT':
      case 'CONCATENATE':
        return flat.map((v) => (v === null ? '' : String(v))).join('');
      case 'UPPER':
        return String(asScalar(args[0]) ?? '').toUpperCase();
      case 'LOWER':
        return String(asScalar(args[0]) ?? '').toLowerCase();
      case 'TRIM':
        return String(asScalar(args[0]) ?? '').trim().replace(/\s+/g, ' ');
      case 'LEN':
        return String(asScalar(args[0]) ?? '').length;
      case 'LEFT':
        return String(asScalar(args[0]) ?? '').slice(0, Math.max(0, Math.round(toNum(asScalar(args[1])))));
      case 'RIGHT': {
        const s = String(asScalar(args[0]) ?? '');
        const count = Math.max(0, Math.round(toNum(asScalar(args[1]))));
        return count === 0 ? '' : s.slice(-count);
      }
      case 'MID': {
        const s = String(asScalar(args[0]) ?? '');
        const start = Math.max(1, Math.round(toNum(asScalar(args[1])))) - 1;
        const count = Math.max(0, Math.round(toNum(asScalar(args[2]))));
        return s.slice(start, start + count);
      }
      case 'TODAY':
      case 'NOW':
        return new Date().toISOString().slice(0, 10);
      case 'YEAR': {
        const d = new Date(String(asScalar(args[0])));
        return Number.isNaN(d.getTime()) ? '#VALUE!' : d.getFullYear();
      }
      case 'MONTH': {
        const d = new Date(String(asScalar(args[0])));
        return Number.isNaN(d.getTime()) ? '#VALUE!' : d.getMonth() + 1;
      }
      case 'DAY': {
        const d = new Date(String(asScalar(args[0])));
        return Number.isNaN(d.getTime()) ? '#VALUE!' : d.getDate();
      }
      // ── Expanded Math & Stats ──
      case 'VAR':
      case 'VAR.S': {
        if (nums.length < 2) return 0;
        const mean = nums.reduce((a, b) => a + b, 0) / nums.length;
        return nums.reduce((acc, x) => acc + Math.pow(x - mean, 2), 0) / (nums.length - 1);
      }
      case 'SUMSQ':
        return nums.reduce((a, b) => a + b * b, 0);
      case 'LARGE': {
        const k = Math.round(toNum(asScalar(args[1])));
        const sorted = [...flattenArgs([args[0]]).filter((v) => isStrictNumeric(v)).map(toNum)].sort((a, b) => b - a);
        return sorted[k - 1] ?? '#N/A';
      }
      case 'SMALL': {
        const k = Math.round(toNum(asScalar(args[1])));
        const sorted = [...flattenArgs([args[0]]).filter((v) => isStrictNumeric(v)).map(toNum)].sort((a, b) => a - b);
        return sorted[k - 1] ?? '#N/A';
      }
      case 'RANK': {
        const val = toNum(asScalar(args[0]));
        const order = args[2] ? toNum(asScalar(args[2])) : 0;
        const arr = flattenArgs([args[1]]).filter((v) => isStrictNumeric(v)).map(toNum);
        const sorted = [...arr].sort((a, b) => (order === 0 ? b - a : a - b));
        const idx = sorted.findIndex((x) => x === val);
        return idx >= 0 ? idx + 1 : '#N/A';
      }
      case 'PERCENTILE': {
        const k = toNum(asScalar(args[1]));
        const arr = flattenArgs([args[0]]).filter((v) => isStrictNumeric(v)).map(toNum).sort((a, b) => a - b);
        if (!arr.length || k < 0 || k > 1) return '#VALUE!';
        const pos = (arr.length - 1) * k;
        const base = Math.floor(pos);
        const rest = pos - base;
        return arr[base + 1] !== undefined ? arr[base] + rest * (arr[base + 1] - arr[base]) : arr[base];
      }
      case 'QUARTILE': {
        const q = Math.round(toNum(asScalar(args[1])));
        const k = Math.max(0, Math.min(4, q)) / 4;
        const arr = flattenArgs([args[0]]).filter((v) => isStrictNumeric(v)).map(toNum).sort((a, b) => a - b);
        if (!arr.length) return '#VALUE!';
        const pos = (arr.length - 1) * k;
        const base = Math.floor(pos);
        const rest = pos - base;
        return arr[base + 1] !== undefined ? arr[base] + rest * (arr[base + 1] - arr[base]) : arr[base];
      }
      case 'LN': {
        const x = toNum(asScalar(args[0]));
        return x <= 0 ? '#VALUE!' : Math.log(x);
      }
      case 'LOG': {
        const x = toNum(asScalar(args[0]));
        const b = args[1] ? toNum(asScalar(args[1])) : 10;
        return x <= 0 || b <= 0 || b === 1 ? '#VALUE!' : Math.log(x) / Math.log(b);
      }
      case 'LOG10': {
        const x = toNum(asScalar(args[0]));
        return x <= 0 ? '#VALUE!' : Math.log10(x);
      }
      case 'EXP':
        return Math.exp(toNum(asScalar(args[0])));
      case 'PI':
        return Math.PI;
      case 'SIGN':
        return Math.sign(toNum(asScalar(args[0])));
      case 'EVEN': {
        const x = toNum(asScalar(args[0]));
        const up = x >= 0 ? Math.ceil(x) : Math.floor(x);
        return up % 2 === 0 ? up : up + (x >= 0 ? 1 : -1);
      }
      case 'ODD': {
        const x = toNum(asScalar(args[0]));
        const up = x >= 0 ? Math.ceil(x) : Math.floor(x);
        return Math.abs(up) % 2 === 1 ? up : up + (x >= 0 ? 1 : -1);
      }
      case 'MROUND': {
        const x = toNum(asScalar(args[0]));
        const m = toNum(asScalar(args[1]));
        return m === 0 ? 0 : Math.round(x / m) * m;
      }
      case 'RANDBETWEEN': {
        const lo = Math.ceil(toNum(asScalar(args[0])));
        const hi = Math.floor(toNum(asScalar(args[1])));
        return Math.floor(Math.random() * (hi - lo + 1)) + lo;
      }
      // ── Expanded Financial ──
      case 'RATE': {
        const nper = toNum(asScalar(args[0]));
        const pmt = toNum(asScalar(args[1]));
        const pv = toNum(asScalar(args[2]));
        const fv = args[3] ? toNum(asScalar(args[3])) : 0;
        const r = calcRATE(nper, pmt, pv, fv);
        return Number.isFinite(r) ? r : '#VALUE!';
      }
      case 'NPER': {
        const rate = toNum(asScalar(args[0]));
        const pmt = toNum(asScalar(args[1]));
        const pv = toNum(asScalar(args[2]));
        const fv = args[3] ? toNum(asScalar(args[3])) : 0;
        const res = calcNPER(rate, pmt, pv, fv);
        return Number.isFinite(res) ? res : '#VALUE!';
      }
      case 'SLN': {
        const cost = toNum(asScalar(args[0]));
        const salvage = toNum(asScalar(args[1]));
        const life = toNum(asScalar(args[2]));
        return life === 0 ? '#DIV/0!' : (cost - salvage) / life;
      }
      case 'DB': {
        const cost = toNum(asScalar(args[0]));
        const salvage = toNum(asScalar(args[1]));
        const life = Math.max(1, toNum(asScalar(args[2])));
        const period = Math.max(1, Math.round(toNum(asScalar(args[3]))));
        const rate = Math.round((1 - Math.pow(Math.max(0.0001, salvage / cost), 1 / life)) * 1000) / 1000;
        let totalDep = 0;
        let dep = 0;
        for (let p = 1; p <= period; p += 1) {
          dep = (cost - totalDep) * rate;
          totalDep += dep;
        }
        return dep;
      }
      case 'EFFECT': {
        const nom = toNum(asScalar(args[0]));
        const n = Math.max(1, toNum(asScalar(args[1])));
        return Math.pow(1 + nom / n, n) - 1;
      }
      case 'NOMINAL': {
        const eff = toNum(asScalar(args[0]));
        const n = Math.max(1, toNum(asScalar(args[1])));
        return n * (Math.pow(1 + eff, 1 / n) - 1);
      }
      case 'CAGR': {
        const start = toNum(asScalar(args[0]));
        const end = toNum(asScalar(args[1]));
        const years = toNum(asScalar(args[2]));
        return start <= 0 || years <= 0 ? '#VALUE!' : Math.pow(end / start, 1 / years) - 1;
      }
      case 'ROI': {
        const gain = toNum(asScalar(args[0]));
        const cost = toNum(asScalar(args[1]));
        return cost === 0 ? '#DIV/0!' : (gain - cost) / cost;
      }
      case 'PCTCHANGE': {
        const oldV = toNum(asScalar(args[0]));
        const newV = toNum(asScalar(args[1]));
        return oldV === 0 ? '#DIV/0!' : (newV - oldV) / oldV;
      }
      case 'SIP': {
        const monthly = toNum(asScalar(args[0]));
        const annualRate = toNum(asScalar(args[1]));
        const years = toNum(asScalar(args[2]));
        return Math.abs(calcFV(annualRate / 12, years * 12, -monthly, 0));
      }
      case 'EMI': {
        const principal = toNum(asScalar(args[0]));
        const annualRate = toNum(asScalar(args[1]));
        const months = toNum(asScalar(args[2]));
        return Math.abs(calcPMT(annualRate / 12, months, principal));
      }
      // ── Expanded Logic ──
      case 'IFNA': {
        const primary = asScalar(args[0]);
        return primary === '#N/A' ? asScalar(args[1]) : primary;
      }
      case 'SWITCH': {
        const expr = asScalar(args[0]);
        for (let i = 1; i < args.length - 1; i += 2) {
          const matchVal = asScalar(args[i]);
          if (String(matchVal ?? '').toLowerCase() === String(expr ?? '').toLowerCase()) {
            return asScalar(args[i + 1]);
          }
        }
        return args.length % 2 === 0 ? asScalar(args[args.length - 1]) : '#N/A';
      }
      case 'XOR': {
        const trueCount = flat.filter((v) => (typeof v === 'boolean' ? v : Boolean(toNum(v)))).length;
        return trueCount % 2 === 1;
      }
      case 'ISBLANK': {
        const v = asScalar(args[0]);
        return v === null || v === '' || v === undefined;
      }
      case 'ISNUMBER':
        return isStrictNumeric(asScalar(args[0]));
      case 'ISTEXT':
        return typeof asScalar(args[0]) === 'string' && !isFormulaError(asScalar(args[0]));
      case 'ISERROR':
        return isFormulaError(asScalar(args[0]));
      // ── Expanded Lookup ──
      case 'XLOOKUP': {
        const key = String(asScalar(args[0]) ?? '').toLowerCase();
        const lookupArr = flattenArgs([args[1]]);
        const returnArr = flattenArgs([args[2]]);
        const fallback = args[3] ? asScalar(args[3]) : '#N/A';
        const idx = lookupArr.findIndex((v) => String(v ?? '').toLowerCase() === key);
        return idx >= 0 ? (returnArr[idx] ?? fallback) : fallback;
      }
      case 'HLOOKUP': {
        const key = String(asScalar(args[0]) ?? '').toLowerCase();
        const matArg = args[1];
        const rowIdx = Math.max(1, Math.round(toNum(asScalar(args[2])))) - 1;
        if (!matArg || !matArg.isMatrix || !matArg.matrix[0]) return '#REF!';
        const colIdx = matArg.matrix[0].findIndex((v) => String(v ?? '').toLowerCase() === key);
        return colIdx >= 0 ? (matArg.matrix[rowIdx]?.[colIdx] ?? '#REF!') : '#N/A';
      }
      case 'CHOOSE': {
        const idx = Math.round(toNum(asScalar(args[0])));
        return idx >= 1 && idx < args.length ? asScalar(args[idx]) : '#VALUE!';
      }
      // ── Expanded Text ──
      case 'PROPER':
        return String(asScalar(args[0]) ?? '').replace(/\w\S*/g, (w) => w[0].toUpperCase() + w.slice(1).toLowerCase());
      case 'SUBSTITUTE': {
        const text = String(asScalar(args[0]) ?? '');
        const oldS = String(asScalar(args[1]) ?? '');
        const newS = String(asScalar(args[2]) ?? '');
        return oldS ? text.split(oldS).join(newS) : text;
      }
      case 'FIND': {
        const sub = String(asScalar(args[0]) ?? '');
        const text = String(asScalar(args[1]) ?? '');
        const start = args[2] ? Math.max(0, Math.round(toNum(asScalar(args[2]))) - 1) : 0;
        const pos = text.indexOf(sub, start);
        return pos >= 0 ? pos + 1 : '#VALUE!';
      }
      case 'SEARCH': {
        const sub = String(asScalar(args[0]) ?? '').toLowerCase();
        const text = String(asScalar(args[1]) ?? '').toLowerCase();
        const start = args[2] ? Math.max(0, Math.round(toNum(asScalar(args[2]))) - 1) : 0;
        const pos = text.indexOf(sub, start);
        return pos >= 0 ? pos + 1 : '#VALUE!';
      }
      case 'REPT': {
        const s = String(asScalar(args[0]) ?? '');
        const n = Math.min(200, Math.max(0, Math.round(toNum(asScalar(args[1])))));
        return s.repeat(n);
      }
      case 'TEXTJOIN': {
        const delim = String(asScalar(args[0]) ?? '');
        const ignoreEmpty = Boolean(asScalar(args[1]));
        const items = flattenArgs(args.slice(2)).map((v) => (v === null ? '' : String(v)));
        return (ignoreEmpty ? items.filter((s) => s !== '') : items).join(delim);
      }
      case 'VALUE':
        return toNum(asScalar(args[0]));
      case 'TEXT': {
        const v = toNum(asScalar(args[0]));
        const fmt = String(asScalar(args[1]) ?? '');
        if (fmt.includes('%')) return `${(v * 100).toFixed(fmt.includes('.00') ? 2 : 1)}%`;
        if (fmt.includes('$')) return `$${v.toLocaleString(undefined, { maximumFractionDigits: fmt.includes('.00') ? 2 : 0 })}`;
        if (fmt.includes('.00')) return v.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
        return v.toLocaleString();
      }
      // ── Expanded Date ──
      case 'DATE': {
        const y = Math.round(toNum(asScalar(args[0])));
        const m = Math.round(toNum(asScalar(args[1]))) - 1;
        const d = Math.round(toNum(asScalar(args[2])));
        const dt = new Date(y, m, d);
        return Number.isNaN(dt.getTime()) ? '#VALUE!' : `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
      }
      case 'DAYS': {
        const end = new Date(String(asScalar(args[0])));
        const start = new Date(String(asScalar(args[1])));
        if (Number.isNaN(end.getTime()) || Number.isNaN(start.getTime())) return '#VALUE!';
        return Math.round((end.getTime() - start.getTime()) / 86400000);
      }
      case 'EDATE': {
        const dt = new Date(String(asScalar(args[0])));
        const months = Math.round(toNum(asScalar(args[1])));
        if (Number.isNaN(dt.getTime())) return '#VALUE!';
        dt.setMonth(dt.getMonth() + months);
        return dt.toISOString().slice(0, 10);
      }
      case 'EOMONTH': {
        const dt = new Date(String(asScalar(args[0])));
        const months = Math.round(toNum(asScalar(args[1])));
        if (Number.isNaN(dt.getTime())) return '#VALUE!';
        const eom = new Date(dt.getFullYear(), dt.getMonth() + months + 1, 0);
        return `${eom.getFullYear()}-${String(eom.getMonth() + 1).padStart(2, '0')}-${String(eom.getDate()).padStart(2, '0')}`;
      }
      case 'WEEKDAY': {
        const dt = new Date(String(asScalar(args[0])));
        return Number.isNaN(dt.getTime()) ? '#VALUE!' : dt.getDay() + 1;
      }
      case 'NETWORKDAYS': {
        const start = new Date(String(asScalar(args[0])));
        const end = new Date(String(asScalar(args[1])));
        if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return '#VALUE!';
        const step = start <= end ? 1 : -1;
        let count = 0;
        const cur = new Date(start);
        for (let guard = 0; guard < 4000; guard += 1) {
          const day = cur.getDay();
          if (day !== 0 && day !== 6) count += step;
          if (cur.toDateString() === end.toDateString()) break;
          cur.setDate(cur.getDate() + step);
        }
        return count;
      }
      default:
        return '#NAME?';
    }
  }

  function evalExpression(expr: string, currentSheet: FinanceSheet): CellScalar {
    const tokens = tokenize(expr);
    let pos = 0;
    const peek = () => tokens[pos] ?? { type: 'eof', value: '' };
    const consume = () => {
      const t = peek();
      pos += 1;
      return t;
    };

    function parseArg(): EvalArg {
      const t = peek();
      if (t.type === 'range') {
        const nextTok = tokens[pos + 1];
        if (nextTok?.type === 'comma' || nextTok?.type === 'rparen') {
          consume();
          const mat = resolveRangeMatrix(t.value, currentSheet);
          if (!mat) return { isMatrix: false, value: '#REF!' };
          return { isMatrix: true, matrix: mat };
        }
      }
      return { isMatrix: false, value: parseCompare() };
    }

    function parseCompare(): CellScalar {
      let left = parseConcat();
      while (peek().type === 'op' && ['=', '<>', '<', '>', '<=', '>='].includes(peek().value)) {
        const op = consume().value;
        const right = parseConcat();
        if (isStrictNumeric(left) && isStrictNumeric(right)) {
          const ln = toNum(left);
          const rn = toNum(right);
          if (op === '=') left = ln === rn;
          else if (op === '<>') left = ln !== rn;
          else if (op === '<') left = ln < rn;
          else if (op === '>') left = ln > rn;
          else if (op === '<=') left = ln <= rn;
          else left = ln >= rn;
        } else {
          const ls = String(left ?? '').toLowerCase();
          const rs = String(right ?? '').toLowerCase();
          if (op === '=') left = ls === rs;
          else if (op === '<>') left = ls !== rs;
          else if (op === '<') left = ls < rs;
          else if (op === '>') left = ls > rs;
          else if (op === '<=') left = ls <= rs;
          else left = ls >= rs;
        }
      }
      return left;
    }

    function parseConcat(): CellScalar {
      let left = parseAddSub();
      while (peek().type === 'op' && peek().value === '&') {
        consume();
        const right = parseAddSub();
        left = `${left ?? ''}${right ?? ''}`;
      }
      return left;
    }

    function parseAddSub(): CellScalar {
      let left = parseMulDiv();
      while (peek().type === 'op' && (peek().value === '+' || peek().value === '-')) {
        const op = consume().value;
        const right = parseMulDiv();
        if (isFormulaError(left)) return left;
        if (isFormulaError(right)) return right;
        left = op === '+' ? toNum(left) + toNum(right) : toNum(left) - toNum(right);
      }
      return left;
    }

    function parseMulDiv(): CellScalar {
      let left = parsePow();
      while (peek().type === 'op' && (peek().value === '*' || peek().value === '/')) {
        const op = consume().value;
        const right = parsePow();
        if (isFormulaError(left)) return left;
        if (isFormulaError(right)) return right;
        if (op === '/') {
          const d = toNum(right);
          if (d === 0) return '#DIV/0!';
          left = toNum(left) / d;
        } else {
          left = toNum(left) * toNum(right);
        }
      }
      return left;
    }

    function parsePow(): CellScalar {
      let left = parseUnary();
      while (peek().type === 'op' && peek().value === '^') {
        consume();
        const right = parseUnary();
        left = Math.pow(toNum(left), toNum(right));
      }
      return left;
    }

    function parseUnary(): CellScalar {
      if (peek().type === 'op' && peek().value === '-') {
        consume();
        return -toNum(parseUnary());
      }
      if (peek().type === 'op' && peek().value === '+') {
        consume();
        return toNum(parseUnary());
      }
      let val = parsePrimary();
      while (peek().type === 'op' && peek().value === '%') {
        consume();
        val = toNum(val) / 100;
      }
      return val;
    }

    function parsePrimary(): CellScalar {
      const t = peek();
      if (t.type === 'num') {
        consume();
        return Number(t.value);
      }
      if (t.type === 'str') {
        consume();
        return t.value;
      }
      if (t.type === 'bool') {
        consume();
        return t.value === 'TRUE';
      }
      if (t.type === 'ref') {
        consume();
        const [sheetPrefix, refBody] = t.value.includes('!')
          ? t.value.split('!')
          : [undefined, t.value];
        const target = resolveSheet(sheetPrefix, currentSheet);
        if (!target) return '#REF!';
        return evalCell(target.id, refBody);
      }
      if (t.type === 'ident') {
        consume();
        if (peek().type === 'lparen') {
          consume();
          const args: EvalArg[] = [];
          if (peek().type !== 'rparen') {
            args.push(parseArg());
            while (peek().type === 'comma') {
              consume();
              args.push(parseArg());
            }
          }
          if (peek().type === 'rparen') consume();
          return callFunction(t.value, args, currentSheet);
        }
        return '#NAME?';
      }
      if (t.type === 'lparen') {
        consume();
        const inner = parseCompare();
        if (peek().type === 'rparen') consume();
        return inner;
      }
      return '';
    }

    return parseCompare();
  }

  for (const sheet of sheets) {
    cache[sheet.id] = cache[sheet.id] ?? {};
    for (const refKey of Object.keys(sheet.cells)) {
      evalCell(sheet.id, refKey);
    }
  }

  return cache;
}

export function formatCellValue(
  value: CellScalar,
  format: CellFormatKind = 'general',
  currencySymbol = '৳'
): string {
  if (value === null || value === undefined || value === '') return '';
  if (typeof value === 'boolean') return value ? 'TRUE' : 'FALSE';
  if (isFormulaError(value)) return String(value);
  if (typeof value === 'number' && Number.isFinite(value)) {
    if (format === 'currency') {
      const sign = value < 0 ? '-' : '';
      return `${sign}${currencySymbol}${Math.abs(value).toLocaleString(undefined, {
        minimumFractionDigits: Math.abs(value) % 1 === 0 ? 0 : 2,
        maximumFractionDigits: 2,
      })}`;
    }
    if (format === 'accounting') {
      const abs = Math.abs(value).toLocaleString(undefined, {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });
      return value < 0 ? `(${currencySymbol}${abs})` : value === 0 ? `${currencySymbol} -` : `${currencySymbol}${abs}`;
    }
    if (format === 'percent') {
      return `${(value * 100).toFixed(1)}%`;
    }
    if (format === 'number') {
      return value.toLocaleString(undefined, { maximumFractionDigits: 2 });
    }
    // general
    return Number.isInteger(value)
      ? value.toLocaleString()
      : value.toLocaleString(undefined, { maximumFractionDigits: 4 });
  }
  if (format === 'date' && typeof value === 'string') {
    const d = new Date(value);
    if (!Number.isNaN(d.getTime())) {
      return d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
    }
  }
  return String(value);
}

// ── Structural Row & Column Editing with Formula Reference Shifting ──

function shiftFormulaReferences(
  formula: string,
  axis: 'row' | 'col',
  index: number,
  delta: 1 | -1
): string {
  if (!formula.startsWith('=')) return formula;
  // Match optional sheet prefix, optional $, column letters, optional $, row digits (ignoring inside quotes)
  return formula.replace(
    /("[^"]*")|((?:[A-Za-z0-9_]+!|'[^']+'!)?(\$?)([A-Z]+)(\$?)(\d+))/g,
    (full, quoted: string | undefined, _ref: string | undefined, absCol: string, colStr: string, absRow: string, rowStr: string) => {
      if (quoted) return quoted;
      if (full.includes('!')) return full; // Keep cross-sheet refs intact
      const c = labelToColIndex(colStr);
      const r = Number(rowStr) - 1;
      if (axis === 'row' && !absRow) {
        if (delta === 1 && r >= index) return `${absCol}${colStr}${absRow}${r + 2}`;
        if (delta === -1 && r > index) return `${absCol}${colStr}${absRow}${r}`;
        if (delta === -1 && r === index) return '#REF!';
      }
      if (axis === 'col' && !absCol) {
        if (delta === 1 && c >= index) return `${absCol}${colIndexToLabel(c + 1)}${absRow}${rowStr}`;
        if (delta === -1 && c > index) return `${absCol}${colIndexToLabel(c - 1)}${absRow}${rowStr}`;
        if (delta === -1 && c === index) return '#REF!';
      }
      return full;
    }
  );
}

export function insertSheetRow(sheet: FinanceSheet, atRow: number): FinanceSheet {
  const nextCells: Record<string, SheetCell> = {};
  for (const [ref, cell] of Object.entries(sheet.cells)) {
    const pos = parseCellId(ref);
    if (!pos) continue;
    const newRow = pos.row >= atRow ? pos.row + 1 : pos.row;
    const nextRaw = cell.raw.startsWith('=')
      ? shiftFormulaReferences(cell.raw, 'row', atRow, 1)
      : cell.raw;
    nextCells[cellId(pos.col, newRow)] = { ...cell, raw: nextRaw };
  }
  return { ...sheet, rowCount: sheet.rowCount + 1, cells: nextCells };
}

export function deleteSheetRow(sheet: FinanceSheet, atRow: number): FinanceSheet {
  if (sheet.rowCount <= 2) return sheet;
  const nextCells: Record<string, SheetCell> = {};
  for (const [ref, cell] of Object.entries(sheet.cells)) {
    const pos = parseCellId(ref);
    if (!pos || pos.row === atRow) continue;
    const newRow = pos.row > atRow ? pos.row - 1 : pos.row;
    const nextRaw = cell.raw.startsWith('=')
      ? shiftFormulaReferences(cell.raw, 'row', atRow, -1)
      : cell.raw;
    nextCells[cellId(pos.col, newRow)] = { ...cell, raw: nextRaw };
  }
  return { ...sheet, rowCount: sheet.rowCount - 1, cells: nextCells };
}

export function insertSheetCol(sheet: FinanceSheet, atCol: number): FinanceSheet {
  if (sheet.colCount >= 26) return sheet;
  const nextCells: Record<string, SheetCell> = {};
  for (const [ref, cell] of Object.entries(sheet.cells)) {
    const pos = parseCellId(ref);
    if (!pos) continue;
    const newCol = pos.col >= atCol ? pos.col + 1 : pos.col;
    const nextRaw = cell.raw.startsWith('=')
      ? shiftFormulaReferences(cell.raw, 'col', atCol, 1)
      : cell.raw;
    nextCells[cellId(newCol, pos.row)] = { ...cell, raw: nextRaw };
  }
  const nextWidths: Record<number, number> = {};
  for (const [k, w] of Object.entries(sheet.colWidths)) {
    const idx = Number(k);
    nextWidths[idx >= atCol ? idx + 1 : idx] = w;
  }
  return { ...sheet, colCount: sheet.colCount + 1, colWidths: nextWidths, cells: nextCells };
}

export function deleteSheetCol(sheet: FinanceSheet, atCol: number): FinanceSheet {
  if (sheet.colCount <= 2) return sheet;
  const nextCells: Record<string, SheetCell> = {};
  for (const [ref, cell] of Object.entries(sheet.cells)) {
    const pos = parseCellId(ref);
    if (!pos || pos.col === atCol) continue;
    const newCol = pos.col > atCol ? pos.col - 1 : pos.col;
    const nextRaw = cell.raw.startsWith('=')
      ? shiftFormulaReferences(cell.raw, 'col', atCol, -1)
      : cell.raw;
    nextCells[cellId(newCol, pos.row)] = { ...cell, raw: nextRaw };
  }
  const nextWidths: Record<number, number> = {};
  for (const [k, w] of Object.entries(sheet.colWidths)) {
    const idx = Number(k);
    if (idx === atCol) continue;
    nextWidths[idx > atCol ? idx - 1 : idx] = w;
  }
  return { ...sheet, colCount: sheet.colCount - 1, colWidths: nextWidths, cells: nextCells };
}

