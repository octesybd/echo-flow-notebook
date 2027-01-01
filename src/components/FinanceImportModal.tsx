import { useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Check,
  Download,
  FileSpreadsheet,
  FileText,
  Loader2,
  Table2,
  Upload,
  X,
} from 'lucide-react';
import {
  buildTransactionsFromSheet,
  downloadExcelTemplateXlsx,
  parseExcelWorkbookFile,
  parsePdfStatementFile,
  type DetectedColumnMap,
  type ParsedImportResult,
} from '../lib/financeImportExport';
import type { FinanceSheet } from '../lib/financeFormula';
import type { FinanceAccount, FinanceTransaction } from '../lib/financeStore';

interface FinanceImportModalProps {
  open: boolean;
  onClose: () => void;
  accounts: FinanceAccount[];
  currencySymbol: string;
  onCommitImport: (payload: {
    transactions: FinanceTransaction[];
    sheets: FinanceSheet[];
    mode: 'ledger' | 'sheet' | 'both';
    sourceLabel: string;
  }) => void;
  onNotify: (msg: string) => void;
}

export function FinanceImportModal({
  open,
  onClose,
  accounts,
  currencySymbol,
  onCommitImport,
  onNotify,
}: FinanceImportModalProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [parsed, setParsed] = useState<ParsedImportResult | null>(null);
  const [selectedSheetIdx, setSelectedSheetIdx] = useState(0);
  const [columnMap, setColumnMap] = useState<DetectedColumnMap | null>(null);
  const [importMode, setImportMode] = useState<'ledger' | 'sheet' | 'both'>('both');
  const [targetAccountId, setTargetAccountId] = useState(accounts[0]?.id ?? 'acc-bank');
  const [excludedRows, setExcludedRows] = useState<Set<number>>(new Set());

  const resetState = () => {
    setParsed(null);
    setError(null);
    setColumnMap(null);
    setSelectedSheetIdx(0);
    setExcludedRows(new Set());
  };

  const handleClose = () => {
    resetState();
    onClose();
  };

  const handleFile = async (file: File) => {
    setError(null);
    setLoading(true);
    try {
      const lower = file.name.toLowerCase();
      let result: ParsedImportResult;
      if (lower.endsWith('.pdf')) {
        result = await parsePdfStatementFile(file);
      } else if (
        lower.endsWith('.xlsx') ||
        lower.endsWith('.xls') ||
        lower.endsWith('.csv') ||
        lower.endsWith('.ods')
      ) {
        result = await parseExcelWorkbookFile(file);
      } else {
        throw new Error('Please upload an Excel (.xlsx, .xls, .csv) or PDF (.pdf) file.');
      }
      setParsed(result);
      setSelectedSheetIdx(0);
      setColumnMap(result.suggestedMap);
      setExcludedRows(new Set());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to parse file.');
    } finally {
      setLoading(false);
    }
  };

  const activeSheetPreview = parsed?.sheets[selectedSheetIdx] ?? null;

  const previewTransactions =
    parsed && activeSheetPreview && columnMap
      ? buildTransactionsFromSheet(
          activeSheetPreview.headers,
          activeSheetPreview.rows.filter((_, idx) => !excludedRows.has(idx)),
          columnMap,
          targetAccountId,
          parsed.fileType
        )
      : [];

  const handleConfirm = () => {
    if (!parsed || !activeSheetPreview) return;
    const sheetsToAdd =
      importMode === 'ledger' ? [] : parsed.sheets.map((s) => s.sheet);
    const txToAdd = importMode === 'sheet' ? [] : previewTransactions;

    if (txToAdd.length === 0 && sheetsToAdd.length === 0) {
      onNotify('Select at least one row or switch import mode to Spreadsheet Sheet.');
      return;
    }

    onCommitImport({
      transactions: txToAdd,
      sheets: sheetsToAdd,
      mode: importMode,
      sourceLabel: parsed.fileName,
    });
    handleClose();
  };

  const columnOptions = activeSheetPreview
    ? [{ label: '— None —', value: -1 }, ...activeSheetPreview.headers.map((h, i) => ({ label: `${String.fromCharCode(65 + (i % 26))}: ${h || `Column ${i + 1}`}`, value: i }))]
    : [];

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-sm p-4"
          onClick={handleClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-5xl max-h-[90vh] flex flex-col overflow-hidden rounded-3xl border border-black/10 dark:border-white/15 bg-white dark:bg-[#0D1318] shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-4 border-b border-black/8 dark:border-white/10 px-6 py-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                  <FileSpreadsheet className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-900 dark:text-white">
                    Excel &amp; PDF Import Studio
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    100% offline parsing · Preserves Excel formulas &amp; reconstructs PDF bank statement tables
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    downloadExcelTemplateXlsx();
                    onNotify('Downloaded EchoFlow-Finance-Template.xlsx');
                  }}
                  className="hidden sm:inline-flex items-center gap-1.5 rounded-xl border border-black/10 dark:border-white/12 px-3 py-1.5 text-xs font-semibold hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5 text-emerald-500" />
                  <span>Sample Template</span>
                </button>
                <button
                  type="button"
                  aria-label="Close import modal"
                  onClick={handleClose}
                  className="p-2 rounded-xl hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-6 space-y-5">
              {!parsed ? (
                <div className="space-y-5">
                  <div
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDragging(true);
                    }}
                    onDragLeave={() => setDragging(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setDragging(false);
                      const file = e.dataTransfer.files[0];
                      if (file) void handleFile(file);
                    }}
                    onClick={() => fileInputRef.current?.click()}
                    className={`rounded-3xl border-2 border-dashed p-12 text-center cursor-pointer transition-all ${
                      dragging
                        ? 'border-emerald-500 bg-emerald-500/10 scale-[1.01]'
                        : 'border-black/15 dark:border-white/15 hover:border-emerald-500/60 hover:bg-emerald-500/[0.03]'
                    }`}
                  >
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".xlsx,.xls,.csv,.ods,.pdf"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) void handleFile(file);
                        e.target.value = '';
                      }}
                    />
                    {loading ? (
                      <div className="flex flex-col items-center gap-3">
                        <Loader2 className="h-10 w-10 text-emerald-500 animate-spin" />
                        <div className="text-sm font-semibold">Reading sheets &amp; extracting transactions offline...</div>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center gap-3">
                        <div className="flex items-center gap-3">
                          <div className="h-14 w-14 rounded-2xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                            <FileSpreadsheet className="h-7 w-7" />
                          </div>
                          <div className="h-14 w-14 rounded-2xl bg-rose-500/15 text-rose-600 dark:text-rose-400 flex items-center justify-center">
                            <FileText className="h-7 w-7" />
                          </div>
                        </div>
                        <div className="text-lg font-bold text-slate-900 dark:text-white mt-1">
                          Drop your Excel workbook or PDF statement here
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md">
                          Supports <strong>.xlsx</strong>, <strong>.xls</strong>, <strong>.csv</strong> (multiple sheets &amp; real formulas preserved) and <strong>.pdf</strong> bank statements. Nothing leaves your device.
                        </p>
                        <div className="mt-2 inline-flex items-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-white">
                          <Upload className="h-4 w-4" />
                          <span>Browse File</span>
                        </div>
                      </div>
                    )}
                  </div>

                  {error && (
                    <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs font-medium text-rose-700 dark:text-rose-300">
                      {error}
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                    <div className="rounded-2xl border border-black/8 dark:border-white/10 p-4 space-y-1">
                      <div className="font-bold text-slate-900 dark:text-white">Preserves Formulas</div>
                      <div className="text-slate-500 dark:text-slate-400">
                        Excel formulas like <code>=SUM()</code>, <code>=IF()</code>, and <code>=PMT()</code> open directly in your Spreadsheet Studio.
                      </div>
                    </div>
                    <div className="rounded-2xl border border-black/8 dark:border-white/10 p-4 space-y-1">
                      <div className="font-bold text-slate-900 dark:text-white">Smart Column Mapping</div>
                      <div className="text-slate-500 dark:text-slate-400">
                        Auto-detects Date, Description, Debit, Credit, Amount, and auto-guesses categories like Groceries &amp; Salary.
                      </div>
                    </div>
                    <div className="rounded-2xl border border-black/8 dark:border-white/10 p-4 space-y-1">
                      <div className="font-bold text-slate-900 dark:text-white">Private PDF Reader</div>
                      <div className="text-slate-500 dark:text-slate-400">
                        Reconstructs bank statement tables line-by-line right inside your browser with zero cloud uploads.
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* File Summary Bar */}
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-500/30 bg-emerald-500/[0.07] p-4">
                    <div className="flex items-center gap-3">
                      {parsed.fileType === 'pdf' ? (
                        <FileText className="h-5 w-5 text-rose-500" />
                      ) : (
                        <FileSpreadsheet className="h-5 w-5 text-emerald-500" />
                      )}
                      <div>
                        <div className="text-sm font-bold text-slate-900 dark:text-white">
                          {parsed.fileName}
                        </div>
                        <div className="text-xs text-slate-600 dark:text-slate-300 tabular-nums">
                          {parsed.sheets.length} sheet{parsed.sheets.length > 1 ? 's' : ''}
                          {parsed.pageCount ? ` · ${parsed.pageCount} PDF pages` : ''} ·{' '}
                          {previewTransactions.length} transactions ready
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={resetState}
                      className="text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white cursor-pointer underline"
                    >
                      Choose another file
                    </button>
                  </div>

                  {/* Sheet Tabs if Excel has multiple sheets */}
                  {parsed.sheets.length > 1 && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      {parsed.sheets.map((s, idx) => (
                        <button
                          key={s.sheet.id}
                          type="button"
                          onClick={() => {
                            setSelectedSheetIdx(idx);
                            setExcludedRows(new Set());
                          }}
                          className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold cursor-pointer border transition-colors ${
                            idx === selectedSheetIdx
                              ? 'border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                              : 'border-black/10 dark:border-white/10 hover:bg-black/5 dark:hover:bg-white/10'
                          }`}
                        >
                          <Table2 className="h-3.5 w-3.5" />
                          <span>{s.name}</span>
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Import Mode + Account Selector */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                        Import Destination
                      </span>
                      <div className="grid grid-cols-3 gap-1.5 rounded-xl border border-black/10 dark:border-white/10 p-1 bg-black/[0.02] dark:bg-white/[0.03]">
                        {(
                          [
                            { id: 'both', label: 'Both' },
                            { id: 'ledger', label: 'Ledger Only' },
                            { id: 'sheet', label: 'Sheet Only' },
                          ] as const
                        ).map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setImportMode(opt.id)}
                            className={`py-2 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                              importMode === opt.id
                                ? 'bg-emerald-600 text-white'
                                : 'text-slate-600 dark:text-slate-300 hover:bg-black/5 dark:hover:bg-white/10'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <label className="space-y-1.5 block">
                      <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                        Default Account for Imported Transactions
                      </span>
                      <select
                        value={targetAccountId}
                        onChange={(e) => setTargetAccountId(e.target.value)}
                        className="w-full rounded-xl border border-black/10 dark:border-white/12 bg-white dark:bg-[#131C23] px-3 py-2 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                      >
                        {accounts.map((a) => (
                          <option key={a.id} value={a.id}>
                            {a.name}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>

                  {/* Column Mapping Controls */}
                  {importMode !== 'sheet' && columnMap && (
                    <div className="rounded-2xl border border-black/8 dark:border-white/10 p-4 space-y-3">
                      <div className="text-xs font-bold text-slate-700 dark:text-slate-200">
                        Column Mapping (Auto-detected)
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                        {(
                          [
                            { key: 'dateCol', label: 'Date' },
                            { key: 'descriptionCol', label: 'Description' },
                            { key: 'amountCol', label: 'Amount' },
                            { key: 'debitCol', label: 'Debit / Out' },
                            { key: 'creditCol', label: 'Credit / In' },
                            { key: 'categoryCol', label: 'Category' },
                          ] as const
                        ).map((field) => (
                          <label key={field.key} className="space-y-1 block">
                            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                              {field.label}
                            </span>
                            <select
                              value={columnMap[field.key]}
                              onChange={(e) =>
                                setColumnMap({ ...columnMap, [field.key]: Number(e.target.value) })
                              }
                              className="w-full rounded-lg border border-black/10 dark:border-white/12 bg-white dark:bg-[#131C23] px-2 py-1.5 text-xs focus:outline-none"
                            >
                              {columnOptions.map((o) => (
                                <option key={o.value} value={o.value}>
                                  {o.label}
                                </option>
                              ))}
                            </select>
                          </label>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Data Preview Table */}
                  {activeSheetPreview && (
                    <div className="rounded-2xl border border-black/8 dark:border-white/10 overflow-hidden">
                      <div className="flex items-center justify-between px-4 py-2.5 bg-black/[0.025] dark:bg-white/[0.04] border-b border-black/8 dark:border-white/10 text-xs">
                        <span className="font-semibold text-slate-700 dark:text-slate-200">
                          Preview ({activeSheetPreview.rows.length} rows)
                        </span>
                        <span className="text-slate-500 dark:text-slate-400 tabular-nums">
                          {currencySymbol} {previewTransactions.reduce((a, t) => a + t.amount, 0).toLocaleString()} total parsed
                        </span>
                      </div>
                      <div className="overflow-x-auto max-h-60">
                        <table className="w-full text-xs text-left">
                          <thead className="bg-black/[0.02] dark:bg-white/[0.03] sticky top-0">
                            <tr>
                              <th className="px-3 py-2 w-9">Use</th>
                              {activeSheetPreview.headers.slice(0, 8).map((h, i) => (
                                <th key={i} className="px-3 py-2 font-semibold text-slate-600 dark:text-slate-300 whitespace-nowrap">
                                  {h || `Col ${i + 1}`}
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-black/6 dark:divide-white/6">
                            {activeSheetPreview.rows.slice(0, 40).map((r, rIdx) => {
                              const excluded = excludedRows.has(rIdx);
                              return (
                                <tr
                                  key={rIdx}
                                  className={excluded ? 'opacity-40' : 'hover:bg-black/[0.02] dark:hover:bg-white/[0.03]'}
                                >
                                  <td className="px-3 py-2">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setExcludedRows((prev) => {
                                          const next = new Set(prev);
                                          if (next.has(rIdx)) next.delete(rIdx);
                                          else next.add(rIdx);
                                          return next;
                                        })
                                      }
                                      className={`h-4 w-4 rounded border flex items-center justify-center cursor-pointer ${
                                        !excluded
                                          ? 'bg-emerald-600 border-emerald-600 text-white'
                                          : 'border-slate-400'
                                      }`}
                                    >
                                      {!excluded && <Check className="h-3 w-3" />}
                                    </button>
                                  </td>
                                  {activeSheetPreview.headers.slice(0, 8).map((_, cIdx) => (
                                    <td key={cIdx} className="px-3 py-2 whitespace-nowrap tabular-nums text-slate-700 dark:text-slate-200 max-w-[200px] truncate">
                                      {r[cIdx] ?? ''}
                                    </td>
                                  ))}
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between gap-3 border-t border-black/8 dark:border-white/10 px-6 py-4 bg-black/[0.015] dark:bg-white/[0.02]">
              <button
                type="button"
                onClick={handleClose}
                className="rounded-xl border border-black/10 dark:border-white/12 px-4 py-2 text-xs font-semibold hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
              >
                Cancel
              </button>
              {parsed && (
                <button
                  type="button"
                  onClick={handleConfirm}
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 px-5 py-2 text-xs font-semibold text-white shadow-sm cursor-pointer transition-colors"
                >
                  <Check className="h-4 w-4" />
                  <span>
                    Import{' '}
                    {importMode === 'sheet'
                      ? `${parsed.sheets.length} Sheet${parsed.sheets.length > 1 ? 's' : ''}`
                      : importMode === 'ledger'
                        ? `${previewTransactions.length} Transactions`
                        : `${previewTransactions.length} Transactions + ${parsed.sheets.length} Sheet${parsed.sheets.length > 1 ? 's' : ''}`}
                  </span>
                </button>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
