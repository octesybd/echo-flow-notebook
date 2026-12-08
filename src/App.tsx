import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  Archive,
  Brain,
  CalendarClock,
  CheckSquare,
  Cloud,
  CloudOff,
  Command,
  FileArchive,
  FilePenLine,
  FileText,
  Flame,
  FolderInput,
  FolderPlus,
  Headphones,
  Image as ImageIcon,
  Layers,
  LayoutGrid,
  List,
  Lock,
  LogIn,
  LogOut,
  Menu,
  Moon,
  Network,
  Pencil,
  Pin,
  Plus,
  RotateCcw,
  Search,
  Settings,
  Sparkles,
  StickyNote,
  Sun,
  Trash2,
  X,
} from "lucide-react";
import type {
  AuthUser,
  CustomColorScheme,
  Note,
  NoteColorKey,
  NoteFolder,
  SoundscapeId,
  ViewMode,
} from "./types";
import { echoDB } from "./lib/db";
import { DEFAULT_FOLDERS, STARTER_NOTES } from "./lib/seed";
import { decryptText, encryptText } from "./lib/crypto";
import {
  BUILT_IN_COLOR_KEYS,
  BUILT_IN_PALETTES,
  resolvePalette,
} from "./lib/palettes";
import { soundscapeEngine } from "./lib/soundscapes";
import { exportNotesAsCombinedPdf, exportNotesAsZip } from "./lib/export";
import type { NoteTemplate } from "./lib/templates";
import { BootLoader } from "./components/BootLoader";
import { StackedNoteDecks } from "./components/StackedNoteDecks";
import { KnowledgeGraph } from "./components/KnowledgeGraph";
import { NoteOverviewModal } from "./components/NoteOverviewModal";
import { NoteEditor } from "./components/NoteEditor";
import { ShareModal } from "./components/ShareModal";
import { EncryptModal } from "./components/EncryptModal";
import { SoundscapeTimerDrawer } from "./components/SoundscapeTimerDrawer";
import { SyncCloudModal } from "./components/SyncCloudModal";
import { DeepThinkPanel } from "./components/DeepThinkPanel";
import { AuthModal } from "./components/AuthModal";
import { FolderModal } from "./components/FolderModal";
import { TemplatesModal } from "./components/TemplatesModal";
import { ImportMarkdownModal } from "./components/ImportMarkdownModal";
import { ScratchpadDrawer } from "./components/ScratchpadDrawer";
import { CommandPalette } from "./components/CommandPalette";
import { PWAInstallButton } from "./components/PWAInstallButton";
import { WelcomeScreen } from "./components/WelcomeScreen";
import { SettingsModal, type SettingsTab } from "./components/SettingsModal";
import {
  applyProfileThemeVars,
  getGreeting,
  getInitials,
  loadLocalProfile,
  saveLocalProfile,
  type LocalProfile,
} from "./lib/profile";

const APP_VERSION =
  typeof __APP_VERSION__ !== "undefined" ? __APP_VERSION__ : "1.0.0";

type NavFilter =
  | "all"
  | "drafts"
  | "pinned"
  | "reminders"
  | "encrypted"
  | "media"
  | "archived"
  | "trash"
  | `cat:${string}`;

const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;
const todayKey = () => new Date().toISOString().slice(0, 10);

function formatClock(secs: number): string {
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export default function App() {
  const [booting, setBooting] = useState(true);
  const [notes, setNotes] = useState<Note[]>(() =>
    [...STARTER_NOTES].sort((a, b) => b.updatedAt - a.updatedAt),
  );
  const [folders, setFolders] = useState<NoteFolder[]>(() => [
    ...DEFAULT_FOLDERS,
  ]);
  const [customPalettes, setCustomPalettes] = useState<CustomColorScheme[]>([]);
  const [decryptedMap, setDecryptedMap] = useState<Record<string, string>>({});
  const [passphraseCache, setPassphraseCache] = useState<
    Record<string, string>
  >({});

  // Optional auth session (Bearer token kept strictly in React memory)
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [hasGuestEdits, setHasGuestEdits] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<"login" | "signup" | null>(
    null,
  );
  const isAuthenticated = Boolean(authUser && authToken);

  // Local personalization profile (display name & custom colors persist without login)
  const [localProfile, setLocalProfile] = useState<LocalProfile>(() =>
    loadLocalProfile(),
  );
  const [showWelcome, setShowWelcome] = useState<boolean>(
    () => !loadLocalProfile().onboarded,
  );
  const [welcomeEditing, setWelcomeEditing] = useState(false);
  const [settingsTab, setSettingsTab] = useState<SettingsTab | null>(null);

  // Theme & view preferences
  const [theme, setTheme] = useState<"dark" | "light">(
    () => loadLocalProfile().theme,
  );
  const [viewMode, setViewMode] = useState<ViewMode>(
    () => loadLocalProfile().defaultViewMode ?? "stacked",
  );
  const [navFilter, setNavFilter] = useState<NavFilter>("all");
  const [colorFilter, setColorFilter] = useState<NoteColorKey | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Sync & connectivity state
  const [browserOnline, setBrowserOnline] = useState(
    typeof navigator !== "undefined" ? navigator.onLine : true,
  );
  const [simulatedOffline, setSimulatedOffline] = useState(false);
  const [pendingCount, setPendingCount] = useState(0);
  const [lastSyncedAt, setLastSyncedAt] = useState<number | null>(null);
  const [syncing, setSyncing] = useState(false);
  const isOnline = browserOnline && !simulatedOffline;

  // Active modals / editor
  const [overviewNoteId, setOverviewNoteId] = useState<string | null>(null);
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [shareTarget, setShareTarget] = useState<{
    note: Note;
    content: string;
  } | null>(null);
  const [encryptTarget, setEncryptTarget] = useState<Note | null>(null);
  const [thinkTarget, setThinkTarget] = useState<{
    note: Note | null;
    content: string;
  } | null>(null);
  const [showSoundscapes, setShowSoundscapes] = useState(false);
  const [showSyncModal, setShowSyncModal] = useState(false);
  const [folderModalState, setFolderModalState] = useState<{
    open: boolean;
    editing: NoteFolder | null;
  }>({ open: false, editing: null });
  const [showTemplates, setShowTemplates] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [showScratchpad, setShowScratchpad] = useState(false);
  const [showCommandPalette, setShowCommandPalette] = useState(false);
  const [scratchpad, setScratchpad] = useState("");
  const [dropFolderId, setDropFolderId] = useState<string | null>(null);
  const [confirmEmptyTrash, setConfirmEmptyTrash] = useState(false);

  // Bulk selection state
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());

  // Daily writing goal & streak state
  const [dailyWordGoal, setDailyWordGoal] = useState(
    () => loadLocalProfile().dailyWordGoal ?? 500,
  );
  const [todayWords, setTodayWords] = useState(0);
  const [streakDays, setStreakDays] = useState(1);
  const [lastWriteDate, setLastWriteDate] = useState(todayKey());

  // Ambient soundscape mixer state
  const [volumes, setVolumes] = useState<Record<SoundscapeId, number>>({
    rain: 0,
    forest: 0,
    fireplace: 0,
    cafe: 0,
    brown: 0,
    drone: 0,
  });
  const [masterVolume, setMasterVolume] = useState(0.7);
  const audioPlaying = useMemo(
    () => Object.values(volumes).some((v) => v > 0.01),
    [volumes],
  );

  // Focus timer state
  const [timerTotal, setTimerTotal] = useState(25 * 60);
  const [timerSeconds, setTimerSeconds] = useState(25 * 60);
  const [timerRunning, setTimerRunning] = useState(false);
  const [timerLabel, setTimerLabel] = useState("Pomodoro");
  const [sessionsCompleted, setSessionsCompleted] = useState(0);

  // Toast feedback
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const notify = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3000);
  }, []);

  // Sync Tailwind .dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
  }, [theme]);

  // Boot loader timer (snappy 1.25s)
  useEffect(() => {
    const t = window.setTimeout(() => setBooting(false), 1250);
    return () => window.clearTimeout(t);
  }, []);

  // Perform real offline-to-online delta sync with Express server (authenticated users only)
  const syncWithServer = useCallback(
    async (silent = false, overrideUserId?: string, overrideToken?: string) => {
      const uid = overrideUserId ?? authUser?.id;
      const token = overrideToken ?? authToken;
      if (!uid || !token) return;
      if (!navigator.onLine || simulatedOffline) return;

      setSyncing(true);
      try {
        const [queue, localNotes] = await Promise.all([
          echoDB.getSyncQueue(uid),
          echoDB.getAllNotes(uid),
        ]);

        const noteMap = new Map(localNotes.map((n) => [n.id, n]));
        const changes = queue.map((q) => {
          if (q.action === "delete") {
            return { id: q.id, updatedAt: q.updatedAt, deleted: true };
          }
          const found = noteMap.get(q.id);
          if (!found) {
            return { id: q.id, updatedAt: q.updatedAt, deleted: true };
          }
          const safeNote: Note = found.isEncrypted
            ? { ...found, content: "", dirty: false }
            : { ...found, dirty: false };
          return {
            id: q.id,
            updatedAt: found.updatedAt,
            deleted: false,
            data: safeNote,
          };
        });

        const res = await fetch("/api/sync/push", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ changes }),
        });

        if (res.status === 401) {
          setAuthUser(null);
          setAuthToken(null);
          if (!silent)
            notify("Session expired. Sign in again to keep syncing.");
          return;
        }
        if (!res.ok) throw new Error("Sync server unavailable");

        const payload = (await res.json()) as {
          lastSyncedAt: number;
          notes: Array<{
            id: string;
            updatedAt: number;
            deleted?: boolean;
            data?: Note;
          }>;
        };

        const mergedMap = new Map<string, Note>();
        for (const n of localNotes) {
          mergedMap.set(n.id, {
            ...n,
            dirty: false,
            syncedAt: payload.lastSyncedAt,
          });
        }
        for (const remote of payload.notes) {
          const local = mergedMap.get(remote.id);
          if (remote.deleted) {
            if (local && remote.updatedAt >= local.updatedAt) {
              mergedMap.delete(remote.id);
              await echoDB.deleteNote(uid, remote.id);
            }
          } else if (remote.data) {
            if (!local || remote.updatedAt > local.updatedAt) {
              mergedMap.set(remote.id, {
                ...remote.data,
                dirty: false,
                syncedAt: payload.lastSyncedAt,
              });
            }
          }
        }

        const mergedList = Array.from(mergedMap.values()).sort(
          (a, b) => b.updatedAt - a.updatedAt,
        );
        await echoDB.saveNotesBulk(uid, mergedList);
        await echoDB.clearSyncQueue(
          uid,
          queue.map((q) => q.id),
        );
        await echoDB.setLastSyncedAt(uid, payload.lastSyncedAt);

        setNotes(mergedList);
        setPendingCount(0);
        setLastSyncedAt(payload.lastSyncedAt);
        if (!silent) {
          notify(
            queue.length > 0
              ? `Synced ${queue.length} offline ${queue.length === 1 ? "change" : "changes"} to cloud vault.`
              : "Vault is up to date.",
          );
        }
      } catch {
        if (!silent)
          notify("Offline — changes stay safely queued in your local vault.");
      } finally {
        setSyncing(false);
      }
    },
    [authUser?.id, authToken, simulatedOffline, notify],
  );

  // Hydrate account data after successful login / signup
  const handleAuthSuccess = async (
    user: AuthUser,
    token: string,
    importGuestEdits: boolean,
  ) => {
    setAuthModalMode(null);
    setAuthUser(user);
    setAuthToken(token);

    try {
      const [
        seeded,
        savedNotes,
        savedFolders,
        savedPalettes,
        queue,
        syncedAt,
        settings,
      ] = await Promise.all([
        echoDB.getSeededFlag(user.id),
        echoDB.getAllNotes(user.id),
        echoDB.getFolders(user.id),
        echoDB.getCustomPalettes(user.id),
        echoDB.getSyncQueue(user.id),
        echoDB.getLastSyncedAt(user.id),
        echoDB.getSettings(user.id),
      ]);

      if (settings) {
        setTheme(settings.theme);
        setViewMode(settings.viewMode);
        setSimulatedOffline(settings.simulatedOffline);
        if (settings.dailyWordGoal) setDailyWordGoal(settings.dailyWordGoal);
        if (typeof settings.scratchpad === "string")
          setScratchpad(settings.scratchpad);
        if (settings.streakDays) setStreakDays(settings.streakDays);
        if (settings.lastWriteDate === todayKey()) {
          setTodayWords(settings.todayWords ?? 0);
          setLastWriteDate(settings.lastWriteDate);
        } else {
          setTodayWords(0);
          setLastWriteDate(todayKey());
        }
      }

      const nowMs = Date.now();
      const mergedNotesMap = new Map<string, Note>();
      for (const n of savedNotes) {
        // Auto-prune Trash notes older than 30 days
        if (n.deletedAt && nowMs - n.deletedAt > THIRTY_DAYS_MS) {
          await echoDB.deleteNote(user.id, n.id);
          continue;
        }
        mergedNotesMap.set(n.id, n);
      }

      const mergedFoldersMap = new Map<string, NoteFolder>();
      const baseFolders =
        savedFolders.length > 0 ? savedFolders : DEFAULT_FOLDERS;
      for (const f of baseFolders)
        mergedFoldersMap.set(f.name.toLowerCase(), f);

      if (importGuestEdits && hasGuestEdits) {
        for (const gn of notes) {
          const existing = mergedNotesMap.get(gn.id);
          if (!existing || gn.updatedAt >= existing.updatedAt) {
            mergedNotesMap.set(gn.id, { ...gn, dirty: true });
            await echoDB.enqueueSync(user.id, {
              id: gn.id,
              action: "upsert",
              updatedAt: gn.updatedAt,
            });
          }
        }
        for (const gf of folders) {
          mergedFoldersMap.set(gf.name.toLowerCase(), gf);
        }
        for (const gp of customPalettes) {
          await echoDB.saveCustomPalette(user.id, gp);
        }
      } else if (!seeded && savedNotes.length === 0) {
        for (const sn of STARTER_NOTES) {
          mergedNotesMap.set(sn.id, sn);
        }
      }

      const nextNotes = Array.from(mergedNotesMap.values()).sort(
        (a, b) => b.updatedAt - a.updatedAt,
      );
      const nextFolders = Array.from(mergedFoldersMap.values()).sort(
        (a, b) => a.createdAt - b.createdAt,
      );
      await Promise.all([
        echoDB.saveNotesBulk(user.id, nextNotes),
        echoDB.saveFoldersBulk(user.id, nextFolders),
      ]);
      if (!seeded) await echoDB.setSeededFlag(user.id);

      const refreshedPalettes = await echoDB.getCustomPalettes(user.id);
      const refreshedQueue = await echoDB.getSyncQueue(user.id);

      setNotes(nextNotes);
      setFolders(nextFolders);
      setCustomPalettes(refreshedPalettes);
      setPendingCount(refreshedQueue.length);
      setLastSyncedAt(syncedAt ?? null);
      setHasGuestEdits(false);
      setOverviewNoteId(null);
      setEditingNoteId(null);

      notify(`Signed in as ${user.name}. Your notes are now saved & synced.`);
      await syncWithServer(true, user.id, token);
    } catch {
      notify(`Signed in as ${user.name}.`);
    }
  };

  const handleSignOut = async () => {
    const tokenToRevoke = authToken;
    setAuthUser(null);
    setAuthToken(null);
    setDecryptedMap({});
    setPassphraseCache({});
    setPendingCount(0);
    setLastSyncedAt(null);
    setOverviewNoteId(null);
    setEditingNoteId(null);
    setHasGuestEdits(false);
    setCustomPalettes([]);
    setFolders([...DEFAULT_FOLDERS]);
    setNotes([...STARTER_NOTES].sort((a, b) => b.updatedAt - a.updatedAt));

    if (tokenToRevoke) {
      try {
        await fetch("/api/auth/logout", {
          method: "POST",
          headers: { Authorization: `Bearer ${tokenToRevoke}` },
        });
      } catch {
        // ignore network errors during logout
      }
    }
    notify("Signed out. Guest mode is active — edits will not be saved.");
  };

  // Persist user preferences only when signed in
  useEffect(() => {
    if (!authUser) return;
    void echoDB.saveSettings(authUser.id, {
      theme,
      viewMode,
      defaultFont: "sans",
      defaultColor: "amber",
      simulatedOffline,
      autoSync: true,
      dailyWordGoal,
      scratchpad,
      streakDays,
      lastWriteDate,
      todayWords,
    });
  }, [
    authUser,
    theme,
    viewMode,
    simulatedOffline,
    dailyWordGoal,
    scratchpad,
    streakDays,
    lastWriteDate,
    todayWords,
  ]);

  // Listen for real browser online/offline transitions
  useEffect(() => {
    const handleOnline = () => {
      setBrowserOnline(true);
      if (authUser && authToken) {
        notify("Reconnected — syncing queued notes…");
        void syncWithServer(false);
      }
    };
    const handleOffline = () => {
      setBrowserOnline(false);
      if (authUser) {
        notify("You are offline. Notes continue saving locally.");
      }
    };
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, [authUser, authToken, syncWithServer, notify]);

  // Flush sync automatically when turning off simulated offline mode
  const prevOnlineRef = useRef(isOnline);
  useEffect(() => {
    if (!prevOnlineRef.current && isOnline && authUser && authToken) {
      void syncWithServer(false);
    }
    prevOnlineRef.current = isOnline;
  }, [isOnline, authUser, authToken, syncWithServer]);

  // Focus timer interval
  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setTimerSeconds((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          setSessionsCompleted((c) => c + 1);
          soundscapeEngine.playChime();
          notify(`${timerLabel} session complete.`);
          return timerTotal;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [timerRunning, timerLabel, timerTotal, notify]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (
        (e.ctrlKey || e.metaKey) &&
        e.shiftKey &&
        e.key.toLowerCase() === "p"
      ) {
        e.preventDefault();
        setShowCommandPalette((v) => !v);
      } else if (
        (e.ctrlKey || e.metaKey) &&
        e.shiftKey &&
        e.key.toLowerCase() === "n"
      ) {
        e.preventDefault();
        setShowScratchpad((v) => !v);
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setEditingNoteId(null);
        setOverviewNoteId(null);
        window.setTimeout(() => searchInputRef.current?.focus(), 40);
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "n") {
        e.preventDefault();
        void handleCreateNote(
          navFilter.startsWith("cat:") ? navFilter.slice(4) : "Ideas",
          "",
          "",
          navFilter === "drafts",
        );
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  // Persist a note mutation only when signed in; otherwise keep in memory only (guest mode)
  const commitNote = useCallback(
    async (noteToSave: Note, autoFlush = true) => {
      setNotes((prev) => {
        const exists = prev.some((n) => n.id === noteToSave.id);
        const next = exists
          ? prev.map((n) => (n.id === noteToSave.id ? noteToSave : n))
          : [noteToSave, ...prev];
        return next.sort((a, b) => b.updatedAt - a.updatedAt);
      });

      if (!authUser) {
        setHasGuestEdits(true);
        return;
      }

      await echoDB.saveNote(authUser.id, noteToSave);
      await echoDB.enqueueSync(authUser.id, {
        id: noteToSave.id,
        action: "upsert",
        updatedAt: noteToSave.updatedAt,
      });
      const q = await echoDB.getSyncQueue(authUser.id);
      setPendingCount(q.length);
      if (autoFlush && isOnline) {
        void syncWithServer(true);
      }
    },
    [authUser, isOnline, syncWithServer],
  );

  const handleCreateNote = async (
    category = "Ideas",
    title = "",
    content = "",
    asDraft = false,
  ) => {
    const matchedFolder = folders.find((f) => f.name === category);
    const paletteByCategory: Record<string, NoteColorKey> = {
      Ideas: "amber",
      Journal: "sage",
      Work: "cobalt",
      Writing: "rose",
      Research: "violet",
      Meetings: "teal",
      Daily: "sand",
      Private: "graphite",
    };
    const now = Date.now();
    const fresh: Note = {
      id: `note-${now}-${Math.random().toString(36).slice(2, 7)}`,
      title: title || (asDraft ? "Untitled Draft" : "Untitled Note"),
      content,
      category,
      tags: [],
      color:
        colorFilter ??
        matchedFolder?.color ??
        (category === "Ideas"
          ? localProfile.defaultNoteColor
          : paletteByCategory[category]) ??
        localProfile.defaultNoteColor,
      font: "sans",
      fontSize: 16,
      lineHeight: 1.72,
      pinned: false,
      archived: false,
      isDraft: asDraft,
      isEncrypted: false,
      attachments: [],
      createdAt: now,
      updatedAt: now,
      dirty: true,
    };
    await commitNote(fresh, true);
    setOverviewNoteId(null);
    setEditingNoteId(fresh.id);
    setMobileMenuOpen(false);
  };

  const handleSaveEditorDraft = useCallback(
    async (updated: Note, plainContent: string) => {
      // Track daily word count delta for streak progress
      const prevNote = notes.find((n) => n.id === updated.id);
      const prevWords =
        prevNote && !prevNote.isEncrypted && prevNote.content.trim()
          ? prevNote.content.trim().split(/\s+/).length
          : 0;
      const nextWords = plainContent.trim()
        ? plainContent.trim().split(/\s+/).length
        : 0;
      if (nextWords > prevWords) {
        const delta = nextWords - prevWords;
        const today = todayKey();
        setTodayWords((w) => (lastWriteDate === today ? w + delta : delta));
        if (lastWriteDate !== today) {
          setLastWriteDate(today);
          setStreakDays((s) => s + 1);
        }
      }

      if (updated.isEncrypted) {
        const cachedPass = passphraseCache[updated.id];
        if (cachedPass) {
          const encryptedData = await encryptText(plainContent, cachedPass);
          setDecryptedMap((prev) => ({ ...prev, [updated.id]: plainContent }));
          await commitNote({ ...updated, content: "", encryptedData }, true);
          return;
        }
      }
      await commitNote({ ...updated, content: plainContent }, true);
    },
    [commitNote, passphraseCache, notes, lastWriteDate],
  );

  // Soft-delete into Trash (30-day restore), or permanently erase if already in Trash
  const handleDeleteNote = async (note: Note) => {
    if (!note.deletedAt) {
      const trashed: Note = {
        ...note,
        deletedAt: Date.now(),
        pinned: false,
        updatedAt: Date.now(),
        dirty: true,
      };
      await commitNote(trashed, true);
      setOverviewNoteId(null);
      if (editingNoteId === note.id) setEditingNoteId(null);
      notify(`Moved "${note.title}" to Trash (restorable for 30 days).`);
      return;
    }

    setNotes((prev) => prev.filter((n) => n.id !== note.id));
    setOverviewNoteId(null);
    if (editingNoteId === note.id) setEditingNoteId(null);
    notify(`Permanently deleted "${note.title}".`);

    if (!authUser) {
      setHasGuestEdits(true);
      return;
    }

    await echoDB.deleteNote(authUser.id, note.id);
    await echoDB.enqueueSync(authUser.id, {
      id: note.id,
      action: "delete",
      updatedAt: Date.now(),
    });
    const q = await echoDB.getSyncQueue(authUser.id);
    setPendingCount(q.length);
    if (isOnline) void syncWithServer(true);
  };

  const handleRestoreNote = async (note: Note) => {
    const restored: Note = {
      ...note,
      deletedAt: undefined,
      updatedAt: Date.now(),
      dirty: true,
    };
    await commitNote(restored, true);
    setOverviewNoteId(null);
    notify(`Restored "${note.title}".`);
  };

  const handleEmptyTrash = async () => {
    const trashed = notes.filter((n) => Boolean(n.deletedAt));
    if (trashed.length === 0) return;
    setNotes((prev) => prev.filter((n) => !n.deletedAt));
    setConfirmEmptyTrash(false);
    setOverviewNoteId(null);
    notify(
      `Permanently emptied ${trashed.length} ${trashed.length === 1 ? "note" : "notes"}.`,
    );
    if (!authUser) {
      setHasGuestEdits(true);
      return;
    }
    for (const n of trashed) {
      await echoDB.deleteNote(authUser.id, n.id);
      await echoDB.enqueueSync(authUser.id, {
        id: n.id,
        action: "delete",
        updatedAt: Date.now(),
      });
    }
    const q = await echoDB.getSyncQueue(authUser.id);
    setPendingCount(q.length);
    if (isOnline) void syncWithServer(true);
  };

  const handleToggleArchive = async (note: Note) => {
    const nextArchived = !note.archived;
    await commitNote(
      {
        ...note,
        archived: nextArchived,
        pinned: nextArchived ? false : note.pinned,
        updatedAt: Date.now(),
        dirty: true,
      },
      true,
    );
    setOverviewNoteId(null);
    notify(
      nextArchived
        ? `Archived "${note.title}".`
        : `Restored "${note.title}" from Archive.`,
    );
  };

  const handleReorderNotes = async (sourceId: string, targetId: string) => {
    const ordered = [...notes].sort((a, b) => {
      if (
        a.sortOrder !== undefined &&
        b.sortOrder !== undefined &&
        a.sortOrder !== b.sortOrder
      ) {
        return a.sortOrder - b.sortOrder;
      }
      return b.updatedAt - a.updatedAt;
    });
    const fromIdx = ordered.findIndex((n) => n.id === sourceId);
    const toIdx = ordered.findIndex((n) => n.id === targetId);
    if (fromIdx < 0 || toIdx < 0 || fromIdx === toIdx) return;
    const [moved] = ordered.splice(fromIdx, 1);
    ordered.splice(toIdx, 0, moved);
    const reindexed = ordered.map((n, idx) => ({ ...n, sortOrder: idx }));
    setNotes(reindexed);
    if (authUser) {
      await echoDB.saveNotesBulk(authUser.id, reindexed);
    } else {
      setHasGuestEdits(true);
    }
  };

  const handleNavigateWikiLink = (targetTitle: string) => {
    const found = notes.find(
      (n) =>
        !n.deletedAt &&
        n.title.trim().toLowerCase() === targetTitle.trim().toLowerCase(),
    );
    if (found) {
      if (editingNoteId) {
        setEditingNoteId(found.id);
      } else {
        setOverviewNoteId(found.id);
      }
      return;
    }
    void handleCreateNote("Ideas", targetTitle.trim(), "");
    notify(`Created linked note "${targetTitle.trim()}".`);
  };

  const handleCreateFromTemplate = async (
    tpl: NoteTemplate,
    asDraft: boolean,
  ) => {
    const matchedFolder = folders.find((f) => f.name === tpl.category);
    const now = Date.now();
    const fresh: Note = {
      id: `note-${now}-${Math.random().toString(36).slice(2, 7)}`,
      title: tpl.buildTitle(),
      content: tpl.buildContent(),
      category: tpl.category,
      tags: tpl.tags,
      color: matchedFolder?.color ?? tpl.color,
      font: tpl.font,
      fontSize: 16,
      lineHeight: 1.72,
      pinned: false,
      archived: false,
      isDraft: asDraft,
      wordGoal: tpl.wordGoal,
      isEncrypted: false,
      attachments: [],
      createdAt: now,
      updatedAt: now,
      dirty: true,
    };
    await commitNote(fresh, true);
    setOverviewNoteId(null);
    setEditingNoteId(fresh.id);
    notify(`Created "${tpl.name}"${asDraft ? " as draft" : ""}.`);
  };

  const handleImportMarkdownFiles = async (
    items: Array<{ title: string; content: string; tags: string[] }>,
    folderName: string,
    asDrafts: boolean,
  ) => {
    const matchedFolder = folders.find((f) => f.name === folderName);
    const now = Date.now();
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      const fresh: Note = {
        id: `note-${now}-${i}-${Math.random().toString(36).slice(2, 6)}`,
        title: it.title || "Imported Note",
        content: it.content,
        category: folderName,
        tags: it.tags,
        color: matchedFolder?.color ?? "amber",
        font: "sans",
        fontSize: 16,
        lineHeight: 1.72,
        pinned: false,
        archived: false,
        isDraft: asDrafts,
        isEncrypted: false,
        attachments: [],
        createdAt: now - i,
        updatedAt: now - i,
        dirty: true,
      };
      await commitNote(fresh, false);
    }
    if (authUser && isOnline) void syncWithServer(true);
    notify(
      `Imported ${items.length} ${items.length === 1 ? "note" : "notes"} into "${folderName}".`,
    );
  };

  const toggleSelectNote = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const clearSelection = () => {
    setSelectedIds(new Set());
    setSelectionMode(false);
  };

  const selectedNotes = useMemo(
    () => notes.filter((n) => selectedIds.has(n.id)),
    [notes, selectedIds],
  );

  const handleBulkMoveFolder = async (folderName: string) => {
    const folder = folders.find((f) => f.name === folderName);
    if (!folder || selectedNotes.length === 0) return;
    const now = Date.now();
    for (const n of selectedNotes) {
      await commitNote(
        {
          ...n,
          category: folder.name,
          color: folder.color,
          updatedAt: now,
          dirty: true,
        },
        false,
      );
    }
    if (authUser && isOnline) void syncWithServer(true);
    notify(`Moved ${selectedNotes.length} notes to "${folder.name}".`);
    clearSelection();
  };

  const handleBulkColor = async (colorKey: NoteColorKey) => {
    if (selectedNotes.length === 0) return;
    const now = Date.now();
    for (const n of selectedNotes) {
      await commitNote(
        { ...n, color: colorKey, updatedAt: now, dirty: true },
        false,
      );
    }
    if (authUser && isOnline) void syncWithServer(true);
    notify(`Updated color for ${selectedNotes.length} notes.`);
    clearSelection();
  };

  const handleBulkDraft = async (toDraft: boolean) => {
    if (selectedNotes.length === 0) return;
    const now = Date.now();
    for (const n of selectedNotes) {
      await commitNote(
        { ...n, isDraft: toDraft, updatedAt: now, dirty: true },
        false,
      );
    }
    if (authUser && isOnline) void syncWithServer(true);
    notify(
      toDraft
        ? `Moved ${selectedNotes.length} notes to Drafts.`
        : `Published ${selectedNotes.length} notes.`,
    );
    clearSelection();
  };

  const handleBulkArchive = async () => {
    if (selectedNotes.length === 0) return;
    const now = Date.now();
    for (const n of selectedNotes) {
      await commitNote(
        { ...n, archived: true, pinned: false, updatedAt: now, dirty: true },
        false,
      );
    }
    if (authUser && isOnline) void syncWithServer(true);
    notify(`Archived ${selectedNotes.length} notes.`);
    clearSelection();
  };

  const handleBulkDelete = async () => {
    if (selectedNotes.length === 0) return;
    for (const n of selectedNotes) {
      await handleDeleteNote(n);
    }
    clearSelection();
  };

  const handleDuplicateNote = async (note: Note) => {
    const now = Date.now();
    const copy: Note = {
      ...note,
      id: `note-${now}-${Math.random().toString(36).slice(2, 6)}`,
      title: `${note.title} (Copy)`,
      pinned: false,
      deletedAt: undefined,
      createdAt: now,
      updatedAt: now,
      dirty: true,
    };
    await commitNote(copy, true);
    setOverviewNoteId(copy.id);
    notify("Duplicated note.");
  };

  const handleTogglePin = async (note: Note) => {
    const updated = {
      ...note,
      pinned: !note.pinned,
      updatedAt: Date.now(),
      dirty: true,
    };
    await commitNote(updated, true);
    notify(updated.pinned ? "Pinned to top." : "Unpinned note.");
  };

  const handleToggleDraft = async (note: Note) => {
    const nextIsDraft = !note.isDraft;
    const updated: Note = {
      ...note,
      isDraft: nextIsDraft,
      updatedAt: Date.now(),
      dirty: true,
    };
    await commitNote(updated, true);
    setOverviewNoteId(null);
    notify(
      nextIsDraft ? "Moved to Drafts." : `Published to "${note.category}".`,
    );
  };

  const handleMoveFolder = async (note: Note, folder: NoteFolder) => {
    const updated: Note = {
      ...note,
      category: folder.name,
      color: folder.color,
      updatedAt: Date.now(),
      dirty: true,
    };
    await commitNote(updated, true);
    notify(`Moved to "${folder.name}".`);
  };

  const handleSaveFolder = async (data: {
    id?: string;
    name: string;
    color: NoteColorKey;
    customHex?: string;
    previousName?: string;
  }) => {
    const isEditing = Boolean(data.id);
    const folder: NoteFolder = isEditing
      ? {
          id: data.id!,
          name: data.name,
          color: data.color,
          customHex: data.customHex,
          createdAt:
            folders.find((f) => f.id === data.id)?.createdAt ?? Date.now(),
        }
      : {
          id: `folder-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          name: data.name,
          color: data.color,
          customHex: data.customHex,
          createdAt: Date.now(),
        };

    setFolders((prev) =>
      isEditing
        ? prev.map((f) => (f.id === folder.id ? folder : f))
        : [...prev, folder],
    );

    if (authUser) {
      await echoDB.saveFolder(authUser.id, folder);
    } else {
      setHasGuestEdits(true);
    }

    // If renamed, move existing notes from previousName -> new name
    if (isEditing && data.previousName && data.previousName !== data.name) {
      const affected = notes.filter((n) => n.category === data.previousName);
      const now = Date.now();
      for (const n of affected) {
        await commitNote(
          { ...n, category: data.name, updatedAt: now, dirty: true },
          false,
        );
      }
      if (authUser && isOnline && affected.length > 0) {
        void syncWithServer(true);
      }
      if (navFilter === `cat:${data.previousName}`) {
        setNavFilter(`cat:${data.name}`);
      }
    }

    notify(
      isEditing
        ? `Updated folder "${folder.name}".`
        : `Created folder "${folder.name}".`,
    );
  };

  const handleDeleteFolder = async (folder: NoteFolder) => {
    setFolders((prev) => prev.filter((f) => f.id !== folder.id));
    if (authUser) {
      await echoDB.deleteFolder(authUser.id, folder.id);
    } else {
      setHasGuestEdits(true);
    }

    const fallbackName =
      folders.find((f) => f.id !== folder.id && f.name === "Ideas")?.name ??
      folders.find((f) => f.id !== folder.id)?.name ??
      "General";

    const affected = notes.filter((n) => n.category === folder.name);
    if (affected.length > 0) {
      const now = Date.now();
      for (const n of affected) {
        await commitNote(
          { ...n, category: fallbackName, updatedAt: now, dirty: true },
          false,
        );
      }
      if (authUser && isOnline) {
        void syncWithServer(true);
      }
    }

    if (navFilter === `cat:${folder.name}`) {
      setNavFilter("all");
    }

    notify(
      affected.length > 0
        ? `Removed folder "${folder.name}". Kept ${affected.length} ${affected.length === 1 ? "note" : "notes"} in "${fallbackName}".`
        : `Removed folder "${folder.name}".`,
    );
  };

  // Encryption handlers
  const handleUnlockNote = async (note: Note, passphrase: string) => {
    if (!note.encryptedData) throw new Error("Missing encrypted payload.");
    const plaintext = await decryptText(note.encryptedData, passphrase);
    setDecryptedMap((prev) => ({ ...prev, [note.id]: plaintext }));
    setPassphraseCache((prev) => ({ ...prev, [note.id]: passphrase }));
    notify("Note decrypted in memory.");
  };

  const handleEncryptNote = async (note: Note, passphrase: string) => {
    const sourceText = note.isEncrypted
      ? (decryptedMap[note.id] ?? "")
      : note.content;
    const encryptedData = await encryptText(sourceText, passphrase);
    const locked: Note = {
      ...note,
      content: "",
      isEncrypted: true,
      encryptedData,
      updatedAt: Date.now(),
      dirty: true,
    };
    await commitNote(locked, true);
    setDecryptedMap((prev) => {
      const next = { ...prev };
      delete next[note.id];
      return next;
    });
    setPassphraseCache((prev) => {
      const next = { ...prev };
      delete next[note.id];
      return next;
    });
    if (editingNoteId === note.id) {
      setEditingNoteId(null);
      setOverviewNoteId(note.id);
    }
    notify("Note encrypted with AES-GCM-256 and locked.");
  };

  const handleLockNote = (note: Note) => {
    setDecryptedMap((prev) => {
      const next = { ...prev };
      delete next[note.id];
      return next;
    });
    setPassphraseCache((prev) => {
      const next = { ...prev };
      delete next[note.id];
      return next;
    });
    if (editingNoteId === note.id) {
      setEditingNoteId(null);
      setOverviewNoteId(note.id);
    }
    notify("Note locked.");
  };

  const handleRemoveEncryption = async (note: Note, passphrase: string) => {
    if (!note.encryptedData) return;
    const plaintext = await decryptText(note.encryptedData, passphrase);
    const plain: Note = {
      ...note,
      content: plaintext,
      isEncrypted: false,
      encryptedData: undefined,
      updatedAt: Date.now(),
      dirty: true,
    };
    await commitNote(plain, true);
    setDecryptedMap((prev) => {
      const next = { ...prev };
      delete next[note.id];
      return next;
    });
    notify("Encryption removed permanently.");
  };

  // Soundscape controls
  const handleChangeVolume = (id: SoundscapeId, vol: number) => {
    setVolumes((prev) => ({ ...prev, [id]: vol }));
    soundscapeEngine.setVolume(id, vol);
  };

  const handleApplySoundPreset = (
    preset: Partial<Record<SoundscapeId, number>>,
  ) => {
    const next: Record<SoundscapeId, number> = {
      rain: preset.rain ?? 0,
      forest: preset.forest ?? 0,
      fireplace: preset.fireplace ?? 0,
      cafe: preset.cafe ?? 0,
      brown: preset.brown ?? 0,
      drone: preset.drone ?? 0,
    };
    setVolumes(next);
    (Object.keys(next) as SoundscapeId[]).forEach((k) =>
      soundscapeEngine.setVolume(k, next[k]),
    );
  };

  const handleStopAllAudio = () => {
    soundscapeEngine.stopAll();
    setVolumes({
      rain: 0,
      forest: 0,
      fireplace: 0,
      cafe: 0,
      brown: 0,
      drone: 0,
    });
  };

  // Vault import & custom palettes
  const handleImportVault = async (
    incomingNotes: Note[],
    incomingPalettes: CustomColorScheme[],
  ) => {
    const existingIds = new Set(notes.map((n) => n.id));
    const merged = [...notes];
    for (const n of incomingNotes) {
      if (!n.id || !n.title) continue;
      if (existingIds.has(n.id)) {
        const idx = merged.findIndex((m) => m.id === n.id);
        if (idx >= 0 && n.updatedAt > merged[idx].updatedAt) {
          merged[idx] = { ...n, dirty: true };
        }
      } else {
        merged.push({ ...n, dirty: true });
      }
      if (authUser) {
        await echoDB.enqueueSync(authUser.id, {
          id: n.id,
          action: "upsert",
          updatedAt: n.updatedAt || Date.now(),
        });
      }
    }

    const sortedMerged = merged.sort((a, b) => b.updatedAt - a.updatedAt);
    setNotes(sortedMerged);

    if (!authUser) {
      setCustomPalettes((prev) => {
        const map = new Map(prev.map((p) => [p.id, p]));
        incomingPalettes.forEach((p) => map.set(p.id, p));
        return Array.from(map.values());
      });
      setHasGuestEdits(true);
      return;
    }

    for (const p of incomingPalettes) {
      await echoDB.saveCustomPalette(authUser.id, p);
    }
    await echoDB.saveNotesBulk(authUser.id, sortedMerged);
    const updatedPalettes = await echoDB.getCustomPalettes(authUser.id);
    setCustomPalettes(updatedPalettes);
    const q = await echoDB.getSyncQueue(authUser.id);
    setPendingCount(q.length);
    if (isOnline) void syncWithServer(true);
  };

  // Derived folder counts, active/draft/archived/trash splits, and filtered notes
  const liveNotes = useMemo(() => notes.filter((n) => !n.deletedAt), [notes]);
  const activeNotes = useMemo(
    () => liveNotes.filter((n) => !n.isDraft && !n.archived),
    [liveNotes],
  );
  const draftCount = useMemo(
    () => liveNotes.filter((n) => Boolean(n.isDraft) && !n.archived).length,
    [liveNotes],
  );
  const reminderCount = useMemo(
    () => liveNotes.filter((n) => Boolean(n.dueAt) && !n.archived).length,
    [liveNotes],
  );
  const archivedCount = useMemo(
    () => liveNotes.filter((n) => Boolean(n.archived)).length,
    [liveNotes],
  );
  const trashCount = useMemo(
    () => notes.filter((n) => Boolean(n.deletedAt)).length,
    [notes],
  );

  const folderCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const n of activeNotes) {
      const c = n.category || "General";
      map.set(c, (map.get(c) ?? 0) + 1);
    }
    return map;
  }, [activeNotes]);

  const orphanCategories = useMemo(() => {
    const known = new Set(folders.map((f) => f.name.toLowerCase()));
    const result: Array<[string, number]> = [];
    for (const [cat, count] of folderCounts.entries()) {
      if (!known.has(cat.toLowerCase())) {
        result.push([cat, count]);
      }
    }
    return result.sort((a, b) => a[0].localeCompare(b[0]));
  }, [folders, folderCounts]);

  const filteredNotes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = notes.filter((n) => {
      if (navFilter === "trash") {
        if (!n.deletedAt) return false;
      } else {
        if (n.deletedAt) return false;
        if (navFilter === "archived") {
          if (!n.archived) return false;
        } else {
          if (n.archived) return false;
          if (navFilter === "drafts") {
            if (!n.isDraft) return false;
          } else if (navFilter === "reminders") {
            if (!n.dueAt) return false;
          } else {
            if (n.isDraft) return false;
            if (navFilter === "pinned" && !n.pinned) return false;
            if (navFilter === "encrypted" && !n.isEncrypted) return false;
            if (navFilter === "media" && n.attachments.length === 0)
              return false;
            if (
              navFilter.startsWith("cat:") &&
              n.category !== navFilter.slice(4)
            )
              return false;
          }
        }
      }
      if (colorFilter && n.color !== colorFilter) return false;
      if (q) {
        const hay = [
          n.title,
          n.category,
          n.tags.join(" "),
          n.isEncrypted ? (decryptedMap[n.id] ?? "") : n.content,
        ]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    if (navFilter === "reminders") {
      return [...list].sort((a, b) => (a.dueAt ?? 0) - (b.dueAt ?? 0));
    }
    return [...list].sort((a, b) => {
      if (
        a.sortOrder !== undefined &&
        b.sortOrder !== undefined &&
        a.sortOrder !== b.sortOrder
      ) {
        return a.sortOrder - b.sortOrder;
      }
      return b.updatedAt - a.updatedAt;
    });
  }, [notes, navFilter, colorFilter, searchQuery, decryptedMap]);

  const overviewNote = useMemo(
    () => notes.find((n) => n.id === overviewNoteId) ?? null,
    [notes, overviewNoteId],
  );
  const editingNote = useMemo(
    () => notes.find((n) => n.id === editingNoteId) ?? null,
    [notes, editingNoteId],
  );

  const activeFolder = useMemo(() => {
    if (!navFilter.startsWith("cat:")) return null;
    const catName = navFilter.slice(4);
    return folders.find((f) => f.name === catName) ?? null;
  }, [navFilter, folders]);

  const activeHeading = useMemo(() => {
    if (navFilter === "all") return "All Notes";
    if (navFilter === "drafts") return "Drafts";
    if (navFilter === "pinned") return "Pinned";
    if (navFilter === "reminders") return "Reminders";
    if (navFilter === "encrypted") return "Encrypted Vault";
    if (navFilter === "media") return "Media & Clips";
    if (navFilter === "archived") return "Archive";
    if (navFilter === "trash") return "Trash";
    return navFilter.slice(4);
  }, [navFilter]);

  const isDark = theme === "dark";
  const activeDisplayName = authUser?.name || localProfile.displayName.trim();

  // Keep CSS accent & surface tint custom properties synced with localProfile
  useEffect(() => {
    applyProfileThemeVars(localProfile);
  }, [localProfile]);

  const handleCompleteWelcome = useCallback(
    (next: LocalProfile) => {
      const saved: LocalProfile = { ...next, onboarded: true };
      setLocalProfile(saved);
      setTheme(saved.theme);
      saveLocalProfile(saved);
      applyProfileThemeVars(saved);
      setShowWelcome(false);
      setWelcomeEditing(false);
      if (saved.displayName) {
        notify(
          welcomeEditing
            ? "Appearance updated."
            : `Welcome to EchoFlow, ${saved.displayName}!`,
        );
      } else if (welcomeEditing) {
        notify("Appearance updated.");
      }
    },
    [notify, welcomeEditing],
  );

  const handleWelcomeOpenAuth = useCallback((next: LocalProfile) => {
    const saved: LocalProfile = { ...next, onboarded: true };
    setLocalProfile(saved);
    setTheme(saved.theme);
    saveLocalProfile(saved);
    applyProfileThemeVars(saved);
    setShowWelcome(false);
    setWelcomeEditing(false);
    setAuthModalMode("signup");
  }, []);

  const handleUpdateProfile = useCallback((next: LocalProfile) => {
    setLocalProfile(next);
    setTheme(next.theme);
    saveLocalProfile(next);
    applyProfileThemeVars(next);
  }, []);

  return (
    <div className="h-screen w-screen overflow-hidden flex bg-[var(--echo-bg-light)] dark:bg-[var(--echo-bg-dark)] text-[#14161A] dark:text-[#F1F3F5]">
      {/* Animated Boot Loader */}
      <AnimatePresence>
        {booting && <BootLoader onSkip={() => setBooting(false)} />}
      </AnimatePresence>

      {/* First-Launch Welcome & Color Customizer */}
      <AnimatePresence>
        {!booting && showWelcome && (
          <WelcomeScreen
            initialProfile={{ ...localProfile, theme }}
            isEditing={welcomeEditing}
            isAuthenticated={isAuthenticated}
            authUserName={authUser?.name}
            onComplete={handleCompleteWelcome}
            onOpenAuth={handleWelcomeOpenAuth}
            onCancel={
              welcomeEditing
                ? () => {
                    setShowWelcome(false);
                    setWelcomeEditing(false);
                  }
                : undefined
            }
          />
        )}
      </AnimatePresence>

      {/* Full Settings Modal (works offline without login) */}
      <AnimatePresence>
        {settingsTab && (
          <SettingsModal
            initialTab={settingsTab}
            profile={localProfile}
            theme={theme}
            viewMode={viewMode}
            dailyWordGoal={dailyWordGoal}
            authUser={authUser}
            appVersion={APP_VERSION}
            onUpdateProfile={handleUpdateProfile}
            onChangeViewMode={setViewMode}
            onChangeDailyWordGoal={setDailyWordGoal}
            onOpenAuth={(mode) => setAuthModalMode(mode)}
            onSignOut={() => void handleSignOut()}
            onReopenWelcome={() => {
              setWelcomeEditing(true);
              setShowWelcome(true);
            }}
            onClose={() => setSettingsTab(null)}
          />
        )}
      </AnimatePresence>

      {/* Mobile Sidebar Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/50 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Left Windows-Style Navigation Rail */}
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-30 w-64 shrink-0 flex flex-col border-r border-black/8 dark:border-white/8 bg-[var(--echo-sidebar-light)] dark:bg-[var(--echo-sidebar-dark)] transition-transform duration-200 ease-out no-print ${
          mobileMenuOpen
            ? "translate-x-0"
            : "-translate-x-full lg:translate-x-0"
        }`}
      >
        {/* Brand lockup */}
        <div className="flex items-center justify-between px-5 h-16 border-b border-black/8 dark:border-white/8 shrink-0">
          <button
            type="button"
            onClick={() => {
              setEditingNoteId(null);
              setNavFilter("all");
              setColorFilter(null);
              setSearchQuery("");
            }}
            className="flex items-center gap-2.5 text-left cursor-pointer"
          >
            {/* Geometric stacked-cards icon */}
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
            >
              <rect
                x="2"
                y="7"
                width="14"
                height="14"
                rx="3"
                fill="#4F86E8"
                opacity="0.7"
                transform="rotate(-10 9 14)"
              />
              <rect
                x="6"
                y="5"
                width="14"
                height="14"
                rx="3"
                fill="#5EA37A"
                opacity="0.85"
                transform="rotate(6 13 12)"
              />
              <rect
                x="5"
                y="4"
                width="14"
                height="14"
                rx="3"
                fill="var(--echo-accent)"
              />
            </svg>
            <div className="flex flex-col leading-none">
              <span
                className="text-lg font-bold tracking-tight whitespace-nowrap"
                style={{ fontFamily: "var(--font-display)" }}
              >
                EchoFlow
              </span>
              <span className="mt-0.5 text-[10px] font-mono tracking-wider text-[#6B7280] dark:text-[#8E96A4]">
                v{APP_VERSION}
              </span>
            </div>
          </button>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close sidebar"
            className="lg:hidden p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable nav content */}
        <div className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
          {/* Primary views */}
          <nav className="space-y-0.5" aria-label="Library views">
            {[
              {
                id: "all" as NavFilter,
                label: "All Notes",
                icon: Layers,
                count: activeNotes.length,
              },
              {
                id: "drafts" as NavFilter,
                label: "Drafts",
                icon: FilePenLine,
                count: draftCount,
              },
              {
                id: "pinned" as NavFilter,
                label: "Pinned",
                icon: Pin,
                count: activeNotes.filter((n) => n.pinned).length,
              },
              {
                id: "reminders" as NavFilter,
                label: "Reminders",
                icon: CalendarClock,
                count: reminderCount,
              },
              {
                id: "encrypted" as NavFilter,
                label: "Encrypted Vault",
                icon: Lock,
                count: activeNotes.filter((n) => n.isEncrypted).length,
              },
              {
                id: "media" as NavFilter,
                label: "Media & Clips",
                icon: ImageIcon,
                count: activeNotes.filter((n) => n.attachments.length > 0)
                  .length,
              },
              {
                id: "archived" as NavFilter,
                label: "Archive",
                icon: Archive,
                count: archivedCount,
              },
              {
                id: "trash" as NavFilter,
                label: "Trash",
                icon: Trash2,
                count: trashCount,
              },
            ].map((item) => {
              const active = !editingNoteId && navFilter === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setEditingNoteId(null);
                    setNavFilter(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm transition-colors cursor-pointer ${
                    active
                      ? "bg-black/8 dark:bg-white/10 font-semibold text-[#14161A] dark:text-white"
                      : "text-[#525866] dark:text-[#9BA3B0] hover:bg-black/4 dark:hover:bg-white/5 hover:text-[#14161A] dark:hover:text-white"
                  }`}
                >
                  <span className="flex items-center gap-2.5 truncate">
                    <item.icon className="h-4 w-4 shrink-0 opacity-80" />
                    <span className="truncate">{item.label}</span>
                  </span>
                  <span className="text-xs opacity-65 tabular-nums">
                    {item.count}
                  </span>
                </button>
              );
            })}
          </nav>

          {/* Custom Colored Folders */}
          <div>
            <div className="flex items-center justify-between px-3 mb-2">
              <span className="text-xs font-medium text-[#6B7280] dark:text-[#7E8796]">
                Folders
              </span>
              <button
                type="button"
                onClick={() => {
                  setFolderModalState({ open: true, editing: null });
                  setMobileMenuOpen(false);
                }}
                title="Create new folder"
                aria-label="Create new folder"
                className="p-1 -mr-1 rounded-md text-[#6B7280] dark:text-[#7E8796] hover:bg-black/6 dark:hover:bg-white/10 hover:text-[#14161A] dark:hover:text-white transition-colors cursor-pointer"
              >
                <FolderPlus className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="space-y-0.5">
              {folders.map((folder) => {
                const key: NavFilter = `cat:${folder.name}`;
                const active = !editingNoteId && navFilter === key;
                const count = folderCounts.get(folder.name) ?? 0;
                const swatch =
                  folder.customHex ??
                  resolvePalette(folder.color, customPalettes).swatch;
                const isDropTarget = dropFolderId === folder.id;
                return (
                  <div
                    key={folder.id}
                    className="group relative flex items-center"
                    onDragOver={(e) => {
                      if (
                        e.dataTransfer.types.includes("text/echoflow-note-id")
                      ) {
                        e.preventDefault();
                        setDropFolderId(folder.id);
                      }
                    }}
                    onDragLeave={() => {
                      if (dropFolderId === folder.id) setDropFolderId(null);
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      setDropFolderId(null);
                      const noteId = e.dataTransfer.getData(
                        "text/echoflow-note-id",
                      );
                      const target = notes.find((n) => n.id === noteId);
                      if (target) void handleMoveFolder(target, folder);
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setEditingNoteId(null);
                        setNavFilter(key);
                        setMobileMenuOpen(false);
                      }}
                      className={`w-full flex items-center justify-between pl-3 pr-2 py-1.5 rounded-lg text-sm transition-colors cursor-pointer ${
                        isDropTarget
                          ? "ring-2 ring-[#E5A235] bg-[#E5A235]/15 font-medium text-[#14161A] dark:text-white"
                          : active
                            ? "bg-black/8 dark:bg-white/10 font-medium text-[#14161A] dark:text-white"
                            : "text-[#525866] dark:text-[#9BA3B0] hover:bg-black/4 dark:hover:bg-white/5"
                      }`}
                    >
                      <span className="flex items-center gap-2.5 truncate pr-5">
                        <span
                          className="h-2.5 w-2.5 rounded-sm shrink-0"
                          style={{ backgroundColor: swatch }}
                        />
                        <span className="truncate">{folder.name}</span>
                      </span>
                      <span className="text-xs opacity-60 tabular-nums group-hover:opacity-0 transition-opacity">
                        {count}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setFolderModalState({ open: true, editing: folder });
                        setMobileMenuOpen(false);
                      }}
                      title={`Edit "${folder.name}" folder`}
                      aria-label={`Edit ${folder.name} folder`}
                      className="absolute right-1.5 p-1 rounded-md opacity-0 group-hover:opacity-100 focus:opacity-100 text-[#6B7280] dark:text-[#9BA3B0] hover:bg-black/8 dark:hover:bg-white/12 hover:text-[#14161A] dark:hover:text-white transition-opacity cursor-pointer"
                    >
                      <Pencil className="h-3 w-3" />
                    </button>
                  </div>
                );
              })}

              {orphanCategories.map(([cat, count]) => {
                const key: NavFilter = `cat:${cat}`;
                const active = !editingNoteId && navFilter === key;
                const leadNote = activeNotes.find((n) => n.category === cat);
                const swatch = resolvePalette(
                  leadNote?.color ?? "amber",
                  customPalettes,
                ).swatch;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => {
                      setEditingNoteId(null);
                      setNavFilter(key);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center justify-between px-3 py-1.5 rounded-lg text-sm transition-colors cursor-pointer ${
                      active
                        ? "bg-black/8 dark:bg-white/10 font-medium text-[#14161A] dark:text-white"
                        : "text-[#525866] dark:text-[#9BA3B0] hover:bg-black/4 dark:hover:bg-white/5"
                    }`}
                  >
                    <span className="flex items-center gap-2.5 truncate">
                      <span
                        className="h-2.5 w-2.5 rounded-sm shrink-0"
                        style={{ backgroundColor: swatch }}
                      />
                      <span className="truncate">{cat}</span>
                    </span>
                    <span className="text-xs opacity-60 tabular-nums">
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Color Palette Filter */}
          <div className="px-3">
            <div className="flex items-center justify-between mb-2.5">
              <span className="text-xs font-medium text-[#6B7280] dark:text-[#7E8796]">
                Palette Filter
              </span>
              {colorFilter && (
                <button
                  type="button"
                  onClick={() => setColorFilter(null)}
                  className="text-[11px] text-[#E5A235] hover:underline cursor-pointer"
                >
                  Reset
                </button>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              {BUILT_IN_COLOR_KEYS.map((k) => {
                const p = BUILT_IN_PALETTES[k];
                const selected = colorFilter === k;
                return (
                  <button
                    key={k}
                    type="button"
                    title={`${p.label} · ${p.suggestedTag}`}
                    onClick={() => {
                      setEditingNoteId(null);
                      setColorFilter(selected ? null : k);
                    }}
                    className={`h-5 w-5 rounded-md cursor-pointer transition-transform ${
                      selected
                        ? "ring-2 ring-[#E5A235] ring-offset-2 ring-offset-[#EFECE5] dark:ring-offset-[#111419] scale-110"
                        : "hover:scale-110 opacity-85 hover:opacity-100"
                    }`}
                    style={{ backgroundColor: p.swatch }}
                  />
                );
              })}
              {customPalettes.map((cp) => {
                const key: NoteColorKey = `custom:${cp.id}`;
                const selected = colorFilter === key;
                return (
                  <button
                    key={cp.id}
                    type="button"
                    title={cp.name}
                    onClick={() => {
                      setEditingNoteId(null);
                      setColorFilter(selected ? null : key);
                    }}
                    className={`h-5 w-5 rounded-md cursor-pointer transition-transform ${
                      selected
                        ? "ring-2 ring-[#E5A235] ring-offset-2 scale-110"
                        : "hover:scale-110 opacity-85 hover:opacity-100"
                    }`}
                    style={{ backgroundColor: cp.accent }}
                  />
                );
              })}
            </div>
          </div>

          {/* Studio Tools */}
          <div className="pt-3 border-t border-black/8 dark:border-white/8 space-y-1">
            <button
              type="button"
              onClick={() => {
                setShowTemplates(true);
                setMobileMenuOpen(false);
              }}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-[#525866] dark:text-[#9BA3B0] hover:bg-black/4 dark:hover:bg-white/5 hover:text-[#14161A] dark:hover:text-white transition-colors cursor-pointer"
            >
              <Sparkles className="h-4 w-4 shrink-0 text-[#E5A235]" />
              <span className="truncate">Templates</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setShowScratchpad((v) => !v);
                setMobileMenuOpen(false);
              }}
              className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm text-[#525866] dark:text-[#9BA3B0] hover:bg-black/4 dark:hover:bg-white/5 hover:text-[#14161A] dark:hover:text-white transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-2.5 truncate">
                <StickyNote className="h-4 w-4 shrink-0 opacity-80" />
                <span className="truncate">Scratchpad</span>
              </span>
              {scratchpad.trim() && (
                <span className="h-1.5 w-1.5 rounded-full bg-[#E5A235]" />
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setShowImportModal(true);
                setMobileMenuOpen(false);
              }}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-[#525866] dark:text-[#9BA3B0] hover:bg-black/4 dark:hover:bg-white/5 hover:text-[#14161A] dark:hover:text-white transition-colors cursor-pointer"
            >
              <FolderInput className="h-4 w-4 shrink-0 opacity-80" />
              <span className="truncate">Import Markdown</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setShowSoundscapes(true);
                setMobileMenuOpen(false);
              }}
              className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm text-[#525866] dark:text-[#9BA3B0] hover:bg-black/4 dark:hover:bg-white/5 hover:text-[#14161A] dark:hover:text-white transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-2.5 truncate">
                <Headphones
                  className={`h-4 w-4 shrink-0 ${audioPlaying ? "text-[#E5A235]" : ""}`}
                />
                <span className="truncate">Focus & Audio</span>
              </span>
              {timerRunning && (
                <span className="font-mono tabular-nums text-xs text-[#E5A235]">
                  {formatClock(timerSeconds)}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setThinkTarget({ note: null, content: "" });
                setMobileMenuOpen(false);
              }}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-[#525866] dark:text-[#9BA3B0] hover:bg-black/4 dark:hover:bg-white/5 hover:text-[#14161A] dark:hover:text-white transition-colors cursor-pointer"
            >
              <Brain className="h-4 w-4 shrink-0 text-[#E5A235]" />
              <span className="truncate">Deep Think</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setShowSyncModal(true);
                setMobileMenuOpen(false);
              }}
              className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm text-[#525866] dark:text-[#9BA3B0] hover:bg-black/4 dark:hover:bg-white/5 hover:text-[#14161A] dark:hover:text-white transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-2.5 truncate">
                {isOnline ? (
                  <Cloud className="h-4 w-4 shrink-0 text-emerald-500" />
                ) : (
                  <CloudOff className="h-4 w-4 shrink-0 text-amber-500" />
                )}
                <span className="truncate">
                  {isOnline ? "Cloud Sync" : "Offline Mode"}
                </span>
              </span>
              {pendingCount > 0 && (
                <span className="text-xs font-mono tabular-nums text-amber-500">
                  {pendingCount}
                </span>
              )}
            </button>

            <PWAInstallButton onNotify={notify} />
          </div>

          {/* Quiet Daily Writing Streak & Goal */}
          <div className="px-3 pt-2 border-t border-black/8 dark:border-white/8">
            <div className="flex items-center justify-between text-[11px] text-[#6B7280] dark:text-[#8E96A4] mb-1.5 tabular-nums">
              <span className="inline-flex items-center gap-1 font-medium">
                <Flame className="h-3 w-3 text-[var(--echo-accent)]" />
                {streakDays}d streak
              </span>
              <span>
                {todayWords}/{dailyWordGoal}w
              </span>
            </div>
            <div className="h-1.5 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
              <div
                className="h-full bg-[var(--echo-accent)] transition-all duration-300"
                style={{
                  width: `${Math.min(100, Math.round((todayWords / Math.max(1, dailyWordGoal)) * 100))}%`,
                }}
              />
            </div>
          </div>
        </div>

        {/* Compact Settings, Cloud Account & Footer */}
        <div className="px-3 py-3 border-t border-black/8 dark:border-white/8 space-y-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              setSettingsTab("appearance");
              setMobileMenuOpen(false);
            }}
            className="w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-xs font-medium text-[#4B5563] dark:text-[#C4CBD6] hover:bg-black/6 dark:hover:bg-white/8 hover:text-[#14161A] dark:hover:text-white transition-colors cursor-pointer"
          >
            <span className="inline-flex items-center gap-2">
              <Settings className="h-3.5 w-3.5 text-[var(--echo-accent)]" />
              <span>Settings</span>
            </span>
            <span className="text-[10px] text-[#6B7280] dark:text-[#8E96A4]">
              Colors &amp; Name
            </span>
          </button>

          {authUser ? (
            <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-black/[0.04] dark:bg-white/[0.05]">
              <div className="min-w-0">
                <div className="text-[11px] font-medium truncate flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 shrink-0" />
                  Cloud synced
                </div>
                <div className="text-[10px] text-[#6B7280] dark:text-[#8E96A4] truncate">
                  {authUser.email}
                </div>
              </div>
              <button
                type="button"
                onClick={() => void handleSignOut()}
                title="Sign out"
                aria-label="Sign out"
                className="p-1.5 rounded-lg text-[#6B7280] dark:text-[#8E96A4] hover:bg-black/8 dark:hover:bg-white/10 hover:text-[#14161A] dark:hover:text-white transition-colors cursor-pointer shrink-0"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => {
                setAuthModalMode("login");
                setMobileMenuOpen(false);
              }}
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-[var(--echo-accent)] text-[var(--echo-accent-fg)] hover:opacity-90 transition-opacity cursor-pointer"
            >
              <LogIn className="h-3.5 w-3.5" />
              Sign in for cloud save
            </button>
          )}

          <div className="px-2 pt-0.5 text-[11px] text-[#6B7280] dark:text-[#7E8796]">
            Powered by Octesy
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 min-w-0 flex flex-col h-full overflow-hidden">
        {editingNote ? (
          <NoteEditor
            key={editingNote.id}
            note={editingNote}
            allNotes={notes}
            initialContent={
              editingNote.isEncrypted
                ? (decryptedMap[editingNote.id] ?? "")
                : editingNote.content
            }
            isDark={isDark}
            isOnline={isOnline}
            isAuthenticated={isAuthenticated}
            customPalettes={customPalettes}
            folders={folders}
            timerRunning={timerRunning}
            timerClock={formatClock(timerSeconds)}
            audioPlaying={audioPlaying}
            onSaveDraft={(u, plain) => void handleSaveEditorDraft(u, plain)}
            onBack={() => setEditingNoteId(null)}
            onOpenNewFolder={() =>
              setFolderModalState({ open: true, editing: null })
            }
            onNavigateWikiLink={handleNavigateWikiLink}
            onSelectNote={(n) => setEditingNoteId(n.id)}
            onOpenEncrypt={(n) => setEncryptTarget(n)}
            onOpenShare={(n, c) => setShareTarget({ note: n, content: c })}
            onOpenThink={(n, c) => setThinkTarget({ note: n, content: c })}
            onOpenSoundscapes={() => setShowSoundscapes(true)}
            onNotify={notify}
          />
        ) : (
          <>
            {/* Clean Single-Row Top Bar: Name Left · Search Center · Actions Right */}
            <header className="h-16 px-4 sm:px-6 lg:px-8 flex md:grid md:grid-cols-[minmax(150px,1fr)_minmax(200px,360px)_auto] 2xl:grid-cols-[minmax(0,1fr)_minmax(260px,440px)_minmax(0,1fr)] items-center gap-3 border-b border-black/8 dark:border-white/8 shrink-0 no-print">
              {/* Left: Mobile menu + Prominent User Name & Avatar */}
              <div className="flex items-center gap-2.5 min-w-0">
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(true)}
                  aria-label="Open menu"
                  className="lg:hidden p-2 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer shrink-0"
                >
                  <Menu className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  onClick={() => setSettingsTab("profile")}
                  title="Edit profile & appearance"
                  className="group inline-flex items-center gap-2.5 min-w-0 px-2 py-1.5 -ml-2 rounded-xl hover:bg-black/[0.04] dark:hover:bg-white/[0.06] transition-colors cursor-pointer text-left"
                >
                  <div className="h-8 w-8 rounded-lg bg-[var(--echo-accent)] text-[var(--echo-accent-fg)] flex items-center justify-center text-xs font-bold shrink-0 shadow-xs">
                    {getInitials(activeDisplayName)}
                  </div>
                  <div className="hidden sm:flex flex-col min-w-0 leading-tight">
                    <span className="text-[10.5px] font-medium text-[var(--echo-accent)] truncate">
                      {getGreeting()}
                    </span>
                    <span className="text-sm font-semibold tracking-tight truncate group-hover:opacity-90">
                      {activeDisplayName || "Set your name"}
                    </span>
                  </div>
                </button>
              </div>

              {/* Center: Instant Keyword Search */}
              <div className="relative flex-1 md:flex-none w-full min-w-0">
                <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#6B7280] dark:text-[#7E8796]" />
                <input
                  ref={searchInputRef}
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search notes, tags, or keywords… (Ctrl+K)"
                  className="w-full h-9 pl-9 pr-3 rounded-lg border border-black/10 dark:border-white/10 bg-white/80 dark:bg-[#151820] text-sm placeholder:text-[#8E96A4] focus:outline-none focus:ring-2 focus:ring-[var(--echo-accent)]"
                />
              </div>

              {/* Right: Workspace Actions */}
              <div className="flex items-center justify-end gap-2 shrink-0">
                {/* Command Palette shortcut */}
                <button
                  type="button"
                  onClick={() => setShowCommandPalette(true)}
                  title="Command Palette (Ctrl+Shift+P)"
                  aria-label="Open Command Palette"
                  className="hidden lg:inline-flex p-2 rounded-lg border border-black/10 dark:border-white/10 hover:bg-black/5 dark:hover:bg-white/8 transition-colors cursor-pointer shrink-0"
                >
                  <Command className="h-4 w-4" />
                </button>

                {/* Bulk select toggle */}
                {viewMode !== "graph" && filteredNotes.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      if (selectionMode) clearSelection();
                      else setSelectionMode(true);
                    }}
                    title="Bulk select notes"
                    aria-label="Bulk select notes"
                    className={`hidden md:inline-flex p-2 rounded-lg border transition-colors cursor-pointer shrink-0 ${
                      selectionMode
                        ? "border-[#E5A235] bg-[#E5A235]/15 text-[#E5A235]"
                        : "border-black/10 dark:border-white/10 hover:bg-black/5 dark:hover:bg-white/8"
                    }`}
                  >
                    <CheckSquare className="h-4 w-4" />
                  </button>
                )}

                {/* View mode segmented switcher */}
                <div className="hidden sm:flex items-center gap-0.5 p-0.5 rounded-lg border border-black/10 dark:border-white/10 bg-black/[0.03] dark:bg-white/[0.04]">
                  {(
                    [
                      {
                        id: "stacked" as ViewMode,
                        icon: Layers,
                        label: "Stacked",
                      },
                      {
                        id: "grid" as ViewMode,
                        icon: LayoutGrid,
                        label: "Grid",
                      },
                      { id: "list" as ViewMode, icon: List, label: "List" },
                      {
                        id: "graph" as ViewMode,
                        icon: Network,
                        label: "Graph",
                      },
                    ] as const
                  ).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setViewMode(m.id)}
                      title={`${m.label} view`}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                        viewMode === m.id
                          ? "bg-white dark:bg-[#222732] text-[#14161A] dark:text-white shadow-xs"
                          : "text-[#6B7280] dark:text-[#8E96A4] hover:text-[#14161A] dark:hover:text-white"
                      }`}
                    >
                      <m.icon className="h-3.5 w-3.5" />
                      <span className="hidden xl:inline">{m.label}</span>
                    </button>
                  ))}
                </div>

                {/* Dark / Light theme toggle */}
                <button
                  type="button"
                  onClick={() =>
                    setTheme((t) => {
                      const next: "dark" | "light" =
                        t === "dark" ? "light" : "dark";
                      setLocalProfile((prev) => {
                        const updated: LocalProfile = { ...prev, theme: next };
                        saveLocalProfile(updated);
                        return updated;
                      });
                      return next;
                    })
                  }
                  aria-label={
                    isDark ? "Switch to light mode" : "Switch to dark mode"
                  }
                  className="p-2 rounded-lg border border-black/10 dark:border-white/10 hover:bg-black/5 dark:hover:bg-white/8 transition-colors cursor-pointer shrink-0"
                >
                  {isDark ? (
                    <Sun className="h-4 w-4" />
                  ) : (
                    <Moon className="h-4 w-4" />
                  )}
                </button>

                {/* Settings menu button */}
                <button
                  type="button"
                  onClick={() => setSettingsTab("appearance")}
                  title="Settings & Appearance"
                  aria-label="Open Settings"
                  className="p-2 rounded-lg border border-black/10 dark:border-white/10 hover:bg-black/5 dark:hover:bg-white/8 transition-colors cursor-pointer shrink-0"
                >
                  <Settings className="h-4 w-4" />
                </button>

                {/* Primary CTA */}
                <button
                  type="button"
                  onClick={() =>
                    void handleCreateNote(
                      navFilter.startsWith("cat:")
                        ? navFilter.slice(4)
                        : "Ideas",
                      "",
                      "",
                      navFilter === "drafts",
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-[var(--echo-accent)] text-[var(--echo-accent-fg)] hover:opacity-90 transition-opacity cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Plus className="h-4 w-4" />
                  <span>
                    {navFilter === "drafts" ? "New Draft" : "New Note"}
                  </span>
                </button>
              </div>
            </header>

            {/* Workspace Canvas */}
            <div className="flex-1 overflow-y-auto px-4 sm:px-8 lg:px-10 py-8">
              <div className="max-w-7xl mx-auto">
                {/* Quiet Editorial Section Header */}
                <div className="flex flex-wrap items-baseline justify-between gap-4 mb-8">
                  <div>
                    {navFilter === "all" && activeDisplayName && (
                      <p className="text-xs font-medium text-[var(--echo-accent)] mb-1">
                        {getGreeting()}, {activeDisplayName}
                      </p>
                    )}
                    <div className="flex items-center gap-2.5">
                      {activeFolder && (
                        <span
                          className="h-3.5 w-3.5 rounded-sm shrink-0"
                          style={{
                            backgroundColor:
                              activeFolder.customHex ??
                              resolvePalette(activeFolder.color, customPalettes)
                                .swatch,
                          }}
                        />
                      )}
                      <h1
                        className="text-2xl sm:text-3xl font-semibold tracking-tight"
                        style={{ fontFamily: "var(--font-display)" }}
                      >
                        {activeHeading}
                      </h1>
                    </div>
                    <p className="mt-1 text-xs text-[#6B7280] dark:text-[#8E96A4] tabular-nums">
                      {filteredNotes.length}{" "}
                      {navFilter === "drafts"
                        ? filteredNotes.length === 1
                          ? "draft"
                          : "drafts"
                        : filteredNotes.length === 1
                          ? "note"
                          : "notes"}
                      {colorFilter && (
                        <>
                          <span aria-hidden="true"> · </span>
                          <span>
                            {resolvePalette(colorFilter, customPalettes).label}
                          </span>
                        </>
                      )}
                      {searchQuery.trim() && (
                        <>
                          <span aria-hidden="true"> · </span>
                          <span>
                            matching &ldquo;{searchQuery.trim()}&rdquo;
                          </span>
                        </>
                      )}
                      {!isAuthenticated ? (
                        <>
                          <span aria-hidden="true"> · </span>
                          <span>
                            Local session ·{" "}
                            <button
                              type="button"
                              onClick={() => setAuthModalMode("signup")}
                              className="text-[var(--echo-accent)] hover:underline underline-offset-2 cursor-pointer font-medium"
                            >
                              Sign in for cloud save
                            </button>
                          </span>
                        </>
                      ) : !isOnline ? (
                        <>
                          <span aria-hidden="true"> · </span>
                          <span className="text-amber-500">
                            Offline (syncs on reconnect)
                          </span>
                        </>
                      ) : null}
                    </p>
                  </div>

                  <div className="flex items-center gap-4">
                    {navFilter === "trash" &&
                      trashCount > 0 &&
                      (!confirmEmptyTrash ? (
                        <button
                          type="button"
                          onClick={() => setConfirmEmptyTrash(true)}
                          className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-600 dark:text-rose-400 hover:underline cursor-pointer whitespace-nowrap"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Empty Trash
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => void handleEmptyTrash()}
                          className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-rose-600 text-white hover:bg-rose-700 cursor-pointer whitespace-nowrap"
                        >
                          Confirm empty ({trashCount})
                        </button>
                      ))}
                    {activeFolder && (
                      <button
                        type="button"
                        onClick={() =>
                          setFolderModalState({
                            open: true,
                            editing: activeFolder,
                          })
                        }
                        className="inline-flex items-center gap-1.5 text-xs text-[#6B7280] dark:text-[#98A0AE] hover:text-[#14161A] dark:hover:text-white transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <Pencil className="h-3 w-3" />
                        Edit folder
                      </button>
                    )}
                    {(colorFilter ||
                      searchQuery.trim() ||
                      navFilter !== "all") && (
                      <button
                        type="button"
                        onClick={() => {
                          setColorFilter(null);
                          setSearchQuery("");
                          setNavFilter("all");
                          setConfirmEmptyTrash(false);
                        }}
                        className="text-xs text-[#6B7280] dark:text-[#98A0AE] hover:text-[#14161A] dark:hover:text-white underline underline-offset-4 cursor-pointer whitespace-nowrap"
                      >
                        Clear filters
                      </button>
                    )}
                  </div>
                </div>

                {/* Trash 30-day notice */}
                {navFilter === "trash" && trashCount > 0 && (
                  <p className="mb-6 text-xs text-[#6B7280] dark:text-[#8E96A4]">
                    Deleted notes remain here for 30 days before permanent
                    removal. Open a note&apos;s menu to restore or erase
                    immediately.
                  </p>
                )}

                {/* Bulk Actions Floating Bar */}
                {selectionMode && (
                  <div className="mb-6 flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 rounded-xl border border-[#E5A235]/40 bg-[#E5A235]/10 text-xs">
                    <div className="flex items-center gap-3">
                      <span className="font-semibold tabular-nums">
                        {selectedIds.size} selected
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setSelectedIds(
                            new Set(filteredNotes.map((n) => n.id)),
                          )
                        }
                        className="underline underline-offset-2 opacity-80 hover:opacity-100 cursor-pointer"
                      >
                        Select all ({filteredNotes.length})
                      </button>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        defaultValue=""
                        disabled={selectedIds.size === 0}
                        onChange={(e) => {
                          if (e.target.value)
                            void handleBulkMoveFolder(e.target.value);
                          e.target.value = "";
                        }}
                        className="rounded-lg border border-black/15 dark:border-white/15 bg-white dark:bg-[#161A22] px-2 py-1 text-xs cursor-pointer disabled:opacity-40"
                        aria-label="Bulk move to folder"
                      >
                        <option value="">Move to folder…</option>
                        {folders.map((f) => (
                          <option key={f.id} value={f.name}>
                            {f.name}
                          </option>
                        ))}
                      </select>
                      <select
                        defaultValue=""
                        disabled={selectedIds.size === 0}
                        onChange={(e) => {
                          if (e.target.value)
                            void handleBulkColor(
                              e.target.value as NoteColorKey,
                            );
                          e.target.value = "";
                        }}
                        className="rounded-lg border border-black/15 dark:border-white/15 bg-white dark:bg-[#161A22] px-2 py-1 text-xs cursor-pointer disabled:opacity-40"
                        aria-label="Bulk change color"
                      >
                        <option value="">Color…</option>
                        {BUILT_IN_COLOR_KEYS.map((k) => (
                          <option key={k} value={k}>
                            {BUILT_IN_PALETTES[k].label}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        disabled={selectedIds.size === 0}
                        onClick={() =>
                          void handleBulkDraft(navFilter !== "drafts")
                        }
                        className="px-2.5 py-1 rounded-lg border border-black/15 dark:border-white/15 hover:bg-black/5 dark:hover:bg-white/10 disabled:opacity-40 cursor-pointer whitespace-nowrap"
                      >
                        {navFilter === "drafts" ? "Publish" : "To Drafts"}
                      </button>
                      <button
                        type="button"
                        disabled={selectedIds.size === 0}
                        onClick={() => void handleBulkArchive()}
                        className="px-2.5 py-1 rounded-lg border border-black/15 dark:border-white/15 hover:bg-black/5 dark:hover:bg-white/10 disabled:opacity-40 cursor-pointer whitespace-nowrap"
                      >
                        Archive
                      </button>
                      <button
                        type="button"
                        disabled={selectedIds.size === 0}
                        onClick={() => {
                          void exportNotesAsZip(selectedNotes).then(() =>
                            notify(
                              `Exported ${selectedNotes.length} notes as ZIP.`,
                            ),
                          );
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-black/15 dark:border-white/15 hover:bg-black/5 dark:hover:bg-white/10 disabled:opacity-40 cursor-pointer whitespace-nowrap"
                      >
                        <FileArchive className="h-3.5 w-3.5" />
                        ZIP
                      </button>
                      <button
                        type="button"
                        disabled={selectedIds.size === 0}
                        onClick={() => {
                          exportNotesAsCombinedPdf(selectedNotes);
                          notify(
                            `Exported ${selectedNotes.length} notes as combined PDF.`,
                          );
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-black/15 dark:border-white/15 hover:bg-black/5 dark:hover:bg-white/10 disabled:opacity-40 cursor-pointer whitespace-nowrap"
                      >
                        <FileText className="h-3.5 w-3.5" />
                        PDF
                      </button>
                      {navFilter === "trash" ? (
                        <button
                          type="button"
                          disabled={selectedIds.size === 0}
                          onClick={async () => {
                            for (const n of selectedNotes)
                              await handleRestoreNote(n);
                            clearSelection();
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#E5A235] text-[#171208] font-medium disabled:opacity-40 cursor-pointer whitespace-nowrap"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          Restore
                        </button>
                      ) : null}
                      <button
                        type="button"
                        disabled={selectedIds.size === 0}
                        onClick={() => void handleBulkDelete()}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-600 text-white font-medium hover:bg-rose-700 disabled:opacity-40 cursor-pointer whitespace-nowrap"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        {navFilter === "trash" ? "Erase" : "Trash"}
                      </button>
                      <button
                        type="button"
                        onClick={clearSelection}
                        className="p-1 rounded hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
                        aria-label="Exit bulk select"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                )}

                {/* Knowledge Graph OR Stacked / Grid / List Notes */}
                {viewMode === "graph" ? (
                  <KnowledgeGraph
                    notes={filteredNotes}
                    folders={folders}
                    customPalettes={customPalettes}
                    onSelectNote={(n) => setOverviewNoteId(n.id)}
                  />
                ) : (
                  <StackedNoteDecks
                    notes={filteredNotes}
                    viewMode={viewMode}
                    isDark={isDark}
                    customPalettes={customPalettes}
                    selectionMode={selectionMode}
                    selectedIds={selectedIds}
                    onToggleSelect={toggleSelectNote}
                    onSelectNote={(n) => setOverviewNoteId(n.id)}
                    onEditNote={(n) => {
                      if (n.isEncrypted && decryptedMap[n.id] === undefined) {
                        setOverviewNoteId(n.id);
                        notify("Unlock this encrypted note to edit it.");
                        return;
                      }
                      setOverviewNoteId(null);
                      setEditingNoteId(n.id);
                    }}
                    onToggleArchive={(n) => void handleToggleArchive(n)}
                    onRestoreNote={(n) => void handleRestoreNote(n)}
                    onDeleteNote={(n) => void handleDeleteNote(n)}
                    onReorderNotes={(src, tgt) =>
                      void handleReorderNotes(src, tgt)
                    }
                    onCreateInCategory={(cat) =>
                      void handleCreateNote(
                        navFilter.startsWith("cat:") ? navFilter.slice(4) : cat,
                        "",
                        "",
                        navFilter === "drafts",
                      )
                    }
                  />
                )}
              </div>
            </div>
          </>
        )}
      </main>

      {/* Pop-up Overview Modal when clicking a single note */}
      <AnimatePresence>
        {overviewNote && (
          <NoteOverviewModal
            note={overviewNote}
            allNotes={notes}
            decryptedContent={decryptedMap[overviewNote.id] ?? null}
            isDark={isDark}
            customPalettes={customPalettes}
            folders={folders}
            onClose={() => setOverviewNoteId(null)}
            onEdit={(n) => {
              setOverviewNoteId(null);
              setEditingNoteId(n.id);
            }}
            onUnlock={handleUnlockNote}
            onOpenEncrypt={(n) => setEncryptTarget(n)}
            onOpenShare={(n) =>
              setShareTarget({
                note: n,
                content: n.isEncrypted ? (decryptedMap[n.id] ?? "") : n.content,
              })
            }
            onOpenThink={(n) =>
              setThinkTarget({
                note: n,
                content: n.isEncrypted ? (decryptedMap[n.id] ?? "") : n.content,
              })
            }
            onTogglePin={(n) => void handleTogglePin(n)}
            onToggleDraft={(n) => void handleToggleDraft(n)}
            onToggleArchive={(n) => void handleToggleArchive(n)}
            onRestoreFromTrash={(n) => void handleRestoreNote(n)}
            onMoveFolder={(n, folder) => void handleMoveFolder(n, folder)}
            onNavigateWikiLink={handleNavigateWikiLink}
            onSelectNote={(n) => setOverviewNoteId(n.id)}
            onDuplicate={(n) => void handleDuplicateNote(n)}
            onDelete={(n) => void handleDeleteNote(n)}
            onNotify={notify}
          />
        )}
      </AnimatePresence>

      {/* Reusable Templates Modal */}
      <AnimatePresence>
        {showTemplates && (
          <TemplatesModal
            onSelect={(tpl, asDraft) =>
              void handleCreateFromTemplate(tpl, asDraft)
            }
            onClose={() => setShowTemplates(false)}
          />
        )}
      </AnimatePresence>

      {/* Import Markdown / Obsidian / Notion Modal */}
      <AnimatePresence>
        {showImportModal && (
          <ImportMarkdownModal
            folders={folders}
            onImport={(items, folderName, asDrafts) =>
              void handleImportMarkdownFiles(items, folderName, asDrafts)
            }
            onClose={() => setShowImportModal(false)}
          />
        )}
      </AnimatePresence>

      {/* Global Command Palette (Ctrl+Shift+P) */}
      <AnimatePresence>
        {showCommandPalette && (
          <CommandPalette
            notes={notes}
            isDark={isDark}
            onNewNote={() => void handleCreateNote("Ideas", "", "", false)}
            onNewDraft={() => void handleCreateNote("Ideas", "", "", true)}
            onOpenTemplates={() => setShowTemplates(true)}
            onOpenNewFolder={() =>
              setFolderModalState({ open: true, editing: null })
            }
            onOpenScratchpad={() => setShowScratchpad((v) => !v)}
            onOpenImport={() => setShowImportModal(true)}
            onOpenGraph={() => {
              setEditingNoteId(null);
              setViewMode("graph");
            }}
            onOpenStacks={() => {
              setEditingNoteId(null);
              setViewMode("stacked");
            }}
            onOpenSoundscapes={() => setShowSoundscapes(true)}
            onOpenThink={() => setThinkTarget({ note: null, content: "" })}
            onToggleTheme={() =>
              setTheme((t) => (t === "dark" ? "light" : "dark"))
            }
            onSelectNote={(n) => {
              setEditingNoteId(null);
              setOverviewNoteId(n.id);
            }}
            onClose={() => setShowCommandPalette(false)}
          />
        )}
      </AnimatePresence>

      {/* Global Floating Quick Scratchpad (Ctrl+Shift+N) */}
      <AnimatePresence>
        {showScratchpad && (
          <ScratchpadDrawer
            value={scratchpad}
            onChange={(next) => {
              setScratchpad(next);
              if (!authUser) setHasGuestEdits(true);
            }}
            onPromote={(asDraft) => {
              const firstLine =
                scratchpad.trim().split("\n")[0]?.slice(0, 60) ||
                "Quick Capture";
              const body = scratchpad.trim();
              setScratchpad("");
              setShowScratchpad(false);
              void handleCreateNote("Ideas", firstLine, body, asDraft);
            }}
            onClose={() => setShowScratchpad(false)}
          />
        )}
      </AnimatePresence>

      {/* Create / Edit Colored Folder Modal */}
      <AnimatePresence>
        {folderModalState.open && (
          <FolderModal
            editingFolder={folderModalState.editing}
            existingNames={folders.map((f) => f.name)}
            customPalettes={customPalettes}
            noteCount={
              folderModalState.editing
                ? notes.filter(
                    (n) =>
                      !n.deletedAt &&
                      n.category === folderModalState.editing?.name,
                  ).length
                : 0
            }
            onSave={(data) => void handleSaveFolder(data)}
            onDelete={(folder) => void handleDeleteFolder(folder)}
            onClose={() => setFolderModalState({ open: false, editing: null })}
          />
        )}
      </AnimatePresence>

      {/* Social Media Share Modal */}
      <AnimatePresence>
        {shareTarget && (
          <ShareModal
            note={shareTarget.note}
            content={shareTarget.content}
            onClose={() => setShareTarget(null)}
            onNotify={notify}
          />
        )}
      </AnimatePresence>

      {/* Encryption Management Modal */}
      <AnimatePresence>
        {encryptTarget && (
          <EncryptModal
            note={encryptTarget}
            isCurrentlyUnlocked={decryptedMap[encryptTarget.id] !== undefined}
            onClose={() => setEncryptTarget(null)}
            onEncryptNote={handleEncryptNote}
            onLockNote={handleLockNote}
            onRemoveEncryption={handleRemoveEncryption}
          />
        )}
      </AnimatePresence>

      {/* Ambient Soundscapes & Focus Timer Drawer */}
      <AnimatePresence>
        {showSoundscapes && (
          <SoundscapeTimerDrawer
            volumes={volumes}
            masterVolume={masterVolume}
            onChangeVolume={handleChangeVolume}
            onChangeMasterVolume={(v) => {
              setMasterVolume(v);
              soundscapeEngine.setMasterVolume(v);
            }}
            onApplyPreset={handleApplySoundPreset}
            onStopAllAudio={handleStopAllAudio}
            timerSeconds={timerSeconds}
            timerTotal={timerTotal}
            timerRunning={timerRunning}
            timerLabel={timerLabel}
            sessionsCompleted={sessionsCompleted}
            onSelectTimerPreset={(mins, label) => {
              setTimerRunning(false);
              setTimerLabel(label);
              setTimerTotal(mins * 60);
              setTimerSeconds(mins * 60);
            }}
            onToggleTimer={() => setTimerRunning((r) => !r)}
            onResetTimer={() => {
              setTimerRunning(false);
              setTimerSeconds(timerTotal);
            }}
            onClose={() => setShowSoundscapes(false)}
          />
        )}
      </AnimatePresence>

      {/* Cloud Sync, Portable Vault & Custom Palettes Modal */}
      <AnimatePresence>
        {showSyncModal && (
          <SyncCloudModal
            isAuthenticated={isAuthenticated}
            userEmail={authUser?.email}
            isOnline={isOnline}
            simulatedOffline={simulatedOffline}
            pendingCount={pendingCount}
            lastSyncedAt={lastSyncedAt}
            syncing={syncing}
            notes={notes}
            customPalettes={customPalettes}
            onOpenAuth={(mode) => setAuthModalMode(mode)}
            onToggleSimulatedOffline={() => {
              setSimulatedOffline((prev) => {
                const next = !prev;
                notify(
                  next
                    ? "Offline mode enabled. Changes will queue locally."
                    : "Back online — flushing queued changes…",
                );
                return next;
              });
            }}
            onSyncNow={() => syncWithServer(false)}
            onImportVault={handleImportVault}
            onAddCustomPalette={async (p) => {
              setCustomPalettes((prev) => [...prev, p]);
              if (authUser) {
                await echoDB.saveCustomPalette(authUser.id, p);
              } else {
                setHasGuestEdits(true);
              }
            }}
            onDeleteCustomPalette={async (id) => {
              setCustomPalettes((prev) => prev.filter((p) => p.id !== id));
              if (colorFilter === `custom:${id}`) setColorFilter(null);
              if (authUser) {
                await echoDB.deleteCustomPalette(authUser.id, id);
              } else {
                setHasGuestEdits(true);
              }
            }}
            onClose={() => setShowSyncModal(false)}
            onNotify={notify}
          />
        )}
      </AnimatePresence>

      {/* Optional Login / Signup Split-Panel Modal */}
      <AnimatePresence>
        {authModalMode && (
          <AuthModal
            initialMode={authModalMode}
            hasGuestEdits={hasGuestEdits}
            onSuccess={(user, token, keepEdits) =>
              void handleAuthSuccess(user, token, keepEdits)
            }
            onClose={() => setAuthModalMode(null)}
          />
        )}
      </AnimatePresence>

      {/* Deep Think AI Panel (gemini-4-carbon, ThinkingLevel.HIGH) */}
      <AnimatePresence>
        {thinkTarget && (
          <DeepThinkPanel
            activeNote={thinkTarget.note}
            activeContent={thinkTarget.content}
            allNotes={notes}
            isOnline={isOnline}
            onInsertIntoNote={
              thinkTarget.note && editingNoteId === thinkTarget.note.id
                ? (md) => {
                    const target = notes.find((n) => n.id === editingNoteId);
                    if (!target) return;
                    const current = target.isEncrypted
                      ? (decryptedMap[target.id] ?? "")
                      : target.content;
                    const appended = `${current}${current.trim() ? "\n\n---\n\n" : ""}${md}`;
                    void handleSaveEditorDraft(
                      { ...target, updatedAt: Date.now(), dirty: true },
                      appended,
                    );
                    setThinkTarget(null);
                  }
                : undefined
            }
            onCreateNoteFromResult={(newTitle, md) => {
              setThinkTarget(null);
              void handleCreateNote("Research", newTitle, md);
            }}
            onClose={() => setThinkTarget(null)}
            onNotify={notify}
          />
        )}
      </AnimatePresence>

      {/* Subtle Toast Notification */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.18 }}
            role="status"
            className="fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-xl border border-black/12 dark:border-white/14 bg-[#14171D] dark:bg-[#F3F4F6] text-white dark:text-[#111419] text-xs font-medium shadow-xl no-print"
          >
            {toast}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
