import { useEffect, useMemo, useState } from "react";
import { motion } from "motion/react";
import {
  Archive,
  ArchiveRestore,
  Brain,
  CalendarClock,
  Copy,
  Download,
  Edit3,
  FileCode2,
  FilePenLine,
  FileText,
  GraduationCap,
  BookOpen,
  Link2,
  Lock,
  Mic,
  Pin,
  Printer,
  RotateCcw,
  Send,
  Share2,
  Trash2,
  Unlock,
  X,
} from "lucide-react";
import type { CustomColorScheme, Note, NoteFolder } from "../types";
import { getFontOption, resolvePalette } from "../lib/palettes";
import {
  exportNoteAsEpub,
  exportNoteAsHtml,
  exportNoteAsMarkdown,
  exportNoteAsPdf,
  exportNoteAsTxt,
} from "../lib/export";
import { findBacklinks } from "../lib/wikiLinks";
import {
  extractFlashcardsFromText,
  type FlashcardItem,
} from "../lib/flashcards";
import { RichMarkdown } from "./RichMarkdown";
import { ReadAloudButton } from "./ReadAloudButton";

interface NoteOverviewModalProps {
  note: Note;
  allNotes: Note[];
  decryptedContent: string | null;
  isDark: boolean;
  customPalettes: CustomColorScheme[];
  folders: NoteFolder[];
  onClose: () => void;
  onEdit: (note: Note) => void;
  onUnlock: (note: Note, passphrase: string) => Promise<void>;
  onOpenEncrypt: (note: Note) => void;
  onOpenShare: (note: Note) => void;
  onOpenThink: (note: Note) => void;
  onStudyFlashcards?: (cards: FlashcardItem[], title: string) => void;
  onTogglePin: (note: Note) => void;
  onToggleDraft: (note: Note) => void;
  onToggleArchive: (note: Note) => void;
  onRestoreFromTrash?: (note: Note) => void;
  onMoveFolder: (note: Note, folder: NoteFolder) => void;
  onNavigateWikiLink: (targetTitle: string) => void;
  onSelectNote: (note: Note) => void;
  onDuplicate: (note: Note) => void;
  onDelete: (note: Note) => void;
  onToggleChecklistItem?: (note: Note, updatedContent: string) => void;
  onNotify: (msg: string) => void;
}

export function NoteOverviewModal({
  note,
  allNotes,
  decryptedContent,
  isDark,
  customPalettes,
  folders,
  onClose,
  onEdit,
  onUnlock,
  onOpenEncrypt,
  onOpenShare,
  onOpenThink,
  onStudyFlashcards,
  onTogglePin,
  onToggleDraft,
  onToggleArchive,
  onRestoreFromTrash,
  onMoveFolder,
  onNavigateWikiLink,
  onSelectNote,
  onDuplicate,
  onDelete,
  onToggleChecklistItem,
  onNotify,
}: NoteOverviewModalProps) {
  const [passphrase, setPassphrase] = useState("");
  const [unlockError, setUnlockError] = useState("");
  const [unlocking, setUnlocking] = useState(false);
  const [showExportMenu, setShowExportMenu] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);

  const isLocked = note.isEncrypted && decryptedContent === null;
  const displayContent = note.isEncrypted
    ? decryptedContent ?? ""
    : note.content;

  const palette = resolvePalette(note.color, customPalettes);
  const font = getFontOption(note.font);
  const bg = isDark ? palette.darkBg : palette.lightBg;
  const border = isDark ? palette.darkBorder : palette.lightBorder;
  const text = isDark ? palette.darkText : palette.lightText;
  const muted = isDark ? palette.darkMuted : palette.lightMuted;

  const words = displayContent.trim()
    ? displayContent.trim().split(/\s+/).length
    : 0;
  const readMins = Math.max(1, Math.ceil(words / 200));
  const backlinks = useMemo(
    () => findBacklinks(note, allNotes),
    [note, allNotes],
  );
  const flashcards = useMemo(
    () =>
      isLocked
        ? []
        : extractFlashcardsFromText(displayContent, note.title, note.category),
    [isLocked, displayContent, note.title, note.category],
  );
  const isTrashed = Boolean(note.deletedAt);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (lightboxUrl) setLightboxUrl(null);
        else onClose();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, lightboxUrl]);

  const handleUnlockSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!passphrase) return;
    setUnlocking(true);
    setUnlockError("");
    try {
      await onUnlock(note, passphrase);
      setPassphrase("");
    } catch (err) {
      setUnlockError(
        err instanceof Error ? err.message : "Incorrect passphrase.",
      );
    } finally {
      setUnlocking(false);
    }
  };

  const handleExport = async (
    format: "pdf" | "epub" | "md" | "html" | "txt" | "print",
  ) => {
    setShowExportMenu(false);
    if (isLocked) {
      onNotify("Unlock this encrypted note before exporting.");
      return;
    }
    if (format === "pdf") {
      exportNoteAsPdf(note, displayContent);
      onNotify("Exported PDF document.");
    } else if (format === "epub") {
      await exportNoteAsEpub(note, displayContent);
      onNotify("Exported ePub 3.0 book.");
    } else if (format === "md") {
      exportNoteAsMarkdown(note, displayContent);
      onNotify("Exported Markdown file.");
    } else if (format === "html") {
      exportNoteAsHtml(note, displayContent, customPalettes);
      onNotify("Exported standalone HTML.");
    } else if (format === "txt") {
      exportNoteAsTxt(note, displayContent);
      onNotify("Exported plain text.");
    } else if (format === "print") {
      window.print();
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.18 }}
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/65 backdrop-blur-sm p-0 sm:p-6"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 14 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 10 }}
        transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="relative flex flex-col w-full max-w-3xl h-dvh sm:h-auto sm:max-h-[88vh] rounded-none sm:rounded-2xl border-0 sm:border shadow-2xl overflow-hidden pt-safe sm:pt-0"
        style={{ backgroundColor: bg, borderColor: border, color: text }}
      >
        {/* Top bar */}
        <div
          className="flex items-center justify-between gap-3 px-4 sm:px-6 py-3 sm:py-4 border-b shrink-0"
          style={{ borderColor: `${border}bb` }}
        >
          <div
            className="flex items-center gap-2 text-xs min-w-0"
            style={{ color: muted }}
          >
            <span
              className="h-2.5 w-2.5 rounded-sm shrink-0"
              style={{ backgroundColor: palette.swatch }}
            />
            <span className="truncate flex items-center gap-1.5">
              <select
                value={note.category}
                onChange={(e) => {
                  const target = folders.find((f) => f.name === e.target.value);
                  if (target) onMoveFolder(note, target);
                }}
                aria-label="Move note to folder"
                className="bg-transparent font-medium focus:outline-none cursor-pointer max-w-[130px] truncate"
              >
                {!folders.some((f) => f.name === note.category) && (
                  <option
                    value={note.category}
                    className="bg-white dark:bg-[#171A21] text-[#14161A] dark:text-white"
                  >
                    {note.category}
                  </option>
                )}
                {folders.map((f) => (
                  <option
                    key={f.id}
                    value={f.name}
                    className="bg-white dark:bg-[#171A21] text-[#14161A] dark:text-white"
                  >
                    {f.name}
                  </option>
                ))}
              </select>
              {note.isDraft && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-medium text-[#E5A235]">Draft</span>
                </>
              )}
              <span aria-hidden="true">·</span>
              {new Date(note.updatedAt).toLocaleString(undefined, {
                month: "short",
                day: "numeric",
                hour: "numeric",
                minute: "2-digit",
              })}
              {!isLocked && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{words} words</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{readMins} min read</span>
                </>
              )}
              {note.isEncrypted && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>
                    {isLocked ? "Encrypted (Locked)" : "Encrypted (Unlocked)"}
                  </span>
                </>
              )}
            </span>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close overview"
            className="p-2 min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg hover:bg-black/10 dark:hover:bg-white/10 transition-colors cursor-pointer shrink-0"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto px-4 sm:px-9 py-5 sm:py-7">
          <h2
            className="text-2xl sm:text-3xl font-semibold tracking-tight leading-tight mb-2"
            style={{ fontFamily: "var(--font-display)", textWrap: "balance" }}
          >
            {note.title || "Untitled Note"}
          </h2>

          {(note.tags.length > 0 || note.dueAt || note.wordGoal) && (
            <p
              className="text-xs mb-6 flex flex-wrap items-center gap-x-2 gap-y-1"
              style={{ color: muted }}
            >
              {note.tags.length > 0 && <span>{note.tags.join(" · ")}</span>}
              {note.tags.length > 0 && <span aria-hidden="true">·</span>}
              <span>{font.label}</span>
              {note.dueAt && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 text-[#E5A235] font-medium">
                    <CalendarClock className="h-3 w-3" />
                    Due{" "}
                    {new Date(note.dueAt).toLocaleDateString(undefined, {
                      month: "short",
                      day: "numeric",
                    })}
                  </span>
                </>
              )}
              {note.wordGoal && note.wordGoal > 0 && !isLocked && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">
                    Goal {words}/{note.wordGoal}w
                  </span>
                </>
              )}
              {note.pomodoroCount && note.pomodoroCount > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">
                    {note.pomodoroCount} focus (
                    {note.focusMinutes ?? note.pomodoroCount * 25}m)
                  </span>
                </>
              )}
            </p>
          )}

          {isLocked ? (
            <form
              onSubmit={handleUnlockSubmit}
              className="my-10 max-w-sm mx-auto text-center space-y-4 p-6 rounded-xl border"
              style={{
                borderColor: border,
                backgroundColor: isDark
                  ? "rgba(0,0,0,0.22)"
                  : "rgba(255,255,255,0.5)",
              }}
            >
              <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-black/10 dark:bg-white/10">
                <Lock className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-semibold">
                  AES-GCM-256 Encrypted Note
                </h3>
                <p className="mt-1 text-xs" style={{ color: muted }}>
                  Enter your passphrase to decrypt and view this note locally.
                </p>
              </div>
              <input
                type="password"
                autoFocus
                value={passphrase}
                onChange={(e) => setPassphrase(e.target.value)}
                placeholder="Enter passphrase"
                className="w-full rounded-lg border px-3.5 py-2.5 text-sm bg-transparent focus:outline-none focus:ring-2 focus:ring-[#E5A235]"
                style={{ borderColor: border }}
              />
              {unlockError && (
                <p className="text-xs text-rose-500 dark:text-rose-400">
                  {unlockError}
                </p>
              )}
              <button
                type="submit"
                disabled={unlocking || !passphrase}
                className="w-full py-2.5 px-4 rounded-lg text-sm font-medium bg-[#E5A235] text-[#171208] hover:bg-[#EDA93D] disabled:opacity-50 transition-colors cursor-pointer"
              >
                {unlocking ? "Decrypting…" : "Unlock Note"}
              </button>
            </form>
          ) : (
            <>
              {/* Attached media */}
              {note.attachments.length > 0 && (
                <div className="mb-6 grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {note.attachments.map((att) =>
                    att.type === "image" ? (
                      <button
                        key={att.id}
                        type="button"
                        onClick={() => setLightboxUrl(att.url)}
                        className={`overflow-hidden rounded-xl border cursor-zoom-in ${
                          note.attachments.length === 1 ? "sm:col-span-2" : ""
                        }`}
                        style={{ borderColor: border }}
                      >
                        <img
                          src={att.url}
                          alt={att.name}
                          referrerPolicy="no-referrer"
                          className="w-full max-h-72 object-cover"
                        />
                      </button>
                    ) : att.type === "audio" ? (
                      <div
                        key={att.id}
                        className={`rounded-xl border px-3.5 py-2.5 flex flex-col gap-1.5 bg-black/[0.04] dark:bg-white/[0.04] ${
                          note.attachments.length === 1 ? "sm:col-span-2" : ""
                        }`}
                        style={{ borderColor: border }}
                      >
                        <div className="flex items-center justify-between text-xs font-medium">
                          <span className="inline-flex items-center gap-1.5 truncate">
                            <Mic className="h-3.5 w-3.5 text-[var(--echo-accent)] shrink-0" />
                            <span className="truncate">{att.name}</span>
                          </span>
                          {att.durationSec !== undefined && (
                            <span className="text-[11px] font-mono opacity-65 tabular-nums">
                              {Math.floor(att.durationSec / 60)}:
                              {String(att.durationSec % 60).padStart(2, "0")}
                            </span>
                          )}
                        </div>
                        <audio src={att.url} controls className="w-full h-8" />
                      </div>
                    ) : att.type === "pdf" ? (
                      <div
                        key={att.id}
                        className="sm:col-span-2 rounded-xl border overflow-hidden bg-black/[0.04] dark:bg-white/[0.04]"
                        style={{ borderColor: border }}
                      >
                        <div
                          className="flex items-center justify-between gap-2 px-3.5 py-2 border-b text-xs"
                          style={{ borderColor: border }}
                        >
                          <span className="inline-flex items-center gap-1.5 font-medium truncate">
                            <FileText className="h-3.5 w-3.5 text-[var(--echo-accent)] shrink-0" />
                            <span className="truncate">{att.name}</span>
                          </span>
                          <a
                            href={att.url}
                            download={att.name}
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--echo-accent)] hover:underline shrink-0"
                          >
                            <Download className="h-3 w-3" />
                            Download PDF
                          </a>
                        </div>
                        <iframe
                          src={att.url}
                          title={att.name}
                          className="w-full h-80 bg-white"
                        />
                      </div>
                    ) : (
                      <div
                        key={att.id}
                        className={`overflow-hidden rounded-xl border bg-black ${
                          note.attachments.length === 1 ? "sm:col-span-2" : ""
                        }`}
                        style={{ borderColor: border }}
                      >
                        <video
                          src={att.url}
                          controls
                          className="w-full max-h-72"
                        />
                      </div>
                    ),
                  )}
                </div>
              )}

              {/* Rendered Rich Markdown content in chosen font */}
              <div
                className={font.className}
                style={{
                  fontSize: `${note.fontSize}px`,
                  lineHeight: note.lineHeight,
                }}
              >
                {displayContent.trim() ? (
                  <RichMarkdown
                    content={displayContent}
                    isDark={isDark}
                    onNavigateWikiLink={onNavigateWikiLink}
                    onToggleCheckbox={
                      !isLocked && onToggleChecklistItem
                        ? (checkboxIdx, nextChecked) => {
                            const lines = displayContent.split("\n");
                            let count = 0;
                            let inFence = false;
                            const nextLines = lines.map((line) => {
                              if (/^\s*```/.test(line)) {
                                inFence = !inFence;
                                return line;
                              }
                              if (inFence) return line;
                              const m = line.match(
                                /^(\s*(?:[-*+]|\d+\.)\s+)\[( |x|X)\](.*)$/,
                              );
                              if (m) {
                                if (count === checkboxIdx) {
                                  count += 1;
                                  return `${m[1]}[${nextChecked ? "x" : " "}]${
                                    m[3]
                                  }`;
                                }
                                count += 1;
                              }
                              return line;
                            });
                            onToggleChecklistItem(note, nextLines.join("\n"));
                          }
                        : undefined
                    }
                  />
                ) : (
                  <p className="italic opacity-60">
                    This note is empty. Click Edit Note to begin writing.
                  </p>
                )}
              </div>

              {/* Backlinks section */}
              {backlinks.length > 0 && (
                <div
                  className="mt-8 pt-5 border-t"
                  style={{ borderColor: `${border}99` }}
                >
                  <div
                    className="flex items-center gap-1.5 text-xs font-medium mb-2.5"
                    style={{ color: muted }}
                  >
                    <Link2 className="h-3.5 w-3.5" />
                    <span>Linked from ({backlinks.length})</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {backlinks.map((bl) => (
                      <button
                        key={bl.id}
                        type="button"
                        onClick={() => onSelectNote(bl)}
                        className="text-xs font-medium px-2.5 py-1.5 rounded-lg border hover:bg-black/6 dark:hover:bg-white/8 transition-colors cursor-pointer"
                        style={{ borderColor: border }}
                      >
                        {bl.title || "Untitled Note"}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer Action Bar */}
        <div
          className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 sm:gap-3 px-4 sm:px-6 py-3 pb-safe sm:pb-3.5 border-t shrink-0"
          style={{
            borderColor: `${border}bb`,
            backgroundColor: isDark
              ? "rgba(0,0,0,0.18)"
              : "rgba(255,255,255,0.35)",
          }}
        >
          <div className="flex items-center justify-between sm:justify-start gap-1 flex-wrap">
            <button
              type="button"
              onClick={() => onTogglePin(note)}
              title={note.pinned ? "Unpin note" : "Pin note"}
              className="p-2 rounded-lg hover:bg-black/10 dark:hover:bg-white/10 transition-colors cursor-pointer"
            >
              <Pin
                className={`h-4 w-4 ${
                  note.pinned ? "text-[#E5A235] fill-[#E5A235]" : ""
                }`}
              />
            </button>

            <button
              type="button"
              onClick={() => onOpenEncrypt(note)}
              title={note.isEncrypted ? "Manage encryption" : "Encrypt note"}
              className="p-2 rounded-lg hover:bg-black/10 dark:hover:bg-white/10 transition-colors cursor-pointer"
            >
              {note.isEncrypted ? (
                <Unlock className="h-4 w-4" />
              ) : (
                <Lock className="h-4 w-4" />
              )}
            </button>

            <button
              type="button"
              onClick={() => onOpenShare(note)}
              disabled={isLocked}
              title="Share & publish"
              className="p-2 rounded-lg hover:bg-black/10 dark:hover:bg-white/10 disabled:opacity-40 transition-colors cursor-pointer"
            >
              <Share2 className="h-4 w-4" />
            </button>

            {/* Export dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowExportMenu((v) => !v)}
                disabled={isLocked}
                title="Export note"
                className="p-2 rounded-lg hover:bg-black/10 dark:hover:bg-white/10 disabled:opacity-40 transition-colors cursor-pointer"
              >
                <Download className="h-4 w-4" />
              </button>
              {showExportMenu && (
                <div className="absolute bottom-11 left-0 w-48 rounded-xl border border-black/10 dark:border-white/12 bg-white dark:bg-[#171A21] text-[#14161A] dark:text-[#F1F3F5] shadow-xl py-1.5 z-20 text-xs">
                  <button
                    type="button"
                    onClick={() => void handleExport("pdf")}
                    className="w-full px-3.5 py-2 flex items-center gap-2.5 hover:bg-black/5 dark:hover:bg-white/8 cursor-pointer"
                  >
                    <FileText className="h-3.5 w-3.5" /> Export as PDF
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleExport("epub")}
                    className="w-full px-3.5 py-2 flex items-center gap-2.5 hover:bg-black/5 dark:hover:bg-white/8 cursor-pointer"
                  >
                    <BookOpen className="h-3.5 w-3.5" /> Export as ePub 3.0
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleExport("md")}
                    className="w-full px-3.5 py-2 flex items-center gap-2.5 hover:bg-black/5 dark:hover:bg-white/8 cursor-pointer"
                  >
                    <FileCode2 className="h-3.5 w-3.5" /> Export as Markdown
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleExport("html")}
                    className="w-full px-3.5 py-2 flex items-center gap-2.5 hover:bg-black/5 dark:hover:bg-white/8 cursor-pointer"
                  >
                    <FileCode2 className="h-3.5 w-3.5" /> Export as HTML
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleExport("txt")}
                    className="w-full px-3.5 py-2 flex items-center gap-2.5 hover:bg-black/5 dark:hover:bg-white/8 cursor-pointer"
                  >
                    <FileText className="h-3.5 w-3.5" /> Export as Plain Text
                  </button>
                  <div className="my-1 border-t border-black/8 dark:border-white/10" />
                  <button
                    type="button"
                    onClick={() => void handleExport("print")}
                    className="w-full px-3.5 py-2 flex items-center gap-2.5 hover:bg-black/5 dark:hover:bg-white/8 cursor-pointer"
                  >
                    <Printer className="h-3.5 w-3.5" /> Print Note
                  </button>
                </div>
              )}
            </div>

            <ReadAloudButton
              title={note.title}
              content={displayContent}
              disabled={isLocked}
              onNotify={onNotify}
            />

            {!isTrashed && (
              <>
                <button
                  type="button"
                  onClick={() => onToggleDraft(note)}
                  title={note.isDraft ? "Publish to Notes" : "Move to Drafts"}
                  className="p-2 rounded-lg hover:bg-black/10 dark:hover:bg-white/10 transition-colors cursor-pointer"
                >
                  {note.isDraft ? (
                    <Send className="h-4 w-4 text-[#E5A235]" />
                  ) : (
                    <FilePenLine className="h-4 w-4" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => onToggleArchive(note)}
                  title={note.archived ? "Unarchive note" : "Archive note"}
                  className="p-2 rounded-lg hover:bg-black/10 dark:hover:bg-white/10 transition-colors cursor-pointer"
                >
                  {note.archived ? (
                    <ArchiveRestore className="h-4 w-4 text-[#E5A235]" />
                  ) : (
                    <Archive className="h-4 w-4" />
                  )}
                </button>
              </>
            )}

            <button
              type="button"
              onClick={() => onDuplicate(note)}
              title="Duplicate note"
              className="p-2 rounded-lg hover:bg-black/10 dark:hover:bg-white/10 transition-colors cursor-pointer"
            >
              <Copy className="h-4 w-4" />
            </button>

            {!confirmDelete ? (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                title={isTrashed ? "Delete permanently" : "Move to Trash"}
                className="p-2 rounded-lg hover:bg-rose-500/15 hover:text-rose-500 transition-colors cursor-pointer"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onDelete(note)}
                className="px-2.5 py-1.5 rounded-lg text-xs font-medium bg-rose-600 text-white hover:bg-rose-700 cursor-pointer whitespace-nowrap shrink-0"
              >
                {isTrashed ? "Delete forever" : "Move to Trash"}
              </button>
            )}
          </div>

          <div className="flex items-center justify-end gap-2 flex-wrap">
            {isTrashed && onRestoreFromTrash ? (
              <button
                type="button"
                onClick={() => onRestoreFromTrash(note)}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 min-h-[38px] rounded-lg text-xs font-semibold bg-[#E5A235] text-[#171208] hover:bg-[#EDA93D] transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Restore Note
              </button>
            ) : (
              <>
                {!isLocked && flashcards.length > 0 && onStudyFlashcards && (
                  <button
                    type="button"
                    onClick={() =>
                      onStudyFlashcards(
                        flashcards,
                        note.title || "Untitled Note",
                      )
                    }
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2 min-h-[38px] rounded-lg text-xs font-medium border hover:bg-black/8 dark:hover:bg-white/8 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    style={{ borderColor: border }}
                  >
                    <GraduationCap className="h-3.5 w-3.5 text-[var(--echo-accent)]" />
                    Study ({flashcards.length})
                  </button>
                )}
                {!isLocked && (
                  <button
                    type="button"
                    onClick={() => onOpenThink(note)}
                    className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 min-h-[38px] rounded-lg text-xs font-medium border hover:bg-black/8 dark:hover:bg-white/8 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    style={{ borderColor: border }}
                  >
                    <Brain className="h-3.5 w-3.5" />
                    Deep Think
                  </button>
                )}
                <button
                  type="button"
                  disabled={isLocked}
                  onClick={() => onEdit(note)}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 min-h-[38px] rounded-lg text-xs font-semibold bg-[#E5A235] text-[#171208] hover:bg-[#EDA93D] disabled:opacity-45 transition-colors cursor-pointer whitespace-nowrap shrink-0 flex-1 sm:flex-initial"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  Edit Note
                </button>
              </>
            )}
          </div>
        </div>
      </motion.div>

      {/* Image lightbox */}
      {lightboxUrl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-6"
          onClick={() => setLightboxUrl(null)}
        >
          <img
            src={lightboxUrl}
            alt="Full preview"
            referrerPolicy="no-referrer"
            className="max-h-[90vh] max-w-[92vw] rounded-xl object-contain"
          />
        </div>
      )}
    </motion.div>
  );
}
