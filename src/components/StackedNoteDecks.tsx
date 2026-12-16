import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import {
  Archive,
  ArchiveRestore,
  CalendarClock,
  Check,
  ChevronDown,
  ChevronRight,
  Film,
  Image as ImageIcon,
  Lock,
  Mic,
  MoreHorizontal,
  Pencil,
  Pin,
  Plus,
  RotateCcw,
  Trash2,
} from "lucide-react";
import type { CustomColorScheme, Note, ViewMode } from "../types";
import { getFontOption, resolvePalette } from "../lib/palettes";

interface StackedNoteDecksProps {
  notes: Note[];
  viewMode: ViewMode;
  isDark: boolean;
  customPalettes: CustomColorScheme[];
  selectionMode?: boolean;
  selectedIds?: Set<string>;
  onToggleSelect?: (noteId: string) => void;
  onSelectNote: (note: Note) => void;
  onEditNote: (note: Note) => void;
  onToggleArchive?: (note: Note) => void;
  onRestoreNote?: (note: Note) => void;
  onDeleteNote: (note: Note) => void;
  onReorderNotes?: (sourceId: string, targetId: string) => void;
  onCreateInCategory: (category: string) => void;
}

function daysLeftInTrash(deletedAt: number): number {
  const THIRTY_DAYS = 30 * 24 * 60 * 60 * 1000;
  return Math.max(
    1,
    Math.ceil((deletedAt + THIRTY_DAYS - Date.now()) / (24 * 60 * 60 * 1000)),
  );
}

function stripMarkdownPreview(md: string): string {
  return md
    .replace(/```[\s\S]*?```/g, " [code] ")
    .replace(/!\[.*?\]\(.*?\)/g, "")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/^\s*[-*+]\s+(\[[x\s]\]\s*)?/gim, "• ")
    .replace(/^\s*>\s+/gm, "")
    .replace(/[*_`~|]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function wordCount(text: string): number {
  const cleaned = text.trim();
  if (!cleaned) return 0;
  return cleaned.split(/\s+/).length;
}

function formatShortDate(ts: number): string {
  const diff = Date.now() - ts;
  if (diff < 60_000) return "Just now";
  if (diff < 3_600_000) return `${Math.floor(diff / 60_000)}m ago`;
  if (diff < 86_400_000) return `${Math.floor(diff / 3_600_000)}h ago`;
  return new Date(ts).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });
}

interface FolioSignature {
  patternClass: string;
  monogram: string;
  bookmarkFold: boolean;
}

function resolveFolioSignature(category: string): FolioSignature {
  const norm = category.trim().toLowerCase();
  const initials =
    category
      .trim()
      .split(/\s+/)
      .map((w) => w[0])
      .join("")
      .slice(0, 2)
      .toUpperCase() || "EF";

  if (
    norm.includes("studio") ||
    norm.includes("work") ||
    norm.includes("design")
  ) {
    return {
      patternClass: "echo-paper-dot-grid",
      monogram: "ST",
      bookmarkFold: false,
    };
  }
  if (
    norm.includes("eng") ||
    norm.includes("code") ||
    norm.includes("dev") ||
    norm.includes("research")
  ) {
    return {
      patternClass: "echo-folio-blueprint",
      monogram: "ENG",
      bookmarkFold: false,
    };
  }
  if (
    norm.includes("focus") ||
    norm.includes("guide") ||
    norm.includes("daily")
  ) {
    return {
      patternClass: "echo-paper-linen",
      monogram: "FC",
      bookmarkFold: true,
    };
  }
  if (
    norm.includes("journal") ||
    norm.includes("ideas") ||
    norm.includes("writing") ||
    norm.includes("personal")
  ) {
    return {
      patternClass: "echo-paper-ruled",
      monogram: initials,
      bookmarkFold: true,
    };
  }
  const pool = [
    "echo-paper-dot-grid",
    "echo-folio-blueprint",
    "echo-paper-ruled",
    "echo-paper-linen",
  ];
  const hash = norm.split("").reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  return {
    patternClass: pool[hash % pool.length],
    monogram: initials,
    bookmarkFold: hash % 2 === 0,
  };
}

function ResilientThumb({ src, alt }: { src: string; alt: string }) {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <div className="h-32 w-full rounded-lg bg-black/10 dark:bg-white/5 flex items-center justify-center text-xs opacity-60">
        <ImageIcon className="h-4 w-4 mr-1.5" />
        Media attached
      </div>
    );
  }
  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className="h-32 w-full object-cover rounded-lg"
    />
  );
}

interface NoteActionsMenuProps {
  note: Note;
  isOpen: boolean;
  onToggle: () => void;
  onClose: () => void;
  onEdit: () => void;
  onToggleArchive?: () => void;
  onRestore?: () => void;
  onDelete: () => void;
  compact?: boolean;
  mutedColor?: string;
}

function NoteActionsMenu({
  note,
  isOpen,
  onToggle,
  onClose,
  onEdit,
  onToggleArchive,
  onRestore,
  onDelete,
  compact = false,
  mutedColor,
}: NoteActionsMenuProps) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const isTrashed = Boolean(note.deletedAt);

  useEffect(() => {
    if (!isOpen) setConfirmDelete(false);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("mousedown", handlePointerDown);
    window.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      window.removeEventListener("keydown", handleKey);
    };
  }, [isOpen, onClose]);

  return (
    <div
      ref={menuRef}
      data-note-menu="true"
      className="relative shrink-0"
      onClick={(e) => e.stopPropagation()}
      onKeyDown={(e) => e.stopPropagation()}
    >
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onToggle();
        }}
        aria-label={`Actions for ${note.title || "Untitled Note"}`}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        title="Note actions"
        style={mutedColor ? { color: mutedColor } : undefined}
        className={`${
          compact
            ? "p-1.5 min-h-7.5 min-w-7.5"
            : "p-2 -mr-1.5 -my-1 min-h-8.5 min-w-8.5"
        } inline-flex items-center justify-center rounded-md transition-colors cursor-pointer hover:bg-black/10 dark:hover:bg-white/12 focus-visible:outline-2 focus-visible:outline-[#E5A235] ${
          isOpen
            ? "bg-black/10 dark:bg-white/12 opacity-100"
            : "opacity-75 hover:opacity-100"
        }`}
      >
        <MoreHorizontal className={compact ? "h-3.5 w-3.5" : "h-4 w-4"} />
      </button>

      {isOpen && (
        <div
          role="menu"
          className="absolute right-0 top-full mt-1.5 w-44 rounded-xl border border-black/12 dark:border-white/14 bg-white dark:bg-[#181C24] text-[#14161A] dark:text-[#F1F3F5] shadow-xl py-1 z-50"
        >
          {isTrashed ? (
            onRestore && (
              <button
                type="button"
                role="menuitem"
                onClick={(e) => {
                  e.stopPropagation();
                  onClose();
                  onRestore();
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2.5 sm:py-2 text-xs font-medium text-left hover:bg-black/5 dark:hover:bg-white/8 transition-colors cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5 text-[#E5A235]" />
                <span>Restore note</span>
              </button>
            )
          ) : (
            <>
              <button
                type="button"
                role="menuitem"
                onClick={(e) => {
                  e.stopPropagation();
                  onClose();
                  onEdit();
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2.5 sm:py-2 text-xs font-medium text-left hover:bg-black/5 dark:hover:bg-white/8 transition-colors cursor-pointer"
              >
                <Pencil className="h-3.5 w-3.5 opacity-80" />
                <span>Edit note</span>
              </button>

              {onToggleArchive && (
                <button
                  type="button"
                  role="menuitem"
                  onClick={(e) => {
                    e.stopPropagation();
                    onClose();
                    onToggleArchive();
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2.5 sm:py-2 text-xs font-medium text-left hover:bg-black/5 dark:hover:bg-white/8 transition-colors cursor-pointer"
                >
                  {note.archived ? (
                    <ArchiveRestore className="h-3.5 w-3.5 opacity-80" />
                  ) : (
                    <Archive className="h-3.5 w-3.5 opacity-80" />
                  )}
                  <span>{note.archived ? "Unarchive" : "Archive"}</span>
                </button>
              )}
            </>
          )}

          {!confirmDelete ? (
            <button
              type="button"
              role="menuitem"
              onClick={(e) => {
                e.stopPropagation();
                setConfirmDelete(true);
              }}
              className="w-full flex items-center gap-2.5 px-3 py-2.5 sm:py-2 text-xs font-medium text-left text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>{isTrashed ? "Delete forever" : "Move to Trash"}</span>
            </button>
          ) : (
            <button
              type="button"
              role="menuitem"
              onClick={(e) => {
                e.stopPropagation();
                onClose();
                onDelete();
              }}
              className="w-full flex items-center gap-2.5 px-3 py-2.5 sm:py-2 text-xs font-semibold text-left bg-rose-600 text-white hover:bg-rose-700 transition-colors cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>{isTrashed ? "Confirm erase" : "Confirm delete"}</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}

interface NoteCardSurfaceProps {
  note: Note;
  isDark: boolean;
  customPalettes: CustomColorScheme[];
  isMenuOpen: boolean;
  selectionMode?: boolean;
  isSelected?: boolean;
  onToggleSelect?: () => void;
  onToggleMenu: () => void;
  onCloseMenu: () => void;
  onClick: () => void;
  onEdit: () => void;
  onToggleArchive?: () => void;
  onRestore?: () => void;
  onDelete: () => void;
  onReorderDrop?: (sourceId: string) => void;
  showPaperStackEdge?: boolean;
  compact?: boolean;
}

function NoteCardSurface({
  note,
  isDark,
  customPalettes,
  isMenuOpen,
  selectionMode = false,
  isSelected = false,
  onToggleSelect,
  onToggleMenu,
  onCloseMenu,
  onClick,
  onEdit,
  onToggleArchive,
  onRestore,
  onDelete,
  onReorderDrop,
  showPaperStackEdge = true,
  compact = false,
}: NoteCardSurfaceProps) {
  const [dropHighlight, setDropHighlight] = useState(false);
  const palette = resolvePalette(note.color, customPalettes);
  const font = getFontOption(note.font);
  const bg = isDark ? palette.darkBg : palette.lightBg;
  const border = isDark ? palette.darkBorder : palette.lightBorder;
  const text = isDark ? palette.darkText : palette.lightText;
  const muted = isDark ? palette.darkMuted : palette.lightMuted;
  const layer1 = isDark ? palette.stackLayer1Dark : palette.stackLayer1Light;
  const layer2 = isDark ? palette.stackLayer2Dark : palette.stackLayer2Light;

  const firstImage = note.attachments.find((a) => a.type === "image");
  const videoCount = note.attachments.filter((a) => a.type === "video").length;
  const imageCount = note.attachments.filter((a) => a.type === "image").length;
  const audioCount = note.attachments.filter((a) => a.type === "audio").length;
  const preview = note.isEncrypted
    ? "Encrypted with AES-GCM-256. Click to enter passphrase and unlock."
    : stripMarkdownPreview(note.content);
  const words = note.isEncrypted ? 0 : wordCount(note.content);
  const folio = resolveFolioSignature(note.category);
  const effectivePatternClass =
    note.paperTexture && note.paperTexture !== "minimal"
      ? `echo-paper-${note.paperTexture}`
      : folio.patternClass;

  return (
    <div className={`relative group ${isMenuOpen ? "z-40" : ""}`}>
      {showPaperStackEdge && (
        <>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-4 -bottom-3 h-4 rounded-b-xl border shadow-xs transition-transform duration-200 ease-out group-hover:translate-y-1"
            style={{ backgroundColor: layer2, borderColor: border }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-2 -bottom-1.5 h-4 rounded-b-xl border shadow-xs transition-transform duration-200 ease-out group-hover:translate-y-0.5"
            style={{ backgroundColor: layer1, borderColor: border }}
          />
        </>
      )}

      <div
        draggable={!selectionMode}
        onDragStart={(e) => {
          e.dataTransfer.setData("text/echoflow-note-id", note.id);
          e.dataTransfer.effectAllowed = "move";
        }}
        onDragOver={(e) => {
          if (
            onReorderDrop &&
            e.dataTransfer.types.includes("text/echoflow-note-id")
          ) {
            e.preventDefault();
            setDropHighlight(true);
          }
        }}
        onDragLeave={() => setDropHighlight(false)}
        onDrop={(e) => {
          setDropHighlight(false);
          const sourceId = e.dataTransfer.getData("text/echoflow-note-id");
          if (sourceId && sourceId !== note.id) {
            e.preventDefault();
            onReorderDrop?.(sourceId);
          }
        }}
      >
        <motion.div
          role="button"
          tabIndex={0}
          onClick={() =>
            selectionMode && onToggleSelect ? onToggleSelect() : onClick()
          }
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              if (selectionMode && onToggleSelect) onToggleSelect();
              else onClick();
            }
          }}
          whileHover={isMenuOpen ? undefined : { y: -4 }}
          whileTap={isMenuOpen ? undefined : { scale: 0.985 }}
          transition={{ type: "spring", stiffness: 360, damping: 28 }}
          className={`relative overflow-hidden w-full text-left rounded-xl border p-4 sm:p-5 transition-shadow duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E5A235] cursor-pointer hover:shadow-xl ${effectivePatternClass} ${
            isSelected || dropHighlight ? "ring-2 ring-[#E5A235]" : ""
          }`}
          style={{
            backgroundColor: bg,
            borderColor: border,
            color: text,
          }}
        >
          {/* Bespoke Folded Corner Bookmark */}
          {folio.bookmarkFold && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-0 right-0 h-5 w-5"
              style={{
                background: `linear-gradient(225deg, ${isDark ? "rgba(11,13,16,0.65)" : "rgba(246,245,241,0.92)"} 48%, ${palette.swatch}55 50%, ${palette.swatch}28 100%)`,
                borderBottomLeftRadius: "6px",
              }}
            />
          )}

          {/* Subtle Embossed Folio Monogram */}
          <span
            aria-hidden="true"
            className="pointer-events-none select-none absolute right-3.5 bottom-2.5 font-serif text-xl font-bold tracking-widest opacity-[0.07]"
            style={{ color: text }}
          >
            {folio.monogram}
          </span>
          {/* Subtle top meta line — zero pills */}
          <div
            className="flex items-center justify-between gap-2 text-xs mb-2.5"
            style={{ color: muted }}
          >
            <span className="flex items-center gap-2 truncate">
              {selectionMode && (
                <span
                  className={`h-4 w-4 rounded border inline-flex items-center justify-center shrink-0 transition-colors ${
                    isSelected
                      ? "bg-[#E5A235] border-[#E5A235] text-[#171208]"
                      : "border-current/40"
                  }`}
                >
                  {isSelected && <Check className="h-3 w-3 stroke-3" />}
                </span>
              )}
              <span className="truncate">
                {note.category}
                <span aria-hidden="true"> · </span>
                <span className="tabular-nums">
                  {formatShortDate(note.updatedAt)}
                </span>
                {note.deletedAt && (
                  <>
                    <span aria-hidden="true"> · </span>
                    <span className="text-rose-500 dark:text-rose-400">
                      {daysLeftInTrash(note.deletedAt)}d left
                    </span>
                  </>
                )}
                {note.dueAt && !note.deletedAt && (
                  <>
                    <span aria-hidden="true"> · </span>
                    <span className="inline-flex items-center gap-0.5 text-[#E5A235]">
                      <CalendarClock className="h-3 w-3 inline" />{" "}
                      {new Date(note.dueAt).toLocaleDateString(undefined, {
                        month: "short",
                        day: "numeric",
                      })}
                    </span>
                  </>
                )}
              </span>
            </span>
            <span className="flex items-center gap-1.5 shrink-0">
              {note.pinned && (
                <Pin className="h-3.5 w-3.5" aria-label="Pinned" />
              )}
              {note.isEncrypted && (
                <Lock className="h-3.5 w-3.5" aria-label="Encrypted" />
              )}
              <NoteActionsMenu
                note={note}
                isOpen={isMenuOpen}
                onToggle={onToggleMenu}
                onClose={onCloseMenu}
                onEdit={onEdit}
                onToggleArchive={onToggleArchive}
                onRestore={onRestore}
                onDelete={onDelete}
                mutedColor={muted}
              />
            </span>
          </div>

          {/* Cover thumbnail */}
          {firstImage && !compact && !note.isEncrypted && (
            <div className="mb-3.5 overflow-hidden rounded-lg">
              <ResilientThumb src={firstImage.url} alt={firstImage.name} />
            </div>
          )}

          {/* Title */}
          <h3
            className="text-lg font-semibold leading-snug tracking-tight mb-2 line-clamp-2"
            style={{ fontFamily: "var(--font-display)" }}
          >
            {note.title || "Untitled Note"}
          </h3>

          {/* Body excerpt in note's own font */}
          <p
            className={`${font.className} line-clamp-4 leading-relaxed opacity-90`}
            style={{
              fontSize: font.group === "Handwriting" ? "1.12rem" : "0.92rem",
            }}
          >
            {preview || "Empty note — click to start writing."}
          </p>

          {/* Quiet unboxed footer metadata */}
          <div
            className="mt-4 pt-3 border-t flex items-center justify-between gap-2 text-xs"
            style={{ borderColor: `${border}aa`, color: muted }}
          >
            <span className="truncate">
              {note.tags.length > 0
                ? note.tags.slice(0, 3).join(" · ")
                : font.label}
            </span>
            <span className="flex items-center gap-2 shrink-0 tabular-nums">
              {imageCount > 0 && (
                <span className="inline-flex items-center gap-0.5">
                  <ImageIcon className="h-3 w-3" />
                  {imageCount}
                </span>
              )}
              {videoCount > 0 && (
                <span className="inline-flex items-center gap-0.5">
                  <Film className="h-3 w-3" />
                  {videoCount}
                </span>
              )}
              {audioCount > 0 && (
                <span className="inline-flex items-center gap-0.5">
                  <Mic className="h-3 w-3" />
                  {audioCount}
                </span>
              )}
              {!note.isEncrypted && (
                <span>
                  {note.wordGoal ? `${words}/${note.wordGoal}w` : `${words}w`}
                </span>
              )}
            </span>
          </div>
        </motion.div>
      </div>
    </div>
  );
}

interface CategoryStackProps {
  category: string;
  notes: Note[];
  isDark: boolean;
  customPalettes: CustomColorScheme[];
  selectionMode?: boolean;
  selectedIds?: Set<string>;
  onToggleSelect?: (noteId: string) => void;
  openMenuId: string | null;
  setOpenMenuId: (id: string | null) => void;
  onSelectNote: (note: Note) => void;
  onEditNote: (note: Note) => void;
  onToggleArchive?: (note: Note) => void;
  onRestoreNote?: (note: Note) => void;
  onDeleteNote: (note: Note) => void;
  onReorderNotes?: (sourceId: string, targetId: string) => void;
  onCreateInCategory: (category: string) => void;
}

function CategoryStack({
  category,
  notes,
  isDark,
  customPalettes,
  selectionMode,
  selectedIds,
  onToggleSelect,
  openMenuId,
  setOpenMenuId,
  onSelectNote,
  onEditNote,
  onToggleArchive,
  onRestoreNote,
  onDeleteNote,
  onReorderNotes,
  onCreateInCategory,
}: CategoryStackProps) {
  const [expanded, setExpanded] = useState(false);
  const [hovered, setHovered] = useState(false);

  const leadPalette = resolvePalette(
    notes[0]?.color ?? "amber",
    customPalettes,
  );
  const visibleStack = notes.slice(0, 3);

  return (
    <section className="flex flex-col">
      {/* Deck header */}
      <div className="flex items-center justify-between gap-3 mb-4">
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="flex items-center gap-2.5 text-left group cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E5A235] rounded-md"
        >
          <span
            className="h-2.5 w-2.5 rounded-sm shrink-0"
            style={{ backgroundColor: leadPalette.swatch }}
          />
          <h2
            className="text-base font-semibold tracking-tight text-[#14161A] dark:text-[#F1F3F5] whitespace-nowrap"
            style={{ fontFamily: "var(--font-display)" }}
          >
            {category}
          </h2>
          <span className="text-xs text-[#6B7280] dark:text-[#8E96A4] tabular-nums">
            {notes.length} {notes.length === 1 ? "note" : "notes"}
          </span>
          {notes.length > 1 && (
            <span className="text-[#6B7280] dark:text-[#8E96A4] group-hover:text-[#14161A] dark:group-hover:text-white transition-colors">
              {expanded ? (
                <ChevronDown className="h-4 w-4" />
              ) : (
                <ChevronRight className="h-4 w-4" />
              )}
            </span>
          )}
        </button>

        <div className="flex items-center gap-1.5 sm:gap-2">
          {notes.length > 1 && (
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              className="text-xs text-[#6B7280] dark:text-[#8E96A4] hover:text-[#14161A] dark:hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer px-2.5 py-1.5 min-h-8.5 rounded-lg"
            >
              {expanded ? "Stack" : "Spread all"}
            </button>
          )}
          <button
            type="button"
            onClick={() => onCreateInCategory(category)}
            title={`New note in ${category}`}
            className="p-2 min-h-9 min-w-9 flex items-center justify-center rounded-lg text-[#6B7280] dark:text-[#8E96A4] hover:bg-black/5 dark:hover:bg-white/8 hover:text-[#14161A] dark:hover:text-white transition-colors cursor-pointer"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Stacked (tactile visible folio stack) vs Expanded (full spread) */}
      {!expanded ? (
        <div
          className="relative flex flex-col"
          onMouseEnter={() => setHovered(true)}
          onMouseLeave={() => setHovered(false)}
        >
          {/* Underlying stacked notes — each card peeks cleanly above the next */}
          {notes
            .slice(1, 5)
            .reverse()
            .map((backNote, idx, arr) => {
              const depth = arr.length - idx; // deepest = arr.length, closest behind front = 1
              const bp = resolvePalette(backNote.color, customPalettes);
              const bg = isDark ? bp.darkBg : bp.lightBg;
              const border = isDark ? bp.darkBorder : bp.lightBorder;
              const text = isDark ? bp.darkText : bp.lightText;
              const muted = isDark ? bp.darkMuted : bp.lightMuted;
              const font = getFontOption(backNote.font);
              const preview = backNote.isEncrypted
                ? "Encrypted note — click to unlock"
                : stripMarkdownPreview(backNote.content);
              const horizontalInset = depth * 7;
              const subtleTilt =
                depth % 2 === 1
                  ? hovered
                    ? -1.4
                    : -0.7
                  : hovered
                    ? 1.25
                    : 0.6;
              const backFolio = resolveFolioSignature(backNote.category);

              const isBackMenuOpen = openMenuId === backNote.id;

              return (
                <motion.div
                  key={backNote.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => onSelectNote(backNote)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      onSelectNote(backNote);
                    }
                  }}
                  animate={{
                    y: isBackMenuOpen
                      ? -depth * 5 - 16
                      : hovered
                        ? -depth * 5
                        : 0,
                    rotate: isBackMenuOpen ? 0 : subtleTilt,
                  }}
                  whileHover={
                    isBackMenuOpen
                      ? undefined
                      : { y: -depth * 5 - 16, rotate: 0 }
                  }
                  transition={{ type: "spring", stiffness: 360, damping: 28 }}
                  style={{
                    backgroundColor: bg,
                    borderColor: border,
                    color: text,
                    marginLeft: `${horizontalInset}px`,
                    marginRight: `${horizontalInset}px`,
                    zIndex: isBackMenuOpen ? 45 : idx + 1,
                    boxShadow: isDark
                      ? "0 -2px 10px rgba(0,0,0,0.35), 0 6px 14px -6px rgba(0,0,0,0.45)"
                      : "0 -1px 6px rgba(0,0,0,0.06), 0 6px 14px -6px rgba(0,0,0,0.12)",
                  }}
                  className={`relative -mb-6 rounded-t-xl rounded-b-md border px-4 pt-3 pb-9 text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E5A235] transition-shadow hover:shadow-lg ${backFolio.patternClass}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2 min-w-0">
                      <span
                        className="h-2 w-2 rounded-xs shrink-0"
                        style={{ backgroundColor: bp.swatch }}
                      />
                      <span
                        className="text-sm font-semibold truncate"
                        style={{ fontFamily: "var(--font-display)" }}
                      >
                        {backNote.title || "Untitled Note"}
                      </span>
                      {backNote.isEncrypted && (
                        <Lock
                          className="h-3 w-3 shrink-0 opacity-75"
                          aria-label="Encrypted"
                        />
                      )}
                      {backNote.pinned && (
                        <Pin
                          className="h-3 w-3 shrink-0 opacity-75"
                          aria-label="Pinned"
                        />
                      )}
                    </span>
                    <span className="flex items-center gap-1 shrink-0">
                      <span
                        className="text-[11px] tabular-nums"
                        style={{ color: muted }}
                      >
                        {formatShortDate(backNote.updatedAt)}
                      </span>
                      <NoteActionsMenu
                        note={backNote}
                        isOpen={isBackMenuOpen}
                        onToggle={() =>
                          setOpenMenuId(isBackMenuOpen ? null : backNote.id)
                        }
                        onClose={() => setOpenMenuId(null)}
                        onEdit={() => onEditNote(backNote)}
                        onToggleArchive={
                          onToggleArchive
                            ? () => onToggleArchive(backNote)
                            : undefined
                        }
                        onRestore={
                          onRestoreNote
                            ? () => onRestoreNote(backNote)
                            : undefined
                        }
                        onDelete={() => onDeleteNote(backNote)}
                        compact
                        mutedColor={muted}
                      />
                    </span>
                  </div>
                  <p
                    className={`${font.className} mt-1 text-xs truncate opacity-75`}
                    style={{ color: muted }}
                  >
                    {preview || "Empty note"}
                  </p>
                </motion.div>
              );
            })}

          {/* Front lead card */}
          <div
            className={`relative ${openMenuId === visibleStack[0].id ? "z-40" : "z-20"}`}
          >
            <NoteCardSurface
              note={visibleStack[0]}
              isDark={isDark}
              customPalettes={customPalettes}
              selectionMode={selectionMode}
              isSelected={selectedIds?.has(visibleStack[0].id)}
              onToggleSelect={() => onToggleSelect?.(visibleStack[0].id)}
              isMenuOpen={openMenuId === visibleStack[0].id}
              onToggleMenu={() =>
                setOpenMenuId(
                  openMenuId === visibleStack[0].id ? null : visibleStack[0].id,
                )
              }
              onCloseMenu={() => setOpenMenuId(null)}
              onClick={() => onSelectNote(visibleStack[0])}
              onEdit={() => onEditNote(visibleStack[0])}
              onToggleArchive={
                onToggleArchive
                  ? () => onToggleArchive(visibleStack[0])
                  : undefined
              }
              onRestore={
                onRestoreNote ? () => onRestoreNote(visibleStack[0]) : undefined
              }
              onDelete={() => onDeleteNote(visibleStack[0])}
              onReorderDrop={
                onReorderNotes
                  ? (src) => onReorderNotes(src, visibleStack[0].id)
                  : undefined
              }
              showPaperStackEdge={notes.length > 5}
            />
          </div>

          {/* Overflow indicator when deck has more than 5 notes */}
          {notes.length > 5 && (
            <button
              type="button"
              onClick={() => setExpanded(true)}
              className="relative z-20 mt-3 w-full py-2 rounded-lg text-xs font-medium text-[#6B7280] dark:text-[#98A0AE] hover:text-[#14161A] dark:hover:text-white hover:bg-black/4 dark:hover:bg-white/5 transition-colors cursor-pointer"
            >
              +{notes.length - 5} more{" "}
              {notes.length - 5 === 1 ? "note" : "notes"} in {category} — Spread
              all
            </button>
          )}
        </div>
      ) : (
        <motion.div
          initial={{ opacity: 0.6, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
          className="space-y-4"
        >
          {notes.map((n) => (
            <NoteCardSurface
              key={n.id}
              note={n}
              isDark={isDark}
              customPalettes={customPalettes}
              selectionMode={selectionMode}
              isSelected={selectedIds?.has(n.id)}
              onToggleSelect={() => onToggleSelect?.(n.id)}
              isMenuOpen={openMenuId === n.id}
              onToggleMenu={() =>
                setOpenMenuId(openMenuId === n.id ? null : n.id)
              }
              onCloseMenu={() => setOpenMenuId(null)}
              onClick={() => onSelectNote(n)}
              onEdit={() => onEditNote(n)}
              onToggleArchive={
                onToggleArchive ? () => onToggleArchive(n) : undefined
              }
              onRestore={onRestoreNote ? () => onRestoreNote(n) : undefined}
              onDelete={() => onDeleteNote(n)}
              onReorderDrop={
                onReorderNotes ? (src) => onReorderNotes(src, n.id) : undefined
              }
              showPaperStackEdge
            />
          ))}
        </motion.div>
      )}
    </section>
  );
}

export function StackedNoteDecks({
  notes,
  viewMode,
  isDark,
  customPalettes,
  selectionMode = false,
  selectedIds,
  onToggleSelect,
  onSelectNote,
  onEditNote,
  onToggleArchive,
  onRestoreNote,
  onDeleteNote,
  onReorderNotes,
  onCreateInCategory,
}: StackedNoteDecksProps) {
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  if (notes.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-center">
        <p
          className="text-xl font-semibold text-[#14161A] dark:text-[#F1F3F5]"
          style={{ fontFamily: "var(--font-display)" }}
        >
          No matching notes
        </p>
        <p className="mt-2 text-sm text-[#6B7280] dark:text-[#8E96A4] max-w-sm">
          Try clearing your keyword or color filter, or start a fresh note right
          away.
        </p>
        <button
          type="button"
          onClick={() => onCreateInCategory("Ideas")}
          className="mt-6 inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium bg-[#E5A235] text-[#171208] hover:bg-[#EDA93D] transition-colors cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          New Note
        </button>
      </div>
    );
  }

  if (viewMode === "list") {
    return (
      <div className="divide-y divide-black/8 dark:divide-white/8 border-y border-black/8 dark:border-white/8">
        {notes.map((note) => {
          const palette = resolvePalette(note.color, customPalettes);
          const font = getFontOption(note.font);
          const preview = note.isEncrypted
            ? "Encrypted note — click to unlock"
            : stripMarkdownPreview(note.content);
          const isRowMenuOpen = openMenuId === note.id;
          const isRowSelected = selectedIds?.has(note.id) ?? false;
          return (
            <div
              key={note.id}
              draggable={!selectionMode}
              onDragStart={(e) => {
                e.dataTransfer.setData("text/echoflow-note-id", note.id);
                e.dataTransfer.effectAllowed = "move";
              }}
              onDragOver={(e) => {
                if (
                  onReorderNotes &&
                  e.dataTransfer.types.includes("text/echoflow-note-id")
                ) {
                  e.preventDefault();
                }
              }}
              onDrop={(e) => {
                const src = e.dataTransfer.getData("text/echoflow-note-id");
                if (src && src !== note.id) {
                  e.preventDefault();
                  onReorderNotes?.(src, note.id);
                }
              }}
              role="button"
              tabIndex={0}
              onClick={() =>
                selectionMode && onToggleSelect
                  ? onToggleSelect(note.id)
                  : onSelectNote(note)
              }
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  if (selectionMode && onToggleSelect) onToggleSelect(note.id);
                  else onSelectNote(note);
                }
              }}
              className={`relative w-full py-4 px-3 flex items-center justify-between gap-4 text-left hover:bg-black/2.5 dark:hover:bg-white/3 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#E5A235] ${
                isRowMenuOpen ? "z-40" : ""
              } ${isRowSelected ? "bg-[#E5A235]/10" : ""}`}
            >
              <div className="flex items-start gap-3.5 min-w-0 flex-1">
                {selectionMode && (
                  <span
                    className={`mt-1 h-4 w-4 rounded border inline-flex items-center justify-center shrink-0 ${
                      isRowSelected
                        ? "bg-[#E5A235] border-[#E5A235] text-[#171208]"
                        : "border-current/35"
                    }`}
                  >
                    {isRowSelected && <Check className="h-3 w-3 stroke-3" />}
                  </span>
                )}
                <span
                  className="mt-1.5 h-3 w-3 rounded-sm shrink-0"
                  style={{ backgroundColor: palette.swatch }}
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <h3
                      className="text-base font-semibold truncate text-[#14161A] dark:text-[#F1F3F5]"
                      style={{ fontFamily: "var(--font-display)" }}
                    >
                      {note.title || "Untitled Note"}
                    </h3>
                    {note.pinned && (
                      <Pin className="h-3.5 w-3.5 text-[#E5A235] shrink-0" />
                    )}
                    {note.isEncrypted && (
                      <Lock className="h-3.5 w-3.5 text-[#8E96A4] shrink-0" />
                    )}
                  </div>
                  <p className="mt-0.5 text-sm text-[#6B7280] dark:text-[#98A0AE] truncate">
                    {preview || "Empty note"}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <div className="hidden sm:flex items-center gap-2 text-xs text-[#6B7280] dark:text-[#8E96A4] tabular-nums">
                  <span>{note.category}</span>
                  <span aria-hidden="true">·</span>
                  <span>{font.label}</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {note.deletedAt
                      ? `${daysLeftInTrash(note.deletedAt)}d left`
                      : formatShortDate(note.updatedAt)}
                  </span>
                </div>
                <NoteActionsMenu
                  note={note}
                  isOpen={isRowMenuOpen}
                  onToggle={() => setOpenMenuId(isRowMenuOpen ? null : note.id)}
                  onClose={() => setOpenMenuId(null)}
                  onEdit={() => onEditNote(note)}
                  onToggleArchive={
                    onToggleArchive ? () => onToggleArchive(note) : undefined
                  }
                  onRestore={
                    onRestoreNote ? () => onRestoreNote(note) : undefined
                  }
                  onDelete={() => onDeleteNote(note)}
                />
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  if (viewMode === "grid") {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 items-start">
        {notes.map((note) => (
          <div
            key={note.id}
            className={`pb-2 ${openMenuId === note.id ? "relative z-40" : ""}`}
          >
            <NoteCardSurface
              note={note}
              isDark={isDark}
              customPalettes={customPalettes}
              selectionMode={selectionMode}
              isSelected={selectedIds?.has(note.id)}
              onToggleSelect={() => onToggleSelect?.(note.id)}
              isMenuOpen={openMenuId === note.id}
              onToggleMenu={() =>
                setOpenMenuId(openMenuId === note.id ? null : note.id)
              }
              onCloseMenu={() => setOpenMenuId(null)}
              onClick={() => onSelectNote(note)}
              onEdit={() => onEditNote(note)}
              onToggleArchive={
                onToggleArchive ? () => onToggleArchive(note) : undefined
              }
              onRestore={onRestoreNote ? () => onRestoreNote(note) : undefined}
              onDelete={() => onDeleteNote(note)}
              onReorderDrop={
                onReorderNotes
                  ? (src) => onReorderNotes(src, note.id)
                  : undefined
              }
              showPaperStackEdge
            />
          </div>
        ))}
      </div>
    );
  }

  // Stacked Deck view: group notes by category, with Pinned first if any
  const grouped = new Map<string, Note[]>();
  const sorted = [...notes].sort((a, b) => {
    if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
    if (
      a.sortOrder !== undefined &&
      b.sortOrder !== undefined &&
      a.sortOrder !== b.sortOrder
    ) {
      return a.sortOrder - b.sortOrder;
    }
    return b.updatedAt - a.updatedAt;
  });

  for (const n of sorted) {
    const key = n.category || "General";
    const arr = grouped.get(key) ?? [];
    arr.push(n);
    grouped.set(key, arr);
  }

  const entries = Array.from(grouped.entries());

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-x-8 gap-y-12 items-start">
      {entries.map(([category, groupNotes]) => (
        <CategoryStack
          key={category}
          category={category}
          notes={groupNotes}
          isDark={isDark}
          customPalettes={customPalettes}
          selectionMode={selectionMode}
          selectedIds={selectedIds}
          onToggleSelect={onToggleSelect}
          openMenuId={openMenuId}
          setOpenMenuId={setOpenMenuId}
          onSelectNote={onSelectNote}
          onEditNote={onEditNote}
          onToggleArchive={onToggleArchive}
          onRestoreNote={onRestoreNote}
          onDeleteNote={onDeleteNote}
          onReorderNotes={onReorderNotes}
          onCreateInCategory={onCreateInCategory}
        />
      ))}
    </div>
  );
}
