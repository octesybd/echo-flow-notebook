import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { History, Plus, RotateCcw, X } from 'lucide-react';
import type { NoteSnapshot } from '../types';

interface VersionHistoryModalProps {
  currentTitle: string;
  currentContent: string;
  snapshots: NoteSnapshot[];
  onCreateSnapshot: (label?: string) => void;
  onRestore: (snapshot: NoteSnapshot) => void;
  onClose: () => void;
}

function computeSimpleLineDiff(oldText: string, newText: string) {
  const oldLines = oldText.split('\n');
  const newLines = newText.split('\n');
  const oldSet = new Set(oldLines);
  const newSet = new Set(newLines);
  const rows: Array<{ kind: 'same' | 'removed' | 'added'; text: string }> = [];

  for (const line of oldLines) {
    if (!newSet.has(line) && line.trim() !== '') {
      rows.push({ kind: 'removed', text: line });
    }
  }
  for (const line of newLines) {
    if (!oldSet.has(line) && line.trim() !== '') {
      rows.push({ kind: 'added', text: line });
    } else {
      rows.push({ kind: 'same', text: line });
    }
  }
  return rows.slice(0, 200);
}

export function VersionHistoryModal({
  currentTitle,
  currentContent,
  snapshots,
  onCreateSnapshot,
  onRestore,
  onClose,
}: VersionHistoryModalProps) {
  const [selectedId, setSelectedId] = useState<string | null>(snapshots[0]?.id ?? null);
  const [showDiff, setShowDiff] = useState(true);
  const selected = useMemo(
    () => snapshots.find((s) => s.id === selectedId) ?? snapshots[0] ?? null,
    [snapshots, selectedId]
  );

  const diffRows = useMemo(() => {
    if (!selected) return [];
    return computeSimpleLineDiff(selected.content, currentContent);
  }, [selected, currentContent]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 8 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-4xl h-[78vh] rounded-2xl border border-black/10 dark:border-white/12 bg-white dark:bg-[#14171D] text-[#14161A] dark:text-[#F1F3F5] shadow-2xl overflow-hidden flex flex-col"
      >
        <div className="flex items-center justify-between gap-3 px-6 py-4 border-b border-black/8 dark:border-white/10">
          <div className="flex items-center gap-2">
            <History className="h-4 w-4 text-[#E5A235]" />
            <h3
              className="text-base font-semibold"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Version History · {currentTitle || 'Untitled Note'}
            </h3>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onCreateSnapshot('Manual snapshot')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#E5A235] text-[#171208] hover:bg-[#EDA93D] cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              Save Snapshot
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close version history"
              className="p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 min-h-0 flex flex-col sm:flex-row">
          {/* Snapshot list */}
          <div className="w-full sm:w-64 shrink-0 border-b sm:border-b-0 sm:border-r border-black/8 dark:border-white/10 overflow-y-auto p-3 space-y-1">
            {snapshots.length === 0 ? (
              <div className="p-4 text-xs text-[#6B7280] dark:text-[#8E96A4]">
                No saved revisions yet. Click <strong>Save Snapshot</strong> or keep editing — EchoFlow auto-captures versions as you write.
              </div>
            ) : (
              snapshots.map((snap) => {
                const active = selected?.id === snap.id;
                return (
                  <button
                    key={snap.id}
                    type="button"
                    onClick={() => setSelectedId(snap.id)}
                    className={`w-full text-left px-3 py-2.5 rounded-xl text-xs transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#E5A235]/15 text-[#14161A] dark:text-white border border-[#E5A235]/40'
                        : 'hover:bg-black/5 dark:hover:bg-white/6 text-[#525866] dark:text-[#9BA3B0]'
                    }`}
                  >
                    <div className="font-medium truncate">
                      {snap.label || 'Auto-saved revision'}
                    </div>
                    <div className="mt-0.5 text-[11px] opacity-75 tabular-nums">
                      {new Date(snap.savedAt).toLocaleString(undefined, {
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}{' '}
                      · {snap.wordCount}w
                    </div>
                  </button>
                );
              })
            )}
          </div>

          {/* Preview / Diff */}
          <div className="flex-1 min-w-0 flex flex-col overflow-hidden">
            {selected ? (
              <>
                <div className="flex items-center justify-between gap-3 px-5 py-3 border-b border-black/8 dark:border-white/8 text-xs">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setShowDiff(true)}
                      className={`px-2.5 py-1 rounded-md cursor-pointer ${
                        showDiff
                          ? 'bg-black/10 dark:bg-white/12 font-medium'
                          : 'opacity-65 hover:opacity-100'
                      }`}
                    >
                      Diff vs Current
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowDiff(false)}
                      className={`px-2.5 py-1 rounded-md cursor-pointer ${
                        !showDiff
                          ? 'bg-black/10 dark:bg-white/12 font-medium'
                          : 'opacity-65 hover:opacity-100'
                      }`}
                    >
                      Full Snapshot
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onRestore(selected);
                      onClose();
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-black/15 dark:border-white/15 hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Restore this version
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto p-5 font-mono text-xs leading-relaxed">
                  {showDiff ? (
                    <div className="space-y-0.5">
                      {diffRows.map((r, i) => (
                        <div
                          key={i}
                          className={`px-2 py-0.5 rounded whitespace-pre-wrap ${
                            r.kind === 'removed'
                              ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                              : r.kind === 'added'
                                ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                                : 'opacity-70'
                          }`}
                        >
                          <span className="select-none mr-2 opacity-60">
                            {r.kind === 'removed' ? '−' : r.kind === 'added' ? '+' : ' '}
                          </span>
                          {r.text || ' '}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="whitespace-pre-wrap">{selected.content || '(Empty)'}</div>
                  )}
                </div>
              </>
            ) : (
              <div className="flex-1 flex items-center justify-center text-xs text-[#6B7280] dark:text-[#8E96A4]">
                Select a snapshot to inspect or restore.
              </div>
            )}
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
