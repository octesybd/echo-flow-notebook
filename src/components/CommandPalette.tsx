import { useEffect, useMemo, useState } from "react";
import { motion } from "motion/react";
import {
  Brain,
  CalendarDays,
  Columns3,
  FilePenLine,
  FileText,
  FolderInput,
  FolderPlus,
  GraduationCap,
  Headphones,
  Layers,
  Lock,
  Moon,
  Network,
  Plus,
  Search,
  Sparkles,
  StickyNote,
  Sun,
} from "lucide-react";
import type { Note } from "../types";

export interface PaletteAction {
  id: string;
  label: string;
  hint?: string;
  group: "Actions" | "Notes";
  icon: typeof Plus;
  run: () => void;
}

interface CommandPaletteProps {
  notes: Note[];
  isDark: boolean;
  hasVaultPin?: boolean;
  onNewNote: () => void;
  onNewDraft: () => void;
  onOpenTemplates: () => void;
  onOpenNewFolder: () => void;
  onOpenScratchpad: () => void;
  onOpenImport: () => void;
  onOpenGraph: () => void;
  onOpenBoard: () => void;
  onOpenCalendar: () => void;
  onOpenStacks: () => void;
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
  isDark,
  hasVaultPin,
  onNewNote,
  onNewDraft,
  onOpenTemplates,
  onOpenNewFolder,
  onOpenScratchpad,
  onOpenImport,
  onOpenGraph,
  onOpenBoard,
  onOpenCalendar,
  onOpenStacks,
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
    const base: PaletteAction[] = [
      {
        id: "new-note",
        label: "New Note",
        hint: "Ctrl+N",
        group: "Actions",
        icon: Plus,
        run: onNewNote,
      },
      {
        id: "new-draft",
        label: "New Draft",
        group: "Actions",
        icon: FilePenLine,
        run: onNewDraft,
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
        id: "stacks",
        label: "Switch to Stacked Decks view",
        group: "Actions",
        icon: Layers,
        run: onOpenStacks,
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
        label: "Switch to Calendar & Daily Notes",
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
      {
        id: "flashcards",
        label: "Study Flashcards Deck",
        group: "Actions",
        icon: GraduationCap,
        run: onOpenFlashcards,
      },
      {
        id: "audio",
        label: "Open Focus Timer & Soundscapes",
        group: "Actions",
        icon: Headphones,
        run: onOpenSoundscapes,
      },
      {
        id: "think",
        label: "Open Deep Think",
        group: "Actions",
        icon: Brain,
        run: onOpenThink,
      },
      ...(onOpenReleaseCarousel
        ? [
            {
              id: "release-carousel",
              label: "Download v1.5.0 Launch Carousel (7 Slides)",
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
        label: isDark ? "Switch to Light Mode" : "Switch to Dark Mode",
        group: "Actions",
        icon: isDark ? Sun : Moon,
        run: onToggleTheme,
      },
    ];

    const q = query.trim().toLowerCase();
    const matchedActions = q
      ? base.filter((a) => a.label.toLowerCase().includes(q))
      : base;

    const activeNotes = notes.filter((n) => !n.deletedAt);
    const matchedNotes: PaletteAction[] = activeNotes
      .filter((n) =>
        !q
          ? true
          : `${n.title} ${n.category} ${n.tags.join(" ")}`
              .toLowerCase()
              .includes(q),
      )
      .slice(0, 8)
      .map((n) => ({
        id: `note:${n.id}`,
        label: n.title || "Untitled Note",
        hint: n.isDraft ? `Draft · ${n.category}` : n.category,
        group: "Notes",
        icon: FileText,
        run: () => onSelectNote(n),
      }));

    return [...matchedActions, ...matchedNotes];
  }, [
    query,
    notes,
    isDark,
    hasVaultPin,
    onNewNote,
    onNewDraft,
    onOpenTemplates,
    onOpenNewFolder,
    onOpenScratchpad,
    onOpenImport,
    onOpenGraph,
    onOpenBoard,
    onOpenCalendar,
    onOpenStacks,
    onOpenFlashcards,
    onOpenSoundscapes,
    onOpenThink,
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
      className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] bg-black/60 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.97, y: -8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.97, y: -6 }}
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
        className="w-full max-w-xl rounded-2xl border border-black/12 dark:border-white/14 bg-white dark:bg-[#14171D] text-[#14161A] dark:text-[#F1F3F5] shadow-2xl overflow-hidden"
      >
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-black/8 dark:border-white/10">
          <Search className="h-4 w-4 text-[#8E96A4] shrink-0" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Type a command or search notes…"
            className="flex-1 bg-transparent text-sm focus:outline-none placeholder:text-[#8E96A4]"
          />
          <kbd className="text-[10px] px-1.5 py-0.5 rounded bg-black/6 dark:bg-white/10 opacity-70">
            ESC
          </kbd>
        </div>

        <div className="max-h-80 overflow-y-auto p-2 space-y-0.5">
          {items.length === 0 ? (
            <div className="py-8 text-center text-xs text-[#6B7280] dark:text-[#8E96A4]">
              No matching commands or notes.
            </div>
          ) : (
            items.map((item, idx) => {
              const Icon = item.icon;
              const active = idx === selectedIdx;
              return (
                <button
                  key={item.id}
                  type="button"
                  onMouseEnter={() => setSelectedIdx(idx)}
                  onClick={() => {
                    item.run();
                    onClose();
                  }}
                  className={`w-full flex items-center justify-between gap-3 px-3 py-2 rounded-lg text-xs text-left transition-colors cursor-pointer ${
                    active
                      ? "bg-[#E5A235] text-[#171208] font-semibold"
                      : "hover:bg-black/5 dark:hover:bg-white/6"
                  }`}
                >
                  <span className="flex items-center gap-2.5 truncate">
                    <Icon className="h-3.5 w-3.5 shrink-0 opacity-80" />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.hint && (
                    <span
                      className={`text-[11px] shrink-0 ${active ? "opacity-80" : "opacity-55"}`}
                    >
                      {item.hint}
                    </span>
                  )}
                </button>
              );
            })
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}
