import { useState } from 'react';
import { motion } from 'motion/react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  AlertCircle,
  Brain,
  Copy,
  FilePlus2,
  Loader2,
  Send,
  TextCursorInput,
  X,
} from 'lucide-react';
import type { Note } from '../types';

interface DeepThinkPanelProps {
  activeNote: Note | null;
  activeContent: string;
  allNotes: Note[];
  isOnline: boolean;
  onInsertIntoNote?: (markdown: string) => void;
  onCreateNoteFromResult: (title: string, markdown: string) => void;
  onClose: () => void;
  onNotify: (msg: string) => void;
}

const PRESETS = [
  {
    label: 'Synthesize & Critique',
    prompt:
      'Analyze the structure, clarity, and strongest arguments in this note. Identify gaps, vague claims, and suggest concrete improvements.',
  },
  {
    label: 'Deep Outline',
    prompt:
      'Expand the concepts in this note into a comprehensive, logically sequenced Markdown outline with key sub-questions and references to explore.',
  },
  {
    label: 'Action Plan',
    prompt:
      'Extract every implied decision, dependency, and next step into a prioritized Markdown checklist grouped by milestone.',
  },
  {
    label: 'Cross-Note Connections',
    prompt:
      'Find non-obvious thematic links, contradictions, and synthesis opportunities across my workspace notes.',
  },
];

export function DeepThinkPanel({
  activeNote,
  activeContent,
  allNotes,
  isOnline,
  onInsertIntoNote,
  onCreateNoteFromResult,
  onClose,
  onNotify,
}: DeepThinkPanelProps) {
  const [prompt, setPrompt] = useState('');
  const [includeWorkspace, setIncludeWorkspace] = useState(!activeNote);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState('');
  const [error, setError] = useState('');

  const runDeepThink = async (queryText: string) => {
    const trimmed = queryText.trim();
    if (!trimmed) return;
    if (!isOnline) {
      setError('You are currently in offline mode. Reconnect to run deep thinking analysis.');
      return;
    }

    setLoading(true);
    setError('');
    setResult('');

    try {
      const workspaceContext = includeWorkspace
        ? allNotes
            .filter((n) => !n.isEncrypted && n.id !== activeNote?.id)
            .slice(0, 12)
            .map((n) => `## ${n.title} (${n.category})\n${n.content.slice(0, 700)}`)
            .join('\n\n')
        : '';

      const res = await fetch('/api/ai/think', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: trimmed,
          noteTitle: activeNote?.title ?? '',
          noteContent: activeNote && !activeNote.isEncrypted ? activeContent : '',
          workspaceContext,
        }),
      });

      const data = (await res.json()) as { text?: string; error?: string };
      if (!res.ok) {
        throw new Error(data.error || `Request failed (${res.status})`);
      }
      setResult(data.text ?? '');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach deep thinking service.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void runDeepThink(prompt);
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <motion.aside
        initial={{ x: '100%' }}
        animate={{ x: 0 }}
        exit={{ x: '100%' }}
        transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg h-full flex flex-col bg-white dark:bg-[#12151B] text-[#14161A] dark:text-[#F1F3F5] border-l border-black/10 dark:border-white/10 shadow-2xl"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-black/8 dark:border-white/10">
          <div className="flex items-center gap-2.5">
            <Brain className="h-4 w-4 text-[#E5A235]" />
            <div>
              <h3
                className="text-base font-semibold leading-tight"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                Deep Think
              </h3>
              <p className="text-xs text-[#6B7280] dark:text-[#8E96A4]">
                High-reasoning analysis · {activeNote ? activeNote.title : 'Full workspace'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Deep Think panel"
            className="p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {/* Presets */}
          <div className="grid grid-cols-2 gap-2">
            {PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                disabled={loading}
                onClick={() => {
                  setPrompt(p.prompt);
                  void runDeepThink(p.prompt);
                }}
                className="px-3 py-2.5 rounded-xl border border-black/10 dark:border-white/10 text-left text-xs font-medium hover:bg-black/[0.03] dark:hover:bg-white/[0.05] disabled:opacity-50 transition-colors cursor-pointer"
              >
                {p.label}
              </button>
            ))}
          </div>

          {/* Scope toggle */}
          <label className="flex items-center gap-2 text-xs text-[#6B7280] dark:text-[#98A0AE] cursor-pointer select-none">
            <input
              type="checkbox"
              checked={includeWorkspace}
              onChange={(e) => setIncludeWorkspace(e.target.checked)}
              className="rounded accent-[#E5A235]"
            />
            Include unencrypted notes across workspace for cross-note synthesis
          </label>

          {/* Loading */}
          {loading && (
            <div className="py-12 flex flex-col items-center justify-center gap-3 text-center">
              <Loader2 className="h-6 w-6 animate-spin text-[#E5A235]" />
              <div className="text-sm font-medium">Reasoning deeply…</div>
              <p className="text-xs text-[#6B7280] dark:text-[#8E96A4] max-w-xs">
                High thinking mode explores multi-step structure and counterarguments before responding.
              </p>
            </div>
          )}

          {/* Error */}
          {error && (
            <div className="p-4 rounded-xl border border-rose-500/35 bg-rose-500/10 text-xs text-rose-700 dark:text-rose-300 flex items-start gap-2.5 leading-relaxed">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Output */}
          {result && (
            <div className="space-y-4">
              <div className="rounded-xl border border-black/10 dark:border-white/10 bg-[#F6F5F1] dark:bg-[#0D1015] p-5 echo-markdown text-sm">
                <ReactMarkdown remarkPlugins={[remarkGfm]}>{result}</ReactMarkdown>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {onInsertIntoNote && (
                  <button
                    type="button"
                    onClick={() => {
                      onInsertIntoNote(result);
                      onNotify('Inserted analysis into note.');
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-[#E5A235] text-[#171208] hover:bg-[#EDA93D] cursor-pointer"
                  >
                    <TextCursorInput className="h-3.5 w-3.5" />
                    Insert into Note
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    onCreateNoteFromResult(
                      activeNote ? `Analysis — ${activeNote.title}` : 'Deep Think Synthesis',
                      result
                    );
                    onNotify('Saved analysis as a new note.');
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border border-black/12 dark:border-white/14 hover:bg-black/5 dark:hover:bg-white/8 cursor-pointer"
                >
                  <FilePlus2 className="h-3.5 w-3.5" />
                  Save as New Note
                </button>
                <button
                  type="button"
                  onClick={() => {
                    void navigator.clipboard.writeText(result);
                    onNotify('Copied analysis to clipboard.');
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border border-black/12 dark:border-white/14 hover:bg-black/5 dark:hover:bg-white/8 cursor-pointer"
                >
                  <Copy className="h-3.5 w-3.5" />
                  Copy
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Prompt input */}
        <form
          onSubmit={handleSubmit}
          className="p-4 border-t border-black/8 dark:border-white/10 bg-[#F6F5F1]/60 dark:bg-[#0D1015]/80"
        >
          <div className="flex items-end gap-2">
            <textarea
              rows={2}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
                  e.preventDefault();
                  void runDeepThink(prompt);
                }
              }}
              placeholder="Ask a complex question about your notes… (Ctrl+Enter)"
              className="flex-1 resize-none rounded-xl border border-black/12 dark:border-white/14 bg-white dark:bg-[#14171D] px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#E5A235]"
            />
            <button
              type="submit"
              disabled={loading || !prompt.trim()}
              aria-label="Run Deep Think"
              className="p-3 rounded-xl bg-[#E5A235] text-[#171208] hover:bg-[#EDA93D] disabled:opacity-45 transition-colors cursor-pointer shrink-0"
            >
              <Send className="h-4 w-4" />
            </button>
          </div>
        </form>
      </motion.aside>
    </motion.div>
  );
}
