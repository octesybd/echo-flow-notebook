import { useEffect, useMemo, useState } from "react";
import { motion } from "motion/react";
import {
  BookOpen,
  ClipboardPaste,
  Inbox,
  Link2,
  Sparkles,
  X,
} from "lucide-react";
import type { NoteFolder } from "../types";
import {
  buildClippedMarkdown,
  cleanSharedUrl,
  type ClipperDestination,
  type SharedWebClipPayload,
} from "../lib/clipper";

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

export function WebClipperModal({
  initialClip,
  folders,
  onSaveClip,
  onClose,
}: WebClipperModalProps) {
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
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const preview = useMemo(
    () =>
      buildClippedMarkdown({
        title,
        url,
        text,
        destination,
      }),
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
        "Browser blocked clipboard read — paste directly into the fields below.",
      );
    }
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

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-0 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Smart Markdown Clipper & Web Share"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.97, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.97, y: 8 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl h-dvh sm:h-auto sm:max-h-[88vh] flex flex-col rounded-none sm:rounded-2xl border-0 sm:border border-black/10 dark:border-white/12 bg-white dark:bg-[#14171D] text-[#14161A] dark:text-[#F1F3F5] shadow-2xl overflow-hidden pt-safe sm:pt-0"
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-black/8 dark:border-white/10 shrink-0">
          <div className="flex items-center gap-2.5">
            <ClipboardPaste className="h-4.5 w-4.5 text-[var(--echo-accent)]" />
            <div>
              <h2 className="text-sm font-semibold">Smart Markdown Clipper</h2>
              <p className="text-[11px] text-[#6B7280] dark:text-[#8E96A4]">
                Clean links &amp; Android shared snippets straight into your
                Inbox or Reading Deck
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

        <form
          onSubmit={handleSubmit}
          className="flex-1 overflow-y-auto p-5 pb-safe space-y-4"
        >
          {/* Destination Toggle */}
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
                placeholder="Article or snippet title"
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
                className="w-full rounded-xl border border-black/14 dark:border-white/14 bg-[#F7F7F5] dark:bg-[#0D1015] px-3 py-2 text-sm cursor-pointer focus:outline-none focus:ring-2 focus:ring-[var(--echo-accent)]"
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
                <span>Source URL (strips tracking params automatically)</span>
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
              Shared Excerpt, Quote, or Notes
            </label>
            <textarea
              rows={4}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Paste selected article text, key quotes, or action notes…"
              className="w-full rounded-xl border border-black/14 dark:border-white/14 bg-[#F7F7F5] dark:bg-[#0D1015] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--echo-accent)]"
            />
          </div>

          {/* Live Markdown Output Preview */}
          <div className="rounded-xl border border-black/10 dark:border-white/10 bg-black/[0.025] dark:bg-white/[0.03] p-3.5 space-y-1.5">
            <div className="flex items-center justify-between text-[11px] text-[#6B7280] dark:text-[#8E96A4]">
              <span className="inline-flex items-center gap-1 font-medium">
                <Sparkles className="h-3 w-3 text-[var(--echo-accent)]" />
                Formatted Markdown Preview
              </span>
              <span className="font-mono">
                {preview.tags.map((t) => `#${t}`).join(" ")}
              </span>
            </div>
            <pre className="text-[11.5px] font-mono whitespace-pre-wrap break-words opacity-85 max-h-32 overflow-y-auto">
              {preview.markdown ||
                "(Enter a URL or excerpt above to preview Markdown output)"}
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
      </motion.div>
    </motion.div>
  );
}
