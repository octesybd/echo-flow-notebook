import { useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDownAZ,
  ArrowDownToLine,
  ArrowLeftToLine,
  ArrowRightToLine,
  ArrowUpToLine,
  ArrowUpZA,
  BarChart3,
  Bold,
  BookOpen,
  ClipboardPaste,
  Columns3,
  Copy,
  Download,
  Eraser,
  FileSpreadsheet,
  FunctionSquare,
  Italic,
  Lock,
  Plus,
  Redo2,
  Rows3,
  Scissors,
  Search,
  Trash2,
  Underline,
  Undo2,
  Unlock,
  Upload,
  WrapText,
  X,
} from 'lucide-react';
import {
  FORMULA_CATALOG,
  cellId,
  colIndexToLabel,
  deleteSheetCol,
  deleteSheetRow,
  evaluateWorkbook,
  formatCellValue,
  insertSheetCol,
  insertSheetRow,
  parseCellId,
  type CellFormatKind,
  type FinanceSheet,
  type SheetCell,
} from '../lib/financeFormula';
import {
  createInvestmentGrowthTemplateSheet,
  createLoanAmortizationTemplateSheet,
  createMonthlyBudgetTemplateSheet,
  createSalarySplitTemplateSheet,
  createZakatSheetTemplateSheet,
} from '../lib/financeStore';

interface FinanceSpreadsheetProps {
  sheets: FinanceSheet[];
  activeSheetId: string;
  currencySymbol: string;
  onChangeSheets: (nextSheets: FinanceSheet[], nextActiveId: string) => void;
  onOpenImport: () => void;
  onExportXlsx: () => void;
  onNotify: (msg: string) => void;
}

const FILL_SWATCHES = [
  { label: 'None', value: '' },
  { label: 'Emerald', value: 'rgba(10,209,103,0.18)' },
  { label: 'Amber', value: 'rgba(245,158,11,0.20)' },
  { label: 'Blue', value: 'rgba(59,130,246,0.20)' },
  { label: 'Coral', value: 'rgba(255,122,107,0.20)' },
  { label: 'Violet', value: 'rgba(139,92,246,0.18)' },
];

const TEXT_SWATCHES = [
  { label: 'Default', value: '' },
  { label: 'Emerald', value: '#10B981' },
  { label: 'Amber', value: '#F59E0B' },
  { label: 'Sky', value: '#38BDF8' },
  { label: 'Coral', value: '#F43F5E' },
  { label: 'Slate', value: '#94A3B8' },
];

type TemplateKey = 'budget' | 'loan' | 'fv' | 'salary' | 'zakat';

export function FinanceSpreadsheet({
  sheets,
  activeSheetId,
  currencySymbol,
  onChangeSheets,
  onOpenImport,
  onExportXlsx,
  onNotify,
}: FinanceSpreadsheetProps) {
  const activeSheet = sheets.find((s) => s.id === activeSheetId) ?? sheets[0];
  const [selectedRef, setSelectedRef] = useState<string>('A1');
  const [editingRef, setEditingRef] = useState<string | null>(null);
  const [showFunctions, setShowFunctions] = useState(false);
  const [showChart, setShowChart] = useState(false);
  const [chartType, setChartType] = useState<'bar' | 'line'>('bar');
  const [showFindBar, setShowFindBar] = useState(false);
  const [findQuery, setFindQuery] = useState('');
  const [fnFilter, setFnFilter] = useState('All');
  const [fnSearch, setFnSearch] = useState('');
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');
  const [historyPast, setHistoryPast] = useState<FinanceSheet[][]>([]);
  const [historyFuture, setHistoryFuture] = useState<FinanceSheet[][]>([]);
  const [rangeAnchor, setRangeAnchor] = useState<string | null>(null);
  const [activeColMenu, setActiveColMenu] = useState<number | null>(null);
  const [activeRowMenu, setActiveRowMenu] = useState<number | null>(null);
  const [clipboard, setClipboard] = useState<SheetCell | null>(null);
  const formulaInputRef = useRef<HTMLInputElement>(null);

  const evaluated = useMemo(() => evaluateWorkbook(sheets), [sheets]);
  const sheetEval = evaluated[activeSheet.id] ?? {};
  const selectedPos = parseCellId(selectedRef) ?? { col: 0, row: 0 };

  const commitSheets = (next: FinanceSheet[], nextActive = activeSheet.id) => {
    setHistoryPast((prev) => [...prev.slice(-29), sheets]);
    setHistoryFuture([]);
    onChangeSheets(next, nextActive);
  };

  const replaceActiveSheet = (updater: (s: FinanceSheet) => FinanceSheet) => {
    commitSheets(sheets.map((s) => (s.id === activeSheet.id ? updater(s) : s)));
  };

  const handleUndo = () => {
    if (historyPast.length === 0) return;
    const prev = historyPast[historyPast.length - 1];
    setHistoryPast((p) => p.slice(0, -1));
    setHistoryFuture((f) => [sheets, ...f.slice(0, 29)]);
    onChangeSheets(prev, prev.some((s) => s.id === activeSheetId) ? activeSheetId : prev[0].id);
  };

  const handleRedo = () => {
    if (historyFuture.length === 0) return;
    const next = historyFuture[0];
    setHistoryFuture((f) => f.slice(1));
    setHistoryPast((p) => [...p.slice(-29), sheets]);
    onChangeSheets(next, next.some((s) => s.id === activeSheetId) ? activeSheetId : next[0].id);
  };

  const updateCell = (ref: string, patch: Partial<SheetCell>) => {
    const clean = ref.toUpperCase();
    const existing = activeSheet.cells[clean] ?? { raw: '' };
    const updatedCell: SheetCell = { ...existing, ...patch };
    const nextCells = { ...activeSheet.cells };
    if (
      updatedCell.raw === '' &&
      !updatedCell.bold &&
      !updatedCell.italic &&
      !updatedCell.underline &&
      !updatedCell.wrap &&
      !updatedCell.bgColor &&
      !updatedCell.textColor &&
      !updatedCell.format
    ) {
      delete nextCells[clean];
    } else {
      nextCells[clean] = updatedCell;
    }
    commitSheets(sheets.map((s) => (s.id === activeSheet.id ? { ...s, cells: nextCells } : s)));
  };

  const clearSelectedFormat = () => {
    const existing = activeSheet.cells[selectedRef];
    if (!existing) return;
    updateCell(selectedRef, {
      bold: undefined,
      italic: undefined,
      underline: undefined,
      wrap: undefined,
      align: undefined,
      bgColor: undefined,
      textColor: undefined,
      format: undefined,
    });
    onNotify(`Cleared formatting on ${selectedRef}.`);
  };

  const handleCopy = () => {
    const cell = activeSheet.cells[selectedRef];
    setClipboard(cell ? { ...cell } : { raw: '' });
    if (typeof navigator !== 'undefined' && navigator.clipboard && cell?.raw) {
      void navigator.clipboard.writeText(cell.raw).catch(() => {});
    }
    onNotify(`Copied ${selectedRef}.`);
  };

  const handleCut = () => {
    const cell = activeSheet.cells[selectedRef];
    setClipboard(cell ? { ...cell } : { raw: '' });
    updateCell(selectedRef, { raw: '' });
    onNotify(`Cut ${selectedRef}.`);
  };

  const handlePaste = () => {
    if (!clipboard) {
      onNotify('Copy a cell first.');
      return;
    }
    updateCell(selectedRef, { ...clipboard });
    onNotify(`Pasted into ${selectedRef}.`);
  };

  // Smart Auto-Sum button: sums contiguous numeric cells above selected cell
  const handleAutoSum = () => {
    const col = selectedPos.col;
    const r = selectedPos.row;
    let startRow = r - 1;
    while (startRow >= 0) {
      const val = sheetEval[cellId(col, startRow)];
      if (typeof val === 'number' && Number.isFinite(val)) startRow -= 1;
      else break;
    }
    startRow += 1;
    const colLabel = colIndexToLabel(col);
    const formula =
      startRow < r ? `=SUM(${colLabel}${startRow + 1}:${colLabel}${r})` : `=SUM(${colLabel}2:${colLabel}${Math.max(2, r)})`;
    updateCell(selectedRef, { raw: formula, bold: true, format: 'currency', align: 'right' });
    setEditingRef(selectedRef);
    onNotify(`Auto-Sum inserted: ${formula}`);
  };

  // Sort active column rows (preserves row 1 when frozenHeader is true)
  const handleSortColumn = (colIdx: number, dir: 'asc' | 'desc') => {
    const startRow = activeSheet.frozenHeader ? 1 : 0;
    const rows: Array<{ origRow: number; key: string | number; rowCells: Record<number, SheetCell> }> = [];
    let lastNonEmpty = startRow - 1;
    for (let r = startRow; r < activeSheet.rowCount; r += 1) {
      const rowCells: Record<number, SheetCell> = {};
      let hasData = false;
      for (let c = 0; c < activeSheet.colCount; c += 1) {
        const cell = activeSheet.cells[cellId(c, r)];
        if (cell) {
          rowCells[c] = cell;
          if (cell.raw !== '') hasData = true;
        }
      }
      if (hasData) lastNonEmpty = r;
      const v = sheetEval[cellId(colIdx, r)];
      const key = typeof v === 'number' && Number.isFinite(v) ? v : String(v ?? '').toLowerCase();
      rows.push({ origRow: r, key, rowCells });
    }
    const activeRows = rows.slice(0, Math.max(0, lastNonEmpty - startRow + 1));
    if (activeRows.length < 2) {
      onNotify('Need at least 2 populated rows to sort.');
      return;
    }
    activeRows.sort((a, b) => {
      if (typeof a.key === 'number' && typeof b.key === 'number') {
        return dir === 'asc' ? a.key - b.key : b.key - a.key;
      }
      const cmp = String(a.key).localeCompare(String(b.key));
      return dir === 'asc' ? cmp : -cmp;
    });
    const nextCells: Record<string, SheetCell> = {};
    // Keep header / rows before startRow
    for (let r = 0; r < startRow; r += 1) {
      for (let c = 0; c < activeSheet.colCount; c += 1) {
        const cell = activeSheet.cells[cellId(c, r)];
        if (cell) nextCells[cellId(c, r)] = cell;
      }
    }
    activeRows.forEach((rowObj, idx) => {
      const destRow = startRow + idx;
      for (const [cStr, cell] of Object.entries(rowObj.rowCells)) {
        nextCells[cellId(Number(cStr), destRow)] = cell;
      }
    });
    replaceActiveSheet((s) => ({ ...s, cells: nextCells }));
    setActiveColMenu(null);
    onNotify(`Sorted column ${colIndexToLabel(colIdx)} ${dir === 'asc' ? 'A→Z' : 'Z→A'}.`);
  };

  // Drag-to-resize column width
  const startColResize = (e: React.MouseEvent, colIdx: number) => {
    e.stopPropagation();
    e.preventDefault();
    const startX = e.clientX;
    const startW = activeSheet.colWidths[colIdx] ?? 126;
    const onMove = (ev: MouseEvent) => {
      const nextW = Math.max(64, Math.min(420, startW + (ev.clientX - startX)));
      onChangeSheets(
        sheets.map((s) =>
          s.id === activeSheet.id
            ? { ...s, colWidths: { ...s.colWidths, [colIdx]: nextW } }
            : s
        ),
        activeSheet.id
      );
    };
    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  // Export active sheet to CSV
  const exportActiveSheetCsv = () => {
    const lines: string[] = [];
    for (let r = 0; r < activeSheet.rowCount; r += 1) {
      const cols: string[] = [];
      let rowHasValue = false;
      for (let c = 0; c < activeSheet.colCount; c += 1) {
        const ref = cellId(c, r);
        const val = sheetEval[ref];
        const s = val === null || val === undefined ? '' : String(val);
        if (s !== '') rowHasValue = true;
        cols.push(`"${s.replace(/"/g, '""')}"`);
      }
      if (rowHasValue) lines.push(cols.join(','));
    }
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeSheet.name.replace(/[^a-z0-9_-]+/gi, '_')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify(`Exported "${activeSheet.name}.csv".`);
  };

  // Structural Row / Column Insert & Delete
  const handleInsertRow = (atRow: number) => {
    replaceActiveSheet((s) => insertSheetRow(s, atRow));
    setActiveRowMenu(null);
    onNotify(`Inserted row at ${atRow + 1} (formulas updated).`);
  };

  const handleDeleteRow = (atRow: number) => {
    if (activeSheet.rowCount <= 2) {
      onNotify('Keep at least 2 rows in the sheet.');
      return;
    }
    replaceActiveSheet((s) => deleteSheetRow(s, atRow));
    const clampedRow = Math.min(selectedPos.row, activeSheet.rowCount - 2);
    setSelectedRef(cellId(selectedPos.col, Math.max(0, clampedRow)));
    setActiveRowMenu(null);
    onNotify(`Deleted row ${atRow + 1} (formulas updated).`);
  };

  const handleInsertCol = (atCol: number) => {
    if (activeSheet.colCount >= 26) {
      onNotify('Maximum 26 columns (A–Z) reached.');
      return;
    }
    replaceActiveSheet((s) => insertSheetCol(s, atCol));
    setActiveColMenu(null);
    onNotify(`Inserted column at ${colIndexToLabel(atCol)} (formulas updated).`);
  };

  const handleDeleteCol = (atCol: number) => {
    if (activeSheet.colCount <= 2) {
      onNotify('Keep at least 2 columns in the sheet.');
      return;
    }
    replaceActiveSheet((s) => deleteSheetCol(s, atCol));
    const clampedCol = Math.min(selectedPos.col, activeSheet.colCount - 2);
    setSelectedRef(cellId(Math.max(0, clampedCol), selectedPos.row));
    setActiveColMenu(null);
    onNotify(`Deleted column ${colIndexToLabel(atCol)} (formulas updated).`);
  };

  const selectedCell: SheetCell = activeSheet.cells[selectedRef] ?? { raw: '' };
  const selectedComputed = sheetEval[selectedRef];

  // Live formula autocomplete
  const formulaSuggestions = useMemo(() => {
    const raw = selectedCell.raw;
    if (!raw.startsWith('=')) return [];
    const match = raw.match(/([A-Za-z]+)$/);
    if (!match || match[1].length < 1) return [];
    const prefix = match[1].toUpperCase();
    return FORMULA_CATALOG.filter((f) => f.name.startsWith(prefix)).slice(0, 6);
  }, [selectedCell.raw]);

  // Search match counter
  const findMatches = useMemo(() => {
    const q = findQuery.trim().toLowerCase();
    if (!q) return new Set<string>();
    const hits = new Set<string>();
    for (let r = 0; r < activeSheet.rowCount; r += 1) {
      for (let c = 0; c < activeSheet.colCount; c += 1) {
        const ref = cellId(c, r);
        const raw = activeSheet.cells[ref]?.raw ?? '';
        const val = sheetEval[ref];
        if (`${raw} ${val ?? ''}`.toLowerCase().includes(q)) hits.add(ref);
      }
    }
    return hits;
  }, [findQuery, activeSheet, sheetEval]);

  // Live inline chart extraction (first label col + first numeric col)
  const chartData = useMemo(() => {
    const rows: Array<{ label: string; value: number }> = [];
    const startR = activeSheet.frozenHeader ? 1 : 0;
    for (let r = startR; r < activeSheet.rowCount; r += 1) {
      const label = String(sheetEval[cellId(0, r)] ?? '').trim();
      if (!label || /^(total|check total|average|highest|count)/i.test(label)) continue;
      let val: number | null = null;
      for (let c = 1; c < activeSheet.colCount; c += 1) {
        const v = sheetEval[cellId(c, r)];
        if (typeof v === 'number' && Number.isFinite(v) && v !== 0) {
          val = v;
          break;
        }
      }
      if (val !== null) rows.push({ label: label.slice(0, 14), value: val });
    }
    return rows.slice(0, 10);
  }, [activeSheet, sheetEval]);

  // Range statistics (Sum / Avg / Count / Min / Max)
  const selectionRangeStats = useMemo(() => {
    const start = parseCellId(rangeAnchor ?? selectedRef);
    const end = parseCellId(selectedRef);
    if (!start || !end) return null;
    const r0 = Math.min(start.row, end.row);
    const r1 = Math.max(start.row, end.row);
    const c0 = Math.min(start.col, end.col);
    const c1 = Math.max(start.col, end.col);
    const nums: number[] = [];
    let countAll = 0;
    for (let r = r0; r <= r1; r += 1) {
      for (let c = c0; c <= c1; c += 1) {
        const ref = cellId(c, r);
        const v = sheetEval[ref];
        if (v !== '' && v !== null && v !== undefined) countAll += 1;
        if (typeof v === 'number' && Number.isFinite(v)) nums.push(v);
      }
    }
    const sum = nums.reduce((a, b) => a + b, 0);
    return {
      r0,
      r1,
      c0,
      c1,
      cellsCount: (r1 - r0 + 1) * (c1 - c0 + 1),
      countAll,
      numCount: nums.length,
      sum,
      avg: nums.length ? sum / nums.length : 0,
      min: nums.length ? Math.min(...nums) : 0,
      max: nums.length ? Math.max(...nums) : 0,
    };
  }, [rangeAnchor, selectedRef, sheetEval]);

  const isInSelection = (c: number, r: number) => {
    if (!selectionRangeStats) return false;
    return (
      r >= selectionRangeStats.r0 &&
      r <= selectionRangeStats.r1 &&
      c >= selectionRangeStats.c0 &&
      c <= selectionRangeStats.c1
    );
  };

  const handleInsertFormulaPreset = (fn: 'SUM' | 'AVERAGE' | 'PMT' | 'SIP' | 'ROI' | 'CAGR' | 'IF' | 'XLOOKUP') => {
    const col = colIndexToLabel(selectedPos.col);
    const endRow = Math.max(2, selectedPos.row);
    const formulas: Record<typeof fn, string> = {
      SUM: `=SUM(${col}2:${col}${endRow})`,
      AVERAGE: `=AVERAGE(${col}2:${col}${endRow})`,
      PMT: '=-PMT(0.09/12, 60, 500000)',
      SIP: '=SIP(10000, 0.10, 10)',
      ROI: '=ROI(125000, 100000)',
      CAGR: '=CAGR(100000, 250000, 5)',
      IF: '=IF(B2>C2, "Over", "OK")',
      XLOOKUP: '=XLOOKUP("Housing", A2:A10, C2:C10, 0)',
    };
    updateCell(selectedRef, {
      raw: formulas[fn],
      format: fn === 'IF' ? 'general' : fn === 'ROI' || fn === 'CAGR' ? 'percent' : 'currency',
      align: 'right',
    });
    setEditingRef(selectedRef);
    formulaInputRef.current?.focus();
  };

  const addSheet = (preset?: TemplateKey) => {
    let created: FinanceSheet;
    if (preset === 'budget') created = createMonthlyBudgetTemplateSheet(`sheet-budget-${Date.now()}`);
    else if (preset === 'loan') created = createLoanAmortizationTemplateSheet();
    else if (preset === 'fv') created = createInvestmentGrowthTemplateSheet();
    else if (preset === 'salary') created = createSalarySplitTemplateSheet();
    else if (preset === 'zakat') created = createZakatSheetTemplateSheet();
    else {
      created = {
        id: `sheet-${Date.now()}`,
        name: `Sheet ${sheets.length + 1}`,
        rowCount: 26,
        colCount: 10,
        colWidths: {},
        cells: {},
        frozenHeader: true,
      };
    }
    commitSheets([...sheets, created], created.id);
    setSelectedRef('A1');
    onNotify(`Added "${created.name}" worksheet.`);
  };

  const duplicateActiveSheet = () => {
    const copy: FinanceSheet = {
      ...activeSheet,
      id: `sheet-${Date.now()}`,
      name: `${activeSheet.name} Copy`.slice(0, 28),
      cells: JSON.parse(JSON.stringify(activeSheet.cells)),
      colWidths: { ...activeSheet.colWidths },
    };
    commitSheets([...sheets, copy], copy.id);
  };

  const deleteSheet = (id: string) => {
    if (sheets.length <= 1) {
      onNotify('Keep at least one worksheet in your workbook.');
      return;
    }
    const next = sheets.filter((s) => s.id !== id);
    commitSheets(next, next[0].id);
    setSelectedRef('A1');
  };

  const filteredFunctions = useMemo(() => {
    const q = fnSearch.trim().toLowerCase();
    return FORMULA_CATALOG.filter((f) => {
      if (fnFilter !== 'All' && f.category !== fnFilter) return false;
      if (q && !`${f.name} ${f.description} ${f.syntax}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [fnFilter, fnSearch]);

  const handleKeyNav = (e: React.KeyboardEvent, c: number, r: number) => {
    // Ctrl / Cmd pro shortcuts
    if ((e.ctrlKey || e.metaKey) && !editingRef) {
      const k = e.key.toLowerCase();
      if (k === 'b') { e.preventDefault(); updateCell(selectedRef, { bold: !selectedCell.bold }); return; }
      if (k === 'i') { e.preventDefault(); updateCell(selectedRef, { italic: !selectedCell.italic }); return; }
      if (k === 'u') { e.preventDefault(); updateCell(selectedRef, { underline: !selectedCell.underline }); return; }
      if (k === 'z') { e.preventDefault(); handleUndo(); return; }
      if (k === 'y') { e.preventDefault(); handleRedo(); return; }
      if (k === 'c') { e.preventDefault(); handleCopy(); return; }
      if (k === 'x') { e.preventDefault(); handleCut(); return; }
      if (k === 'v') { e.preventDefault(); handlePaste(); return; }
      if (k === 'f') { e.preventDefault(); setShowFindBar((v) => !v); return; }
    }

    if (editingRef) {
      if (e.key === 'Escape') setEditingRef(null);
      else if (e.key === 'Enter') {
        e.preventDefault();
        setEditingRef(null);
        setSelectedRef(cellId(c, Math.min(activeSheet.rowCount - 1, r + 1)));
        setRangeAnchor(null);
      } else if (e.key === 'Tab') {
        e.preventDefault();
        setEditingRef(null);
        setSelectedRef(cellId(Math.min(activeSheet.colCount - 1, c + 1), r));
        setRangeAnchor(null);
      }
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!e.shiftKey) setRangeAnchor(null);
      else if (!rangeAnchor) setRangeAnchor(selectedRef);
      setSelectedRef(cellId(c, Math.min(activeSheet.rowCount - 1, r + 1)));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (!e.shiftKey) setRangeAnchor(null);
      else if (!rangeAnchor) setRangeAnchor(selectedRef);
      setSelectedRef(cellId(c, Math.max(0, r - 1)));
    } else if (e.key === 'ArrowRight' || e.key === 'Tab') {
      e.preventDefault();
      if (!e.shiftKey) setRangeAnchor(null);
      else if (!rangeAnchor) setRangeAnchor(selectedRef);
      setSelectedRef(cellId(Math.min(activeSheet.colCount - 1, c + 1), r));
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      if (!e.shiftKey) setRangeAnchor(null);
      else if (!rangeAnchor) setRangeAnchor(selectedRef);
      setSelectedRef(cellId(Math.max(0, c - 1), r));
    } else if (e.key === 'Enter' || e.key === 'F2') {
      e.preventDefault();
      setEditingRef(cellId(c, r));
    } else if (e.key === 'Delete' || e.key === 'Backspace') {
      e.preventDefault();
      updateCell(cellId(c, r), { raw: '' });
    }
  };

  return (
    <div
      onClick={() => {
        if (activeColMenu !== null) setActiveColMenu(null);
        if (activeRowMenu !== null) setActiveRowMenu(null);
      }}
      className="rounded-3xl border border-black/10 dark:border-white/10 bg-white/82 dark:bg-[#121722]/85 backdrop-blur-md overflow-hidden flex flex-col shadow-xl"
    >
      {/* ─── Pro Ribbon Toolbar ─── */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-black/8 dark:border-white/8 px-3 py-2.5 bg-black/[0.02] dark:bg-white/[0.03]">
        <div className="flex flex-wrap items-center gap-0.5">
          <button type="button" onClick={handleUndo} disabled={historyPast.length === 0} title="Undo (Ctrl+Z)" className="p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 disabled:opacity-30 cursor-pointer"><Undo2 className="h-3.5 w-3.5" /></button>
          <button type="button" onClick={handleRedo} disabled={historyFuture.length === 0} title="Redo (Ctrl+Y)" className="p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 disabled:opacity-30 cursor-pointer"><Redo2 className="h-3.5 w-3.5" /></button>
          <button type="button" onClick={handleCopy} title="Copy (Ctrl+C)" className="p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"><Copy className="h-3.5 w-3.5" /></button>
          <button type="button" onClick={handleCut} title="Cut (Ctrl+X)" className="p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"><Scissors className="h-3.5 w-3.5" /></button>
          <button type="button" onClick={handlePaste} title="Paste (Ctrl+V)" className="p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"><ClipboardPaste className="h-3.5 w-3.5" /></button>
          <span className="h-4 w-px bg-black/10 dark:bg-white/10 mx-1" />

          <button type="button" title="Bold (Ctrl+B)" onClick={() => updateCell(selectedRef, { bold: !selectedCell.bold })} className={`p-1.5 rounded-lg cursor-pointer ${selectedCell.bold ? 'bg-[#0AD167]/20 text-[#05964A] dark:text-[#0AD167]' : 'hover:bg-black/5 dark:hover:bg-white/10'}`}><Bold className="h-3.5 w-3.5" /></button>
          <button type="button" title="Italic (Ctrl+I)" onClick={() => updateCell(selectedRef, { italic: !selectedCell.italic })} className={`p-1.5 rounded-lg cursor-pointer ${selectedCell.italic ? 'bg-[#0AD167]/20 text-[#05964A] dark:text-[#0AD167]' : 'hover:bg-black/5 dark:hover:bg-white/10'}`}><Italic className="h-3.5 w-3.5" /></button>
          <button type="button" title="Underline (Ctrl+U)" onClick={() => updateCell(selectedRef, { underline: !selectedCell.underline })} className={`p-1.5 rounded-lg cursor-pointer ${selectedCell.underline ? 'bg-[#0AD167]/20 text-[#05964A] dark:text-[#0AD167]' : 'hover:bg-black/5 dark:hover:bg-white/10'}`}><Underline className="h-3.5 w-3.5" /></button>
          <button type="button" title="Wrap Text" onClick={() => updateCell(selectedRef, { wrap: !selectedCell.wrap })} className={`p-1.5 rounded-lg cursor-pointer ${selectedCell.wrap ? 'bg-[#0AD167]/20 text-[#05964A] dark:text-[#0AD167]' : 'hover:bg-black/5 dark:hover:bg-white/10'}`}><WrapText className="h-3.5 w-3.5" /></button>
          <button type="button" title="Clear Format" onClick={clearSelectedFormat} className="p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"><Eraser className="h-3.5 w-3.5" /></button>

          {(['left', 'center', 'right'] as const).map((al) => {
            const Icon = al === 'left' ? AlignLeft : al === 'center' ? AlignCenter : AlignRight;
            return (
              <button key={al} type="button" title={`Align ${al}`} onClick={() => updateCell(selectedRef, { align: al })} className={`p-1.5 rounded-lg cursor-pointer ${selectedCell.align === al ? 'bg-[#0AD167]/20 text-[#05964A] dark:text-[#0AD167]' : 'hover:bg-black/5 dark:hover:bg-white/10'}`}>
                <Icon className="h-3.5 w-3.5" />
              </button>
            );
          })}
          <span className="h-4 w-px bg-black/10 dark:bg-white/10 mx-1" />

          <select
            aria-label="Cell number format"
            value={selectedCell.format ?? 'general'}
            onChange={(e) => updateCell(selectedRef, { format: e.target.value as CellFormatKind })}
            className="rounded-lg border border-black/10 dark:border-white/12 bg-white dark:bg-[#171B19] px-2 py-1 text-[11px] font-semibold cursor-pointer"
          >
            <option value="general">General</option>
            <option value="currency">Currency ({currencySymbol.trim()})</option>
            <option value="accounting">Accounting</option>
            <option value="number">Number</option>
            <option value="percent">Percent (%)</option>
            <option value="date">Date</option>
            <option value="text">Text</option>
          </select>

          <div className="hidden xl:flex items-center gap-1 ml-1" title="Cell fill color">
            {FILL_SWATCHES.map((sw) => (
              <button
                key={sw.label}
                type="button"
                title={`Fill: ${sw.label}`}
                onClick={() => updateCell(selectedRef, { bgColor: sw.value || undefined })}
                className="h-3.5 w-3.5 rounded-full border border-black/15 dark:border-white/25 cursor-pointer hover:scale-125 transition-transform"
                style={{ backgroundColor: sw.value || 'transparent' }}
              />
            ))}
          </div>
          <div className="hidden 2xl:flex items-center gap-1 ml-1 pl-1 border-l border-black/10 dark:border-white/10" title="Text color">
            {TEXT_SWATCHES.map((sw) => (
              <button
                key={sw.label}
                type="button"
                title={`Text: ${sw.label}`}
                onClick={() => updateCell(selectedRef, { textColor: sw.value || undefined })}
                className="h-3.5 w-3.5 rounded-sm text-[9px] font-bold flex items-center justify-center border border-black/15 dark:border-white/20 cursor-pointer"
                style={{ color: sw.value || undefined }}
              >
                A
              </button>
            ))}
          </div>
        </div>

        {/* Right Controls: AutoSum, Chart, Find, Formulas, Import, Export */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={handleAutoSum}
            title="Auto-Sum numeric column above"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-bold bg-amber-500/15 text-amber-600 dark:text-amber-300 hover:bg-amber-500/25 cursor-pointer"
          >
            <span>Σ AutoSum</span>
          </button>
          <button
            type="button"
            onClick={() => setShowFindBar((v) => !v)}
            title="Find & Highlight (Ctrl+F)"
            className={`p-1.5 rounded-xl border cursor-pointer ${showFindBar ? 'border-[#0AD167] bg-[#0AD167]/15 text-[#0AD167]' : 'border-black/10 dark:border-white/12 hover:bg-black/5 dark:hover:bg-white/10'}`}
          >
            <Search className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setShowChart((v) => !v)}
            title="Live Sheet Chart Preview"
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-semibold border cursor-pointer ${showChart ? 'border-sky-400 bg-sky-500/15 text-sky-400' : 'border-black/10 dark:border-white/12 hover:bg-black/5 dark:hover:bg-white/10'}`}
          >
            <BarChart3 className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Chart</span>
          </button>
          <button
            type="button"
            onClick={() => setShowFunctions((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-[11px] font-semibold border cursor-pointer transition-colors ${
              showFunctions
                ? 'border-[#0AD167] bg-[#0AD167]/15 text-[#069448] dark:text-[#12E673]'
                : 'border-black/10 dark:border-white/12 hover:bg-black/5 dark:hover:bg-white/10'
            }`}
          >
            <BookOpen className="h-3.5 w-3.5" />
            <span>{FORMULA_CATALOG.length}</span>
          </button>
          <button type="button" onClick={onOpenImport} className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-semibold bg-[#0AD167] hover:bg-[#0CE070] text-[#041D10] cursor-pointer">
            <Upload className="h-3.5 w-3.5" />
            <span>Import</span>
          </button>
          <button type="button" onClick={exportActiveSheetCsv} title="Export active sheet as CSV" className="inline-flex items-center gap-1 px-2 py-1.5 rounded-xl text-[11px] font-semibold border border-black/10 dark:border-white/12 hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer">
            <FileSpreadsheet className="h-3.5 w-3.5" />
            <span className="hidden md:inline">CSV</span>
          </button>
          <button type="button" onClick={onExportXlsx} className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-semibold border border-black/10 dark:border-white/12 hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer">
            <Download className="h-3.5 w-3.5" />
            <span>.XLSX</span>
          </button>
        </div>
      </div>

      {/* ─── Structure + Sort + Freeze + Quick Formula Strip ─── */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-black/8 dark:border-white/8 px-3 py-1.5 bg-white/60 dark:bg-[#0F141E]/80 text-[11px]">
        <div className="flex flex-wrap items-center gap-1">
          <span className="font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-1 mr-0.5">
            <Rows3 className="h-3.5 w-3.5 text-[#0AD167]" /> R{selectedPos.row + 1}
          </span>
          <button type="button" onClick={() => handleInsertRow(selectedPos.row)} className="px-2 py-0.5 rounded-lg border border-black/10 dark:border-white/12 hover:border-[#0AD167] cursor-pointer">+ Above</button>
          <button type="button" onClick={() => handleInsertRow(selectedPos.row + 1)} className="px-2 py-0.5 rounded-lg border border-black/10 dark:border-white/12 hover:border-[#0AD167] cursor-pointer">+ Below</button>
          <button type="button" onClick={() => handleDeleteRow(selectedPos.row)} className="px-2 py-0.5 rounded-lg border border-rose-500/25 text-rose-500 hover:bg-rose-500/10 cursor-pointer">Del R</button>

          <span className="h-3.5 w-px bg-black/10 dark:bg-white/10 mx-1" />

          <span className="font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-1 mr-0.5">
            <Columns3 className="h-3.5 w-3.5 text-[#0AD167]" /> {colIndexToLabel(selectedPos.col)}
          </span>
          <button type="button" onClick={() => handleInsertCol(selectedPos.col)} className="px-2 py-0.5 rounded-lg border border-black/10 dark:border-white/12 hover:border-[#0AD167] cursor-pointer">+ Left</button>
          <button type="button" onClick={() => handleInsertCol(selectedPos.col + 1)} className="px-2 py-0.5 rounded-lg border border-black/10 dark:border-white/12 hover:border-[#0AD167] cursor-pointer">+ Right</button>
          <button type="button" onClick={() => handleDeleteCol(selectedPos.col)} className="px-2 py-0.5 rounded-lg border border-rose-500/25 text-rose-500 hover:bg-rose-500/10 cursor-pointer">Del C</button>

          <span className="h-3.5 w-px bg-black/10 dark:bg-white/10 mx-1" />
          <button type="button" onClick={() => handleSortColumn(selectedPos.col, 'asc')} title="Sort column ascending" className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-lg border border-black/10 dark:border-white/12 hover:border-sky-400 cursor-pointer"><ArrowDownAZ className="h-3 w-3" /> A→Z</button>
          <button type="button" onClick={() => handleSortColumn(selectedPos.col, 'desc')} title="Sort column descending" className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-lg border border-black/10 dark:border-white/12 hover:border-sky-400 cursor-pointer"><ArrowUpZA className="h-3 w-3" /> Z→A</button>
          <button
            type="button"
            onClick={() => replaceActiveSheet((s) => ({ ...s, frozenHeader: !s.frozenHeader }))}
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border cursor-pointer ${activeSheet.frozenHeader ? 'border-amber-500/40 bg-amber-500/12 text-amber-500' : 'border-black/10 dark:border-white/12'}`}
          >
            {activeSheet.frozenHeader ? <Lock className="h-3 w-3" /> : <Unlock className="h-3 w-3" />}
            <span>Freeze R1</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1">
          {(['SUM', 'AVERAGE', 'PMT', 'SIP', 'ROI', 'CAGR', 'XLOOKUP', 'IF'] as const).map((fn) => (
            <button
              key={fn}
              type="button"
              onClick={() => handleInsertFormulaPreset(fn)}
              className="px-2 py-0.5 rounded-md text-[10.5px] font-semibold bg-black/[0.035] dark:bg-white/[0.06] hover:bg-[#0AD167]/20 hover:text-[#0AD167] cursor-pointer"
            >
              {fn === 'AVERAGE' ? 'AVG' : fn}
            </button>
          ))}
        </div>
      </div>

      {/* ─── Optional Find & Highlight Bar ─── */}
      <AnimatePresence>
        {showFindBar && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden border-b border-black/8 dark:border-white/8 bg-amber-500/[0.06] px-3 py-1.5"
          >
            <div className="flex items-center gap-2 text-xs">
              <Search className="h-3.5 w-3.5 text-amber-500 shrink-0" />
              <input
                autoFocus
                value={findQuery}
                onChange={(e) => setFindQuery(e.target.value)}
                placeholder="Find values or formulas in active sheet..."
                className="flex-1 bg-transparent focus:outline-none"
              />
              {findQuery && <span className="text-[11px] font-semibold text-amber-500 tabular-nums">{findMatches.size} match(es)</span>}
              <button type="button" onClick={() => { setFindQuery(''); setShowFindBar(false); }} className="p-1 cursor-pointer"><X className="h-3.5 w-3.5" /></button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ─── Formula Bar ─── */}
      <div className="relative flex items-center gap-2 border-b border-black/8 dark:border-white/8 px-3 py-1.5 bg-white dark:bg-[#0F1311]">
        <span className="min-w-[54px] text-center rounded-lg border border-black/10 dark:border-white/12 bg-black/[0.03] dark:bg-white/[0.05] px-2 py-1 text-xs font-bold font-mono tabular-nums text-[#05964A] dark:text-[#0AD167]">
          {selectedRef}
        </span>
        <FunctionSquare className="h-4 w-4 text-[#0AD167] shrink-0" />
        <input
          ref={formulaInputRef}
          type="text"
          value={selectedCell.raw}
          onChange={(e) => updateCell(selectedRef, { raw: e.target.value })}
          placeholder="Value or formula: =SUM(B2:B10), =EMI(500000,0.09,60), =SIP(10000,0.1,10)"
          className="flex-1 bg-transparent text-xs font-mono py-1 focus:outline-none text-slate-900 dark:text-white"
        />
        {selectedCell.raw.startsWith('=') && (
          <span className="text-[11px] font-bold tabular-nums text-[#05964A] dark:text-[#0AD167] whitespace-nowrap">
            = {formatCellValue(selectedComputed, selectedCell.format, currencySymbol)}
          </span>
        )}
        {formulaSuggestions.length > 0 && (
          <div className="absolute left-20 top-full z-40 mt-1 w-80 rounded-2xl border border-black/12 dark:border-white/15 bg-white dark:bg-[#161B18] shadow-2xl overflow-hidden">
            {formulaSuggestions.map((s) => (
              <button
                key={s.name}
                type="button"
                onClick={() => {
                  const replaced = selectedCell.raw.replace(/([A-Za-z]+)$/, `${s.name}(`);
                  updateCell(selectedRef, { raw: replaced });
                  formulaInputRef.current?.focus();
                }}
                className="w-full px-3 py-2 text-left hover:bg-[#0AD167]/15 flex items-center justify-between gap-2 cursor-pointer border-b border-black/5 dark:border-white/5 last:border-b-0"
              >
                <div>
                  <div className="text-xs font-bold font-mono text-[#069448] dark:text-[#0AD167]">{s.name}</div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate max-w-[190px]">{s.description}</div>
                </div>
                <span className="text-[9.5px] font-mono text-slate-400 shrink-0">{s.category}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* ─── Optional Live Inline Sheet Chart Preview ─── */}
      <AnimatePresence>
        {showChart && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden border-b border-black/8 dark:border-white/8 bg-sky-500/[0.04] px-4 py-3"
          >
            <div className="flex items-center justify-between mb-2">
              <div className="text-xs font-bold flex items-center gap-2">
                <BarChart3 className="h-3.5 w-3.5 text-sky-400" />
                <span>Live Chart: {activeSheet.name} ({chartData.length} items)</span>
              </div>
              <div className="flex items-center gap-1.5">
                {(['bar', 'line'] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setChartType(t)}
                    className={`px-2 py-0.5 rounded-md text-[10.5px] font-bold uppercase cursor-pointer ${chartType === t ? 'bg-sky-500 text-white' : 'bg-black/5 dark:bg-white/10'}`}
                  >
                    {t}
                  </button>
                ))}
                <button type="button" onClick={() => setShowChart(false)} className="p-1 cursor-pointer"><X className="h-3.5 w-3.5" /></button>
              </div>
            </div>
            {chartData.length === 0 ? (
              <div className="text-xs text-[#6B7280] py-4 text-center">Add text labels in Column A and numbers in Column B to auto-generate a live chart.</div>
            ) : (
              (() => {
                const maxVal = Math.max(1, ...chartData.map((d) => Math.abs(d.value)));
                const W = 700;
                const H = 135;
                const pad = 24;
                const barW = Math.max(18, Math.min(54, (W - pad * 2) / chartData.length - 10));
                return (
                  <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-32">
                    {chartType === 'bar' ? (
                      chartData.map((d, i) => {
                        const x = pad + (i * (W - pad * 2)) / chartData.length + 4;
                        const bh = Math.max(4, (Math.abs(d.value) / maxVal) * (H - 38));
                        return (
                          <g key={d.label + i}>
                            <rect x={x} y={H - 22 - bh} width={barW} height={bh} rx="5" fill="#0AD167" fillOpacity="0.82" />
                            <text x={x + barW / 2} y={H - 6} textAnchor="middle" className="fill-slate-400 text-[9.5px]">{d.label.slice(0, 10)}</text>
                          </g>
                        );
                      })
                    ) : (
                      (() => {
                        const pts = chartData.map((d, i) => ({
                          x: pad + (i * (W - pad * 2)) / Math.max(1, chartData.length - 1),
                          y: H - 24 - (Math.abs(d.value) / maxVal) * (H - 40),
                          label: d.label,
                        }));
                        const path = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
                        return (
                          <>
                            <path d={path} fill="none" stroke="#38BDF8" strokeWidth="2.8" strokeLinecap="round" />
                            {pts.map((p, i) => (
                              <g key={p.label + i}>
                                <circle cx={p.x} cy={p.y} r="4" fill="#38BDF8" />
                                <text x={p.x} y={H - 6} textAnchor="middle" className="fill-slate-400 text-[9.5px]">{p.label.slice(0, 10)}</text>
                              </g>
                            ))}
                          </>
                        );
                      })()
                    )}
                  </svg>
                );
              })()
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* ─── Main Grid + Formula Library ─── */}
      <div className="flex flex-1 min-h-[450px] max-h-[640px] overflow-hidden">
        <div className="flex-1 overflow-auto relative">
          <table className="border-collapse table-fixed text-xs select-none min-w-full">
            <thead className="sticky top-0 z-20 bg-slate-100 dark:bg-[#151A18]">
              <tr>
                <th className="w-12 border border-black/10 dark:border-white/10 text-[10px] font-semibold text-slate-400 sticky left-0 z-30 bg-slate-100 dark:bg-[#151A18]" />
                {Array.from({ length: activeSheet.colCount }).map((_, c) => {
                  const isActiveCol = selectedPos.col === c;
                  return (
                    <th
                      key={c}
                      style={{ width: activeSheet.colWidths[c] ?? 126 }}
                      className={`relative border border-black/10 dark:border-white/10 px-2 py-1.5 text-[11px] font-bold font-mono transition-colors ${
                        isActiveCol
                          ? 'bg-[#0AD167]/20 text-[#068A43] dark:text-[#15EB79]'
                          : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setActiveRowMenu(null);
                          setActiveColMenu(activeColMenu === c ? null : c);
                          setSelectedRef(cellId(c, selectedPos.row));
                        }}
                        title="Click for column options"
                        className="w-full h-full flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <span>{colIndexToLabel(c)}</span>
                      </button>

                      {/* Drag-to-resize right handle */}
                      <div
                        onMouseDown={(e) => startColResize(e, c)}
                        title="Drag to resize column"
                        className="absolute right-0 top-0 bottom-0 w-1.5 cursor-col-resize hover:bg-[#0AD167]/70"
                      />

                      {activeColMenu === c && (
                        <div
                          onClick={(e) => e.stopPropagation()}
                          className="absolute left-1/2 -translate-x-1/2 top-full z-40 mt-0.5 w-40 rounded-xl border border-black/12 dark:border-white/15 bg-white dark:bg-[#191F1C] shadow-2xl p-1 text-left font-sans text-[11px]"
                        >
                          <button type="button" onClick={() => handleSortColumn(c, 'asc')} className="w-full px-2.5 py-1.5 rounded-lg hover:bg-sky-500/15 flex items-center gap-1.5 cursor-pointer"><ArrowDownAZ className="h-3 w-3" /> Sort A → Z</button>
                          <button type="button" onClick={() => handleSortColumn(c, 'desc')} className="w-full px-2.5 py-1.5 rounded-lg hover:bg-sky-500/15 flex items-center gap-1.5 cursor-pointer"><ArrowUpZA className="h-3 w-3" /> Sort Z → A</button>
                          <button type="button" onClick={() => handleInsertCol(c)} className="w-full px-2.5 py-1.5 rounded-lg hover:bg-[#0AD167]/15 flex items-center gap-1.5 cursor-pointer"><ArrowLeftToLine className="h-3 w-3" /> Insert Left</button>
                          <button type="button" onClick={() => handleInsertCol(c + 1)} className="w-full px-2.5 py-1.5 rounded-lg hover:bg-[#0AD167]/15 flex items-center gap-1.5 cursor-pointer"><ArrowRightToLine className="h-3 w-3" /> Insert Right</button>
                          <button type="button" onClick={() => handleDeleteCol(c)} className="w-full px-2.5 py-1.5 rounded-lg hover:bg-rose-500/15 text-rose-500 flex items-center gap-1.5 cursor-pointer"><Trash2 className="h-3 w-3" /> Delete Col</button>
                        </div>
                      )}
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {Array.from({ length: activeSheet.rowCount }).map((_, r) => {
                const isActiveRow = selectedPos.row === r;
                const isFrozen = Boolean(activeSheet.frozenHeader && r === 0);
                return (
                  <tr key={r} className={isFrozen ? 'sticky top-[29px] z-10 shadow-xs' : ''}>
                    <td
                      className={`relative border border-black/10 dark:border-white/10 text-center text-[10px] font-semibold sticky left-0 z-10 font-mono tabular-nums transition-colors ${
                        isActiveRow
                          ? 'bg-[#0AD167]/20 text-[#068A43] dark:text-[#15EB79]'
                          : 'bg-slate-50 dark:bg-[#121614] text-slate-400'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setActiveColMenu(null);
                          setActiveRowMenu(activeRowMenu === r ? null : r);
                          setSelectedRef(cellId(selectedPos.col, r));
                        }}
                        title="Click for row options"
                        className="w-full h-8 cursor-pointer"
                      >
                        {r + 1}
                      </button>

                      {activeRowMenu === r && (
                        <div
                          onClick={(e) => e.stopPropagation()}
                          className="absolute left-full top-0 z-40 ml-0.5 w-36 rounded-xl border border-black/12 dark:border-white/15 bg-white dark:bg-[#191F1C] shadow-2xl p-1 text-left font-sans text-[11px]"
                        >
                          <button type="button" onClick={() => handleInsertRow(r)} className="w-full px-2.5 py-1.5 rounded-lg hover:bg-[#0AD167]/15 flex items-center gap-1.5 cursor-pointer"><ArrowUpToLine className="h-3 w-3" /> Insert Above</button>
                          <button type="button" onClick={() => handleInsertRow(r + 1)} className="w-full px-2.5 py-1.5 rounded-lg hover:bg-[#0AD167]/15 flex items-center gap-1.5 cursor-pointer"><ArrowDownToLine className="h-3 w-3" /> Insert Below</button>
                          <button type="button" onClick={() => handleDeleteRow(r)} className="w-full px-2.5 py-1.5 rounded-lg hover:bg-rose-500/15 text-rose-500 flex items-center gap-1.5 cursor-pointer"><Trash2 className="h-3 w-3" /> Delete Row</button>
                        </div>
                      )}
                    </td>
                    {Array.from({ length: activeSheet.colCount }).map((__, c) => {
                      const ref = cellId(c, r);
                      const cell = activeSheet.cells[ref];
                      const isSelected = selectedRef === ref;
                      const inRange = isInSelection(c, r);
                      const isMatch = findMatches.has(ref);
                      const isEditing = editingRef === ref;
                      const computed = sheetEval[ref];
                      const display = formatCellValue(computed, cell?.format, currencySymbol);
                      const isError = typeof computed === 'string' && computed.startsWith('#');

                      return (
                        <td
                          key={ref}
                          tabIndex={0}
                          onClick={(e) => {
                            if (e.shiftKey) {
                              if (!rangeAnchor) setRangeAnchor(selectedRef);
                            } else setRangeAnchor(null);
                            setSelectedRef(ref);
                            if (editingRef && editingRef !== ref) setEditingRef(null);
                          }}
                          onDoubleClick={() => setEditingRef(ref)}
                          onKeyDown={(e) => handleKeyNav(e, c, r)}
                          style={{
                            backgroundColor:
                              cell?.bgColor ??
                              (isMatch
                                ? 'rgba(245,158,11,0.28)'
                                : inRange && !isSelected
                                  ? 'rgba(10,209,103,0.12)'
                                  : isFrozen
                                    ? 'rgba(20,26,38,0.06)'
                                    : undefined),
                            color: isError ? undefined : cell?.textColor,
                            textAlign: cell?.align ?? (typeof computed === 'number' ? 'right' : 'left'),
                          }}
                          className={`border border-black/10 dark:border-white/[0.07] h-8 px-2 py-0.5 ${
                            cell?.wrap ? 'whitespace-normal break-words leading-tight' : 'truncate'
                          } focus:outline-none relative ${
                            isSelected ? 'ring-2 ring-inset ring-[#0AD167] z-10' : ''
                          } ${cell?.bold ? 'font-bold' : ''} ${cell?.italic ? 'italic' : ''} ${
                            cell?.underline ? 'underline' : ''
                          } ${
                            isError
                              ? 'text-rose-600 dark:text-[#FF7A6B] font-semibold'
                              : cell?.textColor
                                ? ''
                                : 'text-slate-800 dark:text-slate-100'
                          } tabular-nums`}
                        >
                          {isEditing ? (
                            <input
                              autoFocus
                              value={cell?.raw ?? ''}
                              onChange={(e) => updateCell(ref, { raw: e.target.value })}
                              onBlur={() => setEditingRef(null)}
                              className="w-full h-full bg-white dark:bg-[#0F141E] text-slate-900 dark:text-white font-mono text-xs focus:outline-none"
                            />
                          ) : (
                            display
                          )}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Collapsible Formula Library */}
        <AnimatePresence>
          {showFunctions && (
            <motion.aside
              initial={{ opacity: 0, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 16 }}
              transition={{ duration: 0.18 }}
              className="w-72 shrink-0 border-l border-black/10 dark:border-white/10 bg-slate-50 dark:bg-[#0D110F] flex flex-col"
            >
              <div className="flex items-center justify-between px-3 py-2.5 border-b border-black/8 dark:border-white/8">
                <span className="text-xs font-bold">Formula Library ({FORMULA_CATALOG.length})</span>
                <button type="button" onClick={() => setShowFunctions(false)} className="p-1 rounded hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"><X className="h-3.5 w-3.5" /></button>
              </div>
              <div className="p-2 border-b border-black/8 dark:border-white/8 space-y-2">
                <div className="relative">
                  <Search className="h-3.5 w-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={fnSearch}
                    onChange={(e) => setFnSearch(e.target.value)}
                    placeholder="Search SUM, XLOOKUP, EMI..."
                    className="w-full rounded-lg border border-black/10 dark:border-white/12 bg-white dark:bg-[#161B18] pl-8 pr-2.5 py-1.5 text-[11px] focus:outline-none focus:border-[#0AD167]"
                  />
                </div>
                <div className="flex flex-wrap gap-1">
                  {['All', 'Financial', 'Math & Stats', 'Logic', 'Lookup', 'Text', 'Date'].map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setFnFilter(cat)}
                      className={`px-2 py-0.5 rounded-md text-[10px] font-semibold cursor-pointer ${
                        fnFilter === cat ? 'bg-[#0AD167] text-[#051F11]' : 'bg-black/[0.04] dark:bg-white/[0.06] text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex-1 overflow-y-auto p-2 space-y-1.5">
                {filteredFunctions.map((fn) => (
                  <button
                    key={fn.name}
                    type="button"
                    onClick={() => {
                      updateCell(selectedRef, { raw: fn.example });
                      onNotify(`Inserted ${fn.name} into ${selectedRef}.`);
                    }}
                    className="w-full rounded-xl border border-black/8 dark:border-white/[0.07] bg-white/70 dark:bg-[#141916] p-2.5 text-left hover:border-[#0AD167]/60 hover:bg-[#0AD167]/[0.07] cursor-pointer"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold font-mono text-[#069448] dark:text-[#0AD167]">{fn.name}</span>
                      <span className="text-[9.5px] text-slate-400">{fn.category}</span>
                    </div>
                    <div className="text-[10px] font-mono text-slate-500 dark:text-slate-400 mt-0.5 truncate">{fn.syntax}</div>
                    <div className="text-[10.5px] text-slate-600 dark:text-slate-300 mt-0.5">{fn.description}</div>
                  </button>
                ))}
              </div>
            </motion.aside>
          )}
        </AnimatePresence>
      </div>

      {/* ─── Bottom Sheet Tabs + Template Selector + Selection Stats ─── */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-black/8 dark:border-white/8 px-3 py-2 bg-black/[0.02] dark:bg-white/[0.03] text-xs">
        <div className="flex flex-wrap items-center gap-1">
          {sheets.map((s) => {
            const active = s.id === activeSheet.id;
            return (
              <div
                key={s.id}
                className={`group inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold border transition-colors ${
                  active
                    ? 'border-[#0AD167] bg-[#0AD167]/15 text-[#068A43] dark:text-[#15EB79]'
                    : 'border-transparent hover:bg-black/5 dark:hover:bg-white/10 text-slate-600 dark:text-slate-400'
                }`}
              >
                {renamingId === s.id ? (
                  <input
                    autoFocus
                    value={renameDraft}
                    onChange={(e) => setRenameDraft(e.target.value)}
                    onBlur={() => {
                      const trimmed = renameDraft.trim() || s.name;
                      commitSheets(sheets.map((x) => (x.id === s.id ? { ...x, name: trimmed } : x)));
                      setRenamingId(null);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        const trimmed = renameDraft.trim() || s.name;
                        commitSheets(sheets.map((x) => (x.id === s.id ? { ...x, name: trimmed } : x)));
                        setRenamingId(null);
                      }
                    }}
                    className="w-24 bg-transparent focus:outline-none"
                  />
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      onChangeSheets(sheets, s.id);
                      setSelectedRef('A1');
                      setRangeAnchor(null);
                    }}
                    onDoubleClick={() => {
                      setRenamingId(s.id);
                      setRenameDraft(s.name);
                    }}
                    className="cursor-pointer whitespace-nowrap"
                  >
                    {s.name}
                  </button>
                )}
                {active && sheets.length > 1 && (
                  <button type="button" aria-label="Delete sheet" onClick={() => deleteSheet(s.id)} className="opacity-50 hover:opacity-100 hover:text-rose-500 cursor-pointer">
                    <Trash2 className="h-3 w-3" />
                  </button>
                )}
              </div>
            );
          })}

          <button type="button" onClick={() => addSheet()} title="New blank sheet" className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer">
            <Plus className="h-3 w-3" />
            <span>Sheet</span>
          </button>
          <button type="button" onClick={duplicateActiveSheet} title="Duplicate active sheet" className="p-1 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer">
            <Copy className="h-3 w-3" />
          </button>
          <select
            aria-label="Add template sheet"
            defaultValue=""
            onChange={(e) => {
              if (!e.target.value) return;
              addSheet(e.target.value as TemplateKey);
              e.target.value = '';
            }}
            className="rounded-lg border border-black/10 dark:border-white/12 bg-white dark:bg-[#161B18] px-2 py-1 text-[11px] font-semibold cursor-pointer"
          >
            <option value="">+ Template</option>
            <option value="budget">Monthly Budget</option>
            <option value="salary">Salary &amp; Tax Split</option>
            <option value="zakat">Zakat Calculator</option>
            <option value="loan">Loan PMT Model</option>
            <option value="fv">SIP &amp; FV Growth</option>
          </select>
        </div>

        {selectionRangeStats && (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-slate-600 dark:text-slate-300 tabular-nums">
            <span>Rows: <strong>{activeSheet.rowCount}</strong> · Cols: <strong>{activeSheet.colCount}</strong></span>
            <span>Count: <strong>{selectionRangeStats.countAll}</strong></span>
            {selectionRangeStats.numCount > 0 && (
              <>
                <span>Sum: <strong className="text-[#069448] dark:text-[#0AD167]">{formatCellValue(selectionRangeStats.sum, 'number', currencySymbol)}</strong></span>
                <span>Avg: <strong>{formatCellValue(selectionRangeStats.avg, 'number', currencySymbol)}</strong></span>
                <span>Min: <strong>{formatCellValue(selectionRangeStats.min, 'number', currencySymbol)}</strong></span>
                <span>Max: <strong>{formatCellValue(selectionRangeStats.max, 'number', currencySymbol)}</strong></span>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
