export type TableAlignment = "left" | "center" | "right";
export type TableCurrencySymbol = "" | "$" | "€" | "£" | "৳" | "¥";

export interface ParsedTable {
  headers: string[];
  alignments: TableAlignment[];
  rows: string[][];
}

export type MarkdownSegment =
  | { type: "text"; value: string }
  | { type: "table"; table: ParsedTable };

const SEPARATOR_CELL_RE = /^:?-{3,}:?$/;

function splitPipeRow(line: string): string[] {
  const trimmed = line.trim();
  const inner = trimmed.replace(/^\|/, "").replace(/\|$/, "");
  const cells: string[] = [];
  let current = "";
  for (let i = 0; i < inner.length; i += 1) {
    if (inner[i] === "\\" && inner[i + 1] === "|") {
      current += "|";
      i += 1;
    } else if (inner[i] === "|") {
      cells.push(current.trim());
      current = "";
    } else {
      current += inner[i];
    }
  }
  cells.push(current.trim());
  return cells;
}

function isSeparatorLine(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed.includes("|")) return false;
  const cells = splitPipeRow(trimmed);
  return (
    cells.length >= 1 &&
    cells.every((c) => SEPARATOR_CELL_RE.test(c.replace(/\s+/g, "")))
  );
}

function parseAlignment(cell: string): TableAlignment {
  const s = cell.replace(/\s+/g, "");
  const left = s.startsWith(":");
  const right = s.endsWith(":");
  if (left && right) return "center";
  if (right) return "right";
  return "left";
}

function escapeCell(val: string): string {
  return val.replace(/\|/g, "\\|").replace(/\r?\n/g, " ").trim();
}

export function serializeTable(table: ParsedTable): string {
  const colCount = Math.max(1, table.headers.length);
  const padRow = (arr: string[]) =>
    Array.from({ length: colCount }, (_, i) => escapeCell(arr[i] ?? ""));

  const headerLine = `| ${padRow(table.headers)
    .map((h) => h || " ")
    .join(" | ")} |`;

  const sepLine = `| ${Array.from({ length: colCount }, (_, i) => {
    const align = table.alignments[i] ?? "left";
    if (align === "center") return ":---:";
    if (align === "right") return "---:";
    return ":---";
  }).join(" | ")} |`;

  const bodyLines = table.rows.map(
    (r) =>
      `| ${padRow(r)
        .map((c) => c || " ")
        .join(" | ")} |`,
  );

  return [headerLine, sepLine, ...bodyLines].join("\n");
}

export function splitMarkdownIntoSegments(markdown: string): MarkdownSegment[] {
  const lines = markdown.split(/\r?\n/);
  const segments: MarkdownSegment[] = [];
  let textBuffer: string[] = [];
  let inCodeFence = false;

  const flushText = () => {
    if (textBuffer.length > 0) {
      segments.push({ type: "text", value: textBuffer.join("\n") });
      textBuffer = [];
    }
  };

  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (line.trim().startsWith("```")) {
      inCodeFence = !inCodeFence;
      textBuffer.push(line);
      i += 1;
      continue;
    }

    if (
      !inCodeFence &&
      i + 1 < lines.length &&
      line.includes("|") &&
      isSeparatorLine(lines[i + 1])
    ) {
      const headers = splitPipeRow(line);
      const sepCells = splitPipeRow(lines[i + 1]);
      if (headers.length === sepCells.length && headers.length >= 1) {
        flushText();
        const colCount = headers.length;
        const alignments = sepCells.map(parseAlignment);
        const rows: string[][] = [];
        i += 2;
        while (i < lines.length) {
          const rowLine = lines[i];
          if (!rowLine.trim() || !rowLine.includes("|")) break;
          const parsed = splitPipeRow(rowLine);
          rows.push(
            Array.from({ length: colCount }, (_, c) => parsed[c] ?? ""),
          );
          i += 1;
        }
        if (rows.length === 0) {
          rows.push(Array.from({ length: colCount }, () => ""));
        }
        segments.push({
          type: "table",
          table: { headers, alignments, rows },
        });
        continue;
      }
    }

    textBuffer.push(line);
    i += 1;
  }

  flushText();

  const normalized: MarkdownSegment[] = [];
  if (segments.length === 0) {
    return [{ type: "text", value: "" }];
  }
  for (let s = 0; s < segments.length; s += 1) {
    const seg = segments[s];
    if (seg.type === "table") {
      if (
        normalized.length === 0 ||
        normalized[normalized.length - 1].type === "table"
      ) {
        normalized.push({ type: "text", value: "" });
      }
      normalized.push(seg);
    } else {
      normalized.push(seg);
    }
  }
  if (normalized[normalized.length - 1].type === "table") {
    normalized.push({ type: "text", value: "" });
  }
  return normalized;
}

export function serializeSegmentsToMarkdown(
  segments: MarkdownSegment[],
): string {
  return segments
    .map((seg) => (seg.type === "text" ? seg.value : serializeTable(seg.table)))
    .join("\n");
}

export function createEmptyTable(rows: number, cols: number): ParsedTable {
  const safeCols = Math.max(1, Math.min(12, cols));
  const safeRows = Math.max(1, Math.min(30, rows));
  return {
    headers: Array.from({ length: safeCols }, (_, c) => `Column ${c + 1}`),
    alignments: Array.from({ length: safeCols }, () => "left"),
    rows: Array.from({ length: safeRows }, () =>
      Array.from({ length: safeCols }, () => ""),
    ),
  };
}

// --- Real-Time Embedded Spreadsheet Formula Engine ---
export function colIndexToLetter(idx: number): string {
  let n = idx;
  let out = "";
  do {
    out = String.fromCharCode(65 + (n % 26)) + out;
    n = Math.floor(n / 26) - 1;
  } while (n >= 0);
  return out;
}

function letterToColIndex(letters: string): number {
  let col = 0;
  const upper = letters.toUpperCase();
  for (let i = 0; i < upper.length; i += 1) {
    col = col * 26 + (upper.charCodeAt(i) - 64);
  }
  return col - 1;
}

function parseNumeric(val: string): number | null {
  const cleaned = val.replace(/[$€£¥৳,\s]/g, "").trim();
  if (!cleaned) return null;
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : null;
}

export function formatFormulaNumber(
  val: number,
  currency: TableCurrencySymbol = "",
): string {
  const rounded = Math.abs(val) < 1e-10 ? 0 : Math.round(val * 100) / 100;
  const formatted = rounded.toLocaleString(undefined, {
    minimumFractionDigits: currency ? 2 : 0,
    maximumFractionDigits: 2,
  });
  return currency ? `${currency}${formatted}` : formatted;
}

/**
 * Evaluates spreadsheet formulas in table cells safely (zero eval/Function).
 * Supports =SUM(A1:A5), =SUM(B), =AVG(...), =COUNT(...), =MIN(...), =MAX(...),
 * and simple binary arithmetic =A1+B1, =A2*B2, =(B1-B2)/B1.
 */
export function evaluateTableCell(
  raw: string,
  table: ParsedTable,
  rowIdx: number,
  colIdx: number,
  currency: TableCurrencySymbol = "",
  depth = 0,
): {
  isFormula: boolean;
  display: string;
  numeric: number | null;
  error?: boolean;
} {
  const trimmed = raw.trim();
  if (!trimmed.startsWith("=") || depth > 5) {
    return { isFormula: false, display: raw, numeric: parseNumeric(raw) };
  }

  const expr = trimmed.slice(1).trim();
  if (!expr) return { isFormula: true, display: "0", numeric: 0 };

  const getCellNumeric = (r: number, c: number): number | null => {
    if (r < 0 || r >= table.rows.length || c < 0 || c >= table.headers.length)
      return null;
    if (r === rowIdx && c === colIdx) return null; // avoid self cycle
    const val = table.rows[r]?.[c] ?? "";
    return evaluateTableCell(val, table, r, c, "", depth + 1).numeric;
  };

  const expandValues = (arg: string): number[] => {
    const clean = arg.trim().toUpperCase();
    // Whole column shortcut e.g. B
    if (/^[A-Z]+$/.test(clean)) {
      const c = letterToColIndex(clean);
      const vals: number[] = [];
      for (let r = 0; r < table.rows.length; r += 1) {
        if (r === rowIdx && c === colIdx) continue;
        const n = getCellNumeric(r, c);
        if (n !== null) vals.push(n);
      }
      return vals;
    }
    // Range e.g. A1:A5 or A1:C3
    const rangeMatch = clean.match(/^([A-Z]+)(\d+)\s*:\s*([A-Z]+)(\d+)$/);
    if (rangeMatch) {
      const c1 = letterToColIndex(rangeMatch[1]);
      const r1 = Number(rangeMatch[2]) - 1;
      const c2 = letterToColIndex(rangeMatch[3]);
      const r2 = Number(rangeMatch[4]) - 1;
      const vals: number[] = [];
      for (let r = Math.min(r1, r2); r <= Math.max(r1, r2); r += 1) {
        for (let c = Math.min(c1, c2); c <= Math.max(c1, c2); c += 1) {
          const n = getCellNumeric(r, c);
          if (n !== null) vals.push(n);
        }
      }
      return vals;
    }
    // Single cell e.g. B2
    const cellMatch = clean.match(/^([A-Z]+)(\d+)$/);
    if (cellMatch) {
      const n = getCellNumeric(
        Number(cellMatch[2]) - 1,
        letterToColIndex(cellMatch[1]),
      );
      return n !== null ? [n] : [];
    }
    const lit = parseNumeric(clean);
    return lit !== null ? [lit] : [];
  };

  // Detect currency hint inside formula e.g. "$=SUM(...)" or literal currency token
  const detectedCurrency: TableCurrencySymbol =
    currency ||
    (["$", "€", "£", "৳", "¥"].find((sym) =>
      table.rows.some((r) => (r[colIdx] ?? "").includes(sym)),
    ) as TableCurrencySymbol | undefined) ||
    "";

  const fnMatch = expr.match(/^(SUM|AVG|AVERAGE|COUNT|MIN|MAX)\((.*)\)$/i);
  if (fnMatch) {
    const fn = fnMatch[1].toUpperCase();
    const args = fnMatch[2].split(",").flatMap(expandValues);
    if (fn === "COUNT") {
      return {
        isFormula: true,
        display: String(args.length),
        numeric: args.length,
      };
    }
    if (args.length === 0) {
      return {
        isFormula: true,
        display: formatFormulaNumber(0, detectedCurrency),
        numeric: 0,
      };
    }
    let result = 0;
    if (fn === "SUM") result = args.reduce((a, b) => a + b, 0);
    else if (fn === "AVG" || fn === "AVERAGE")
      result = args.reduce((a, b) => a + b, 0) / args.length;
    else if (fn === "MIN") result = Math.min(...args);
    else if (fn === "MAX") result = Math.max(...args);
    return {
      isFormula: true,
      display: formatFormulaNumber(result, detectedCurrency),
      numeric: result,
    };
  }

  // Safe recursive descent arithmetic evaluator after replacing cell refs
  const substituted = expr
    .toUpperCase()
    .replace(/\b([A-Z]+)(\d+)\b/g, (_, colL: string, rowS: string) => {
      const n = getCellNumeric(Number(rowS) - 1, letterToColIndex(colL));
      return String(n ?? 0);
    });

  if (!/^[0-9+\-*/().\s]+$/.test(substituted)) {
    return { isFormula: true, display: "#ERR", numeric: null, error: true };
  }

  const num = safeEvalArithmetic(substituted);
  if (num === null || !Number.isFinite(num)) {
    return { isFormula: true, display: "#ERR", numeric: null, error: true };
  }
  return {
    isFormula: true,
    display: formatFormulaNumber(num, detectedCurrency),
    numeric: num,
  };
}

function safeEvalArithmetic(input: string): number | null {
  let pos = 0;
  const s = input.replace(/\s+/g, "");
  const peek = () => s[pos];
  const parseExpr = (): number => {
    let left = parseTerm();
    while (peek() === "+" || peek() === "-") {
      const op = s[pos++];
      const right = parseTerm();
      left = op === "+" ? left + right : left - right;
    }
    return left;
  };
  const parseTerm = (): number => {
    let left = parseFactor();
    while (peek() === "*" || peek() === "/") {
      const op = s[pos++];
      const right = parseFactor();
      left = op === "*" ? left * right : right === 0 ? NaN : left / right;
    }
    return left;
  };
  const parseFactor = (): number => {
    if (peek() === "(") {
      pos += 1;
      const v = parseExpr();
      if (peek() === ")") pos += 1;
      return v;
    }
    if (peek() === "-") {
      pos += 1;
      return -parseFactor();
    }
    const start = pos;
    while (pos < s.length && /[0-9.]/.test(s[pos])) pos += 1;
    if (start === pos) return NaN;
    return Number(s.slice(start, pos));
  };
  try {
    const val = parseExpr();
    return Number.isFinite(val) ? val : null;
  } catch {
    return null;
  }
}
