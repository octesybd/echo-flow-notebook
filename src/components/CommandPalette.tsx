import { useEffect, useMemo, useState } from "react";
import { motion } from "motion/react";
import {
  Brain,
  CalendarClock,
  CalendarDays,
  CalendarRange,
  CheckSquare,
  ClipboardPaste,
  Columns3,
  FilePenLine,
  FileText,
  Filter,
  Flame,
  FolderInput,
  FolderPlus,
  GraduationCap,
  Headphones,
  Layers,
  LayoutGrid,
  List,
  Lock,
  Moon,
  Network,
  NotebookTabs,
  PenTool,
  Plus,
  QrCode,
  Search,
  Sparkles,
  StickyNote,
  Sun,
  Timer,
  X,
} from "lucide-react";
import type { Note, NoteFolder } from "../types";
import { parseNaturalReminderInput } from "../lib/naturalDate";
import { LATEST_RELEASE_VERSION } from "../lib/carouselRenderer";

export interface PaletteAction {
  id: string;
  label: string;
  hint?: string;
  group: "Quick Capture" | "Actions" | "Notes";
  icon: typeof Plus;
  run: () => void;
}

interface CommandPaletteProps {
  notes: Note[];
  folders?: NoteFolder[];
  isDark: boolean;
  hasVaultPin?: boolean;
  pomodoroWorkMinutes?: number;
  onNewNote: (initialTitle?: string) => void;
  onNewDraft: () => void;
  onQuickTask: (rawInput: string) => void;
  onLaunchFocusSprint: () => void;
  onOpenTemplates: () => void;
  onOpenNewFolder: () => void;
  onOpenScratchpad: () => void;
  onOpenImport: () => void;
  onOpenWebClipper: () => void;
  onOpenVaultTransfer: () => void;
  onOpenReminders: () => void;
  onOpenHabits?: () => void;
  onOpenGraph: () => void;
  onOpenBoard: () => void;
  onOpenCalendar: () => void;
  onOpenStacks: () => void;
  onOpenGrid: () => void;
  onOpenList: () => void;
  onOpenCanvas?: () => void;
  onOpenBlockStudio?: () => void;
  onOpenSmartViews?: () => void;
  onOpenWeeklyReview?: () => void;
  onOpenFlashcards: () => void;
  onOpenSoundscapes: () => void;
  onOpenThink: () => void;
  onOpenReleaseCarousel?: () => void;
  onLockVault?: () => void;
  onToggleTheme: () => void;
  onSelectNote: (note: Note) => void;
  onClose: () => void;
}

export function CommandPalette({
  notes,
  folders = [],
  isDark,
  hasVaultPin,
  pomodoroWorkMinutes = 25,
  onNewNote,
  onNewDraft,
  onQuickTask,
  onLaunchFocusSprint,
  onOpenTemplates,
  onOpenNewFolder,
  onOpenScratchpad,
  onOpenImport,
  onOpenWebClipper,
  onOpenVaultTransfer,
  onOpenReminders,
  onOpenHabits,
  onOpenGraph,
  onOpenBoard,
  onOpenCalendar,
  onOpenStacks,
  onOpenGrid,
  onOpenList,
  onOpenCanvas,
  onOpenBlockStudio,
  onOpenSmartViews,
  onOpenWeeklyReview,
  onOpenFlashcards,
  onOpenSoundscapes,
  onOpenThink,
  onOpenReleaseCarousel,
  onLockVault,
  onToggleTheme,
  onSelectNote,
  onClose,
}: CommandPaletteProps) {
  const [query, setQuery] = useState("");
  const [selectedIdx, setSelectedIdx] = useState(0);

  const items = useMemo<PaletteAction[]>(() => {
    const rawTrimmed = query.trim();
    const q = rawTrimmed.toLowerCase();

    const quickCapture: PaletteAction[] = [];
    if (rawTrimmed.length > 0) {
      const strippedTask = rawTrimmed
        .replace(/^(?:todo:|task:|remind:)\s*/i, "")
        .trim();
      const parsedTask = parseNaturalReminderInput(
        strippedTask || rawTrimmed,
        folders,
      );
      const taskHint =
        parsedTask.summaryParts.length > 0
          ? parsedTask.summaryParts.join(" · ")
          : "Log to Reminders & Kanban";

      quickCapture.push({
        id: "quick-capture-task",
        label: `Log Quick Task: "${parsedTask.cleanTitle || strippedTask || rawTrimmed}"`,
        hint: taskHint,
        group: "Quick Capture",
        icon: CheckSquare,
        run: () => onQuickTask(strippedTask || rawTrimmed),
      });

      quickCapture.push({
        id: "quick-capture-note",
        label: `Create Note: "${rawTrimmed}"`,
        hint: "Open in editor",
        group: "Quick Capture",
        icon: Plus,
        run: () => onNewNote(rawTrimmed),
      });
    }

    const base: PaletteAction[] = [
      {
        id: "focus-sprint",
        label: `Launch ${pomodoroWorkMinutes}-Minute Focus Sprint`,
        hint: "Starts timer immediately",
        group: "Actions",
        icon: Timer,
        run: onLaunchFocusSprint,
      },
      {
        id: "quick-task-empty",
        label: "Log a Quick Task or Natural Reminder…",
        hint: 'Type above e.g. "Call Sam tomorrow 4pm"',
        group: "Actions",
        icon: CheckSquare,
        run: () => onQuickTask("New Task"),
      },
      {
        id: "new-note",
        label: "New Note",
        hint: "Ctrl+N",
        group: "Actions",
        icon: Plus,
        run: () => onNewNote(),
      },
      {
        id: "new-draft",
        label: "New Draft",
        group: "Actions",
        icon: FilePenLine,
        run: onNewDraft,
      },
      {
        id: "flashcards",
        label: "Study Spaced-Repetition Deck (SM-2)",
        hint: "Active Recall",
        group: "Actions",
        icon: GraduationCap,
        run: onOpenFlashcards,
      },
      {
        id: "web-clipper",
        label: "Smart Markdown Clipper (URL / Text Inbox)",
        hint: "Inbox or Reading Deck",
        group: "Actions",
        icon: ClipboardPaste,
        run: onOpenWebClipper,
      },
      {
        id: "qr-transfer",
        label: "Cross-Device QR & .echovault Snapshot Transfer",
        hint: "Offline Phone ↔ Tablet",
        group: "Actions",
        icon: QrCode,
        run: onOpenVaultTransfer,
      },
      {
        id: "templates",
        label: "New from Template…",
        group: "Actions",
        icon: Sparkles,
        run: onOpenTemplates,
      },
      {
        id: "new-folder",
        label: "Create Colored Folder…",
        group: "Actions",
        icon: FolderPlus,
        run: onOpenNewFolder,
      },
      {
        id: "scratchpad",
        label: "Toggle Quick Scratchpad",
        hint: "Ctrl+Shift+N",
        group: "Actions",
        icon: StickyNote,
        run: onOpenScratchpad,
      },
      {
        id: "import",
        label: "Import Markdown / Obsidian / Notion…",
        group: "Actions",
        icon: FolderInput,
        run: onOpenImport,
      },
      {
        id: "reminders",
        label: "Go to Reminders & Time-Stream",
        group: "Actions",
        icon: CalendarClock,
        run: onOpenReminders,
      },
      ...(onOpenHabits
        ? [
            {
              id: "habits",
              label: "Open Habit Tracker & Daily Routines",
              hint: "Streaks & Calendar",
              group: "Actions" as const,
              icon: Flame,
              run: onOpenHabits,
            },
          ]
        : []),
      {
        id: "stacks",
        label: "Switch to Stacked Decks view",
        group: "Actions",
        icon: Layers,
        run: onOpenStacks,
      },
      {
        id: "grid",
        label: "Switch to Grid view",
        group: "Actions",
        icon: LayoutGrid,
        run: onOpenGrid,
      },
      {
        id: "list",
        label: "Switch to List view",
        group: "Actions",
        icon: List,
        run: onOpenList,
      },
      {
        id: "board",
        label: "Switch to Kanban Board view",
        group: "Actions",
        icon: Columns3,
        run: onOpenBoard,
      },
      {
        id: "calendar",
        label: "Switch to Calendar, Habits & Time-Blocking",
        group: "Actions",
        icon: CalendarDays,
        run: onOpenCalendar,
      },
      {
        id: "graph",
        label: "Switch to Knowledge Graph view",
        group: "Actions",
        icon: Network,
        run: onOpenGraph,
      },
      ...(onOpenCanvas
        ? [
            {
              id: "canvas",
              label: "Switch to EchoCanvas (Infinite Whiteboard)",
              hint: "Spatial ideas",
              group: "Actions" as const,
              icon: PenTool,
              run: onOpenCanvas,
            },
          ]
        : []),
      ...(onOpenBlockStudio
        ? [
            {
              id: "blocks",
              label: "Switch to Block Studio (Modular Pages)",
              hint: "Wiki & DB",
              group: "Actions" as const,
              icon: NotebookTabs,
              run: onOpenBlockStudio,
            },
          ]
        : []),
      ...(onOpenSmartViews
        ? [
            {
              id: "smart-views",
              label: "Manage Smart Query Views…",
              hint: "Dynamic folders",
              group: "Actions" as const,
              icon: Filter,
              run: onOpenSmartViews,
            },
          ]
        : []),
      ...(onOpenWeeklyReview
        ? [
            {
              id: "weekly-review",
              label: "Open Weekly & Monthly Review Studio",
              hint: "Auto-summary",
              group: "Actions" as const,
              icon: CalendarRange,
              run: onOpenWeeklyReview,
            },
          ]
        : []),
      {
        id: "audio",
        label: "Open Focus Soundstage & Mixer",
        group: "Actions",
        icon: Headphones,
        run: onOpenSoundscapes,
      },
      {
        id: "think",
        label: "Open EchoChatbot & Deep Think",
        hint: "Ctrl+J",
        group: "Actions",
        icon: Brain,
        run: onOpenThink,
      },
      ...(onOpenReleaseCarousel
        ? [
            {
              id: "release-carousel",
              label: `Open EchoFlow v${LATEST_RELEASE_VERSION} Interactive Release Reel`,
              hint: "2:00 Video, ZIP & PDF",
              group: "Actions" as const,
              icon: Sparkles,
              run: onOpenReleaseCarousel,
            },
          ]
        : []),
      ...(hasVaultPin && onLockVault
        ? [
            {
              id: "lock",
              label: "Lock EchoFlow Vault",
              group: "Actions" as const,
              icon: Lock,
              run: onLockVault,
            },
          ]
        : []),
      {
        id: "theme",
        label: isDark
          ? "Switch to Light Paper Mode"
          : "Switch to Dark Studio Mode",
        group: "Actions",
        icon: isDark ? Sun : Moon,
        run: onToggleTheme,
      },
    ];

    const matchedActions = q
      ? base.filter(
          (a) =>
            a.label.toLowerCase().includes(q) ||
            (a.hint && a.hint.toLowerCase().includes(q)),
        )
      : base;

    const activeNotes = notes.filter((n) => !n.deletedAt);
    const matchedNotes: PaletteAction[] = activeNotes
      .filter((n) =>
        !q
          ? true
          : `${n.title} ${n.category} ${n.tags.join(" ")} ${n.isEncrypted ? "" : n.content.slice(0, 300)}`
              .toLowerCase()
              .includes(q),
      )
      .slice(0, 10)
      .map((n) => ({
        id: `note:${n.id}`,
        label: n.title || "Untitled Note",
        hint: n.isDraft ? `Draft · ${n.category}` : n.category,
        group: "Notes",
        icon: FileText,
        run: () => onSelectNote(n),
      }));

    return [...quickCapture, ...matchedNotes, ...matchedActions];
  }, [
    query,
    notes,
    folders,
    isDark,
    hasVaultPin,
    pomodoroWorkMinutes,
    onNewNote,
    onNewDraft,
    onQuickTask,
    onLaunchFocusSprint,
    onOpenTemplates,
    onOpenNewFolder,
    onOpenScratchpad,
    onOpenImport,
    onOpenWebClipper,
    onOpenVaultTransfer,
    onOpenReminders,
    onOpenHabits,
    onOpenGraph,
    onOpenBoard,
    onOpenCalendar,
    onOpenStacks,
    onOpenGrid,
    onOpenList,
    onOpenCanvas,
    onOpenBlockStudio,
    onOpenSmartViews,
    onOpenWeeklyReview,
    onOpenFlashcards,
    onOpenSoundscapes,
    onOpenThink,
    onOpenReleaseCarousel,
    onLockVault,
    onToggleTheme,
    onSelectNote,
  ]);

  useEffect(() => {
    setSelectedIdx(0);
  }, [query]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      e.preventDefault();
      onClose();
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelectedIdx((i) => Math.min(items.length - 1, i + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelectedIdx((i) => Math.max(0, i - 1));
    } else if (e.key === "Enter" && items[selectedIdx]) {
      e.preventDefault();
      items[selectedIdx].run();
      onClose();
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-end sm:items-start justify-center sm:pt-[10vh] bg-black/60 backdrop-blur-sm p-0 sm:p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.97, y: 18 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.97, y: 14 }}
        transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
        className="w-full max-w-xl rounded-t-3xl sm:rounded-2xl border-t sm:border border-black/12 dark:border-white/14 bg-white dark:bg-[#14171D] text-[#14161A] dark:text-[#F1F3F5] shadow-2xl overflow-hidden pb-safe sm:pb-0"
      >
        {/* Mobile grab bar */}
        <div className="sm:hidden flex justify-center pt-2.5 pb-1">
          <span className="h-1 w-10 rounded-full bg-black/15 dark:bg-white/20" />
        </div>

        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-black/8 dark:border-white/10">
          <Search className="h-4 w-4 text-[var(--echo-accent)] shrink-0" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to note, switch view, or type a quick task…"
            className="flex-1 bg-transparent text-sm focus:outline-none placeholder:text-[#8E96A4]"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Clear input"
              className="p-1 rounded-md hover:bg-black/6 dark:hover:bg-white/10 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
          <kbd className="hidden sm:inline-block text-[10px] px-1.5 py-0.5 rounded bg-black/6 dark:bg-white/10 opacity-70 font-mono">
            ESC
          </kbd>
        </div>

        {/* Thumb-friendly Quick Chips strip */}
        <div className="px-3 py-2 border-b border-black/6 dark:border-white/8 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={() => {
              onLaunchFocusSprint();
              onClose();
            }}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-[var(--echo-accent)]/14 text-[var(--echo-accent)] hover:bg-[var(--echo-accent)]/22 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Timer className="h-3 w-3" />
            <span>{pomodoroWorkMinutes}m Sprint</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onNewNote();
              onClose();
            }}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-medium border border-black/10 dark:border-white/12 hover:bg-black/5 dark:hover:bg-white/8 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="h-3 w-3" />
            <span>New Note</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onOpenFlashcards();
              onClose();
            }}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-medium border border-black/10 dark:border-white/12 hover:bg-black/5 dark:hover:bg-white/8 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <GraduationCap className="h-3 w-3" />
            <span>Recall Queue</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onOpenWebClipper();
              onClose();
            }}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-medium border border-black/10 dark:border-white/12 hover:bg-black/5 dark:hover:bg-white/8 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ClipboardPaste className="h-3 w-3" />
            <span>Clipper</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onOpenVaultTransfer();
              onClose();
            }}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-medium border border-black/10 dark:border-white/12 hover:bg-black/5 dark:hover:bg-white/8 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <QrCode className="h-3 w-3" />
            <span>QR Vault</span>
          </button>
        </div>

        <div className="max-h-[58vh] sm:max-h-80 overflow-y-auto p-2 space-y-0.5">
          {items.length === 0 ? (
            <div className="py-8 text-center text-xs text-[#6B7280] dark:text-[#8E96A4]">
              No matching commands or notes.
            </div>
          ) : (
            items.map((item, idx) => {
              const Icon = item.icon;
              const active = idx === selectedIdx;
              const showGroupHeader =
                idx === 0 || items[idx - 1].group !== item.group;
              return (
                <div key={item.id}>
                  {showGroupHeader && (
                    <div className="px-3 pt-2 pb-1 text-[10.5px] font-semibold tracking-wide text-[#6B7280] dark:text-[#8E96A4]">
                      {item.group}
                    </div>
                  )}
                  <button
                    type="button"
                    onMouseEnter={() => setSelectedIdx(idx)}
                    onClick={() => {
                      item.run();
                      onClose();
                    }}
                    className={`w-full flex items-center justify-between gap-3 px-3 min-h-[42px] py-2 rounded-xl text-xs text-left transition-colors cursor-pointer ${
                      active
                        ? "bg-[var(--echo-accent)] text-[var(--echo-accent-fg)] font-semibold"
                        : "hover:bg-black/5 dark:hover:bg-white/6"
                    }`}
                  >
                    <span className="flex items-center gap-2.5 truncate">
                      <Icon className="h-3.5 w-3.5 shrink-0 opacity-85" />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {item.hint && (
                      <span
                        className={`text-[11px] shrink-0 truncate max-w-[160px] ${active ? "opacity-85" : "opacity-55"}`}
                      >
                        {item.hint}
                      </span>
                    )}
                  </button>
                </div>
              );
            })
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}
