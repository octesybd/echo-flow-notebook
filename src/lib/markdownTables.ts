export type TableAlignment = 'left' | 'center' | 'right';

export interface ParsedTable {
  headers: string[];
  alignments: TableAlignment[];
  rows: string[][];
}

export type MarkdownSegment =
  | { type: 'text'; value: string }
  | { type: 'table'; table: ParsedTable };

const SEPARATOR_CELL_RE = /^:?-{3,}:?$/;

function splitPipeRow(line: string): string[] {
  const trimmed = line.trim();
  const inner = trimmed.replace(/^\|/, '').replace(/\|$/, '');
  const cells: string[] = [];
  let current = '';
  for (let i = 0; i < inner.length; i += 1) {
    if (inner[i] === '\\' && inner[i + 1] === '|') {
      current += '|';
      i += 1;
    } else if (inner[i] === '|') {
      cells.push(current.trim());
      current = '';
    } else {
      current += inner[i];
    }
  }
  cells.push(current.trim());
  return cells;
}

function isSeparatorLine(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed.includes('|')) return false;
  const cells = splitPipeRow(trimmed);
  return cells.length >= 1 && cells.every((c) => SEPARATOR_CELL_RE.test(c.replace(/\s+/g, '')));
}

function parseAlignment(cell: string): TableAlignment {
  const s = cell.replace(/\s+/g, '');
  const left = s.startsWith(':');
  const right = s.endsWith(':');
  if (left && right) return 'center';
  if (right) return 'right';
  return 'left';
}

function escapeCell(val: string): string {
  return val.replace(/\|/g, '\\|').replace(/\r?\n/g, ' ').trim();
}

export function serializeTable(table: ParsedTable): string {
  const colCount = Math.max(1, table.headers.length);
  const padRow = (arr: string[]) =>
    Array.from({ length: colCount }, (_, i) => escapeCell(arr[i] ?? ''));

  const headerLine = `| ${padRow(table.headers)
    .map((h) => h || ' ')
    .join(' | ')} |`;

  const sepLine = `| ${Array.from({ length: colCount }, (_, i) => {
    const align = table.alignments[i] ?? 'left';
    if (align === 'center') return ':---:';
    if (align === 'right') return '---:';
    return ':---';
  }).join(' | ')} |`;

  const bodyLines = table.rows.map(
    (r) => `| ${padRow(r).map((c) => c || ' ').join(' | ')} |`
  );

  return [headerLine, sepLine, ...bodyLines].join('\n');
}

export function splitMarkdownIntoSegments(markdown: string): MarkdownSegment[] {
  const lines = markdown.split(/\r?\n/);
  const segments: MarkdownSegment[] = [];
  let textBuffer: string[] = [];
  let inCodeFence = false;

  const flushText = () => {
    if (textBuffer.length > 0) {
      segments.push({ type: 'text', value: textBuffer.join('\n') });
      textBuffer = [];
    }
  };

  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (line.trim().startsWith('```')) {
      inCodeFence = !inCodeFence;
      textBuffer.push(line);
      i += 1;
      continue;
    }

    if (
      !inCodeFence &&
      i + 1 < lines.length &&
      line.includes('|') &&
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
          if (!rowLine.trim() || !rowLine.includes('|')) break;
          const parsed = splitPipeRow(rowLine);
          rows.push(Array.from({ length: colCount }, (_, c) => parsed[c] ?? ''));
          i += 1;
        }
        if (rows.length === 0) {
          rows.push(Array.from({ length: colCount }, () => ''));
        }
        segments.push({
          type: 'table',
          table: { headers, alignments, rows },
        });
        continue;
      }
    }

    textBuffer.push(line);
    i += 1;
  }

  flushText();

  // Always guarantee at least one text segment so the user can type before/after any table
  const normalized: MarkdownSegment[] = [];
  if (segments.length === 0) {
    return [{ type: 'text', value: '' }];
  }
  for (let s = 0; s < segments.length; s += 1) {
    const seg = segments[s];
    if (seg.type === 'table') {
      if (normalized.length === 0 || normalized[normalized.length - 1].type === 'table') {
        normalized.push({ type: 'text', value: '' });
      }
      normalized.push(seg);
    } else {
      normalized.push(seg);
    }
  }
  if (normalized[normalized.length - 1].type === 'table') {
    normalized.push({ type: 'text', value: '' });
  }
  return normalized;
}

export function serializeSegmentsToMarkdown(segments: MarkdownSegment[]): string {
  const parts: string[] = [];
  for (let i = 0; i < segments.length; i += 1) {
    const seg = segments[i];
    if (seg.type === 'text') {
      parts.push(seg.value);
    } else {
      parts.push(serializeTable(seg.table));
    }
  }
  return parts.join('\n');
}

export function createEmptyTable(rows: number, cols: number): ParsedTable {
  const safeCols = Math.max(1, Math.min(12, cols));
  const safeRows = Math.max(1, Math.min(30, rows));
  return {
    headers: Array.from({ length: safeCols }, (_, c) => `Column ${c + 1}`),
    alignments: Array.from({ length: safeCols }, () => 'left'),
    rows: Array.from({ length: safeRows }, () => Array.from({ length: safeCols }, () => '')),
  };
}
