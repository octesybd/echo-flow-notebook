import { useRef, useState } from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Columns3,
  Minus,
  Plus,
  Rows3,
  Trash2,
} from 'lucide-react';
import type { ParsedTable, TableAlignment } from '../lib/markdownTables';

interface TableGridPickerProps {
  onPick: (bodyRows: number, cols: number) => void;
  onClose: () => void;
}

export function TableGridPicker({ onPick, onClose }: TableGridPickerProps) {
  const [hoverRows, setHoverRows] = useState(3);
  const [hoverCols, setHoverCols] = useState(3);

  const maxR = 6;
  const maxC = 6;

  return (
    <div
      className="w-56 rounded-xl border border-black/12 dark:border-white/14 bg-white dark:bg-[#151920] text-[#14161A] dark:text-[#F1F3F5] shadow-2xl p-3.5 z-40"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="flex items-center justify-between text-xs mb-2.5">
        <span className="font-semibold">Insert Table</span>
        <span className="font-mono tabular-nums text-[11px] text-[#6B7280] dark:text-[#98A0AE]">
          {hoverCols} × {hoverRows}
        </span>
      </div>

      <div className="grid grid-cols-6 gap-1">
        {Array.from({ length: maxR }, (_, rIdx) =>
          Array.from({ length: maxC }, (_, cIdx) => {
            const r = rIdx + 1;
            const c = cIdx + 1;
            const active = r <= hoverRows && c <= hoverCols;
            return (
              <button
                key={`${r}-${c}`}
                type="button"
                onMouseEnter={() => {
                  setHoverRows(r);
                  setHoverCols(c);
                }}
                onFocus={() => {
                  setHoverRows(r);
                  setHoverCols(c);
                }}
                onClick={() => {
                  // Row 1 is the header row; remaining rows are body rows (minimum 1 body row)
                  onPick(Math.max(1, r - 1), c);
                  onClose();
                }}
                aria-label={`Insert ${c} by ${r} table`}
                className={`h-6 w-full rounded-[4px] border transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#E5A235]/35 border-[#E5A235]'
                    : 'bg-black/[0.03] dark:bg-white/[0.04] border-black/12 dark:border-white/12 hover:border-[#E5A235]/60'
                }`}
              />
            );
          })
        )}
      </div>

      <p className="mt-2.5 text-[11px] text-[#6B7280] dark:text-[#8E96A4]">
        Includes 1 header row + {Math.max(1, hoverRows - 1)}{' '}
        {Math.max(1, hoverRows - 1) === 1 ? 'data row' : 'data rows'}.
      </p>
    </div>
  );
}

interface InteractiveTableProps {
  table: ParsedTable;
  isDark: boolean;
  border: string;
  muted: string;
  fontClassName: string;
  fontSize: number;
  onChange: (next: ParsedTable) => void;
  onDeleteTable: () => void;
}

export function InteractiveTable({
  table,
  isDark,
  border,
  muted,
  fontClassName,
  fontSize,
  onChange,
  onDeleteTable,
}: InteractiveTableProps) {
  // Active cell: row === -1 means header row
  const [activeCell, setActiveCell] = useState<{ row: number; col: number }>({
    row: -1,
    col: 0,
  });
  const [focused, setFocused] = useState(false);
  const cellRefs = useRef<Map<string, HTMLInputElement>>(new Map());

  const colCount = table.headers.length;
  const rowCount = table.rows.length;

  const focusCell = (row: number, col: number) => {
    window.requestAnimationFrame(() => {
      const el = cellRefs.current.get(`${row}:${col}`);
      if (el) {
        el.focus();
        el.select();
      }
    });
  };

  const updateHeader = (col: number, val: string) => {
    const nextHeaders = [...table.headers];
    nextHeaders[col] = val;
    onChange({ ...table, headers: nextHeaders });
  };

  const updateCell = (row: number, col: number, val: string) => {
    const nextRows = table.rows.map((r, rIdx) =>
      rIdx === row ? r.map((c, cIdx) => (cIdx === col ? val : c)) : r
    );
    onChange({ ...table, rows: nextRows });
  };

  const addRowAt = (insertIndex: number) => {
    const clamped = Math.max(0, Math.min(rowCount, insertIndex));
    const blank = Array.from({ length: colCount }, () => '');
    const nextRows = [
      ...table.rows.slice(0, clamped),
      blank,
      ...table.rows.slice(clamped),
    ];
    onChange({ ...table, rows: nextRows });
    setActiveCell({ row: clamped, col: activeCell.col });
    focusCell(clamped, Math.min(activeCell.col, colCount - 1));
  };

  const deleteRowAt = (rowIdx: number) => {
    if (rowCount <= 1) {
      // Clear cells if only 1 data row remains
      onChange({
        ...table,
        rows: [Array.from({ length: colCount }, () => '')],
      });
      return;
    }
    const nextRows = table.rows.filter((_, idx) => idx !== rowIdx);
    onChange({ ...table, rows: nextRows });
    const nextRow = Math.min(rowIdx, nextRows.length - 1);
    setActiveCell({ row: nextRow, col: activeCell.col });
  };

  const addColumnAt = (insertIndex: number) => {
    const clamped = Math.max(0, Math.min(colCount, insertIndex));
    const nextHeaders = [
      ...table.headers.slice(0, clamped),
      `Column ${colCount + 1}`,
      ...table.headers.slice(clamped),
    ];
    const nextAlignments: TableAlignment[] = [
      ...table.alignments.slice(0, clamped),
      'left',
      ...table.alignments.slice(clamped),
    ];
    const nextRows = table.rows.map((r) => [
      ...r.slice(0, clamped),
      '',
      ...r.slice(clamped),
    ]);
    onChange({ headers: nextHeaders, alignments: nextAlignments, rows: nextRows });
    setActiveCell({ row: activeCell.row, col: clamped });
    focusCell(activeCell.row, clamped);
  };

  const deleteColumnAt = (colIdx: number) => {
    if (colCount <= 1) return;
    const nextHeaders = table.headers.filter((_, i) => i !== colIdx);
    const nextAlignments = table.alignments.filter((_, i) => i !== colIdx);
    const nextRows = table.rows.map((r) => r.filter((_, i) => i !== colIdx));
    onChange({ headers: nextHeaders, alignments: nextAlignments, rows: nextRows });
    setActiveCell({
      row: activeCell.row,
      col: Math.min(colIdx, nextHeaders.length - 1),
    });
  };

  const setColumnAlignment = (colIdx: number, align: TableAlignment) => {
    const nextAlignments = [...table.alignments];
    nextAlignments[colIdx] = align;
    onChange({ ...table, alignments: nextAlignments });
  };

  const handleCellKeyDown = (
    e: React.KeyboardEvent<HTMLInputElement>,
    row: number,
    col: number
  ) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      if (!e.shiftKey) {
        if (col + 1 < colCount) {
          focusCell(row, col + 1);
        } else if (row + 1 < rowCount) {
          focusCell(row + 1, 0);
        } else {
          // Pressing Tab in the very last cell adds a new row (just like MS Word!)
          addRowAt(rowCount);
          focusCell(rowCount, 0);
        }
      } else {
        if (col - 1 >= 0) {
          focusCell(row, col - 1);
        } else if (row - 1 >= -1) {
          focusCell(row - 1, colCount - 1);
        }
      }
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (row + 1 < rowCount) {
        focusCell(row + 1, col);
      } else {
        addRowAt(rowCount);
        focusCell(rowCount, col);
      }
    }
  };

  const headerBg = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.055)';
  const stripeBg = isDark ? 'rgba(255,255,255,0.025)' : 'rgba(0,0,0,0.018)';
  const chromeBg = isDark ? 'rgba(0,0,0,0.28)' : 'rgba(255,255,255,0.65)';
  const currentAlign = table.alignments[activeCell.col] ?? 'left';

  const alignClass = (a: TableAlignment) =>
    a === 'center' ? 'text-center' : a === 'right' ? 'text-right' : 'text-left';

  return (
    <div
      className="my-5 group/tbl"
      onFocus={() => setFocused(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
          setFocused(false);
        }
      }}
    >
      {/* Contextual MS Word-style Table Toolbar */}
      <div
        className={`mb-1.5 flex flex-wrap items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg border text-[11px] transition-opacity duration-150 ${
          focused ? 'opacity-100' : 'opacity-80 group-hover/tbl:opacity-100'
        }`}
        style={{ borderColor: border, backgroundColor: chromeBg, color: muted }}
      >
        <div className="flex flex-wrap items-center gap-1">
          <span className="inline-flex items-center gap-1 font-medium mr-1 tabular-nums">
            {colCount}×{rowCount + 1}
          </span>
          <span className="h-3.5 w-px bg-current opacity-20 mx-0.5" />

          {/* Row controls */}
          <button
            type="button"
            onClick={() => addRowAt(activeCell.row < 0 ? 0 : activeCell.row + 1)}
            title="Add row below active cell"
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md hover:bg-black/10 dark:hover:bg-white/10 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Rows3 className="h-3 w-3" />
            <span>+ Row</span>
          </button>
          <button
            type="button"
            disabled={activeCell.row < 0 && rowCount <= 1}
            onClick={() => deleteRowAt(activeCell.row < 0 ? rowCount - 1 : activeCell.row)}
            title="Remove active row"
            className="inline-flex items-center gap-0.5 px-1.5 py-1 rounded-md hover:bg-rose-500/15 hover:text-rose-500 disabled:opacity-35 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Minus className="h-3 w-3" />
            <span>Row</span>
          </button>

          <span className="h-3.5 w-px bg-current opacity-20 mx-0.5" />

          {/* Column controls */}
          <button
            type="button"
            onClick={() => addColumnAt(activeCell.col + 1)}
            title="Add column to the right"
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md hover:bg-black/10 dark:hover:bg-white/10 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Columns3 className="h-3 w-3" />
            <span>+ Col</span>
          </button>
          <button
            type="button"
            disabled={colCount <= 1}
            onClick={() => deleteColumnAt(activeCell.col)}
            title="Remove active column"
            className="inline-flex items-center gap-0.5 px-1.5 py-1 rounded-md hover:bg-rose-500/15 hover:text-rose-500 disabled:opacity-35 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Minus className="h-3 w-3" />
            <span>Col</span>
          </button>

          <span className="h-3.5 w-px bg-current opacity-20 mx-0.5" />

          {/* Column text alignment */}
          {(
            [
              { id: 'left' as TableAlignment, icon: AlignLeft, label: 'Align left' },
              { id: 'center' as TableAlignment, icon: AlignCenter, label: 'Align center' },
              { id: 'right' as TableAlignment, icon: AlignRight, label: 'Align right' },
            ] as const
          ).map((a) => (
            <button
              key={a.id}
              type="button"
              onClick={() => setColumnAlignment(activeCell.col, a.id)}
              title={a.label}
              className={`p-1 rounded-md transition-colors cursor-pointer ${
                currentAlign === a.id
                  ? 'bg-[#E5A235] text-[#171208]'
                  : 'hover:bg-black/10 dark:hover:bg-white/10'
              }`}
            >
              <a.icon className="h-3 w-3" />
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={onDeleteTable}
          title="Delete table"
          className="inline-flex items-center gap-1 px-2 py-1 rounded-md hover:bg-rose-500/15 hover:text-rose-500 transition-colors cursor-pointer whitespace-nowrap"
        >
          <Trash2 className="h-3 w-3" />
          <span className="hidden sm:inline">Delete</span>
        </button>
      </div>

      {/* Visual Table Grid + Right "+ Col" edge button */}
      <div className="flex items-stretch gap-1.5">
        <div
          className="flex-1 overflow-x-auto rounded-xl border"
          style={{ borderColor: border }}
        >
          <table
            className={`w-full border-collapse ${fontClassName}`}
            style={{ fontSize: `${Math.max(13, Math.min(fontSize, 20))}px` }}
          >
            <thead>
              <tr style={{ backgroundColor: headerBg }}>
                {table.headers.map((header, cIdx) => {
                  const isActive = focused && activeCell.row === -1 && activeCell.col === cIdx;
                  return (
                    <th
                      key={`h-${cIdx}`}
                      className="p-0 border-b border-r last:border-r-0 min-w-[110px]"
                      style={{
                        borderColor: border,
                        boxShadow: isActive ? 'inset 0 0 0 2px #E5A235' : undefined,
                      }}
                    >
                      <input
                        ref={(el) => {
                          if (el) cellRefs.current.set(`-1:${cIdx}`, el);
                          else cellRefs.current.delete(`-1:${cIdx}`);
                        }}
                        type="text"
                        value={header}
                        onFocus={() => setActiveCell({ row: -1, col: cIdx })}
                        onChange={(e) => updateHeader(cIdx, e.target.value)}
                        onKeyDown={(e) => handleCellKeyDown(e, -1, cIdx)}
                        placeholder={`Column ${cIdx + 1}`}
                        className={`w-full bg-transparent px-3 py-2.5 font-semibold focus:outline-none placeholder:opacity-40 ${alignClass(
                          table.alignments[cIdx] ?? 'left'
                        )}`}
                      />
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {table.rows.map((row, rIdx) => (
                <tr
                  key={`r-${rIdx}`}
                  style={{ backgroundColor: rIdx % 2 === 1 ? stripeBg : 'transparent' }}
                >
                  {row.map((cell, cIdx) => {
                    const isActive =
                      focused && activeCell.row === rIdx && activeCell.col === cIdx;
                    return (
                      <td
                        key={`c-${rIdx}-${cIdx}`}
                        className="p-0 border-b last:border-r-0 border-r min-w-[110px]"
                        style={{
                          borderColor: border,
                          borderBottomWidth: rIdx === rowCount - 1 ? 0 : 1,
                          boxShadow: isActive ? 'inset 0 0 0 2px #E5A235' : undefined,
                        }}
                      >
                        <input
                          ref={(el) => {
                            if (el) cellRefs.current.set(`${rIdx}:${cIdx}`, el);
                            else cellRefs.current.delete(`${rIdx}:${cIdx}`);
                          }}
                          type="text"
                          value={cell}
                          onFocus={() => setActiveCell({ row: rIdx, col: cIdx })}
                          onChange={(e) => updateCell(rIdx, cIdx, e.target.value)}
                          onKeyDown={(e) => handleCellKeyDown(e, rIdx, cIdx)}
                          placeholder="—"
                          className={`w-full bg-transparent px-3 py-2 focus:outline-none placeholder:opacity-25 ${alignClass(
                            table.alignments[cIdx] ?? 'left'
                          )}`}
                        />
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Edge + Column button */}
        <button
          type="button"
          onClick={() => addColumnAt(colCount)}
          title="Add column"
          aria-label="Add column"
          className="w-7 shrink-0 rounded-xl border border-dashed flex items-center justify-center opacity-50 hover:opacity-100 hover:border-[#E5A235] hover:text-[#E5A235] transition-all cursor-pointer"
          style={{ borderColor: border }}
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Bottom edge + Row button */}
      <button
        type="button"
        onClick={() => addRowAt(rowCount)}
        className="mt-1.5 mr-8.5 w-[calc(100%-2.125rem)] py-1 rounded-lg border border-dashed flex items-center justify-center gap-1 text-[11px] opacity-50 hover:opacity-100 hover:border-[#E5A235] hover:text-[#E5A235] transition-all cursor-pointer"
        style={{ borderColor: border }}
      >
        <Plus className="h-3 w-3" />
        Add row
      </button>
    </div>
  );
}
