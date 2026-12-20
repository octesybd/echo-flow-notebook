import { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "motion/react";
import {
  BookOpen,
  ClipboardPaste,
  FileUp,
  GraduationCap,
  Highlighter,
  Inbox,
  Link2,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import type { NoteFolder, ReaderHighlight } from "../types";
import {
  buildClippedMarkdown,
  cleanSharedUrl,
  type ClipperDestination,
  type SharedWebClipPayload,
} from "../lib/clipper";
import { echoDB } from "../lib/db";

interface WebClipperModalProps {
  initialClip: SharedWebClipPayload | null;
  folders: NoteFolder[];
  onSaveClip: (payload: {
    title: string;
    content: string;
    category: string;
    tags: string[];
    asDraft: boolean;
  }) => void;
  onClose: () => void;
}

const HIGHLIGHT_COLORS: Array<{
  id: ReaderHighlight["color"];
  label: string;
  bg: string;
}> = [
  { id: "yellow", label: "Yellow", bg: "#F59E0B" },
  { id: "mint", label: "Mint", bg: "#10B981" },
  { id: "coral", label: "Coral", bg: "#F43F5E" },
];

export function WebClipperModal({
  initialClip,
  folders,
  onSaveClip,
  onClose,
}: WebClipperModalProps) {
  const [mode, setMode] = useState<"clip" | "reader">("clip");
  const [url, setUrl] = useState(initialClip?.url ?? "");
  const [title, setTitle] = useState(initialClip?.title ?? "");
  const [text, setText] = useState(initialClip?.text ?? "");
  const [destination, setDestination] = useState<ClipperDestination>("inbox");
  const [category, setCategory] = useState<string>(() => {
    return (
      folders.find((f) => f.name === "Ideas")?.name ??
      folders[0]?.name ??
      "Ideas"
    );
  });
  const [clipboardError, setClipboardError] = useState("");

  // Reader & Annotation Vault state
  const [activeColor, setActiveColor] =
    useState<ReaderHighlight["color"]>("yellow");
  const [highlights, setHighlights] = useState<ReaderHighlight[]>([]);
  const [marginDraft, setMarginDraft] = useState("");
  const [selectedQuote, setSelectedQuote] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const sourceKey = useMemo(
    () =>
      (url.trim() || title.trim() || "reader-scratch")
        .toLowerCase()
        .slice(0, 120),
    [url, title],
  );

  useEffect(() => {
    if (destination === "reading") {
      const researchFolder = folders.find((f) => f.name === "Research")?.name;
      if (researchFolder) setCategory(researchFolder);
    } else {
      const inboxFolder = folders.find((f) => f.name === "Ideas")?.name;
      if (inboxFolder) setCategory(inboxFolder);
    }
  }, [destination, folders]);

  useEffect(() => {
    void echoDB
      .getReaderHighlights("local_offline_vault")
      .then(setHighlights)
      .catch(() => {});
  }, [sourceKey]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const preview = useMemo(
    () => buildClippedMarkdown({ title, url, text, destination }),
    [title, url, text, destination],
  );

  const handlePasteFromClipboard = async () => {
    setClipboardError("");
    try {
      const clip = (await navigator.clipboard.readText()).trim();
      if (!clip) {
        setClipboardError("Clipboard is empty.");
        return;
      }
      if (/^https?:\/\/\S+$/i.test(clip)) {
        setUrl(cleanSharedUrl(clip) || clip);
        if (!title.trim()) {
          try {
            setTitle(new URL(clip).hostname.replace(/^www\./i, ""));
          } catch {
            // ignore
          }
        }
      } else {
        setText((prev) => (prev.trim() ? `${prev}\n\n${clip}` : clip));
      }
    } catch {
      setClipboardError(
        "Browser blocked clipboard read — paste directly below.",
      );
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!title.trim())
      setTitle(file.name.replace(/\.(txt|md|markdown|pdf)$/i, ""));
    if (
      file.type === "application/pdf" ||
      file.name.toLowerCase().endsWith(".pdf")
    ) {
      setText(
        `[Attached PDF reference: ${file.name} (${Math.round(file.size / 1024)} KB)]\n\nPaste key excerpts or page quotes here to highlight and convert into flashcards.`,
      );
      setMode("reader");
      return;
    }
    const content = await file.text();
    setText(content.slice(0, 60_000));
    setMode("reader");
  };

  const captureTextSelection = () => {
    const sel = window.getSelection()?.toString().trim() ?? "";
    if (sel.length >= 4) setSelectedQuote(sel);
  };

  const addHighlight = async (quoteRaw?: string) => {
    const quote = (quoteRaw ?? selectedQuote).trim();
    if (!quote) return;
    const item: ReaderHighlight = {
      id: `hl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      quote,
      note: marginDraft.trim(),
      color: activeColor,
      createdAt: Date.now(),
    };
    await echoDB
      .saveReaderHighlight("local_offline_vault", item)
      .catch(() => {});
    setHighlights((prev) => [item, ...prev]);
    setSelectedQuote("");
    setMarginDraft("");
  };

  const removeHighlight = async (id: string) => {
    await echoDB
      .deleteReaderHighlight("local_offline_vault", id)
      .catch(() => {});
    setHighlights((prev) => prev.filter((h) => h.id !== id));
  };

  const exportHighlightsToFlashcards = () => {
    if (highlights.length === 0) return;
    const lines = [
      `# ${title.trim() || "Reader"} — Study Highlights`,
      "",
      url.trim() ? `Source: ${url.trim()}\n` : "",
      ...highlights.map((h) =>
        h.note
          ? `:::toggle ${h.note}\n> ${h.quote}\n:::`
          : `What key idea does this quote capture? :: ${h.quote}`,
      ),
    ];
    onSaveClip({
      title: `${title.trim() || "Reader"} Flashcards`,
      content: lines.join("\n"),
      category: category || "Research",
      tags: ["flashcard", "reading", "highlights"],
      asDraft: false,
    });
    onClose();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!url.trim() && !text.trim() && !title.trim()) return;
    onSaveClip({
      title: preview.noteTitle,
      content: preview.markdown,
      category: category || preview.preferredCategory,
      tags: preview.tags,
      asDraft: false,
    });
    onClose();
  };

  const colorHex = (c: ReaderHighlight["color"]) =>
    c === "mint" ? "#10B981" : c === "coral" ? "#F43F5E" : "#F59E0B";

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-0 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Offline Read-It-Later & Document Annotation Vault"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.97, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.97, y: 8 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl h-dvh sm:h-auto sm:max-h-[90vh] flex flex-col rounded-none sm:rounded-2xl border-0 sm:border border-black/10 dark:border-white/12 bg-white dark:bg-[#14171D] text-[#14161A] dark:text-[#F1F3F5] shadow-2xl overflow-hidden pt-safe sm:pt-0"
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-black/8 dark:border-white/10 shrink-0">
          <div className="flex items-center gap-2.5">
            <ClipboardPaste className="h-4.5 w-4.5 text-[var(--echo-accent)]" />
            <div>
              <h2 className="text-sm font-semibold">
                Read-It-Later &amp; Annotation Vault
              </h2>
              <p className="text-[11px] text-[#6B7280] dark:text-[#8E96A4]">
                Clip articles, open .txt/.md/.pdf docs, highlight &amp; export
                to flashcards
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="p-2 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Mode Tabs */}
        <div className="px-5 pt-2.5 border-b border-black/8 dark:border-white/10 flex items-center justify-between gap-2 shrink-0">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setMode("clip")}
              className={`px-3 py-2 text-xs font-semibold border-b-2 transition-colors cursor-pointer ${
                mode === "clip"
                  ? "border-[var(--echo-accent)] text-[#14161A] dark:text-white"
                  : "border-transparent text-[#6B7280] dark:text-[#8E96A4]"
              }`}
            >
              Clip &amp; Capture
            </button>
            <button
              type="button"
              onClick={() => setMode("reader")}
              className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold border-b-2 transition-colors cursor-pointer ${
                mode === "reader"
                  ? "border-[var(--echo-accent)] text-[#14161A] dark:text-white"
                  : "border-transparent text-[#6B7280] dark:text-[#8E96A4]"
              }`}
            >
              <Highlighter className="h-3.5 w-3.5" />
              <span>Reader &amp; Highlights ({highlights.length})</span>
            </button>
          </div>

          <input
            ref={fileRef}
            type="file"
            accept=".txt,.md,.markdown,.pdf"
            onChange={(e) => void handleFileUpload(e)}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 mb-1.5 rounded-lg text-[11px] font-medium border border-black/12 dark:border-white/14 hover:bg-black/5 dark:hover:bg-white/8 cursor-pointer"
          >
            <FileUp className="h-3.5 w-3.5 text-[var(--echo-accent)]" />
            <span>Open Local Doc</span>
          </button>
        </div>

        {mode === "clip" ? (
          <form
            onSubmit={handleSubmit}
            className="flex-1 overflow-y-auto p-5 pb-safe space-y-4"
          >
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setDestination("inbox")}
                className={`flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                  destination === "inbox"
                    ? "border-[var(--echo-accent)] bg-[var(--echo-accent)]/12 text-[#14161A] dark:text-white"
                    : "border-black/10 dark:border-white/10 text-[#6B7280] dark:text-[#8E96A4]"
                }`}
              >
                <Inbox className="h-3.5 w-3.5 text-[var(--echo-accent)]" />
                <span>Inbox Note (#inbox)</span>
              </button>
              <button
                type="button"
                onClick={() => setDestination("reading")}
                className={`flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                  destination === "reading"
                    ? "border-[var(--echo-accent)] bg-[var(--echo-accent)]/12 text-[#14161A] dark:text-white"
                    : "border-black/10 dark:border-white/10 text-[#6B7280] dark:text-[#8E96A4]"
                }`}
              >
                <BookOpen className="h-3.5 w-3.5 text-[var(--echo-accent)]" />
                <span>Reading Deck (#reading)</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium mb-1">Title</label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Article or document title"
                  className="w-full rounded-xl border border-black/14 dark:border-white/14 bg-[#F7F7F5] dark:bg-[#0D1015] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--echo-accent)]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">
                  Save to Folder
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full rounded-xl border border-black/14 dark:border-white/14 bg-[#F7F7F5] dark:bg-[#0D1015] px-3 py-2 text-sm cursor-pointer"
                >
                  {folders.map((f) => (
                    <option key={f.id} value={f.name}>
                      {f.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-medium flex items-center gap-1.5">
                  <Link2 className="h-3.5 w-3.5 text-[#6B7280]" />
                  <span>Source URL</span>
                </label>
                <button
                  type="button"
                  onClick={() => void handlePasteFromClipboard()}
                  className="text-[11px] font-semibold text-[var(--echo-accent)] hover:underline cursor-pointer"
                >
                  Read Clipboard
                </button>
              </div>
              <input
                type="url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                onBlur={() => {
                  const cleaned = cleanSharedUrl(url);
                  if (cleaned) setUrl(cleaned);
                }}
                placeholder="https://example.com/article"
                className="w-full rounded-xl border border-black/14 dark:border-white/14 bg-[#F7F7F5] dark:bg-[#0D1015] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--echo-accent)]"
              />
              {clipboardError && (
                <p className="mt-1 text-[11px] text-amber-500">
                  {clipboardError}
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">
                Article / Document Text
              </label>
              <textarea
                rows={4}
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Paste article text or open a local .txt/.md/.pdf file above…"
                className="w-full rounded-xl border border-black/14 dark:border-white/14 bg-[#F7F7F5] dark:bg-[#0D1015] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--echo-accent)]"
              />
            </div>

            <div className="rounded-xl border border-black/10 dark:border-white/10 bg-black/[0.025] dark:bg-white/[0.03] p-3.5 space-y-1.5">
              <div className="flex items-center justify-between text-[11px] text-[#6B7280] dark:text-[#8E96A4]">
                <span className="inline-flex items-center gap-1 font-medium">
                  <Sparkles className="h-3 w-3 text-[var(--echo-accent)]" />
                  Markdown Preview
                </span>
                <span className="font-mono">
                  {preview.tags.map((t) => `#${t}`).join(" ")}
                </span>
              </div>
              <pre className="text-[11.5px] font-mono whitespace-pre-wrap break-words opacity-85 max-h-28 overflow-y-auto">
                {preview.markdown ||
                  "(Enter a URL or text above to preview output)"}
              </pre>
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl text-xs font-medium border border-black/12 dark:border-white/14 hover:bg-black/5 dark:hover:bg-white/8 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!url.trim() && !text.trim() && !title.trim()}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-[var(--echo-accent)] text-[var(--echo-accent-fg)] hover:opacity-90 disabled:opacity-45 cursor-pointer"
              >
                Save &amp; Open Note
              </button>
            </div>
          </form>
        ) : (
          /* Reader & Annotation Vault Mode */
          <div className="flex-1 overflow-y-auto p-5 pb-safe space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs">
                <span className="text-[#6B7280] dark:text-[#8E96A4]">
                  Highlighter:
                </span>
                {HIGHLIGHT_COLORS.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setActiveColor(c.id)}
                    className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[11px] font-medium cursor-pointer ${
                      activeColor === c.id
                        ? "border-current bg-black/6 dark:bg-white/10 font-semibold"
                        : "border-black/10 dark:border-white/10 opacity-75"
                    }`}
                  >
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: c.bg }}
                    />
                    {c.label}
                  </button>
                ))}
              </div>

              {highlights.length > 0 && (
                <button
                  type="button"
                  onClick={exportHighlightsToFlashcards}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[var(--echo-accent)] text-[var(--echo-accent-fg)] cursor-pointer"
                >
                  <GraduationCap className="h-3.5 w-3.5" />
                  <span>Export to Flashcards</span>
                </button>
              )}
            </div>

            <div
              onMouseUp={captureTextSelection}
              className="rounded-2xl border border-black/10 dark:border-white/10 bg-[#FCFBF7] dark:bg-[#10131A] p-5 max-h-56 overflow-y-auto text-sm leading-relaxed whitespace-pre-wrap select-text"
              style={{ fontFamily: "Newsreader, Lora, Georgia, serif" }}
            >
              {text.trim() ||
                'Paste article text in the Clip tab or click "Open Local Doc" above to start reading and highlighting.'}
            </div>

            <div className="rounded-xl border border-black/10 dark:border-white/10 p-3 space-y-2 bg-black/[0.02] dark:bg-white/[0.025]">
              <input
                type="text"
                value={selectedQuote}
                onChange={(e) => setSelectedQuote(e.target.value)}
                placeholder="Select text above or type/paste a quote to highlight…"
                className="w-full px-3 py-1.5 rounded-lg text-xs border border-black/12 dark:border-white/12 bg-white dark:bg-[#161A22]"
              />
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={marginDraft}
                  onChange={(e) => setMarginDraft(e.target.value)}
                  placeholder="Optional margin note / flashcard question…"
                  className="flex-1 min-w-0 px-3 py-1.5 rounded-lg text-xs border border-black/12 dark:border-white/12 bg-white dark:bg-[#161A22]"
                />
                <button
                  type="button"
                  disabled={!selectedQuote.trim()}
                  onClick={() => void addHighlight()}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold text-[#171208] disabled:opacity-40 cursor-pointer whitespace-nowrap"
                  style={{ backgroundColor: colorHex(activeColor) }}
                >
                  Save Highlight
                </button>
              </div>
            </div>

            {highlights.length > 0 && (
              <div className="space-y-2">
                {highlights.map((h) => (
                  <div
                    key={h.id}
                    className="p-3 rounded-xl border border-black/10 dark:border-white/10 flex items-start justify-between gap-2 bg-white/70 dark:bg-[#161A22]"
                    style={{ boxShadow: `inset 3px 0 0 ${colorHex(h.color)}` }}
                  >
                    <div className="space-y-1 min-w-0">
                      <p className="text-xs leading-relaxed">
                        &ldquo;{h.quote}&rdquo;
                      </p>
                      {h.note && (
                        <p className="text-[11px] text-[#6B7280] dark:text-[#98A0AE] italic">
                          Margin note: {h.note}
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => void removeHighlight(h.id)}
                      className="p-1 rounded hover:bg-rose-500/15 hover:text-rose-500 cursor-pointer shrink-0"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </motion.div>
    </motion.div>
  );
}
