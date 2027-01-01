import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import {
  Archive,
  Brain,
  CalendarClock,
  CalendarDays,
  CalendarRange,
  CheckSquare,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ClipboardPaste,
  Cloud,
  CloudOff,
  ArrowUpCircle,
  Columns3,
  Command,
  Download,
  FileArchive,
  FilePenLine,
  FileText,
  Filter,
  Flame,
  FolderInput,
  FolderPlus,
  GraduationCap,
  Volume2,
  Hash,
  Headphones,
  Heart,
  Image as ImageIcon,
  Layers,
  LayoutGrid,
  List,
  Lock,
  LogOut,
  Menu,
  Mic,
  Moon,
  MoonStar,
  Network,
  NotebookTabs,
  PenTool,
  Pencil,
  Pin,
  Plus,
  QrCode,
  RotateCcw,
  Search,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  StickyNote,
  Sun,
  Timer,
  Trash2,
  Wallet,
  X,
} from "lucide-react";
import type {
  AuthUser,
  BinauralMode,
  BoardStatus,
  CanvasBoard,
  CustomColorScheme,
  CustomMixPreset,
  FocusLogEntry,
  KanbanColumnConfig,
  ModularBlock,
  Note,
  NoteColorKey,
  NoteFolder,
  NotificationToneId,
  RecurrenceRule,
  SmartView,
  SoundscapeId,
  StartupSoundId,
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
import {
  extractFlashcardsFromNotes,
  type FlashcardItem,
} from "./lib/flashcards";
import {
  addCustomHabit,
  deleteCustomHabit,
  formatHabitDayKey,
  loadHabitStore,
  setHabitNote,
  setHabitReminderTime,
  isWithinQuietHours,
  toggleHabitCompletion,
  toggleHabitFreezeDay,
  type HabitFrequency,
  type HabitStore,
} from "./lib/habits";
import type { StarterVaultPack } from "./lib/starterPacks";
import { parseNaturalReminderInput } from "./lib/naturalDate";
import {
  consumeIncomingWebShare,
  type SharedWebClipPayload,
} from "./lib/clipper";
import type { NoteTemplate } from "./lib/templates";
import { BootLoader } from "./components/BootLoader";
import { StackedNoteDecks } from "./components/StackedNoteDecks";
import { KanbanBoard } from "./components/KanbanBoard";
import { CalendarNotesView } from "./components/CalendarNotesView";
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
import { FlashcardModal } from "./components/FlashcardModal";
import { HabitTrackerView } from "./components/HabitTrackerView";
import { VaultLockScreen } from "./components/VaultLockScreen";
import { PWAInstallButton } from "./components/PWAInstallButton";
import { WelcomeScreen } from "./components/WelcomeScreen";
import { RemindersView } from "./components/RemindersView";
import { ReminderTodoEditorModal } from "./components/ReminderTodoEditorModal";
import { SupportCreatorModal } from "./components/SupportCreatorModal";
import { ReleaseCarouselModal } from "./components/ReleaseCarouselModal";
import {
  WhatsNewModal,
  LAST_SEEN_VERSION_KEY,
} from "./components/WhatsNewModal";
import {
  ReminderPopup,
  type ActiveReminderPopup,
} from "./components/ReminderPopup";
import { SettingsModal, type SettingsTab } from "./components/SettingsModal";
import { VaultTransferModal } from "./components/VaultTransferModal";
import { WebClipperModal } from "./components/WebClipperModal";
import { EchoCanvas } from "./components/EchoCanvas";
import { BlockStudioView } from "./components/BlockStudioView";
import {
  SmartViewsModal,
  evaluateSmartView,
} from "./components/SmartViewsModal";
import { WeeklyReviewModal } from "./components/WeeklyReviewModal";
import { DailyBriefView } from "./components/DailyBriefView";
import { AnimatedBackground } from "./components/AnimatedBackground";
import {
  ANIMATED_BACKGROUNDS,
  BACKGROUND_INTENSITIES,
  getBackgroundPreset,
  resolveSolarBackground,
  type AnimatedBackgroundId,
  type BackgroundIntensity,
} from "./lib/backgrounds";
import { FloatingStickyNote } from "./components/FloatingStickyNote";
import { getMinimalIcon } from "./lib/noteCovers";
import { buildTemplateVariables, getHijriDateLabel } from "./lib/templates";
import { StudyHubView } from "./components/StudyHubView";
import { RamadanPlannerView } from "./components/RamadanPlannerView";
import { FinancePlannerView } from "./components/FinancePlannerView";
import { SoundStudioModal } from "./components/SoundStudioModal";
import { VoiceCaptureModal } from "./components/VoiceCaptureModal";
import {
  DEFAULT_GITHUB_REPO,
  checkDesktopUpdates,
  dismissDesktopReminderPopup,
  downloadDesktopUpdate,
  installDesktopUpdate,
  isDesktopApp,
  isNewerVersion,
  sendDesktopReminderPopup,
  subscribeDesktopQuickCapture,
  subscribeDesktopReminderActions,
  subscribeDesktopUpdateEvents,
  syncDesktopMirrorVault,
  syncDesktopUpdaterPrefs,
} from "./lib/desktopBridge";
import {
  hideAndroidSplashScreen,
  subscribeAndroidBackButton,
  syncAndroidSystemBars,
} from "./lib/mobileBridge";
import {
  applyProfileThemeVars,
  getGreeting,
  getInitials,
  isInQuietHours,
  loadLocalProfile,
  saveLocalProfile,
  type LocalProfile,
} from "./lib/profile";
import { LATEST_RELEASE_VERSION } from "./lib/carouselRenderer";
import {
  PRAYER_META,
  PRAYER_ORDER,
  calculateDailyPrayerTimes,
  formatPrayerClock,
  formatPrayerDayKey,
  loadPrayerConfig,
  loadPrayerLog,
  loadTasbihStore,
  playPrayerAlertChime,
  savePrayerConfig,
  savePrayerLog,
  saveTasbihStore,
  type PrayerConfig,
  type PrayerKey,
  type PrayerLog,
  type TasbihStore,
} from "./lib/prayerTimes";
import {
  computeRamadanStats,
  loadRamadanStore,
  saveRamadanStore,
  type RamadanStore,
} from "./lib/ramadanPlanner";
import {
  loadFinanceStore,
  saveFinanceStore,
  type FinanceStore,
} from "./lib/financeStore";

const APP_VERSION = LATEST_RELEASE_VERSION;

type NavFilter =
  | "brief"
  | "ramadan"
  | "finance"
  | "study"
  | "all"
  | "drafts"
  | "pinned"
  | "reminders"
  | "habits"
  | "encrypted"
  | "media"
  | "archived"
  | "trash"
  | `cat:${string}`
  | `smart:${string}`;

const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;
const LOCAL_VAULT_ID = "local_offline_vault";
const NOTIFIED_REMINDERS_KEY = "echoflow_notified_reminders_v1";
const SUPPORT_DISMISSED_KEY = "echoflow_support_dismissed_v1";
const todayKey = () => new Date().toISOString().slice(0, 10);

function formatClock(secs: number): string {
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function isDedicatedReminderOrTodo(note: Note): boolean {
  return (
    Boolean(note.dueAt) ||
    note.id.startsWith("rem-") ||
    note.tags.includes("reminder") ||
    note.tags.includes("todo")
  );
}

function stripSnippetForPopup(raw: string): string {
  return raw
    .replace(/```[\s\S]*?```/g, "[Code]")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/<\/?(?:u|mark)>/gi, "")
    .replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (_, a, b) => b || a)
    .replace(/[*_~`>]+/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 180);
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
  const [showBackdropPopover, setShowBackdropPopover] = useState(false);
  const backdropPopoverRef = useRef<HTMLDivElement | null>(null);
  const [vaultLocked, setVaultLocked] = useState<boolean>(() =>
    Boolean(loadLocalProfile().pinHash),
  );
  const [decoyMode, setDecoyMode] = useState(false);
  const [showSmartViewsModal, setShowSmartViewsModal] = useState(false);
  const [showWeeklyReviewModal, setShowWeeklyReviewModal] = useState(false);
  const [canvases, setCanvases] = useState<CanvasBoard[]>([]);
  const [focusLog, setFocusLog] = useState<FocusLogEntry[]>([]);
  const [binauralMode, setBinauralMode] = useState<BinauralMode>("off");
  const [sessionIntention, setSessionIntention] = useState("");
  const [distractionsCount, setDistractionsCount] = useState(0);

  // Active persistence namespace: signed-in user ID OR local offline vault when enabled
  const persistenceUserId =
    authUser?.id ?? (localProfile.localAutoSave ? LOCAL_VAULT_ID : null);

  // Theme & view preferences
  const [theme, setTheme] = useState<"dark" | "light">(
    () => loadLocalProfile().theme,
  );
  const [viewMode, setViewMode] = useState<ViewMode>(
    () => loadLocalProfile().defaultViewMode ?? "stacked",
  );
  const [navFilter, setNavFilter] = useState<NavFilter>("all");
  const [colorFilter, setColorFilter] = useState<NoteColorKey | null>(null);
  const [tagFilter, setTagFilter] = useState<string | null>(null);
  const [expandedFolderIds, setExpandedFolderIds] = useState<Set<string>>(
    () => new Set(),
  );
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
  const [editorQuickAction, setEditorQuickAction] = useState<
    "voice" | "sketch" | null
  >(null);
  const [openTabIds, setOpenTabIds] = useState<string[]>([]);
  const [reminderEditorNoteId, setReminderEditorNoteId] = useState<
    string | null
  >(null);
  const [shareTarget, setShareTarget] = useState<{
    note: Note;
    content: string;
  } | null>(null);
  const [encryptTarget, setEncryptTarget] = useState<Note | null>(null);
  const [thinkTarget, setThinkTarget] = useState<{
    note: Note | null;
    content: string;
  } | null>(null);
  const [flashcardTarget, setFlashcardTarget] = useState<{
    cards: FlashcardItem[];
    title: string;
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
  const [showVaultTransfer, setShowVaultTransfer] = useState(false);
  const [webClipperData, setWebClipperData] = useState<{
    open: boolean;
    initial: SharedWebClipPayload | null;
  }>({ open: false, initial: null });
  const [showSupportModal, setShowSupportModal] = useState(false);
  const [showReleaseCarousel, setShowReleaseCarousel] = useState(false);
  const [showWhatsNew, setShowWhatsNew] = useState(false);
  const [whatsNewCustomNotes, setWhatsNewCustomNotes] = useState<
    string | undefined
  >(undefined);
  const [installingUpdate, setInstallingUpdate] = useState<{
    version: string;
    slow?: boolean;
  } | null>(null);
  const [showVoiceModal, setShowVoiceModal] = useState(false);
  const [showChangelogInBanner, setShowChangelogInBanner] = useState(false);
  const [toolsExpanded, setToolsExpanded] = useState<boolean>(() => {
    try {
      const saved = window.localStorage.getItem(
        "echoflow_sidebar_tools_open_v1",
      );
      return saved === null ? true : saved === "1";
    } catch {
      return true;
    }
  });
  const [liveUpdate, setLiveUpdate] = useState<{
    status: "available" | "downloading" | "downloaded";
    version: string;
    percent?: number;
    url?: string;
    notes?: string;
    canAutoInstall: boolean;
  } | null>(null);
  const [updateBannerDismissed, setUpdateBannerDismissed] = useState(false);
  const lastUpdateCheckRef = useRef(0);
  const notifiedHabitKeysRef = useRef<Set<string>>(new Set());
  const notifiedPrayerKeysRef = useRef<Set<string>>(new Set());
  const [prayerConfig, setPrayerConfig] = useState<PrayerConfig>(() =>
    loadPrayerConfig(),
  );
  const [prayerLog, setPrayerLog] = useState<PrayerLog>(() => loadPrayerLog());
  const [tasbihStore, setTasbihStore] = useState<TasbihStore>(() =>
    loadTasbihStore(),
  );
  const [ramadanStore, setRamadanStore] = useState<RamadanStore>(() =>
    loadRamadanStore(),
  );
  const [financeStore, setFinanceStore] = useState<FinanceStore>(() =>
    loadFinanceStore(),
  );
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() => {
    try {
      return (
        window.localStorage.getItem("echoflow_sidebar_collapsed_v1") === "1"
      );
    } catch {
      return false;
    }
  });
  const [sidebarTooltip, setSidebarTooltip] = useState<{
    label: string;
    meta?: string;
    top: number;
  } | null>(null);
  const [showSoundStudio, setShowSoundStudio] = useState(false);
  const [stickyNoteId, setStickyNoteId] = useState<string | null>(null);
  const [solarNow, setSolarNow] = useState<Date>(() => new Date());
  const [activeReminderPopups, setActiveReminderPopups] = useState<
    ActiveReminderPopup[]
  >([]);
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
  const [timerTotal, setTimerTotal] = useState(
    () => (loadLocalProfile().pomodoroWorkMinutes ?? 25) * 60,
  );
  const [timerSeconds, setTimerSeconds] = useState(
    () => (loadLocalProfile().pomodoroWorkMinutes ?? 25) * 60,
  );
  const [timerRunning, setTimerRunning] = useState(false);
  const [timerLabel, setTimerLabel] = useState("Pomodoro");
  const [sessionsCompleted, setSessionsCompleted] = useState(0);
  const [linkedFocusTaskId, setLinkedFocusTaskId] = useState<string | null>(
    null,
  );

  // Toast feedback
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const notify = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3000);
  }, []);

  // Shared daily habits state (synced between sidebar Habit Tracker & Calendar)
  const [habitStore, setHabitStore] = useState<HabitStore>(() =>
    loadHabitStore(),
  );
  const handleToggleHabit = useCallback((dKey: string, habitId: string) => {
    setHabitStore((prev) => toggleHabitCompletion(prev, dKey, habitId));
  }, []);
  const handleAddHabit = useCallback(
    (
      label: string,
      colorHex: string,
      schedule?: {
        frequency: HabitFrequency;
        weeklyTarget?: number;
        weekdays?: number[];
      },
    ) => {
      const trimmed = label.trim();
      if (!trimmed) return;
      setHabitStore((prev) =>
        addCustomHabit(prev, trimmed, colorHex, schedule),
      );
      notify(`Added habit "${trimmed}".`);
    },
    [notify],
  );
  const handleToggleHabitFreeze = useCallback(
    (dKey: string, habitId: string) => {
      setHabitStore((prev) => {
        const res = toggleHabitFreezeDay(prev, dKey, habitId);
        if (res.message) notify(res.message);
        return res.store;
      });
    },
    [notify],
  );
  const handleSetHabitNote = useCallback(
    (dKey: string, habitId: string, text: string) => {
      setHabitStore((prev) => setHabitNote(prev, dKey, habitId, text));
      notify("Habit note saved.");
    },
    [notify],
  );
  const handleDeleteHabit = useCallback(
    (habitId: string) => {
      setHabitStore((prev) => deleteCustomHabit(prev, habitId));
      notify("Habit removed.");
    },
    [notify],
  );
  const todayHabitKey = formatHabitDayKey(new Date());
  const todayHabitsDoneCount = useMemo(() => {
    const doneIds = new Set(habitStore.completions[todayHabitKey] ?? []);
    return habitStore.habits.filter((h) => doneIds.has(h.id)).length;
  }, [habitStore, todayHabitKey]);

  // Sync Tailwind .dark class on <html> and Android native StatusBar colors
  useEffect(() => {
    const root = document.documentElement;
    if (theme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
    void syncAndroidSystemBars(theme === "dark");
  }, [theme]);

  // Hide Capacitor native splash screen seamlessly once mounted
  useEffect(() => {
    void hideAndroidSplashScreen();
  }, []);

  // Boot loader timer & incoming Android Web Share Target / quick-capture deep links
  useEffect(() => {
    const incomingShare = consumeIncomingWebShare();
    if (incomingShare) {
      setBooting(false);
      setWebClipperData({ open: true, initial: incomingShare });
      return;
    }
    const params = new URLSearchParams(window.location.search);
    if (
      params.get("quick") === "1" ||
      window.location.hash === "#quick-capture"
    ) {
      setBooting(false);
      setShowScratchpad(true);
      return;
    }
    const t = window.setTimeout(() => setBooting(false), 6500);
    return () => window.clearTimeout(t);
  }, []);

  // Sync uploaded custom notification audio URL into SoundscapeEngine
  useEffect(() => {
    soundscapeEngine.setCustomAlertToneUrl(localProfile.customAlertToneUrl);
  }, [localProfile.customAlertToneUrl]);

  // Optional desktop quick-capture listener (deep link / Electron Ctrl+Shift+Space hotkey)
  useEffect(() => {
    const openCapture = () => {
      setBooting(false);
      setShowScratchpad(true);
    };
    window.addEventListener("echoflow:quick-capture", openCapture);
    const off = subscribeDesktopQuickCapture(openCapture);
    return () => {
      window.removeEventListener("echoflow:quick-capture", openCapture);
      off();
    };
  }, []);

  // Hydrate offline local vault on mount when localAutoSave is active (no login required)
  const loadLocalVault = useCallback(async () => {
    try {
      const [
        seeded,
        savedNotes,
        savedFolders,
        savedPalettes,
        settings,
        savedCanvases,
        savedFocusLog,
      ] = await Promise.all([
        echoDB.getSeededFlag(LOCAL_VAULT_ID),
        echoDB.getAllNotes(LOCAL_VAULT_ID),
        echoDB.getFolders(LOCAL_VAULT_ID),
        echoDB.getCustomPalettes(LOCAL_VAULT_ID),
        echoDB.getSettings(LOCAL_VAULT_ID),
        echoDB.getCanvases(LOCAL_VAULT_ID),
        echoDB.getFocusLog(LOCAL_VAULT_ID),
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
        }
      }

      const nowMs = Date.now();
      const keptNotes: Note[] = [];
      for (const n of savedNotes) {
        if (n.deletedAt && nowMs - n.deletedAt > THIRTY_DAYS_MS) {
          await echoDB.deleteNote(LOCAL_VAULT_ID, n.id);
          continue;
        }
        keptNotes.push(n);
      }

      if (!seeded && savedNotes.length === 0) {
        await Promise.all([
          echoDB.saveNotesBulk(LOCAL_VAULT_ID, STARTER_NOTES),
          echoDB.saveFoldersBulk(LOCAL_VAULT_ID, DEFAULT_FOLDERS),
          echoDB.setSeededFlag(LOCAL_VAULT_ID),
        ]);
        setNotes([...STARTER_NOTES].sort((a, b) => b.updatedAt - a.updatedAt));
        setFolders([...DEFAULT_FOLDERS]);
      } else {
        if (!seeded) {
          await echoDB.setSeededFlag(LOCAL_VAULT_ID);
        }
        setNotes(keptNotes.sort((a, b) => b.updatedAt - a.updatedAt));
        setFolders(
          seeded
            ? [...savedFolders].sort((a, b) => a.createdAt - b.createdAt)
            : [...DEFAULT_FOLDERS],
        );
      }
      setCustomPalettes(savedPalettes);
      setCanvases(savedCanvases.sort((a, b) => b.updatedAt - a.updatedAt));
      setFocusLog(savedFocusLog.sort((a, b) => b.completedAt - a.completedAt));
    } catch {
      // Fallback to in-memory notes
    } finally {
      settingsHydratedRef.current = true;
    }
  }, []);

  const settingsHydratedRef = useRef(!localProfile.localAutoSave);
  const hydratedLocalRef = useRef(false);
  useEffect(() => {
    if (hydratedLocalRef.current) return;
    hydratedLocalRef.current = true;
    if (!authUser && localProfile.localAutoSave) {
      void loadLocalVault();
    } else {
      settingsHydratedRef.current = true;
    }
  }, [authUser, localProfile.localAutoSave, loadLocalVault]);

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
      const baseFolders = seeded ? savedFolders : DEFAULT_FOLDERS;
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

    if (localProfile.localAutoSave) {
      await loadLocalVault();
    } else {
      setCustomPalettes([]);
      setFolders([...DEFAULT_FOLDERS]);
      setNotes([...STARTER_NOTES].sort((a, b) => b.updatedAt - a.updatedAt));
    }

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
    notify(
      localProfile.localAutoSave
        ? "Signed out. Switched back to your local device vault."
        : "Signed out. Guest mode is active — edits will not be saved.",
    );
  };

  // Persist user preferences when signed in OR when local device auto-save is active
  useEffect(() => {
    if (!persistenceUserId || !settingsHydratedRef.current) return;
    void echoDB.saveSettings(persistenceUserId, {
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
    persistenceUserId,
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
      if (vaultLocked) return;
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
        setShowCommandPalette((v) => !v);
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "j") {
        e.preventDefault();
        setThinkTarget((prev) =>
          prev
            ? null
            : editingNote
              ? {
                  note: editingNote,
                  content: editingNote.isEncrypted
                    ? (decryptedMap[editingNote.id] ?? "")
                    : editingNote.content,
                }
              : { note: null, content: "" },
        );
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

  // Habit daily reminders (respects Quiet Hours & active Focus timer DND)
  useEffect(() => {
    const id = window.setInterval(() => {
      if (vaultLocked || timerRunning) return;
      const now = new Date();
      if (
        isWithinQuietHours(
          localProfile.quietHoursEnabled,
          localProfile.quietHoursStart,
          localProfile.quietHoursEnd,
          now,
        )
      ) {
        return;
      }
      const hhmm = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
      const dayKey = formatHabitDayKey(now);
      const doneIds = new Set(habitStore.completions[dayKey] ?? []);
      for (const h of habitStore.habits) {
        if (!h.reminderTime || h.reminderTime !== hhmm || doneIds.has(h.id))
          continue;
        const notifyKey = `${dayKey}:${h.id}:${hhmm}`;
        if (notifiedHabitKeysRef.current.has(notifyKey)) continue;
        notifiedHabitKeysRef.current.add(notifyKey);
        notify(`Habit reminder: ${h.label}`);
        try {
          if (
            typeof Notification !== "undefined" &&
            Notification.permission === "granted"
          ) {
            new Notification("EchoFlow Habit Reminder", {
              body: `Time for: ${h.label}`,
            });
          }
        } catch {
          // ignore notification API errors
        }
      }
    }, 30_000);
    return () => window.clearInterval(id);
  }, [
    vaultLocked,
    timerRunning,
    habitStore,
    localProfile.quietHoursEnabled,
    localProfile.quietHoursStart,
    localProfile.quietHoursEnd,
    notify,
  ]);

  // Persist prayer settings, daily log, and Tasbih store locally
  useEffect(() => {
    savePrayerConfig(prayerConfig);
  }, [prayerConfig]);

  useEffect(() => {
    savePrayerLog(prayerLog);
  }, [prayerLog]);

  useEffect(() => {
    saveTasbihStore(tasbihStore);
  }, [tasbihStore]);

  useEffect(() => {
    saveRamadanStore(ramadanStore);
  }, [ramadanStore]);

  useEffect(() => {
    saveFinanceStore(financeStore);
  }, [financeStore]);

  const ramadanFastedCount = useMemo(
    () => computeRamadanStats(ramadanStore, prayerLog, tasbihStore).fastedCount,
    [ramadanStore, prayerLog, tasbihStore],
  );

  // Trigger prayer alert helper (in-app toast, Web Audio chime, browser Notification, Electron popup)
  const triggerPrayerAlert = useCallback(
    (prayerKey: PrayerKey, kind: "pre" | "due", prayerTime: Date) => {
      const meta = PRAYER_META[prayerKey];
      const title =
        kind === "pre"
          ? `${meta.name} (${meta.bn}) in ${prayerConfig.leadMinutes} min`
          : `Time for ${meta.name} (${meta.bn})`;
      const body =
        kind === "pre"
          ? `${meta.name} begins at ${formatPrayerClock(prayerTime)} · ${prayerConfig.cityLabel}`
          : `${meta.arabic} · ${formatPrayerClock(prayerTime)} in ${prayerConfig.cityLabel}`;

      notify(`${title} — ${formatPrayerClock(prayerTime)}`);
      if (prayerConfig.soundEnabled) {
        if (prayerConfig.alertTone && prayerConfig.alertTone !== "silent") {
          soundscapeEngine.playNotificationTone(prayerConfig.alertTone);
        } else if (!prayerConfig.alertTone) {
          playPrayerAlertChime();
        }
      }
      if (isDesktopApp()) {
        sendDesktopReminderPopup({
          key: `prayer-${prayerKey}-${kind}-${Date.now()}`,
          noteId: `prayer-${prayerKey}`,
          title,
          preview: body,
          category: "Prayer",
          phase: kind === "pre" ? "early" : "due",
          leadMinutes: kind === "pre" ? prayerConfig.leadMinutes : 0,
          dueAt: prayerTime.getTime(),
          swatch: meta.accent,
          isDark: theme === "dark",
          isEncrypted: false,
        });
      }
      try {
        if (
          typeof Notification !== "undefined" &&
          Notification.permission === "granted"
        ) {
          new Notification(title, { body });
        }
      } catch {
        // ignore notification errors
      }
    },
    [prayerConfig, notify, theme],
  );

  // Offline Prayer Time notifications scheduler (checks every 25s)
  useEffect(() => {
    if (!prayerConfig.notificationsEnabled) return;
    const id = window.setInterval(() => {
      const now = new Date();
      const dayKey = formatPrayerDayKey(now);
      const times = calculateDailyPrayerTimes(now, prayerConfig);
      const nowMs = now.getTime();
      const leadMs = Math.max(0, prayerConfig.leadMinutes) * 60_000;

      for (const prayerKey of PRAYER_ORDER) {
        if (!prayerConfig.enabledPrayers[prayerKey]) continue;
        const targetTime = times[prayerKey];
        const targetMs = targetTime.getTime();

        // Pre-prayer alert
        if (leadMs > 0) {
          const preKey = `${dayKey}:${prayerKey}:pre`;
          const preMs = targetMs - leadMs;
          if (
            nowMs >= preMs &&
            nowMs < preMs + 75_000 &&
            !notifiedPrayerKeysRef.current.has(preKey)
          ) {
            notifiedPrayerKeysRef.current.add(preKey);
            triggerPrayerAlert(prayerKey, "pre", targetTime);
          }
        }

        // Exact prayer time alert
        const dueKey = `${dayKey}:${prayerKey}:due`;
        if (
          nowMs >= targetMs &&
          nowMs < targetMs + 75_000 &&
          !notifiedPrayerKeysRef.current.has(dueKey)
        ) {
          notifiedPrayerKeysRef.current.add(dueKey);
          triggerPrayerAlert(prayerKey, "due", targetTime);
        }
      }
    }, 25_000);
    return () => window.clearInterval(id);
  }, [prayerConfig, triggerPrayerAlert]);

  // Inactivity auto-lock timer when Master Vault PIN is enabled
  useEffect(() => {
    if (!localProfile.pinHash) {
      setVaultLocked(false);
      return;
    }
    const mins = localProfile.autoLockMinutes ?? 0;
    if (mins <= 0 || vaultLocked) return;

    let idleTimer: number | null = null;
    const resetTimer = () => {
      if (idleTimer) window.clearTimeout(idleTimer);
      idleTimer = window.setTimeout(() => setVaultLocked(true), mins * 60_000);
    };

    resetTimer();
    const events: Array<keyof WindowEventMap> = [
      "mousemove",
      "mousedown",
      "keydown",
      "touchstart",
      "scroll",
    ];
    events.forEach((ev) =>
      window.addEventListener(ev, resetTimer, { passive: true }),
    );
    return () => {
      if (idleTimer) window.clearTimeout(idleTimer);
      events.forEach((ev) => window.removeEventListener(ev, resetTimer));
    };
  }, [localProfile.pinHash, localProfile.autoLockMinutes, vaultLocked]);

  // Persist a note mutation to local/account IndexedDB; sync to cloud only when signed in
  const commitNote = useCallback(
    async (noteToSave: Note, autoFlush = true) => {
      setNotes((prev) => {
        const exists = prev.some((n) => n.id === noteToSave.id);
        const next = exists
          ? prev.map((n) => (n.id === noteToSave.id ? noteToSave : n))
          : [noteToSave, ...prev];
        return next.sort((a, b) => b.updatedAt - a.updatedAt);
      });

      if (!persistenceUserId) {
        setHasGuestEdits(true);
        return;
      }

      await Promise.all([
        echoDB.saveNote(persistenceUserId, noteToSave),
        echoDB.setSeededFlag(persistenceUserId),
      ]);
      if (authUser) {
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
      }
    },
    [persistenceUserId, authUser, isOnline, syncWithServer],
  );

  // Desktop Notification & Early/On-Time Reminder Popup scheduler (checks every 5s)
  useEffect(() => {
    if (booting || vaultLocked) return;

    const checkDueReminders = () => {
      const nowMs = Date.now();
      let notifiedSet: Set<string>;
      try {
        const raw = window.localStorage.getItem(NOTIFIED_REMINDERS_KEY);
        notifiedSet = new Set(raw ? (JSON.parse(raw) as string[]) : []);
      } catch {
        notifiedSet = new Set();
      }
      let changed = false;
      const triggeredAlerts: ActiveReminderPopup[] = [];
      let loudestTone: NotificationToneId | null = null;

      for (const n of notes) {
        if (n.deletedAt || n.archived || !n.dueAt || n.reminderDone) continue;

        const leadMinutes =
          n.notifyBeforeMinutes ??
          localProfile.defaultReminderLeadMinutes ??
          10;
        const leadMs = Math.max(0, leadMinutes) * 60_000;
        const earlyAt = n.dueAt - leadMs;

        // 1. Advance lead-time alert (e.g. 5m, 10m, or custom scheduled minutes before dueAt)
        if (leadMinutes > 0 && nowMs >= earlyAt && nowMs < n.dueAt) {
          const earlyKey = `${n.id}:${n.dueAt}:early:${leadMinutes}`;
          if (!notifiedSet.has(earlyKey)) {
            notifiedSet.add(earlyKey);
            changed = true;
            const minsLeft = Math.max(
              1,
              Math.round((n.dueAt - nowMs) / 60_000),
            );
            const tone =
              n.notificationTone ?? localProfile.notificationTone ?? "chime";
            if (!loudestTone) loudestTone = tone;

            triggeredAlerts.push({
              key: earlyKey,
              note: n,
              phase: "early",
              leadMinutes,
              triggeredAt: nowMs,
            });

            const previewText = n.isEncrypted
              ? "Encrypted reminder — click Open to unlock and read."
              : stripSnippetForPopup(n.content || "");
            const pal = resolvePalette(n.color, customPalettes);
            sendDesktopReminderPopup({
              key: earlyKey,
              noteId: n.id,
              title: n.title || "Scheduled Reminder",
              preview: previewText,
              category: n.category,
              phase: "early",
              leadMinutes,
              dueAt: n.dueAt,
              swatch: pal.swatch,
              isDark: theme === "dark",
              isEncrypted: n.isEncrypted,
            });

            if (
              localProfile.notificationsEnabled &&
              typeof Notification !== "undefined" &&
              Notification.permission === "granted"
            ) {
              try {
                const body = n.isEncrypted
                  ? `${n.title || "Scheduled note"} · in ${minsLeft} min`
                  : `${n.title || "Scheduled reminder"} · in ${minsLeft} min`;
                const notif = new Notification("EchoFlow Upcoming Reminder", {
                  body,
                  icon: "/pwa-192x192.png",
                  requireInteraction: true,
                  silent: tone === "silent",
                });
                notif.onclick = () => {
                  window.focus();
                  if (!n.isEncrypted || decryptedMap[n.id] !== undefined) {
                    setOverviewNoteId(null);
                    setEditingNoteId(null);
                    setReminderEditorNoteId(n.id);
                  } else {
                    setOverviewNoteId(n.id);
                  }
                  notif.close();
                };
              } catch {
                // Ignore OS notification errors
              }
            }
          }
        }

        // 2. Exact due-time alert
        if (nowMs >= n.dueAt) {
          const dueKey = `${n.id}:${n.dueAt}:due`;
          if (!notifiedSet.has(dueKey)) {
            notifiedSet.add(dueKey);
            changed = true;
            const tone =
              n.notificationTone ?? localProfile.notificationTone ?? "chime";
            if (!loudestTone) loudestTone = tone;

            triggeredAlerts.push({
              key: dueKey,
              note: n,
              phase: "due",
              leadMinutes,
              triggeredAt: nowMs,
            });

            const previewText = n.isEncrypted
              ? "Encrypted reminder — click Open to unlock and read."
              : stripSnippetForPopup(n.content || "");
            const pal = resolvePalette(n.color, customPalettes);
            sendDesktopReminderPopup({
              key: dueKey,
              noteId: n.id,
              title: n.title || "Scheduled Reminder",
              preview: previewText,
              category: n.category,
              phase: "due",
              leadMinutes,
              dueAt: n.dueAt,
              swatch: pal.swatch,
              isDark: theme === "dark",
              isEncrypted: n.isEncrypted,
            });

            if (
              localProfile.notificationsEnabled &&
              typeof Notification !== "undefined" &&
              Notification.permission === "granted"
            ) {
              try {
                const notif = new Notification("EchoFlow Reminder Due", {
                  body: n.title || "Scheduled reminder",
                  icon: "/pwa-192x192.png",
                  requireInteraction: true,
                  silent: tone === "silent",
                });
                notif.onclick = () => {
                  window.focus();
                  if (!n.isEncrypted || decryptedMap[n.id] !== undefined) {
                    setOverviewNoteId(null);
                    setEditingNoteId(null);
                    setReminderEditorNoteId(n.id);
                  } else {
                    setOverviewNoteId(n.id);
                  }
                  notif.close();
                };
              } catch {
                // Ignore OS notification errors
              }
            }
          }

          // Advance recurring reminder to its next future occurrence
          if (n.recurrence === "daily" || n.recurrence === "weekly") {
            const stepMs =
              n.recurrence === "daily"
                ? 24 * 60 * 60 * 1000
                : 7 * 24 * 60 * 60 * 1000;
            let nextDue = n.dueAt;
            while (nextDue <= nowMs) {
              nextDue += stepMs;
            }
            void commitNote(
              {
                ...n,
                dueAt: nextDue,
                reminderDone: false,
                updatedAt: nowMs,
                dirty: true,
              },
              true,
            );
          }
        }
      }

      if (loudestTone && !isInQuietHours(localProfile)) {
        soundscapeEngine.playNotificationTone(loudestTone);
      }

      if (triggeredAlerts.length > 0) {
        setActiveReminderPopups((prev) => {
          const existing = new Set(prev.map((p) => p.key));
          const fresh = triggeredAlerts.filter((a) => !existing.has(a.key));
          return fresh.length > 0 ? [...fresh, ...prev].slice(0, 6) : prev;
        });
      }

      if (changed) {
        try {
          const trimmed = Array.from(notifiedSet).slice(-180);
          window.localStorage.setItem(
            NOTIFIED_REMINDERS_KEY,
            JSON.stringify(trimmed),
          );
        } catch {
          // Ignore storage failure
        }
      }
    };

    checkDueReminders();
    const timer = window.setInterval(checkDueReminders, 5_000);
    return () => window.clearInterval(timer);
  }, [
    booting,
    vaultLocked,
    notes,
    decryptedMap,
    customPalettes,
    theme,
    localProfile.notificationsEnabled,
    localProfile.notificationTone,
    localProfile.defaultReminderLeadMinutes,
    localProfile.quietHoursEnabled,
    localProfile.quietHoursStart,
    localProfile.quietHoursEnd,
    commitNote,
  ]);

  const handleCreateNote = async (
    category = "Ideas",
    title = "",
    content = "",
    asDraft = false,
    extraFields?: Partial<
      Pick<
        Note,
        | "boardStatus"
        | "dueAt"
        | "recurrence"
        | "tags"
        | "color"
        | "font"
        | "wordGoal"
      >
    >,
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
      tags: extraFields?.tags ?? [],
      color:
        extraFields?.color ??
        colorFilter ??
        matchedFolder?.color ??
        (category === "Ideas"
          ? localProfile.defaultNoteColor
          : paletteByCategory[category]) ??
        localProfile.defaultNoteColor,
      font: extraFields?.font ?? localProfile.defaultEditorFont ?? "sans",
      fontSize: localProfile.defaultEditorFontSize ?? 16,
      lineHeight: 1.72,
      paperTexture: localProfile.defaultPaperTexture ?? "minimal",
      wordGoal: extraFields?.wordGoal,
      pinned: false,
      archived: false,
      isDraft: asDraft,
      boardStatus: extraFields?.boardStatus ?? "todo",
      dueAt: extraFields?.dueAt,
      recurrence: extraFields?.recurrence ?? "none",
      isEncrypted: false,
      attachments: [],
      createdAt: now,
      updatedAt: now,
      dirty: true,
    };
    await commitNote(fresh, true);
    setOverviewNoteId(null);
    if (extraFields?.boardStatus || extraFields?.tags?.includes("todo")) {
      setEditingNoteId(null);
      setReminderEditorNoteId(fresh.id);
    } else {
      setReminderEditorNoteId(null);
      openNoteTab(fresh.id);
    }
    setMobileMenuOpen(false);
  };

  const handleOpenDailyNote = (date: Date) => {
    const label = date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
    const targetTitle = `Daily Note — ${label}`;
    const existing = notes.find(
      (n) =>
        !n.deletedAt &&
        n.title.trim().toLowerCase() === targetTitle.toLowerCase(),
    );
    if (existing) {
      setOverviewNoteId(null);
      openNoteTab(existing.id);
      return;
    }
    const targetCategory =
      folders.find((f) => f.name === "Daily")?.name ??
      folders.find((f) => f.name === "Journal")?.name ??
      folders[0]?.name ??
      "Ideas";
    const templateBody = [
      `## Focus for ${label}`,
      "- [ ] Top priority",
      "- [ ] Deep work block",
      "",
      "## Notes & Reflections",
      "",
    ].join("\n");
    void handleCreateNote(targetCategory, targetTitle, templateBody, false, {
      tags: ["daily"],
    });
  };

  const handleOpenGlobalFlashcards = () => {
    const cards = extractFlashcardsFromNotes(
      notes.filter((n) => !n.deletedAt && !n.archived),
      decryptedMap,
    );
    if (cards.length === 0) {
      notify(
        'Add flashcards to any note using "Question :: Answer" or ":::toggle Question".',
      );
      return;
    }
    setFlashcardTarget({
      cards,
      title: "All Workspace Flashcards",
    });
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
      closeNoteTab(note.id);
      if (reminderEditorNoteId === note.id) setReminderEditorNoteId(null);
      notify(`Moved "${note.title}" to Trash (restorable for 30 days).`);
      return;
    }

    setNotes((prev) => prev.filter((n) => n.id !== note.id));
    setOverviewNoteId(null);
    closeNoteTab(note.id);
    if (reminderEditorNoteId === note.id) setReminderEditorNoteId(null);
    notify(`Permanently deleted "${note.title}".`);

    if (!persistenceUserId) {
      setHasGuestEdits(true);
      return;
    }

    await Promise.all([
      echoDB.deleteNote(persistenceUserId, note.id),
      echoDB.setSeededFlag(persistenceUserId),
    ]);
    if (authUser) {
      await echoDB.enqueueSync(authUser.id, {
        id: note.id,
        action: "delete",
        updatedAt: Date.now(),
      });
      const q = await echoDB.getSyncQueue(authUser.id);
      setPendingCount(q.length);
      if (isOnline) void syncWithServer(true);
    }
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
    if (!persistenceUserId) {
      setHasGuestEdits(true);
      return;
    }
    await echoDB.setSeededFlag(persistenceUserId);
    for (const n of trashed) {
      await echoDB.deleteNote(persistenceUserId, n.id);
      if (authUser) {
        await echoDB.enqueueSync(authUser.id, {
          id: n.id,
          action: "delete",
          updatedAt: Date.now(),
        });
      }
    }
    if (authUser) {
      const q = await echoDB.getSyncQueue(authUser.id);
      setPendingCount(q.length);
      if (isOnline) void syncWithServer(true);
    }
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
    if (persistenceUserId) {
      await echoDB.saveNotesBulk(persistenceUserId, reindexed);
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
        openNoteTab(found.id);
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
    const vars = buildTemplateVariables({
      folder: tpl.folderHint || tpl.category,
      author: activeDisplayName || "Me",
    });
    const fresh: Note = {
      id: `note-${now}-${Math.random().toString(36).slice(2, 7)}`,
      title: tpl.buildTitle(vars),
      content: tpl.buildContent(vars),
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
      coverId: tpl.coverId,
      iconKey: tpl.iconKey,
      isEncrypted: false,
      attachments: [],
      createdAt: now,
      updatedAt: now,
      dirty: true,
    };
    await commitNote(fresh, true);
    setOverviewNoteId(null);
    openNoteTab(fresh.id);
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
        color: matchedFolder?.color ?? localProfile.defaultNoteColor ?? "amber",
        font: localProfile.defaultEditorFont ?? "sans",
        fontSize: localProfile.defaultEditorFontSize ?? 16,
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
    iconKey?: string;
    parentId?: string;
    previousName?: string;
  }) => {
    const isEditing = Boolean(data.id);
    const folder: NoteFolder = isEditing
      ? {
          id: data.id!,
          name: data.name,
          color: data.color,
          customHex: data.customHex,
          iconKey: data.iconKey,
          parentId: data.parentId || undefined,
          createdAt:
            folders.find((f) => f.id === data.id)?.createdAt ?? Date.now(),
        }
      : {
          id: `folder-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          name: data.name,
          color: data.color,
          customHex: data.customHex,
          iconKey: data.iconKey,
          parentId: data.parentId || undefined,
          createdAt: Date.now(),
        };

    setFolders((prev) =>
      isEditing
        ? prev.map((f) => (f.id === folder.id ? folder : f))
        : [...prev, folder],
    );
    if (folder.parentId) {
      setExpandedFolderIds((prev) => {
        const next = new Set(prev);
        next.add(folder.parentId!);
        return next;
      });
    }

    if (persistenceUserId) {
      await Promise.all([
        echoDB.saveFolder(persistenceUserId, folder),
        echoDB.setSeededFlag(persistenceUserId),
      ]);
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
    // Reparent direct children to the deleted folder's parent so no sub-folders are orphaned
    const updatedFolders = folders
      .filter((f) => f.id !== folder.id)
      .map((f) =>
        f.parentId === folder.id ? { ...f, parentId: folder.parentId } : f,
      );
    setFolders(updatedFolders);
    if (persistenceUserId) {
      await Promise.all([
        echoDB.deleteFolder(persistenceUserId, folder.id),
        echoDB.saveFoldersBulk(persistenceUserId, updatedFolders),
        echoDB.setSeededFlag(persistenceUserId),
      ]);
    } else {
      setHasGuestEdits(true);
    }

    const fallbackName =
      updatedFolders.find((f) => f.name === "Ideas")?.name ??
      updatedFolders[0]?.name ??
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
    incomingFolders: NoteFolder[] = [],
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

    const nextFolderMap = new Map(folders.map((f) => [f.id, f]));
    for (const f of incomingFolders) {
      if (f.id && f.name && !nextFolderMap.has(f.id)) {
        nextFolderMap.set(f.id, f);
      }
    }
    const mergedFolders = Array.from(nextFolderMap.values()).sort(
      (a, b) => a.createdAt - b.createdAt,
    );
    setFolders(mergedFolders);

    if (!persistenceUserId) {
      setCustomPalettes((prev) => {
        const map = new Map(prev.map((p) => [p.id, p]));
        incomingPalettes.forEach((p) => map.set(p.id, p));
        return Array.from(map.values());
      });
      setHasGuestEdits(true);
      return;
    }

    for (const p of incomingPalettes) {
      await echoDB.saveCustomPalette(persistenceUserId, p);
    }
    await Promise.all([
      echoDB.saveNotesBulk(persistenceUserId, sortedMerged),
      echoDB.saveFoldersBulk(persistenceUserId, mergedFolders),
    ]);
    const updatedPalettes = await echoDB.getCustomPalettes(persistenceUserId);
    setCustomPalettes(updatedPalettes);
    if (authUser) {
      const q = await echoDB.getSyncQueue(authUser.id);
      setPendingCount(q.length);
      if (isOnline) void syncWithServer(true);
    }
  };

  // Derived folder counts, nested hierarchy, tags, active/draft/archived/trash splits, and filtered notes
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
    () =>
      liveNotes.filter(
        (n) => Boolean(n.dueAt) && !n.archived && !n.reminderDone,
      ).length,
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
  const encryptedCount = useMemo(
    () => liveNotes.filter((n) => n.isEncrypted).length,
    [liveNotes],
  );
  const vaultStorageLabel = useMemo(() => {
    try {
      const bytes = new Blob([JSON.stringify(notes)]).size;
      if (bytes < 1024) return `${bytes} B`;
      if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
      return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
    } catch {
      return "—";
    }
  }, [notes]);

  const ambientMood: "notes" | "reminders" | "focus" = useMemo(() => {
    if (showSoundscapes || timerRunning) return "focus";
    if (navFilter === "reminders" || navFilter === "habits") return "reminders";
    return "notes";
  }, [showSoundscapes, timerRunning, navFilter]);

  const folderCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const n of activeNotes) {
      const c = n.category || "General";
      map.set(c, (map.get(c) ?? 0) + 1);
    }
    return map;
  }, [activeNotes]);

  // Nested sub-folder lookup helpers
  const { rootFolders, childrenByParent, descendantNamesByFolderName } =
    useMemo(() => {
      const byId = new Map(folders.map((f) => [f.id, f]));
      const roots: NoteFolder[] = [];
      const childrenMap = new Map<string, NoteFolder[]>();

      for (const f of folders) {
        if (f.parentId && byId.has(f.parentId) && f.parentId !== f.id) {
          const list = childrenMap.get(f.parentId) ?? [];
          list.push(f);
          childrenMap.set(f.parentId, list);
        } else {
          roots.push(f);
        }
      }

      const collectNames = (
        folder: NoteFolder,
        visited = new Set<string>(),
      ): string[] => {
        if (visited.has(folder.id)) return [];
        visited.add(folder.id);
        const out = [folder.name];
        const kids = childrenMap.get(folder.id) ?? [];
        for (const kid of kids) {
          out.push(...collectNames(kid, visited));
        }
        return out;
      };

      const nameSetMap = new Map<string, Set<string>>();
      for (const f of folders) {
        nameSetMap.set(f.name, new Set(collectNames(f)));
      }

      return {
        rootFolders: roots,
        childrenByParent: childrenMap,
        descendantNamesByFolderName: nameSetMap,
      };
    }, [folders]);

  // Unique tags extracted across active notes
  const uniqueTags = useMemo(() => {
    const counts = new Map<string, number>();
    for (const n of activeNotes) {
      for (const t of n.tags) {
        const clean = t.trim();
        if (!clean) continue;
        counts.set(clean, (counts.get(clean) ?? 0) + 1);
      }
    }
    return Array.from(counts.entries()).sort(
      (a, b) => b[1] - a[1] || a[0].localeCompare(b[0]),
    );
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
    const basePool = decoyMode
      ? notes.filter(
          (n) =>
            !n.isEncrypted && !/^(personal|private|secret)$/i.test(n.category),
        )
      : notes;

    if (navFilter.startsWith("smart:")) {
      const targetId = navFilter.slice(6);
      const sv = (localProfile.smartViews ?? []).find((v) => v.id === targetId);
      if (sv) {
        return evaluateSmartView(sv, basePool).filter((n) => {
          if (colorFilter && n.color !== colorFilter) return false;
          if (
            tagFilter &&
            !n.tags.some((t) => t.toLowerCase() === tagFilter.toLowerCase())
          )
            return false;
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
      }
    }

    const list = basePool.filter((n) => {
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
            if (navFilter.startsWith("cat:")) {
              const targetCat = navFilter.slice(4);
              const allowed = descendantNamesByFolderName.get(targetCat);
              if (
                allowed ? !allowed.has(n.category) : n.category !== targetCat
              ) {
                return false;
              }
            }
          }
        }
      }
      if (colorFilter && n.color !== colorFilter) return false;
      if (
        tagFilter &&
        !n.tags.some((t) => t.toLowerCase() === tagFilter.toLowerCase())
      ) {
        return false;
      }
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
  }, [
    notes,
    decoyMode,
    localProfile.smartViews,
    navFilter,
    descendantNamesByFolderName,
    colorFilter,
    tagFilter,
    searchQuery,
    decryptedMap,
  ]);

  const overviewNote = useMemo(
    () => notes.find((n) => n.id === overviewNoteId) ?? null,
    [notes, overviewNoteId],
  );
  const editingNote = useMemo(
    () => notes.find((n) => n.id === editingNoteId) ?? null,
    [notes, editingNoteId],
  );

  const openNoteTab = useCallback((noteId: string) => {
    setEditingNoteId(noteId);
    setOpenTabIds((prev) => {
      const filtered = prev.filter((id) => id !== noteId);
      const next = [...filtered, noteId];
      return next.length > 5 ? next.slice(next.length - 5) : next;
    });
  }, []);

  const closeNoteTab = useCallback((noteId: string) => {
    setOpenTabIds((prev) => {
      const idx = prev.indexOf(noteId);
      const next = prev.filter((id) => id !== noteId);
      setEditingNoteId((cur) => {
        if (cur !== noteId) return cur;
        if (next.length === 0) return null;
        const fallbackIdx = Math.min(idx, next.length - 1);
        return next[Math.max(0, fallbackIdx)] ?? null;
      });
      return next;
    });
  }, []);

  const openTabsList = useMemo(
    () =>
      openTabIds
        .map((id) => notes.find((n) => n.id === id && !n.deletedAt))
        .filter((n): n is Note => Boolean(n)),
    [openTabIds, notes],
  );

  // Log completed Pomodoro work intervals into Focus Time Ledger & linked task
  const lastLoggedSessionRef = useRef(0);
  useEffect(() => {
    if (sessionsCompleted <= lastLoggedSessionRef.current) return;
    lastLoggedSessionRef.current = sessionsCompleted;
    if (timerLabel.toLowerCase().includes("break")) return;
    const mins = Math.max(1, Math.round(timerTotal / 60));
    const targetTask = linkedFocusTaskId
      ? notes.find((n) => n.id === linkedFocusTaskId && !n.deletedAt)
      : undefined;

    const ledgerEntry: FocusLogEntry = {
      id: `flog-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      taskId: targetTask?.id ?? null,
      noteId: targetTask?.id ?? editingNoteId ?? null,
      taskTitle: targetTask?.title,
      folder: targetTask?.category || "General",
      intention: sessionIntention.trim() || undefined,
      minutes: mins,
      distractions: distractionsCount,
      completedAt: Date.now(),
    };
    setFocusLog((prev) => [ledgerEntry, ...prev]);
    void echoDB.saveFocusLogEntry(
      persistenceUserId ?? LOCAL_VAULT_ID,
      ledgerEntry,
    );
    setDistractionsCount(0);

    if (!targetTask) {
      notify(`Logged ${mins}m Deep Work session to Focus Ledger.`);
      return;
    }
    void commitNote(
      {
        ...targetTask,
        pomodoroCount: (targetTask.pomodoroCount ?? 0) + 1,
        focusMinutes: (targetTask.focusMinutes ?? 0) + mins,
        updatedAt: Date.now(),
        dirty: true,
      },
      true,
    );
    notify(`Logged +1 Pomodoro (${mins}m) to "${targetTask.title}".`);
  }, [
    sessionsCompleted,
    timerLabel,
    timerTotal,
    linkedFocusTaskId,
    notes,
    commitNote,
    notify,
    sessionIntention,
    distractionsCount,
    persistenceUserId,
  ]);

  // Auto-lock inactivity timer
  useEffect(() => {
    const mins = localProfile.autoLockMinutes ?? 0;
    if (!mins || !localProfile.pinHash || vaultLocked) return;
    let timerId = window.setTimeout(() => setVaultLocked(true), mins * 60_000);
    const reset = () => {
      window.clearTimeout(timerId);
      timerId = window.setTimeout(() => setVaultLocked(true), mins * 60_000);
    };
    const events: Array<keyof WindowEventMap> = [
      "pointerdown",
      "keydown",
      "scroll",
    ];
    events.forEach((ev) =>
      window.addEventListener(ev, reset, { passive: true }),
    );
    return () => {
      window.clearTimeout(timerId);
      events.forEach((ev) => window.removeEventListener(ev, reset));
    };
  }, [localProfile.autoLockMinutes, localProfile.pinHash, vaultLocked]);

  // Mirror unencrypted notes as local .md files in a user-selected desktop folder
  const syncMirrorFolderNow = useCallback(
    async (explicitFolder?: string) => {
      const targetFolder = (
        explicitFolder ??
        localProfile.mirrorFolderPath ??
        ""
      ).trim();
      if (!targetFolder || !isDesktopApp()) {
        return { ok: false, error: "No mirror folder selected" };
      }
      const files = liveNotes
        .filter((n) => !n.isEncrypted)
        .map((n) => {
          const safeSlug =
            (n.title || "untitled")
              .replace(/[<>:"/\\|?*\u0000-\u001F]/g, "")
              .replace(/\s+/g, "-")
              .slice(0, 60)
              .replace(/^-+|-+$/g, "") || "note";
          const shortId = n.id.slice(-6);
          const fmLines = [
            "---",
            `title: "${(n.title || "Untitled").replace(/"/g, '\\"')}"`,
            `folder: "${(n.category || "Ideas").replace(/"/g, '\\"')}"`,
            n.tags.length > 0
              ? `tags: [${n.tags.map((t) => `"${t}"`).join(", ")}]`
              : null,
            `updatedAt: "${new Date(n.updatedAt).toISOString()}"`,
            n.dueAt ? `dueAt: "${new Date(n.dueAt).toISOString()}"` : null,
            "---",
            "",
          ].filter((l): l is string => l !== null);
          return {
            filename: `${safeSlug}__${shortId}.md`,
            content: `${fmLines.join("\n")}${n.content || ""}`,
          };
        });
      return syncDesktopMirrorVault(targetFolder, files);
    },
    [liveNotes, localProfile.mirrorFolderPath],
  );

  useEffect(() => {
    const folder = localProfile.mirrorFolderPath?.trim();
    if (!folder || !isDesktopApp() || booting) return;
    const t = window.setTimeout(() => {
      void syncMirrorFolderNow(folder);
    }, 1400);
    return () => window.clearTimeout(t);
  }, [booting, liveNotes, localProfile.mirrorFolderPath, syncMirrorFolderNow]);

  const reminderEditorNote = useMemo(
    () => notes.find((n) => n.id === reminderEditorNoteId) ?? null,
    [notes, reminderEditorNoteId],
  );

  const activeFolder = useMemo(() => {
    if (!navFilter.startsWith("cat:")) return null;
    const catName = navFilter.slice(4);
    return folders.find((f) => f.name === catName) ?? null;
  }, [navFilter, folders]);

  const activeHeading = useMemo(() => {
    if (navFilter === "all") return "All Notes";
    if (navFilter === "brief") return "Daily Brief";
    if (navFilter === "ramadan") return "Ramadan 2027";
    if (navFilter === "finance") return "Finance Planner";
    if (navFilter === "study") return "Study Hub";
    if (navFilter === "drafts") return "Drafts";
    if (navFilter === "pinned") return "Pinned";
    if (navFilter === "reminders") return "Reminders";
    if (navFilter === "habits") return "Habit Tracker";
    if (navFilter === "encrypted") return "Encrypted Vault";
    if (navFilter === "media") return "Media & Clips";
    if (navFilter === "archived") return "Archive";
    if (navFilter === "trash") return "Trash";
    return navFilter.startsWith("cat:") ? navFilter.slice(4) : "All Notes";
  }, [navFilter]);

  const isDark = theme === "dark";
  const activeDisplayName = authUser?.name || localProfile.displayName.trim();

  // Keep CSS accent & surface tint custom properties synced with localProfile
  useEffect(() => {
    applyProfileThemeVars(localProfile);
  }, [localProfile]);

  useEffect(() => {
    if (!showBackdropPopover) return;
    const onPointerDown = (e: MouseEvent) => {
      if (
        backdropPopoverRef.current &&
        !backdropPopoverRef.current.contains(e.target as Node)
      ) {
        setShowBackdropPopover(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setShowBackdropPopover(false);
    };
    window.addEventListener("mousedown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("mousedown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [showBackdropPopover]);

  useEffect(() => {
    if (!localProfile.autoSyncBackgroundWithSun) return;
    const tick = window.setInterval(() => setSolarNow(new Date()), 60_000);
    return () => window.clearInterval(tick);
  }, [localProfile.autoSyncBackgroundWithSun]);

  const solarMatch = useMemo(
    () =>
      resolveSolarBackground(
        solarNow,
        prayerConfig,
        localProfile.nightBackgroundId ?? "starlight-mirage",
      ),
    [solarNow, prayerConfig, localProfile.nightBackgroundId],
  );

  const activeBackgroundId: AnimatedBackgroundId =
    localProfile.autoSyncBackgroundWithSun
      ? solarMatch.backgroundId
      : (localProfile.backgroundId ?? "aurora-dawn");
  const activeBackgroundIntensity: BackgroundIntensity =
    localProfile.backgroundIntensity ?? "balanced";
  const hasAnimatedBg = activeBackgroundId !== "none";

  const flushLocalVaultSnapshot = useCallback(async () => {
    if (authUser) return;
    await Promise.all([
      echoDB.saveNotesBulk(LOCAL_VAULT_ID, notes),
      echoDB.saveFoldersBulk(LOCAL_VAULT_ID, folders),
      echoDB.setSeededFlag(LOCAL_VAULT_ID),
      ...customPalettes.map((p) => echoDB.saveCustomPalette(LOCAL_VAULT_ID, p)),
    ]);
  }, [authUser, notes, folders, customPalettes]);

  const handleCompleteWelcome = useCallback(
    (next: LocalProfile) => {
      const wasLocal = Boolean(localProfile.localAutoSave);
      const saved: LocalProfile = { ...next, onboarded: true };
      setLocalProfile(saved);
      setTheme(saved.theme);
      saveLocalProfile(saved);
      applyProfileThemeVars(saved);
      if (!wasLocal && saved.localAutoSave) {
        void flushLocalVaultSnapshot();
      }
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
    [
      notify,
      welcomeEditing,
      localProfile.localAutoSave,
      flushLocalVaultSnapshot,
    ],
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

  const handleUpdateProfile = useCallback(
    (next: LocalProfile) => {
      const enablingLocal =
        !localProfile.localAutoSave && Boolean(next.localAutoSave);
      const nextWorkMins = next.pomodoroWorkMinutes ?? 25;
      const prevWorkMins = localProfile.pomodoroWorkMinutes ?? 25;
      setLocalProfile(next);
      setTheme(next.theme);
      saveLocalProfile(next);
      applyProfileThemeVars(next);
      if (
        nextWorkMins !== prevWorkMins &&
        !timerRunning &&
        timerLabel === "Pomodoro"
      ) {
        setTimerTotal(nextWorkMins * 60);
        setTimerSeconds(nextWorkMins * 60);
      }
      if (enablingLocal) {
        void flushLocalVaultSnapshot();
      }
      if (
        next.autoCheckUpdates !== localProfile.autoCheckUpdates ||
        next.autoDownloadUpdates !== localProfile.autoDownloadUpdates
      ) {
        void syncDesktopUpdaterPrefs({
          autoCheckUpdates: next.autoCheckUpdates !== false,
          autoDownloadUpdates: next.autoDownloadUpdates !== false,
        });
      }
    },
    [
      localProfile.localAutoSave,
      localProfile.pomodoroWorkMinutes,
      localProfile.autoCheckUpdates,
      localProfile.autoDownloadUpdates,
      timerRunning,
      timerLabel,
      flushLocalVaultSnapshot,
    ],
  );

  // Sync updater toggles to Electron and listen for live update events
  useEffect(() => {
    void syncDesktopUpdaterPrefs({
      autoCheckUpdates: localProfile.autoCheckUpdates !== false,
      autoDownloadUpdates: localProfile.autoDownloadUpdates !== false,
    });
  }, [localProfile.autoCheckUpdates, localProfile.autoDownloadUpdates]);

  useEffect(() => {
    if (!isDesktopApp()) return;
    return subscribeDesktopUpdateEvents((evt) => {
      if (
        evt.status === "available" &&
        evt.version &&
        isNewerVersion(evt.version, APP_VERSION)
      ) {
        const cleanVer = evt.version.replace(/^v/i, "");
        setLiveUpdate((prev) => {
          if (prev?.version !== cleanVer) setUpdateBannerDismissed(false);
          return {
            status: "available",
            version: cleanVer,
            url: evt.url,
            canAutoInstall: true,
          };
        });
      } else if (evt.status === "downloading" && evt.version) {
        const cleanVer = evt.version.replace(/^v/i, "");
        setLiveUpdate({
          status: "downloading",
          version: cleanVer,
          percent:
            typeof evt.percent === "number"
              ? Math.round(evt.percent)
              : undefined,
          url: evt.url,
          canAutoInstall: true,
        });
      } else if (evt.status === "downloaded" && evt.version) {
        const cleanVer = evt.version.replace(/^v/i, "");
        setUpdateBannerDismissed(false);
        setLiveUpdate({
          status: "downloaded",
          version: cleanVer,
          percent: 100,
          url: evt.url,
          canAutoInstall: true,
        });
        notify(
          `EchoFlow v${cleanVer} is ready — restart to update without losing notes.`,
        );
      }
    });
  }, [notify]);

  // Automatic background GitHub release check (launch + every 30m + focus throttle)
  useEffect(() => {
    if (localProfile.autoCheckUpdates === false) return;
    let cancelled = false;
    const repo = (localProfile.githubRepo || DEFAULT_GITHUB_REPO)
      .trim()
      .replace(/^https?:\/\/github\.com\//i, "")
      .replace(/\/+$/, "");

    const runCheck = async (force = false) => {
      if (cancelled) return;
      const now = Date.now();
      if (!force && now - lastUpdateCheckRef.current < 10 * 60 * 1000) return;
      lastUpdateCheckRef.current = now;

      try {
        if (isDesktopApp()) {
          const desktopRes = await checkDesktopUpdates();
          if (cancelled) return;
          if (desktopRes.supported) {
            const ver = (desktopRes.version ?? "").replace(/^v/i, "");
            if (
              desktopRes.updateAvailable &&
              ver &&
              isNewerVersion(ver, APP_VERSION)
            ) {
              setLiveUpdate((prev) => {
                if (prev?.version !== ver) setUpdateBannerDismissed(false);
                return {
                  status: desktopRes.downloaded
                    ? "downloaded"
                    : desktopRes.downloading
                      ? "downloading"
                      : "available",
                  version: ver,
                  percent: desktopRes.percent,
                  url: desktopRes.url,
                  canAutoInstall: true,
                };
              });
            }
            return;
          }
        }

        if (!repo || !repo.includes("/") || !navigator.onLine) return;
        const response = await fetch(
          `https://api.github.com/repos/${repo}/releases/latest`,
          {
            headers: { Accept: "application/vnd.github+json" },
          },
        );
        if (!response.ok || cancelled) return;
        const data = (await response.json()) as {
          tag_name?: string;
          html_url?: string;
          body?: string;
        };
        const remoteVer = (data.tag_name ?? "").replace(/^v/i, "");
        if (remoteVer && isNewerVersion(remoteVer, APP_VERSION) && !cancelled) {
          setLiveUpdate((prev) => {
            if (prev?.version !== remoteVer) setUpdateBannerDismissed(false);
            return {
              status: "available",
              version: remoteVer,
              url:
                data.html_url || `https://github.com/${repo}/releases/latest`,
              notes:
                typeof data.body === "string"
                  ? data.body.trim().slice(0, 700)
                  : undefined,
              canAutoInstall: false,
            };
          });
        }
      } catch {
        // Stay silent when offline or rate-limited
      }
    };

    const bootTimer = window.setTimeout(() => void runCheck(true), 4000);
    const interval = window.setInterval(
      () => void runCheck(true),
      30 * 60 * 1000,
    );
    const onFocus = () => void runCheck(false);
    window.addEventListener("focus", onFocus);

    return () => {
      cancelled = true;
      window.clearTimeout(bootTimer);
      window.clearInterval(interval);
      window.removeEventListener("focus", onFocus);
    };
  }, [localProfile.autoCheckUpdates, localProfile.githubRepo]);

  // Automatically open "What's New" once whenever the user opens a newly updated version
  useEffect(() => {
    if (booting || vaultLocked || showWelcome) return;
    let lastSeen = "";
    try {
      lastSeen = window.localStorage.getItem(LAST_SEEN_VERSION_KEY) || "";
    } catch {
      return;
    }
    if (lastSeen === APP_VERSION) return;
    const timer = window.setTimeout(() => {
      setWhatsNewCustomNotes(undefined);
      setShowWhatsNew(true);
    }, 650);
    return () => window.clearTimeout(timer);
  }, [booting, vaultLocked, showWelcome]);

  const dismissWhatsNew = useCallback(() => {
    setShowWhatsNew(false);
    setWhatsNewCustomNotes(undefined);
    try {
      window.localStorage.setItem(LAST_SEEN_VERSION_KEY, APP_VERSION);
    } catch {
      // ignore storage errors
    }
  }, []);

  const handleInstallUpdateSafely = useCallback(
    (targetVersion?: string) => {
      const cleanVer = (
        targetVersion ||
        liveUpdate?.version ||
        APP_VERSION
      ).replace(/^v/i, "");
      setSettingsTab(null);
      setShowReleaseCarousel(false);
      setShowWhatsNew(false);
      setInstallingUpdate({ version: cleanVer, slow: false });

      // Persist latest local snapshot before closing for update
      try {
        flushLocalVaultSnapshot();
      } catch {
        // ignore snapshot failure
      }

      // Yield briefly so Windows repaints cleanly before Electron quits & runs NSIS
      window.setTimeout(() => {
        void installDesktopUpdate().then((ok) => {
          if (!ok) {
            setInstallingUpdate({ version: cleanVer, slow: true });
          }
        });
      }, 280);

      // Show gentle guidance if Windows installer takes longer than 7 seconds
      window.setTimeout(() => {
        setInstallingUpdate((prev) => (prev ? { ...prev, slow: true } : null));
      }, 7000);
    },
    [flushLocalVaultSnapshot, liveUpdate?.version],
  );

  const handleCreateReminder = useCallback(
    async (input: {
      title: string;
      details: string;
      dueAt: number;
      color: NoteColorKey;
      recurrence: RecurrenceRule;
      category: string;
      notificationTone: NotificationToneId;
      notifyBeforeMinutes?: number;
      priority?: "low" | "normal" | "high" | "urgent";
      pinned?: boolean;
      tags?: string[];
    }) => {
      const now = Date.now();
      const lead =
        input.notifyBeforeMinutes ??
        localProfile.defaultReminderLeadMinutes ??
        10;
      const mergedTags = Array.from(
        new Set([
          "reminder",
          ...(input.tags ?? [])
            .map((t) => t.trim().toLowerCase())
            .filter(Boolean),
        ]),
      );
      const fresh: Note = {
        id: `rem-${now}-${Math.random().toString(36).slice(2, 7)}`,
        title: input.title,
        content: input.details,
        category: input.category || "Work",
        tags: mergedTags,
        color: input.color,
        font: localProfile.defaultEditorFont ?? "sans",
        fontSize: localProfile.defaultEditorFontSize ?? 16,
        lineHeight: 1.72,
        pinned: Boolean(input.pinned),
        archived: false,
        isDraft: false,
        boardStatus: "todo",
        dueAt: input.dueAt,
        recurrence: input.recurrence,
        reminderDone: false,
        priority: input.priority ?? "normal",
        notificationTone: input.notificationTone,
        notifyBeforeMinutes: lead,
        isEncrypted: false,
        attachments: [],
        createdAt: now,
        updatedAt: now,
        dirty: true,
      };
      await commitNote(fresh, true);
      const timeLabel = new Date(input.dueAt).toLocaleTimeString([], {
        hour: "numeric",
        minute: "2-digit",
      });
      notify(
        lead > 0
          ? `Reminder set for ${timeLabel} (alerts ${lead}m early & on time).`
          : `Reminder scheduled for ${timeLabel}.`,
      );
    },
    [
      commitNote,
      localProfile.defaultEditorFont,
      localProfile.defaultEditorFontSize,
      localProfile.defaultReminderLeadMinutes,
      notify,
    ],
  );

  const openReminderOrTodoEditor = useCallback(
    (target: Note) => {
      if (target.isEncrypted && decryptedMap[target.id] === undefined) {
        setOverviewNoteId(target.id);
        notify("Unlock this encrypted item first.");
        return;
      }
      setOverviewNoteId(null);
      setEditingNoteId(null);
      setReminderEditorNoteId(target.id);
    },
    [decryptedMap, notify],
  );

  const openFullNotebookEditor = useCallback(
    (target: Note) => {
      if (target.isEncrypted && decryptedMap[target.id] === undefined) {
        setOverviewNoteId(target.id);
        notify("Unlock this encrypted note to edit it.");
        return;
      }
      setOverviewNoteId(null);
      setReminderEditorNoteId(null);
      openNoteTab(target.id);
    },
    [decryptedMap, notify, openNoteTab],
  );

  const handleTestReminderPopup = useCallback(() => {
    const now = Date.now();
    const lead = localProfile.defaultReminderLeadMinutes ?? 10;
    const tone = localProfile.notificationTone ?? "chime";
    const sampleNote: Note = liveNotes.find(
      (n) => Boolean(n.dueAt) && !n.reminderDone,
    ) ??
      liveNotes[0] ?? {
        id: `preview-${now}`,
        title: "Sample Reminder & To-Do Preview",
        content:
          "- [ ] Review sprint tasks\n- [ ] Reply to client notes\n\nWhen a scheduled reminder or task reaches your early alert time or due time, it pops up visibly on desktop even if EchoFlow is closed to the system tray.",
        category: "Reminders",
        tags: ["reminder"],
        color: localProfile.defaultNoteColor ?? "amber",
        font: "sans",
        fontSize: 16,
        lineHeight: 1.72,
        pinned: false,
        archived: false,
        dueAt: now + Math.max(1, lead) * 60_000,
        notifyBeforeMinutes: lead,
        isEncrypted: false,
        attachments: [],
        createdAt: now,
        updatedAt: now,
      };

    soundscapeEngine.playNotificationTone(tone);
    const previewKey = `test-${now}`;
    const previewAlert: ActiveReminderPopup = {
      key: previewKey,
      note: sampleNote,
      phase: lead > 0 ? "early" : "due",
      leadMinutes: lead,
      triggeredAt: now,
    };
    setActiveReminderPopups((prev) =>
      [previewAlert, ...prev.filter((p) => !p.key.startsWith("test-"))].slice(
        0,
        6,
      ),
    );

    const pal = resolvePalette(sampleNote.color, customPalettes);
    sendDesktopReminderPopup({
      key: previewKey,
      noteId: sampleNote.id,
      title: sampleNote.title || "Sample Reminder",
      preview: stripSnippetForPopup(sampleNote.content || ""),
      category: sampleNote.category,
      phase: previewAlert.phase,
      leadMinutes: lead,
      dueAt: sampleNote.dueAt ?? now,
      swatch: pal.swatch,
      isDark: theme === "dark",
      isEncrypted: sampleNote.isEncrypted,
    });

    if (typeof Notification !== "undefined") {
      if (Notification.permission === "default") {
        void Notification.requestPermission();
      }
      if (
        localProfile.notificationsEnabled &&
        Notification.permission === "granted"
      ) {
        try {
          new Notification("EchoFlow Reminder Preview", {
            body: sampleNote.title || "Scheduled reminder",
            icon: "/pwa-192x192.png",
            silent: false,
          });
        } catch {
          // Ignore OS notification errors
        }
      }
    }
  }, [
    liveNotes,
    customPalettes,
    theme,
    localProfile.defaultReminderLeadMinutes,
    localProfile.notificationTone,
    localProfile.defaultNoteColor,
    localProfile.notificationsEnabled,
  ]);

  const handleOpenPopupNote = useCallback(
    (alert: ActiveReminderPopup) => {
      setActiveReminderPopups((prev) =>
        prev.filter((p) => p.key !== alert.key),
      );
      dismissDesktopReminderPopup(alert.key);
      if (alert.key.startsWith("test-")) {
        setNavFilter("reminders");
        return;
      }
      const latest = notes.find((n) => n.id === alert.note.id) ?? alert.note;
      openReminderOrTodoEditor(latest);
    },
    [notes, openReminderOrTodoEditor],
  );

  const handleMarkPopupDone = useCallback(
    async (alert: ActiveReminderPopup) => {
      setActiveReminderPopups((prev) =>
        prev.filter((p) => p.key !== alert.key),
      );
      dismissDesktopReminderPopup(alert.key);
      if (alert.key.startsWith("test-")) {
        notify("Preview dismissed.");
        return;
      }
      const item = notes.find((n) => n.id === alert.note.id);
      if (!item) return;
      if (item.recurrence === "daily" || item.recurrence === "weekly") {
        const stepMs =
          item.recurrence === "daily"
            ? 24 * 60 * 60 * 1000
            : 7 * 24 * 60 * 60 * 1000;
        const base = Math.max(item.dueAt ?? Date.now(), Date.now());
        const nextDue = base + stepMs;
        await commitNote(
          {
            ...item,
            dueAt: nextDue,
            reminderDone: false,
            completedAt: Date.now(),
            updatedAt: Date.now(),
            dirty: true,
          },
          true,
        );
        notify(`Done! Next ${item.recurrence} reminder scheduled.`);
        return;
      }
      await commitNote(
        {
          ...item,
          reminderDone: true,
          boardStatus: "done",
          completedAt: Date.now(),
          updatedAt: Date.now(),
          dirty: true,
        },
        true,
      );
      notify(`Completed "${item.title}".`);
    },
    [notes, commitNote, notify],
  );

  const handleSnoozePopup = useCallback(
    async (alert: ActiveReminderPopup, minutes: number) => {
      setActiveReminderPopups((prev) =>
        prev.filter((p) => p.key !== alert.key),
      );
      dismissDesktopReminderPopup(alert.key);
      if (alert.key.startsWith("test-")) {
        notify(`Preview snoozed +${minutes}m.`);
        return;
      }
      const item = notes.find((n) => n.id === alert.note.id);
      if (!item) return;
      const nextDue = Date.now() + minutes * 60_000;
      const currentLead =
        item.notifyBeforeMinutes ??
        localProfile.defaultReminderLeadMinutes ??
        10;
      await commitNote(
        {
          ...item,
          dueAt: nextDue,
          notifyBeforeMinutes:
            minutes <= currentLead ? 0 : item.notifyBeforeMinutes,
          reminderDone: false,
          updatedAt: Date.now(),
          dirty: true,
        },
        true,
      );
      notify(
        `Snoozed "${item.title}" to ${new Date(nextDue).toLocaleTimeString([], {
          hour: "numeric",
          minute: "2-digit",
        })}.`,
      );
    },
    [notes, commitNote, notify, localProfile.defaultReminderLeadMinutes],
  );

  // Listen to actions sent from Electron's floating always-on-top Windows popup window
  const desktopActionHandlersRef = useRef({
    notes,
    openReminderOrTodoEditor,
    handleMarkPopupDone,
    handleSnoozePopup,
  });
  desktopActionHandlersRef.current = {
    notes,
    openReminderOrTodoEditor,
    handleMarkPopupDone,
    handleSnoozePopup,
  };

  useEffect(() => {
    return subscribeDesktopReminderActions((act) => {
      const {
        notes: curNotes,
        openReminderOrTodoEditor: openItem,
        handleMarkPopupDone: markDone,
        handleSnoozePopup: snooze,
      } = desktopActionHandlersRef.current;

      setActiveReminderPopups((prev) => prev.filter((p) => p.key !== act.key));
      if (act.action === "dismiss") return;

      const found = curNotes.find((n) => n.id === act.noteId);
      if (act.action === "open") {
        if (act.key.startsWith("test-") || !found) {
          setNavFilter("reminders");
          return;
        }
        openItem(found);
        return;
      }
      if (!found && !act.key.startsWith("test-")) return;
      const syntheticAlert: ActiveReminderPopup = {
        key: act.key,
        note: found ?? ({ id: act.noteId } as Note),
        phase: "due",
        leadMinutes: 0,
        triggeredAt: Date.now(),
      };
      if (act.action === "done") {
        void markDone(syntheticAlert);
      } else if (act.action === "snooze") {
        void snooze(syntheticAlert, act.snoozeMinutes ?? 10);
      }
    });
  }, []);

  const handleToggleDesktopNotifications = useCallback(async () => {
    if (localProfile.notificationsEnabled) {
      handleUpdateProfile({ ...localProfile, notificationsEnabled: false });
      notify("Desktop reminder alerts turned off.");
      return;
    }
    if (typeof Notification !== "undefined") {
      let perm = Notification.permission;
      if (perm === "default") {
        perm = await Notification.requestPermission();
      }
      if (perm !== "granted") {
        notify(
          "OS notification permission denied; in-app alerts & tones will still play.",
        );
      }
    }
    handleUpdateProfile({ ...localProfile, notificationsEnabled: true });
    notify("Reminder alerts & sound tones enabled.");
  }, [localProfile, handleUpdateProfile, notify]);

  // Gentle, non-intrusive Creator Support popup after dwell time (at most once per session unless dismissed)
  useEffect(() => {
    if (booting || vaultLocked || showWelcome) return;
    try {
      if (
        window.localStorage.getItem(SUPPORT_DISMISSED_KEY) === "1" ||
        window.sessionStorage.getItem(SUPPORT_DISMISSED_KEY) === "1"
      ) {
        return;
      }
    } catch {
      // ignore storage errors
    }

    const timer = window.setTimeout(() => {
      try {
        window.sessionStorage.setItem(SUPPORT_DISMISSED_KEY, "1");
      } catch {
        // ignore
      }
      setShowSupportModal(true);
    }, 35_000);
    return () => window.clearTimeout(timer);
  }, [booting, vaultLocked, showWelcome]);

  // Android hardware Back button closes top-most sheet/modal/editor before exiting
  const androidBackRef = useRef<() => boolean>(() => false);
  androidBackRef.current = () => {
    if (booting) {
      setBooting(false);
      return true;
    }
    if (showWhatsNew) {
      dismissWhatsNew();
      return true;
    }
    if (showReleaseCarousel) {
      setShowReleaseCarousel(false);
      return true;
    }
    if (showSupportModal) {
      setShowSupportModal(false);
      return true;
    }
    if (reminderEditorNoteId) {
      setReminderEditorNoteId(null);
      return true;
    }
    if (flashcardTarget) {
      setFlashcardTarget(null);
      return true;
    }
    if (thinkTarget) {
      setThinkTarget(null);
      return true;
    }
    if (shareTarget) {
      setShareTarget(null);
      return true;
    }
    if (encryptTarget) {
      setEncryptTarget(null);
      return true;
    }
    if (folderModalState.open) {
      setFolderModalState({ open: false, editing: null });
      return true;
    }
    if (showTemplates) {
      setShowTemplates(false);
      return true;
    }
    if (showImportModal) {
      setShowImportModal(false);
      return true;
    }
    if (showSyncModal) {
      setShowSyncModal(false);
      return true;
    }
    if (showSoundscapes) {
      setShowSoundscapes(false);
      return true;
    }
    if (showScratchpad) {
      setShowScratchpad(false);
      return true;
    }
    if (showCommandPalette) {
      setShowCommandPalette(false);
      return true;
    }
    if (showVaultTransfer) {
      setShowVaultTransfer(false);
      return true;
    }
    if (webClipperData.open) {
      setWebClipperData({ open: false, initial: null });
      return true;
    }
    if (authModalMode) {
      setAuthModalMode(null);
      return true;
    }
    if (settingsTab) {
      setSettingsTab(null);
      return true;
    }
    if (overviewNoteId) {
      setOverviewNoteId(null);
      return true;
    }
    if (mobileMenuOpen) {
      setMobileMenuOpen(false);
      return true;
    }
    if (editingNoteId) {
      setEditingNoteId(null);
      return true;
    }
    if (navFilter !== "all") {
      setNavFilter("all");
      return true;
    }
    return false;
  };

  useEffect(() => {
    return subscribeAndroidBackButton(() => androidBackRef.current());
  }, []);

  return (
    <MotionConfig reducedMotion={localProfile.reduceMotion ? "always" : "user"}>
      <motion.div
        animate={
          booting ? { scale: 0.985, opacity: 0.92 } : { scale: 1, opacity: 1 }
        }
        transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
        className="relative h-dvh w-full overflow-hidden flex bg-[var(--echo-bg-light)] dark:bg-[var(--echo-bg-dark)] text-[#14161A] dark:text-[#F1F3F5]"
      >
        {/* Global Live Animated Background Layer */}
        {hasAnimatedBg && (
          <AnimatedBackground
            backgroundId={activeBackgroundId}
            intensity={activeBackgroundIntensity}
            isDark={isDark}
            reduceMotion={localProfile.reduceMotion}
            className="absolute inset-0 z-0 pointer-events-none overflow-hidden"
          />
        )}
        {/* Animated Boot Loader */}
        <AnimatePresence>
          {booting && (
            <BootLoader
              startupSoundEnabled={localProfile.startupSoundEnabled !== false}
              startupSoundId={localProfile.startupSoundId ?? "aurora-bloom"}
              onChangeStartupSound={(soundId: StartupSoundId) => {
                const next = {
                  ...localProfile,
                  startupSoundId: soundId,
                  startupSoundEnabled: soundId !== "off",
                };
                setLocalProfile(next);
                saveLocalProfile(next);
              }}
              onSkip={() => setBooting(false)}
            />
          )}
        </AnimatePresence>

        {/* Master Vault PIN Lock Overlay */}
        <AnimatePresence>
          {!booting && vaultLocked && localProfile.pinHash && (
            <VaultLockScreen
              displayName={activeDisplayName}
              pinSalt={localProfile.pinSalt}
              pinHash={localProfile.pinHash}
              decoyPinSalt={localProfile.decoyPinSalt}
              decoyPinHash={localProfile.decoyPinHash}
              onUnlock={() => {
                setDecoyMode(false);
                setVaultLocked(false);
                notify("Vault unlocked.");
              }}
              onUnlockDecoy={() => {
                setDecoyMode(true);
                setVaultLocked(false);
                notify("Workspace unlocked.");
              }}
            />
          )}
        </AnimatePresence>

        {/* First-Launch Welcome & Color Customizer */}
        <AnimatePresence>
          {!booting && !vaultLocked && showWelcome && (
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
              notes={notes}
              folders={folders}
              customPalettes={customPalettes}
              prayerConfig={prayerConfig}
              onUpdateProfile={handleUpdateProfile}
              onChangeViewMode={setViewMode}
              onChangeDailyWordGoal={setDailyWordGoal}
              onOpenAuth={(mode) => setAuthModalMode(mode)}
              onSignOut={() => void handleSignOut()}
              onLockNow={() => setVaultLocked(true)}
              onImportVault={handleImportVault}
              onNotify={notify}
              onReopenWelcome={() => {
                setWelcomeEditing(true);
                setShowWelcome(true);
              }}
              onOpenSupport={() => setShowSupportModal(true)}
              onTestReminderPopup={handleTestReminderPopup}
              onSyncMirrorNow={async () => {
                const res = await syncMirrorFolderNow();
                if (res.ok) {
                  notify(`Mirrored ${res.count ?? 0} notes as .md files.`);
                } else {
                  notify(res.error || "Could not mirror notes to folder.");
                }
              }}
              onEmptyTrash={handleEmptyTrash}
              onClearReminderCache={() => {
                try {
                  window.localStorage.removeItem(NOTIFIED_REMINDERS_KEY);
                } catch {
                  // ignore storage failure
                }
                notify("Reminder alert history cache cleared.");
              }}
              onOpenReleaseCarousel={() => setShowReleaseCarousel(true)}
              onOpenWhatsNew={() => {
                setWhatsNewCustomNotes(undefined);
                setShowWhatsNew(true);
              }}
              onInstallUpdate={handleInstallUpdateSafely}
              onClose={() => setSettingsTab(null)}
            />
          )}
        </AnimatePresence>

        {/* Always-On-Top Floating Sticky Note */}
        {stickyNoteId &&
          (() => {
            const sNote = notes.find(
              (n) => n.id === stickyNoteId && !n.deletedAt,
            );
            if (!sNote) return null;
            const sContent = sNote.isEncrypted
              ? (decryptedMap[sNote.id] ?? "")
              : sNote.content;
            return (
              <FloatingStickyNote
                note={sNote}
                content={sContent}
                isDark={isDark}
                onChangeContent={(id, nextContent) => {
                  const target = notes.find((n) => n.id === id);
                  if (!target) return;
                  void handleSaveEditorDraft(
                    { ...target, updatedAt: Date.now(), dirty: true },
                    nextContent,
                  );
                }}
                onOpenFullEditor={(n) => {
                  setStickyNoteId(null);
                  openNoteTab(n.id);
                }}
                onNotify={notify}
                onClose={() => setStickyNoteId(null)}
              />
            );
          })()}

        {/* Mobile Sidebar Backdrop */}
        {mobileMenuOpen && (
          <div
            className="fixed inset-0 z-30 bg-black/50 lg:hidden"
            onClick={() => setMobileMenuOpen(false)}
          />
        )}

        {/* Left Command Rail — Minimal Obsidian / Warm Paper Architecture */}
        <aside
          onMouseLeave={() => setSidebarTooltip(null)}
          className={`fixed lg:relative inset-y-0 left-0 z-30 shrink-0 flex flex-col pt-safe pb-safe pl-safe border-r transition-[width,transform] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] no-print ${
            sidebarCollapsed
              ? "w-[260px] lg:w-[68px]"
              : "w-[260px] sm:w-[248px]"
          } ${
            hasAnimatedBg
              ? isDark
                ? "bg-[#090B0F]/86 border-white/[0.08] backdrop-blur-2xl"
                : "bg-[#F6F5F1]/88 border-black/[0.08] backdrop-blur-2xl"
              : isDark
                ? "bg-[#0B0D11] border-white/[0.07]"
                : "bg-[#F5F4F0] border-black/[0.08]"
          } ${
            mobileMenuOpen
              ? "translate-x-0"
              : "-translate-x-full lg:translate-x-0"
          }`}
        >
          {/* Minimal Brand Header + Single Signature Toggle */}
          <div
            className={`flex flex-col shrink-0 ${
              sidebarCollapsed
                ? "lg:items-center lg:py-3.5 lg:gap-3 px-4 py-4"
                : "px-4 pt-4 pb-3"
            }`}
          >
            <div
              className={`flex items-center w-full ${
                sidebarCollapsed
                  ? "lg:justify-center justify-between"
                  : "justify-between gap-2"
              }`}
            >
              <button
                type="button"
                title="EchoFlow Home"
                onClick={() => {
                  setEditingNoteId(null);
                  setNavFilter("all");
                  setColorFilter(null);
                  setSearchQuery("");
                  setSidebarTooltip(null);
                }}
                className={`flex items-center gap-2.5 text-left cursor-pointer group min-w-0 ${
                  sidebarCollapsed ? "lg:gap-0 lg:justify-center" : ""
                }`}
              >
                <span className="flex h-9 w-9 items-center justify-center rounded-xl shrink-0 bg-black/[0.05] dark:bg-white/[0.06] group-hover:scale-105 transition-transform duration-150">
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    aria-hidden="true"
                    className="shrink-0"
                  >
                    <rect
                      x="2"
                      y="7"
                      width="14"
                      height="14"
                      rx="3"
                      fill="#4F86E8"
                      opacity="0.72"
                      transform="rotate(-10 9 14)"
                    />
                    <rect
                      x="6"
                      y="5"
                      width="14"
                      height="14"
                      rx="3"
                      fill="#5EA37A"
                      opacity="0.88"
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
                </span>
                <div
                  className={`flex flex-col leading-none min-w-0 ${sidebarCollapsed ? "lg:hidden" : ""}`}
                >
                  <span
                    className="text-[16px] font-bold tracking-tight whitespace-nowrap text-[#111318] dark:text-[#F4F5F7]"
                    style={{ fontFamily: "var(--font-display)" }}
                  >
                    EchoFlow
                  </span>
                  {liveUpdate && (
                    <span
                      onClick={(e) => {
                        e.stopPropagation();
                        setUpdateBannerDismissed(false);
                        setSettingsTab("about");
                      }}
                      className="mt-1 inline-flex w-fit items-center px-1.5 py-0.5 rounded text-[9.5px] font-semibold bg-amber-500/18 text-amber-600 dark:text-amber-400 hover:bg-amber-500/28 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      {liveUpdate.status === "downloaded"
                        ? "Update ready"
                        : `v${liveUpdate.version} out`}
                    </span>
                  )}
                </div>
              </button>

              {/* Expanded desktop rail toggle */}
              <button
                type="button"
                onClick={() => {
                  setSidebarTooltip(null);
                  setSidebarCollapsed(true);
                  try {
                    window.localStorage.setItem(
                      "echoflow_sidebar_collapsed_v1",
                      "1",
                    );
                  } catch {
                    // ignore
                  }
                }}
                title="Collapse sidebar"
                aria-label="Collapse sidebar"
                className={`hidden ${
                  sidebarCollapsed ? "lg:hidden" : "lg:inline-flex"
                } h-8 w-8 items-center justify-center rounded-lg text-[#6B7280] dark:text-[#7E8796] hover:text-[#111318] dark:hover:text-white hover:bg-black/[0.05] dark:hover:bg-white/[0.07] transition-colors cursor-pointer shrink-0`}
              >
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 18 18"
                  fill="none"
                  aria-hidden="true"
                >
                  <rect
                    x="1.75"
                    y="2.75"
                    width="14.5"
                    height="12.5"
                    rx="3"
                    stroke="currentColor"
                    strokeWidth="1.5"
                  />
                  <line
                    x1="6.5"
                    y1="3.25"
                    x2="6.5"
                    y2="14.75"
                    stroke="currentColor"
                    strokeWidth="1.5"
                  />
                  <path
                    d="M12 7.25L9.75 9L12 10.75"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>

              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close sidebar"
                className="lg:hidden p-1.5 rounded-lg text-[#6B7280] hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Collapsed desktop expand button cleanly centered under brand mark */}
            {sidebarCollapsed && (
              <button
                type="button"
                onClick={() => {
                  setSidebarTooltip(null);
                  setSidebarCollapsed(false);
                  try {
                    window.localStorage.setItem(
                      "echoflow_sidebar_collapsed_v1",
                      "0",
                    );
                  } catch {
                    // ignore
                  }
                }}
                onMouseEnter={(e) => {
                  const r = e.currentTarget.getBoundingClientRect();
                  setSidebarTooltip({
                    label: "Expand sidebar",
                    top: r.top + r.height / 2,
                  });
                }}
                onMouseLeave={() => setSidebarTooltip(null)}
                aria-label="Expand sidebar"
                className="hidden lg:inline-flex h-8 w-10 items-center justify-center rounded-lg text-[#6B7280] dark:text-[#7E8796] hover:text-[#111318] dark:hover:text-white hover:bg-black/[0.06] dark:hover:bg-white/[0.08] transition-colors cursor-pointer"
              >
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 18 18"
                  fill="none"
                  aria-hidden="true"
                >
                  <rect
                    x="1.75"
                    y="2.75"
                    width="14.5"
                    height="12.5"
                    rx="3"
                    stroke="currentColor"
                    strokeWidth="1.5"
                  />
                  <line
                    x1="6.5"
                    y1="3.25"
                    x2="6.5"
                    y2="14.75"
                    stroke="currentColor"
                    strokeWidth="1.5"
                  />
                  <path
                    d="M9.75 7.25L12 9L9.75 10.75"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>
            )}
          </div>

          {/* Hairline */}
          <div className="mx-3.5 h-px bg-black/[0.06] dark:bg-white/[0.07] shrink-0" />

          {/* Scrollable Navigation Content — Zero Horizontal Overflow */}
          <div
            onScroll={() => sidebarTooltip && setSidebarTooltip(null)}
            className={`flex-1 overflow-y-auto overflow-x-hidden py-3.5 ${
              sidebarCollapsed
                ? "lg:px-0 lg:space-y-3 lg:[scrollbar-width:none] lg:[&::-webkit-scrollbar]:hidden px-3 space-y-5"
                : "px-3 space-y-5"
            }`}
          >
            {/* Grouped Primary Navigation */}
            <nav
              className={
                sidebarCollapsed
                  ? "space-y-3 lg:flex lg:flex-col lg:items-center lg:gap-0.5"
                  : "space-y-4"
              }
              aria-label="Primary navigation"
            >
              {(
                [
                  {
                    group: "Studio",
                    items: [
                      {
                        id: "brief" as NavFilter,
                        label: "Daily Brief",
                        icon: Sun,
                        count: 0,
                      },
                      {
                        id: "ramadan" as NavFilter,
                        label: "Ramadan 2027",
                        icon: MoonStar,
                        count: ramadanFastedCount,
                        countLabel:
                          ramadanFastedCount > 0
                            ? `${ramadanFastedCount}/30`
                            : "1448",
                      },
                      {
                        id: "finance" as NavFilter,
                        label: "Finance Planner",
                        icon: Wallet,
                        count: financeStore.transactions.length,
                      },
                      {
                        id: "study" as NavFilter,
                        label: "Study Hub",
                        icon: GraduationCap,
                        count: 0,
                      },
                      {
                        id: "habits" as NavFilter,
                        label: "Habit Tracker",
                        icon: Flame,
                        count: todayHabitsDoneCount,
                        countLabel:
                          habitStore.habits.length > 0
                            ? `${todayHabitsDoneCount}/${habitStore.habits.length}`
                            : undefined,
                      },
                    ],
                  },
                  {
                    group: "Library",
                    items: [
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
                        count: activeNotes.filter(
                          (n) => n.attachments.length > 0,
                        ).length,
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
                    ],
                  },
                ] as Array<{
                  group: string;
                  items: Array<{
                    id: NavFilter;
                    label: string;
                    icon: typeof Layers;
                    count: number;
                    countLabel?: string;
                  }>;
                }>
              ).map((section, sectionIdx) => (
                <div
                  key={section.group}
                  className={`${
                    sectionIdx > 0
                      ? sidebarCollapsed
                        ? "pt-2.5 lg:pt-3 lg:mt-1 lg:border-t lg:border-black/[0.06] lg:dark:border-white/[0.07] border-t border-black/[0.06] dark:border-white/[0.07]"
                        : "pt-3.5 border-t border-black/[0.06] dark:border-white/[0.07]"
                      : ""
                  } ${
                    sidebarCollapsed
                      ? "lg:w-full lg:flex lg:flex-col lg:items-center lg:gap-1.5 space-y-0.5"
                      : "space-y-0.5"
                  }`}
                >
                  <div
                    className={`px-2.5 pb-1.5 text-[11px] font-medium text-[#7A8291] dark:text-[#666E7C] ${
                      sidebarCollapsed ? "lg:hidden" : ""
                    }`}
                  >
                    {section.group}
                  </div>
                  {section.items.map((item) => {
                    const active = !editingNoteId && navFilter === item.id;
                    const trailingCount =
                      item.countLabel ??
                      (item.count > 0 ? String(item.count) : undefined);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        aria-label={item.label}
                        onMouseEnter={(e) => {
                          if (!sidebarCollapsed) return;
                          const r = e.currentTarget.getBoundingClientRect();
                          setSidebarTooltip({
                            label: item.label,
                            meta: trailingCount,
                            top: r.top + r.height / 2,
                          });
                        }}
                        onMouseLeave={() => {
                          if (sidebarCollapsed) setSidebarTooltip(null);
                        }}
                        onClick={() => {
                          setEditingNoteId(null);
                          setNavFilter(item.id);
                          setMobileMenuOpen(false);
                          setSidebarTooltip(null);
                        }}
                        className={`group relative flex items-center rounded-xl text-[13.5px] transition-colors duration-150 cursor-pointer ${
                          sidebarCollapsed
                            ? "lg:h-10 lg:w-10 lg:justify-center lg:p-0 w-full justify-between px-2.5 py-2"
                            : "w-full justify-between px-2.5 py-2"
                        } ${
                          active
                            ? sidebarCollapsed
                              ? "bg-black/[0.06] dark:bg-white/[0.07] lg:bg-transparent lg:dark:bg-transparent text-[#111318] dark:text-white font-semibold"
                              : "bg-black/[0.06] dark:bg-white/[0.07] text-[#111318] dark:text-white font-semibold"
                            : "text-[#525866] dark:text-[#8E96A4] hover:bg-black/[0.04] dark:hover:bg-white/[0.045] hover:text-[#111318] dark:hover:text-[#F4F5F7]"
                        }`}
                      >
                        <span
                          className={`flex items-center gap-2.5 min-w-0 ${
                            sidebarCollapsed ? "lg:gap-0 lg:justify-center" : ""
                          }`}
                        >
                          <span
                            className={`inline-flex items-center justify-center shrink-0 transition-all duration-150 ${
                              sidebarCollapsed
                                ? "h-7 w-7 rounded-lg lg:h-10 lg:w-10 lg:rounded-xl"
                                : "h-7 w-7 rounded-lg"
                            } ${
                              active
                                ? "bg-[var(--echo-accent)] text-[var(--echo-accent-fg)] shadow-[0_6px_18px_-4px_var(--echo-accent)]"
                                : "text-[#6B7280] dark:text-[#7D8594] group-hover:text-[#111318] dark:group-hover:text-white"
                            }`}
                          >
                            <item.icon className="h-[18px] w-[18px]" />
                          </span>
                          <span
                            className={`truncate ${sidebarCollapsed ? "lg:hidden" : ""}`}
                          >
                            {item.label}
                          </span>
                        </span>
                        {trailingCount && (
                          <span
                            className={`text-[11px] tabular-nums shrink-0 pl-2 ${
                              active
                                ? "text-[#111318]/75 dark:text-white/80 font-medium"
                                : "text-[#8E96A4] dark:text-[#5F6775]"
                            } ${sidebarCollapsed ? "lg:hidden" : ""}`}
                          >
                            {trailingCount}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              ))}
            </nav>

            {/* Custom Colored Folders (Nested Tree — hidden when collapsed) */}
            <div className={sidebarCollapsed ? "lg:hidden" : ""}>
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
                {(() => {
                  const renderFolderTree = (
                    folder: NoteFolder,
                    depth = 0,
                  ): React.ReactNode => {
                    const key: NavFilter = `cat:${folder.name}`;
                    const active = !editingNoteId && navFilter === key;
                    const descNames = descendantNamesByFolderName.get(
                      folder.name,
                    );
                    let count = folderCounts.get(folder.name) ?? 0;
                    if (descNames && descNames.size > 1) {
                      count = 0;
                      descNames.forEach((n) => {
                        count += folderCounts.get(n) ?? 0;
                      });
                    }
                    const kids = childrenByParent.get(folder.id) ?? [];
                    const expanded = expandedFolderIds.has(folder.id);
                    const swatch =
                      folder.customHex ??
                      resolvePalette(folder.color, customPalettes).swatch;
                    const isDropTarget = dropFolderId === folder.id;

                    return (
                      <div key={folder.id}>
                        <div
                          className="group relative flex items-center"
                          style={{ paddingLeft: `${depth * 14}px` }}
                          onDragOver={(e) => {
                            if (
                              e.dataTransfer.types.includes(
                                "text/echoflow-note-id",
                              )
                            ) {
                              e.preventDefault();
                              setDropFolderId(folder.id);
                            }
                          }}
                          onDragLeave={() => {
                            if (dropFolderId === folder.id)
                              setDropFolderId(null);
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
                          {kids.length > 0 && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setExpandedFolderIds((prev) => {
                                  const next = new Set(prev);
                                  if (next.has(folder.id))
                                    next.delete(folder.id);
                                  else next.add(folder.id);
                                  return next;
                                });
                              }}
                              aria-label={
                                expanded
                                  ? "Collapse sub-folders"
                                  : "Expand sub-folders"
                              }
                              className="p-0.5 mr-0.5 rounded hover:bg-black/8 dark:hover:bg-white/10 text-[#6B7280] dark:text-[#9BA3B0] cursor-pointer shrink-0"
                            >
                              {expanded ? (
                                <ChevronDown className="h-3 w-3" />
                              ) : (
                                <ChevronRight className="h-3 w-3" />
                              )}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              setEditingNoteId(null);
                              setNavFilter(key);
                              setMobileMenuOpen(false);
                            }}
                            className={`flex-1 min-w-0 flex items-center justify-between pl-2.5 pr-2 py-1.5 rounded-lg text-sm transition-colors cursor-pointer ${
                              isDropTarget
                                ? "ring-2 ring-[#E5A235] bg-[#E5A235]/15 font-medium text-[#14161A] dark:text-white"
                                : active
                                  ? "bg-black/8 dark:bg-white/10 font-medium text-[#14161A] dark:text-white"
                                  : "text-[#525866] dark:text-[#9BA3B0] hover:bg-black/4 dark:hover:bg-white/5"
                            }`}
                          >
                            <span className="flex items-center gap-2.5 truncate pr-5">
                              {(() => {
                                const FIcon = getMinimalIcon(folder.iconKey);
                                return FIcon ? (
                                  <FIcon
                                    className="h-3.5 w-3.5 shrink-0"
                                    style={{ color: swatch }}
                                  />
                                ) : (
                                  <span
                                    className="h-2.5 w-2.5 rounded-sm shrink-0"
                                    style={{ backgroundColor: swatch }}
                                  />
                                );
                              })()}
                              <span className="truncate">{folder.name}</span>
                            </span>
                            {count > 0 && (
                              <span className="text-xs opacity-60 tabular-nums group-hover:opacity-0 transition-opacity">
                                {count}
                              </span>
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setFolderModalState({
                                open: true,
                                editing: folder,
                              });
                              setMobileMenuOpen(false);
                            }}
                            title={`Edit "${folder.name}" folder`}
                            aria-label={`Edit ${folder.name} folder`}
                            className="absolute right-1.5 p-1 rounded-md opacity-0 group-hover:opacity-100 focus:opacity-100 text-[#6B7280] dark:text-[#9BA3B0] hover:bg-black/8 dark:hover:bg-white/12 hover:text-[#14161A] dark:hover:text-white transition-opacity cursor-pointer"
                          >
                            <Pencil className="h-3 w-3" />
                          </button>
                        </div>
                        {kids.length > 0 && expanded && (
                          <div className="space-y-0.5 mt-0.5">
                            {kids.map((kid) =>
                              renderFolderTree(kid, depth + 1),
                            )}
                          </div>
                        )}
                      </div>
                    );
                  };

                  return rootFolders.map((rf) => renderFolderTree(rf, 0));
                })()}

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
                      {count > 0 && (
                        <span className="text-xs opacity-60 tabular-nums">
                          {count}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Dynamic Smart Query Views (hidden when collapsed) */}
            <div className={sidebarCollapsed ? "lg:hidden" : ""}>
              <div className="flex items-center justify-between px-3 mb-2">
                <span className="text-xs font-medium text-[#6B7280] dark:text-[#7E8796]">
                  Smart Views
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setShowSmartViewsModal(true);
                    setMobileMenuOpen(false);
                  }}
                  title="Manage smart query views"
                  className="p-1 -mr-1 rounded-md text-[#6B7280] dark:text-[#7E8796] hover:bg-black/6 dark:hover:bg-white/10 hover:text-[#14161A] dark:hover:text-white transition-colors cursor-pointer"
                >
                  <Filter className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="space-y-0.5">
                {(localProfile.smartViews ?? []).map((sv) => {
                  const key: NavFilter = `smart:${sv.id}`;
                  const active = !editingNoteId && navFilter === key;
                  const count = evaluateSmartView(sv, notes).length;
                  return (
                    <button
                      key={sv.id}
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
                          className="h-2 w-2 rounded-full shrink-0"
                          style={{ backgroundColor: sv.colorHex }}
                        />
                        <span className="truncate">{sv.name}</span>
                      </span>
                      {count > 0 && (
                        <span className="text-xs opacity-60 tabular-nums">
                          {count}
                        </span>
                      )}
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => {
                    setShowWeeklyReviewModal(true);
                    setMobileMenuOpen(false);
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-1.5 rounded-lg text-sm text-[#525866] dark:text-[#9BA3B0] hover:bg-black/4 dark:hover:bg-white/5 transition-colors cursor-pointer"
                >
                  <CalendarRange className="h-3.5 w-3.5 shrink-0 text-[var(--echo-accent)]" />
                  <span className="truncate">Weekly Review</span>
                </button>
              </div>
            </div>

            {/* Clickable Tag Browser (hidden when collapsed to prevent horizontal overflow) */}
            {uniqueTags.length > 0 && (
              <div className={`px-3 ${sidebarCollapsed ? "lg:hidden" : ""}`}>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-medium text-[#6B7280] dark:text-[#7E8796]">
                    Tags
                  </span>
                  {tagFilter && (
                    <button
                      type="button"
                      onClick={() => setTagFilter(null)}
                      className="text-[11px] text-[#E5A235] hover:underline cursor-pointer"
                    >
                      Reset
                    </button>
                  )}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {uniqueTags.slice(0, 14).map(([tag, count]) => {
                    const selected =
                      tagFilter?.toLowerCase() === tag.toLowerCase();
                    return (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => {
                          setEditingNoteId(null);
                          setTagFilter(selected ? null : tag);
                          setMobileMenuOpen(false);
                        }}
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] transition-colors cursor-pointer ${
                          selected
                            ? "bg-[var(--echo-accent)] text-[var(--echo-accent-fg)] font-semibold"
                            : "bg-black/[0.05] dark:bg-white/[0.07] text-[#525866] dark:text-[#9BA3B0] hover:text-[#14161A] dark:hover:text-white"
                        }`}
                      >
                        <Hash className="h-2.5 w-2.5 opacity-70" />
                        <span>{tag}</span>
                        <span className="opacity-60 tabular-nums">{count}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Color Palette Filter (hidden when collapsed) */}
            <div className={`px-3 ${sidebarCollapsed ? "lg:hidden" : ""}`}>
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

            {/* Collapsible Studio Tools (hidden when collapsed; quick icon dock below replaces it) */}
            <div
              className={`pt-3 border-t border-black/8 dark:border-white/8 space-y-1 ${sidebarCollapsed ? "lg:hidden" : ""}`}
            >
              <button
                type="button"
                onClick={() => {
                  setToolsExpanded((v) => {
                    const next = !v;
                    try {
                      window.localStorage.setItem(
                        "echoflow_sidebar_tools_open_v1",
                        next ? "1" : "0",
                      );
                    } catch {
                      // ignore
                    }
                    return next;
                  });
                }}
                className="w-full flex items-center justify-between px-3 py-1 text-xs font-medium text-[#6B7280] dark:text-[#7E8796] hover:text-[#14161A] dark:hover:text-white cursor-pointer"
              >
                <span>Tools &amp; Studio</span>
                {toolsExpanded ? (
                  <ChevronDown className="h-3.5 w-3.5" />
                ) : (
                  <ChevronRight className="h-3.5 w-3.5" />
                )}
              </button>

              {toolsExpanded && (
                <div className="space-y-1">
                  <button
                    type="button"
                    onClick={() => {
                      setShowTemplates(true);
                      setMobileMenuOpen(false);
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-[#525866] dark:text-[#9BA3B0] hover:bg-black/4 dark:hover:bg-white/5 hover:text-[#14161A] dark:hover:text-white transition-colors cursor-pointer"
                  >
                    <Sparkles className="h-4 w-4 shrink-0 text-[#E5A235]" />
                    <span className="truncate">Templates &amp; Packs</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setShowVoiceModal(true);
                      setMobileMenuOpen(false);
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-[#525866] dark:text-[#9BA3B0] hover:bg-black/4 dark:hover:bg-white/5 hover:text-[#14161A] dark:hover:text-white transition-colors cursor-pointer"
                  >
                    <Mic className="h-4 w-4 shrink-0 text-[#E5A235]" />
                    <span className="truncate">Voice Note Studio</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      handleOpenGlobalFlashcards();
                      setMobileMenuOpen(false);
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-[#525866] dark:text-[#9BA3B0] hover:bg-black/4 dark:hover:bg-white/5 hover:text-[#14161A] dark:hover:text-white transition-colors cursor-pointer"
                  >
                    <GraduationCap className="h-4 w-4 shrink-0 opacity-80" />
                    <span className="truncate">Study Flashcards</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setShowSoundStudio(true);
                      setMobileMenuOpen(false);
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-[#525866] dark:text-[#9BA3B0] hover:bg-black/4 dark:hover:bg-white/5 hover:text-[#14161A] dark:hover:text-white transition-colors cursor-pointer"
                  >
                    <Volume2 className="h-4 w-4 shrink-0 text-[#10B981]" />
                    <span className="truncate">Sound Studio (16)</span>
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
                      setWebClipperData({ open: true, initial: null });
                      setMobileMenuOpen(false);
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-[#525866] dark:text-[#9BA3B0] hover:bg-black/4 dark:hover:bg-white/5 hover:text-[#14161A] dark:hover:text-white transition-colors cursor-pointer"
                  >
                    <ClipboardPaste className="h-4 w-4 shrink-0 opacity-80" />
                    <span className="truncate">Web &amp; Text Clipper</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setShowVaultTransfer(true);
                      setMobileMenuOpen(false);
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-[#525866] dark:text-[#9BA3B0] hover:bg-black/4 dark:hover:bg-white/5 hover:text-[#14161A] dark:hover:text-white transition-colors cursor-pointer"
                  >
                    <QrCode className="h-4 w-4 shrink-0 opacity-80" />
                    <span className="truncate">QR &amp; .echovault Sync</span>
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
                      <span className="truncate">Focus &amp; Audio</span>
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
                    <span className="truncate">EchoChatbot &amp; Think</span>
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
                        <Cloud className="h-4 w-4 shrink-0 text-[#6B7280] dark:text-[#8E96A4]" />
                      ) : (
                        <CloudOff className="h-4 w-4 shrink-0 text-amber-500" />
                      )}
                      <span className="truncate">
                        {isOnline ? "Vault & Palettes" : "Offline Mode"}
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
              )}
            </div>

            {/* Daily Writing Streak Strip */}
            <div
              className={`px-2.5 pt-3 border-t border-black/[0.06] dark:border-white/[0.07] ${sidebarCollapsed ? "lg:hidden" : ""}`}
            >
              <div className="flex items-center justify-between text-[11px] text-[#7A8291] dark:text-[#6B7382] mb-1.5 tabular-nums">
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <Flame className="h-3 w-3 text-[var(--echo-accent)]" />
                  {streakDays}d streak
                </span>
                <span>
                  {todayWords}/{dailyWordGoal}w
                </span>
              </div>
              <div className="h-[3px] rounded-full bg-black/[0.07] dark:bg-white/[0.08] overflow-hidden">
                <div
                  className="h-full bg-[var(--echo-accent)] transition-all duration-300"
                  style={{
                    width: `${Math.min(100, Math.round((todayWords / Math.max(1, dailyWordGoal)) * 100))}%`,
                  }}
                />
              </div>
            </div>

            {/* Collapsed Icon Rail Quick Studio Tools */}
            {sidebarCollapsed && (
              <div className="hidden lg:flex flex-col items-center gap-1.5 pt-3 border-t border-black/[0.06] dark:border-white/[0.07]">
                {[
                  {
                    label: "Voice Note Studio",
                    icon: Mic,
                    action: () => setShowVoiceModal(true),
                  },
                  {
                    label: "Sound Studio",
                    meta: "16",
                    icon: Volume2,
                    action: () => setShowSoundStudio(true),
                  },
                  {
                    label: "Scratchpad",
                    icon: StickyNote,
                    action: () => setShowScratchpad((v) => !v),
                  },
                  {
                    label: "EchoChatbot & Think",
                    icon: Brain,
                    action: () => setThinkTarget({ note: null, content: "" }),
                  },
                ].map((tool) => (
                  <button
                    key={tool.label}
                    type="button"
                    aria-label={tool.label}
                    onMouseEnter={(e) => {
                      const r = e.currentTarget.getBoundingClientRect();
                      setSidebarTooltip({
                        label: tool.label,
                        meta: tool.meta,
                        top: r.top + r.height / 2,
                      });
                    }}
                    onMouseLeave={() => setSidebarTooltip(null)}
                    onClick={() => {
                      setSidebarTooltip(null);
                      tool.action();
                    }}
                    className="h-9 w-10 rounded-xl flex items-center justify-center text-[#6B7280] dark:text-[#7D8594] hover:text-[#111318] dark:hover:text-white hover:bg-black/[0.05] dark:hover:bg-white/[0.06] transition-colors cursor-pointer"
                  >
                    <tool.icon className="h-[17px] w-[17px]" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Clean Minimal Bottom Dock */}
          <div
            className={`shrink-0 border-t border-black/[0.06] dark:border-white/[0.07] ${
              sidebarCollapsed
                ? "lg:py-2.5 lg:px-0 lg:flex lg:flex-col lg:items-center lg:gap-1 p-2.5 space-y-1"
                : "p-2.5 space-y-1"
            }`}
          >
            {/* Full-Width Utility Actions (zero truncation) */}
            <div
              className={
                sidebarCollapsed
                  ? "lg:flex lg:flex-col lg:items-center lg:gap-1 space-y-0.5"
                  : "space-y-0.5"
              }
            >
              <button
                type="button"
                aria-label="Show Care"
                onMouseEnter={(e) => {
                  if (!sidebarCollapsed) return;
                  const r = e.currentTarget.getBoundingClientRect();
                  setSidebarTooltip({
                    label: "Show Care",
                    meta: "bKash · Nagad",
                    top: r.top + r.height / 2,
                  });
                }}
                onMouseLeave={() => sidebarCollapsed && setSidebarTooltip(null)}
                onClick={() => {
                  setShowSupportModal(true);
                  setMobileMenuOpen(false);
                  setSidebarTooltip(null);
                }}
                title="Show Care · bKash · Nagad"
                className={`flex items-center rounded-xl text-[13px] font-medium text-[#525866] dark:text-[#9BA3B0] hover:bg-black/[0.05] dark:hover:bg-white/[0.06] hover:text-[#111318] dark:hover:text-white transition-colors cursor-pointer ${
                  sidebarCollapsed
                    ? "lg:h-9 lg:w-10 lg:justify-center lg:p-0 w-full justify-between px-2.5 py-2"
                    : "w-full justify-between px-2.5 py-2"
                }`}
              >
                <span
                  className={`inline-flex items-center gap-2.5 min-w-0 ${sidebarCollapsed ? "lg:gap-0" : ""}`}
                >
                  <Heart className="h-4 w-4 text-rose-500 shrink-0" />
                  <span
                    className={`whitespace-nowrap ${sidebarCollapsed ? "lg:hidden" : ""}`}
                  >
                    Show Care
                  </span>
                </span>
                <span
                  className={`text-[10.5px] text-[#8E96A4] dark:text-[#5F6775] whitespace-nowrap ${sidebarCollapsed ? "lg:hidden" : ""}`}
                >
                  Support
                </span>
              </button>

              <button
                type="button"
                aria-label="Backup & Vault"
                onMouseEnter={(e) => {
                  if (!sidebarCollapsed) return;
                  const r = e.currentTarget.getBoundingClientRect();
                  setSidebarTooltip({
                    label: "Backup & Vault",
                    top: r.top + r.height / 2,
                  });
                }}
                onMouseLeave={() => sidebarCollapsed && setSidebarTooltip(null)}
                onClick={() => {
                  setShowVaultTransfer(true);
                  setMobileMenuOpen(false);
                  setSidebarTooltip(null);
                }}
                title="Backup & Vault Transfer"
                className={`flex items-center rounded-xl text-[13px] font-medium text-[#525866] dark:text-[#9BA3B0] hover:bg-black/[0.05] dark:hover:bg-white/[0.06] hover:text-[#111318] dark:hover:text-white transition-colors cursor-pointer ${
                  sidebarCollapsed
                    ? "lg:h-9 lg:w-10 lg:justify-center lg:p-0 w-full justify-between px-2.5 py-2"
                    : "w-full justify-between px-2.5 py-2"
                }`}
              >
                <span
                  className={`inline-flex items-center gap-2.5 min-w-0 ${sidebarCollapsed ? "lg:gap-0" : ""}`}
                >
                  <QrCode className="h-4 w-4 text-[var(--echo-accent)] shrink-0" />
                  <span
                    className={`whitespace-nowrap ${sidebarCollapsed ? "lg:hidden" : ""}`}
                  >
                    Backup &amp; Vault
                  </span>
                </span>
                <span
                  className={`text-[10.5px] text-[#8E96A4] dark:text-[#5F6775] whitespace-nowrap ${sidebarCollapsed ? "lg:hidden" : ""}`}
                >
                  QR
                </span>
              </button>

              <button
                type="button"
                aria-label="Settings"
                onMouseEnter={(e) => {
                  if (!sidebarCollapsed) return;
                  const r = e.currentTarget.getBoundingClientRect();
                  setSidebarTooltip({
                    label: "Settings",
                    top: r.top + r.height / 2,
                  });
                }}
                onMouseLeave={() => sidebarCollapsed && setSidebarTooltip(null)}
                onClick={() => {
                  setSettingsTab("appearance");
                  setMobileMenuOpen(false);
                  setSidebarTooltip(null);
                }}
                title="Settings · Colors & Name"
                className={`flex items-center rounded-xl text-[13px] font-medium text-[#525866] dark:text-[#9BA3B0] hover:bg-black/[0.05] dark:hover:bg-white/[0.06] hover:text-[#111318] dark:hover:text-white transition-colors cursor-pointer ${
                  sidebarCollapsed
                    ? "lg:h-9 lg:w-10 lg:justify-center lg:p-0 w-full justify-between px-2.5 py-2"
                    : "w-full justify-between px-2.5 py-2"
                }`}
              >
                <span
                  className={`inline-flex items-center gap-2.5 min-w-0 ${sidebarCollapsed ? "lg:gap-0" : ""}`}
                >
                  <Settings className="h-4 w-4 shrink-0" />
                  <span
                    className={`whitespace-nowrap ${sidebarCollapsed ? "lg:hidden" : ""}`}
                  >
                    Settings
                  </span>
                </span>
                <span
                  className={`text-[10.5px] text-[#8E96A4] dark:text-[#5F6775] whitespace-nowrap ${sidebarCollapsed ? "lg:hidden" : ""}`}
                >
                  Prefs
                </span>
              </button>
            </div>

            {localProfile.pinHash && (
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setVaultLocked(true);
                }}
                className="sm:hidden w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-xs font-medium text-[#525866] dark:text-[#C4CBD6] hover:bg-black/6 dark:hover:bg-white/8 transition-colors cursor-pointer"
              >
                <span className="inline-flex items-center gap-2">
                  <Lock className="h-3.5 w-3.5 text-[var(--echo-accent)]" />
                  <span>Lock Vault</span>
                </span>
                <span className="text-[10px] text-[#6B7280] dark:text-[#8E96A4]">
                  PIN active
                </span>
              </button>
            )}

            {/* Brand Attribution & Version Only */}
            <div
              className={`px-2.5 pt-2 mt-1 border-t border-black/[0.06] dark:border-white/[0.07] flex items-center justify-between text-[10.5px] text-[#8E96A4] dark:text-[#5F6775] ${
                sidebarCollapsed ? "lg:hidden" : ""
              }`}
            >
              <span>Powered by Octesy</span>
              <span className="font-mono tabular-nums">v{APP_VERSION}</span>
            </div>
          </div>
        </aside>

        {/* Floating Tooltip for Collapsed Icon Rail (never clipped by scroll container) */}
        <AnimatePresence>
          {sidebarCollapsed && sidebarTooltip && (
            <motion.div
              initial={{ opacity: 0, x: -6, scale: 0.96 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: -4, scale: 0.96 }}
              transition={{ duration: 0.14 }}
              style={{ top: sidebarTooltip.top }}
              className="hidden lg:flex fixed left-[76px] -translate-y-1/2 z-50 pointer-events-none items-center gap-2 px-2.5 py-1.5 rounded-lg border border-black/10 dark:border-white/12 bg-white dark:bg-[#14171F] text-[#111318] dark:text-[#F4F5F7] text-xs font-medium shadow-xl whitespace-nowrap"
            >
              <span>{sidebarTooltip.label}</span>
              {sidebarTooltip.meta && (
                <span className="text-[10.5px] font-mono tabular-nums text-[#6B7280] dark:text-[#8E96A4]">
                  {sidebarTooltip.meta}
                </span>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Main Content Area */}
        <main className="relative z-10 flex-1 min-w-0 flex flex-col h-full overflow-hidden">
          {/* Subtle top ambient sheen only when Pure Minimal background is selected */}
          {!editingNote && !hasAnimatedBg && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-80 z-0 transition-all duration-700 ease-out"
              style={{
                background:
                  ambientMood === "focus"
                    ? "radial-gradient(65% 78% at 50% -12%, rgba(99, 102, 241, 0.22), rgba(79, 134, 232, 0.10) 48%, transparent 80%)"
                    : ambientMood === "reminders"
                      ? "radial-gradient(58% 72% at 28% -10%, rgba(52, 211, 153, 0.16), transparent 60%), radial-gradient(52% 64% at 84% 0%, rgba(251, 113, 133, 0.12), transparent 64%)"
                      : "radial-gradient(64% 76% at 38% -12%, rgba(229, 162, 53, 0.17), rgba(94, 163, 122, 0.08) 52%, transparent 80%)",
              }}
            />
          )}

          {/* Live Update Available Banner (non-blocking, preserves all user data) */}
          <AnimatePresence>
            {liveUpdate && !updateBannerDismissed && (
              <motion.div
                initial={{ opacity: 0, y: -12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.2 }}
                className="relative z-20 shrink-0 px-3 sm:px-5 pt-2.5 no-print"
              >
                <div className="relative overflow-hidden rounded-xl border border-amber-500/35 bg-amber-500/10 dark:bg-amber-500/12 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2.5">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <ArrowUpCircle className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0" />
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[#14161A] dark:text-[#F1F3F5] truncate">
                        {liveUpdate.status === "downloaded"
                          ? `Update v${liveUpdate.version} ready to install`
                          : liveUpdate.status === "downloading"
                            ? `Downloading EchoFlow v${liveUpdate.version}…${typeof liveUpdate.percent === "number" ? ` ${liveUpdate.percent}%` : ""}`
                            : `Update available — EchoFlow v${liveUpdate.version}`}
                      </div>
                      <div className="text-[11px] text-[#5B6472] dark:text-[#9CA3AF] truncate">
                        {liveUpdate.status === "downloaded"
                          ? "Installs over your existing app — notes, habits, and PIN are kept."
                          : liveUpdate.status === "downloading"
                            ? "Keep writing normally; you can restart once it finishes."
                            : liveUpdate.canAutoInstall
                              ? "Download and update in place without deleting your installed app."
                              : "Open the GitHub release to grab the latest installer or portable build."}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {liveUpdate.status === "downloaded" &&
                      liveUpdate.canAutoInstall && (
                        <button
                          type="button"
                          onClick={() =>
                            handleInstallUpdateSafely(liveUpdate.version)
                          }
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white transition-colors cursor-pointer whitespace-nowrap"
                        >
                          Restart &amp; Update
                        </button>
                      )}
                    {liveUpdate.status === "available" &&
                      liveUpdate.canAutoInstall && (
                        <button
                          type="button"
                          onClick={() => {
                            setLiveUpdate((prev) =>
                              prev
                                ? { ...prev, status: "downloading", percent: 0 }
                                : prev,
                            );
                            void downloadDesktopUpdate();
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-amber-500 hover:bg-amber-400 text-neutral-950 transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <Download className="h-3.5 w-3.5" />
                          Download Update
                        </button>
                      )}
                    {liveUpdate.status === "available" &&
                      !liveUpdate.canAutoInstall &&
                      liveUpdate.url && (
                        <a
                          href={liveUpdate.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-amber-500 hover:bg-amber-400 text-neutral-950 transition-colors whitespace-nowrap"
                        >
                          <Download className="h-3.5 w-3.5" />
                          Get v{liveUpdate.version}
                        </a>
                      )}
                    <button
                      type="button"
                      onClick={() => {
                        setWhatsNewCustomNotes(liveUpdate.notes);
                        setShowWhatsNew(true);
                      }}
                      className="px-2.5 py-1.5 rounded-lg text-xs font-medium border border-amber-500/35 hover:bg-amber-500/15 cursor-pointer whitespace-nowrap"
                    >
                      What&apos;s new
                    </button>
                    <button
                      type="button"
                      onClick={() => setUpdateBannerDismissed(true)}
                      aria-label="Dismiss update banner"
                      className="p-1 rounded-lg text-[#6B7280] dark:text-[#9CA3AF] hover:bg-black/8 dark:hover:bg-white/10 cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  {showChangelogInBanner && liveUpdate.notes && (
                    <div className="w-full pt-2 mt-1 border-t border-amber-500/20 text-[11px] whitespace-pre-wrap max-h-32 overflow-y-auto opacity-85">
                      {liveUpdate.notes}
                    </div>
                  )}
                  {liveUpdate.status === "downloading" && (
                    <div className="absolute inset-x-0 bottom-0 h-0.5 bg-amber-500/20">
                      <div
                        className="h-full bg-amber-500 transition-all duration-300"
                        style={{
                          width: `${Math.max(4, Math.min(100, liveUpdate.percent ?? 8))}%`,
                        }}
                      />
                    </div>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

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
              localAutoSave={Boolean(localProfile.localAutoSave)}
              defaultReminderLeadMinutes={
                localProfile.defaultReminderLeadMinutes ?? 10
              }
              editorMaxWidth={localProfile.editorMaxWidth ?? "standard"}
              spellCheck={localProfile.editorSpellCheck !== false}
              defaultPaperTexture={
                localProfile.defaultPaperTexture ?? "minimal"
              }
              keystrokeSound={localProfile.keystrokeSound ?? "off"}
              onChangeKeystrokeSound={(mode) =>
                handleUpdateProfile({ ...localProfile, keystrokeSound: mode })
              }
              onPopOutSticky={(n) => {
                setStickyNoteId(n.id);
                notify("Sticky note popped out.");
              }}
              initialQuickAction={editorQuickAction}
              onConsumeInitialQuickAction={() => setEditorQuickAction(null)}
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
              onSelectNote={(n) => openNoteTab(n.id)}
              openTabs={openTabsList}
              onSelectTab={(n) => openNoteTab(n.id)}
              onCloseTab={closeNoteTab}
              onOpenEncrypt={(n) => setEncryptTarget(n)}
              onOpenShare={(n, c) => setShareTarget({ note: n, content: c })}
              onOpenThink={(n, c) => setThinkTarget({ note: n, content: c })}
              onStudyFlashcards={(cards, title) =>
                setFlashcardTarget({ cards, title })
              }
              onOpenSoundscapes={() => setShowSoundscapes(true)}
              onNotify={notify}
            />
          ) : (
            <>
              {/* Clean Single-Row Top Bar: Name Left · Search Center · Actions Right */}
              <header
                className={`relative z-20 pt-safe min-h-15 sm:min-h-16 px-3 sm:px-6 lg:px-8 flex items-center justify-between gap-2 sm:gap-3 border-b border-black/8 dark:border-white/10 shrink-0 no-print transition-colors ${
                  hasAnimatedBg
                    ? isDark
                      ? "bg-[#0F141F]/55 backdrop-blur-xl"
                      : "bg-white/55 backdrop-blur-xl"
                    : "backdrop-blur-[2px]"
                }`}
              >
                {/* Left: Mobile menu + Prominent User Name & Avatar */}
                <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setMobileMenuOpen(true)}
                    aria-label="Open menu"
                    className="lg:hidden min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl hover:bg-black/5 dark:hover:bg-white/10 active:scale-95 transition-all cursor-pointer shrink-0"
                  >
                    <Menu className="h-4.5 w-4.5" />
                  </button>

                  <button
                    type="button"
                    onClick={() => setSettingsTab("profile")}
                    title="Edit profile & appearance"
                    className="group inline-flex items-center gap-2.5 min-w-0 p-1 sm:px-2 sm:py-1.5 sm:-ml-2 rounded-xl hover:bg-black/[0.04] dark:hover:bg-white/[0.06] active:scale-95 transition-all cursor-pointer text-left"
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
                      <span className="text-[10px] text-[#7A8291] dark:text-[#8E96A4] truncate tabular-nums">
                        {vaultStorageLabel} · {authUser ? "Cloud" : "Offline"}
                      </span>
                    </div>
                  </button>
                </div>

                {/* Center: Instant Keyword Search */}
                <div className="relative flex-1 min-w-0 max-w-md mx-auto">
                  <Search className="pointer-events-none absolute left-2.5 sm:left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#6B7280] dark:text-[#7E8796]" />
                  <input
                    ref={searchInputRef}
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search notes…"
                    className="w-full h-9 pl-8 sm:pl-9 pr-7 rounded-xl border border-black/10 dark:border-white/12 bg-white/65 dark:bg-[#151C28]/65 backdrop-blur-md text-sm placeholder:text-[#8E96A4] focus:outline-none focus:ring-2 focus:ring-[var(--echo-accent)] transition-colors"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery("")}
                      aria-label="Clear search"
                      className="absolute right-1.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-[#6B7280] dark:text-[#8E96A4] hover:bg-black/8 dark:hover:bg-white/10"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                {/* Right: Workspace Actions */}
                <div className="flex items-center justify-end gap-1.5 sm:gap-2 shrink-0">
                  {/* Command Palette shortcut */}
                  <button
                    type="button"
                    onClick={() => setShowCommandPalette(true)}
                    title="Quick-Capture Command Palette (Ctrl+K or Ctrl+Shift+P)"
                    aria-label="Open Command Palette"
                    className="inline-flex p-2 rounded-lg border border-black/10 dark:border-white/10 hover:bg-black/5 dark:hover:bg-white/8 transition-colors cursor-pointer shrink-0"
                  >
                    <Command className="h-4 w-4" />
                  </button>

                  {/* Bulk select toggle */}
                  {navFilter !== "reminders" &&
                    navFilter !== "habits" &&
                    navFilter !== "ramadan" &&
                    navFilter !== "finance" &&
                    viewMode !== "graph" &&
                    viewMode !== "calendar" &&
                    filteredNotes.length > 0 && (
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

                  {/* Fluid View Mode Segmented Switcher */}
                  {navFilter !== "reminders" &&
                    navFilter !== "habits" &&
                    navFilter !== "ramadan" &&
                    navFilter !== "finance" && (
                      <div className="hidden sm:flex items-center gap-0.5 p-0.5 rounded-lg border border-black/10 dark:border-white/10 bg-black/[0.03] dark:bg-white/[0.04]">
                        {(
                          [
                            {
                              id: "stacked" as ViewMode,
                              icon: Layers,
                              label: "Decks",
                            },
                            {
                              id: "grid" as ViewMode,
                              icon: LayoutGrid,
                              label: "Grid",
                            },
                            {
                              id: "list" as ViewMode,
                              icon: List,
                              label: "List",
                            },
                            {
                              id: "board" as ViewMode,
                              icon: Columns3,
                              label: "Board",
                            },
                            {
                              id: "calendar" as ViewMode,
                              icon: CalendarDays,
                              label: "Calendar",
                            },
                            {
                              id: "graph" as ViewMode,
                              icon: Network,
                              label: "Graph",
                            },
                            {
                              id: "canvas" as ViewMode,
                              icon: PenTool,
                              label: "Canvas",
                            },
                            {
                              id: "blocks" as ViewMode,
                              icon: NotebookTabs,
                              label: "Studio",
                            },
                          ] as const
                        ).map((m) => {
                          const active = viewMode === m.id;
                          return (
                            <button
                              key={m.id}
                              type="button"
                              onClick={() => setViewMode(m.id)}
                              title={`${m.label} view`}
                              className={`relative inline-flex items-center gap-1 px-2 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                                active
                                  ? "text-[#14161A] dark:text-white font-semibold"
                                  : "text-[#6B7280] dark:text-[#8E96A4] hover:text-[#14161A] dark:hover:text-white"
                              }`}
                            >
                              {active && (
                                <>
                                  <motion.span
                                    layoutId="desktop-view-pill"
                                    transition={{
                                      type: "spring",
                                      stiffness: 420,
                                      damping: 32,
                                    }}
                                    className="absolute inset-0 rounded-md bg-white dark:bg-[#222732] shadow-xs"
                                  />
                                  <motion.span
                                    layoutId="desktop-view-glow"
                                    transition={{
                                      type: "spring",
                                      stiffness: 420,
                                      damping: 32,
                                    }}
                                    className="absolute inset-x-1.5 -bottom-0.5 h-0.5 rounded-full bg-[var(--echo-accent)] shadow-[0_0_8px_var(--echo-accent)]"
                                  />
                                </>
                              )}
                              <m.icon className="relative z-10 h-3.5 w-3.5" />
                              <span className="relative z-10 hidden 2xl:inline">
                                {m.label}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    )}

                  {/* Quick Lock Vault button (when PIN active) */}
                  {localProfile.pinHash && (
                    <button
                      type="button"
                      onClick={() => setVaultLocked(true)}
                      title="Lock Vault Now"
                      aria-label="Lock Vault"
                      className="hidden sm:inline-flex p-2 rounded-lg border border-black/10 dark:border-white/10 hover:bg-black/5 dark:hover:bg-white/8 transition-colors cursor-pointer shrink-0"
                    >
                      <Lock className="h-4 w-4" />
                    </button>
                  )}

                  {/* Quick Animated Background Switcher */}
                  <div className="relative shrink-0" ref={backdropPopoverRef}>
                    <button
                      type="button"
                      onClick={() => setShowBackdropPopover((v) => !v)}
                      title={`Background: ${getBackgroundPreset(activeBackgroundId).name}`}
                      aria-label="Switch animated background"
                      aria-expanded={showBackdropPopover}
                      className={`min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-xl border active:scale-95 transition-all cursor-pointer shrink-0 ${
                        showBackdropPopover
                          ? "border-[var(--echo-accent)] bg-[var(--echo-accent)]/15 text-[var(--echo-accent)]"
                          : "border-black/10 dark:border-white/10 hover:bg-black/5 dark:hover:bg-white/8"
                      }`}
                    >
                      <Sparkles className="h-4 w-4" />
                    </button>

                    <AnimatePresence>
                      {showBackdropPopover && (
                        <motion.div
                          initial={{ opacity: 0, y: 8, scale: 0.96 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0, y: 6, scale: 0.96 }}
                          transition={{
                            duration: 0.16,
                            ease: [0.16, 1, 0.3, 1],
                          }}
                          className={`absolute right-0 top-12 z-50 w-72 rounded-2xl border p-3.5 shadow-2xl backdrop-blur-2xl ${
                            isDark
                              ? "border-white/14 bg-[#121824]/90 text-[#F1F3F5]"
                              : "border-black/10 bg-white/92 text-[#14161A]"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 mb-2.5">
                            <span className="text-xs font-semibold">
                              Animated Backgrounds
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                setShowBackdropPopover(false);
                                setSettingsTab("appearance");
                              }}
                              className="text-[11px] font-medium text-[var(--echo-accent)] hover:underline underline-offset-2 cursor-pointer whitespace-nowrap"
                            >
                              All styles
                            </button>
                          </div>

                          <div className="grid grid-cols-2 gap-2">
                            {ANIMATED_BACKGROUNDS.map((preset) => {
                              const active = activeBackgroundId === preset.id;
                              return (
                                <button
                                  key={preset.id}
                                  type="button"
                                  onClick={() => {
                                    const next: LocalProfile = {
                                      ...localProfile,
                                      backgroundId: preset.id,
                                    };
                                    handleUpdateProfile(next);
                                  }}
                                  className={`group flex items-center gap-2 p-2 rounded-xl border text-left transition-all cursor-pointer ${
                                    active
                                      ? "border-[var(--echo-accent)] bg-[var(--echo-accent)]/12"
                                      : isDark
                                        ? "border-white/10 hover:border-white/25 hover:bg-white/[0.04]"
                                        : "border-black/8 hover:border-black/22 hover:bg-black/[0.03]"
                                  }`}
                                >
                                  <span
                                    className="h-6 w-6 rounded-lg border border-black/15 dark:border-white/20 shrink-0 shadow-xs"
                                    style={{
                                      background: isDark
                                        ? preset.previewDark
                                        : preset.previewLight,
                                    }}
                                    aria-hidden="true"
                                  />
                                  <span className="min-w-0">
                                    <span className="block text-[11px] font-semibold leading-tight truncate">
                                      {preset.name}
                                    </span>
                                    <span className="block text-[9.5px] opacity-55 truncate">
                                      {preset.categoryLabel}
                                    </span>
                                  </span>
                                </button>
                              );
                            })}
                          </div>

                          {/* Quick Auto Sun Sync Toggle */}
                          <div className="mt-2.5 pt-2.5 border-t border-black/8 dark:border-white/10 flex items-center justify-between gap-2">
                            <div className="min-w-0">
                              <div className="text-[11px] font-semibold truncate">
                                Auto Sun Sync
                              </div>
                              <div className="text-[9.5px] opacity-60 truncate">
                                {solarMatch.phaseLabel} →{" "}
                                {
                                  getBackgroundPreset(solarMatch.backgroundId)
                                    .name
                                }
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                const nextVal =
                                  !localProfile.autoSyncBackgroundWithSun;
                                handleUpdateProfile({
                                  ...localProfile,
                                  autoSyncBackgroundWithSun: nextVal,
                                });
                                notify(
                                  nextVal
                                    ? `Auto sun sync on (${solarMatch.phaseLabel}).`
                                    : "Auto sun sync off.",
                                );
                              }}
                              className={`px-2.5 py-1 rounded-lg text-[10.5px] font-semibold border transition-colors cursor-pointer shrink-0 ${
                                localProfile.autoSyncBackgroundWithSun
                                  ? "border-transparent bg-[var(--echo-accent)] text-[var(--echo-accent-fg)]"
                                  : "border-black/12 dark:border-white/15 opacity-80 hover:opacity-100"
                              }`}
                            >
                              {localProfile.autoSyncBackgroundWithSun
                                ? "On"
                                : "Off"}
                            </button>
                          </div>

                          {/* Intensity Strip */}
                          <div className="mt-3 pt-2.5 border-t border-black/8 dark:border-white/10 flex items-center justify-between gap-2">
                            <span className="text-[11px] opacity-65">
                              Intensity
                            </span>
                            <div className="inline-flex items-center gap-0.5 p-0.5 rounded-lg border border-black/10 dark:border-white/10 bg-black/[0.03] dark:bg-white/[0.04]">
                              {BACKGROUND_INTENSITIES.map((opt) => {
                                const selected =
                                  activeBackgroundIntensity === opt.id;
                                return (
                                  <button
                                    key={opt.id}
                                    type="button"
                                    onClick={() => {
                                      handleUpdateProfile({
                                        ...localProfile,
                                        backgroundIntensity: opt.id,
                                      });
                                    }}
                                    className={`px-2 py-1 rounded-md text-[10.5px] font-medium transition-colors cursor-pointer ${
                                      selected
                                        ? "bg-[var(--echo-accent)] text-[var(--echo-accent-fg)] font-semibold"
                                        : "opacity-70 hover:opacity-100"
                                    }`}
                                  >
                                    {opt.label}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>

                  {/* Dark / Light theme toggle */}
                  <button
                    type="button"
                    onClick={() =>
                      setTheme((t) => {
                        const next: "dark" | "light" =
                          t === "dark" ? "light" : "dark";
                        setLocalProfile((prev) => {
                          const updated: LocalProfile = {
                            ...prev,
                            theme: next,
                          };
                          saveLocalProfile(updated);
                          return updated;
                        });
                        return next;
                      })
                    }
                    aria-label={
                      isDark ? "Switch to light mode" : "Switch to dark mode"
                    }
                    className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-xl border border-black/10 dark:border-white/10 hover:bg-black/5 dark:hover:bg-white/8 active:scale-95 transition-all cursor-pointer shrink-0"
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
                    className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-xl border border-black/10 dark:border-white/10 hover:bg-black/5 dark:hover:bg-white/8 active:scale-95 transition-all cursor-pointer shrink-0"
                  >
                    <Settings className="h-4 w-4" />
                  </button>

                  {/* Primary CTA */}
                  <button
                    type="button"
                    onClick={() => {
                      if (navFilter === "reminders") {
                        const input = document.getElementById(
                          "quick-reminder-input",
                        );
                        if (input instanceof HTMLInputElement) {
                          input.scrollIntoView({
                            behavior: "smooth",
                            block: "center",
                          });
                          input.focus();
                        }
                        return;
                      }
                      if (navFilter === "habits") {
                        const input =
                          document.getElementById("new-habit-input");
                        if (input instanceof HTMLInputElement) {
                          input.scrollIntoView({
                            behavior: "smooth",
                            block: "center",
                          });
                          input.focus();
                        }
                        return;
                      }
                      void handleCreateNote(
                        navFilter.startsWith("cat:")
                          ? navFilter.slice(4)
                          : "Ideas",
                        "",
                        "",
                        navFilter === "drafts",
                      );
                    }}
                    className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-[var(--echo-accent)] text-[var(--echo-accent-fg)] hover:opacity-90 transition-opacity cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Plus className="h-4 w-4" />
                    <span>
                      {navFilter === "reminders"
                        ? "New Reminder"
                        : navFilter === "habits"
                          ? "New Habit"
                          : navFilter === "drafts"
                            ? "New Draft"
                            : "New Note"}
                    </span>
                  </button>
                </div>
              </header>

              {/* Workspace Canvas */}
              <div className="relative z-10 flex-1 overflow-y-auto overflow-x-hidden px-4 sm:px-8 lg:px-10 pt-4 sm:pt-7 pb-24 sm:pb-8">
                <div className="max-w-7xl mx-auto">
                  {/* Interactive Hero Studio Pulse Strip (on All Notes) + Editorial Section Header */}
                  {navFilter === "all" &&
                  !searchQuery.trim() &&
                  !colorFilter &&
                  !tagFilter ? (
                    <div className="mb-6 sm:mb-8 rounded-2xl border border-black/10 dark:border-white/12 bg-white/65 dark:bg-[#131926]/65 backdrop-blur-xl p-4 sm:p-5 shadow-sm space-y-4">
                      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-[var(--echo-accent)] mb-1">
                            {getGreeting()}
                            {activeDisplayName ? `, ${activeDisplayName}` : ""}
                          </p>
                          <div className="flex items-baseline gap-3 flex-wrap">
                            <h1
                              className="text-2xl sm:text-3xl font-semibold tracking-tight"
                              style={{ fontFamily: "var(--font-display)" }}
                            >
                              {activeHeading}
                            </h1>
                            <span className="text-xs text-[#6B7280] dark:text-[#8E96A4] tabular-nums">
                              {filteredNotes.length}{" "}
                              {filteredNotes.length === 1 ? "note" : "notes"} ·{" "}
                              {!isAuthenticated
                                ? localProfile.localAutoSave
                                  ? "Saved on device"
                                  : "Local session"
                                : isOnline
                                  ? "Cloud synced"
                                  : "Offline queue"}
                            </span>
                          </div>
                        </div>

                        {/* Live Daily Streak & Activity Spark */}
                        <div className="flex items-center gap-4 px-3.5 py-2.5 rounded-xl border border-black/8 dark:border-white/10 bg-black/[0.025] dark:bg-white/[0.03] shrink-0">
                          <div>
                            <div className="flex items-center gap-1.5 text-xs font-semibold tabular-nums">
                              <Flame className="h-3.5 w-3.5 text-[var(--echo-accent)]" />
                              <span>{streakDays}d streak</span>
                            </div>
                            <div className="text-[11px] text-[#6B7280] dark:text-[#8E96A4] tabular-nums mt-0.5">
                              {todayWords} / {dailyWordGoal} words today
                            </div>
                          </div>
                          {/* Mini 7-bar activity spark */}
                          <div
                            className="flex items-end gap-1 h-7"
                            aria-hidden="true"
                          >
                            {[
                              0.35,
                              0.55,
                              0.45,
                              0.75,
                              0.6,
                              0.85,
                              Math.max(
                                0.25,
                                Math.min(
                                  1,
                                  todayWords / Math.max(1, dailyWordGoal),
                                ),
                              ),
                            ].map((ratio, i) => (
                              <span
                                key={i}
                                className="w-1.5 rounded-full transition-all duration-300"
                                style={{
                                  height: `${Math.round(ratio * 24)}px`,
                                  backgroundColor:
                                    i === 6
                                      ? "var(--echo-accent)"
                                      : isDark
                                        ? "rgba(255,255,255,0.18)"
                                        : "rgba(20,22,26,0.16)",
                                }}
                              />
                            ))}
                          </div>
                        </div>
                      </div>

                      {/* 4 Quick-Launch Studio Action Tiles */}
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        <motion.button
                          type="button"
                          whileHover={{ y: -2 }}
                          whileTap={{ scale: 0.97 }}
                          onClick={() => {
                            const t = new Date().toLocaleTimeString([], {
                              hour: "numeric",
                              minute: "2-digit",
                            });
                            setEditorQuickAction("voice");
                            void handleCreateNote(
                              "Ideas",
                              `Voice Memo — ${t}`,
                              "",
                              false,
                              {
                                tags: ["voice"],
                              },
                            );
                          }}
                          className="flex items-center gap-2.5 p-2.5 sm:px-3 sm:py-2.5 rounded-xl border border-black/8 dark:border-white/12 bg-white/68 dark:bg-[#171F2E]/68 backdrop-blur-md hover:border-rose-400/50 hover:shadow-md text-left transition-all cursor-pointer"
                        >
                          <span className="h-8 w-8 rounded-lg bg-rose-500/12 text-rose-500 flex items-center justify-center shrink-0">
                            <Mic className="h-4 w-4" />
                          </span>
                          <span className="min-w-0 leading-tight">
                            <span className="block text-xs font-semibold truncate">
                              Voice Memo
                            </span>
                            <span className="block text-[10.5px] text-[#6B7280] dark:text-[#8E96A4] truncate">
                              Record offline
                            </span>
                          </span>
                        </motion.button>

                        <motion.button
                          type="button"
                          whileHover={{ y: -2 }}
                          whileTap={{ scale: 0.97 }}
                          onClick={() => {
                            const t = new Date().toLocaleTimeString([], {
                              hour: "numeric",
                              minute: "2-digit",
                            });
                            setEditorQuickAction("sketch");
                            void handleCreateNote(
                              "Ideas",
                              `Sketch — ${t}`,
                              "",
                              false,
                              {
                                tags: ["sketch"],
                              },
                            );
                          }}
                          className="flex items-center gap-2.5 p-2.5 sm:px-3 sm:py-2.5 rounded-xl border border-black/8 dark:border-white/10 bg-white/68 dark:bg-[#171F2E]/68 backdrop-blur-md hover:shadow-md hover:border-amber-400/50 text-left transition-colors cursor-pointer"
                        >
                          <span className="h-8 w-8 rounded-lg bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                            <PenTool className="h-4 w-4" />
                          </span>
                          <span className="min-w-0 leading-tight">
                            <span className="block text-xs font-semibold truncate">
                              Freehand Sketch
                            </span>
                            <span className="block text-[10.5px] text-[#6B7280] dark:text-[#8E96A4] truncate">
                              Ink canvas
                            </span>
                          </span>
                        </motion.button>

                        <motion.button
                          type="button"
                          whileHover={{ y: -2 }}
                          whileTap={{ scale: 0.97 }}
                          onClick={() => {
                            void handleCreateNote(
                              "Work",
                              "New Task",
                              "- [ ] ",
                              false,
                              {
                                tags: ["todo"],
                                dueAt: Date.now() + 60 * 60_000,
                              },
                            );
                          }}
                          className="flex items-center gap-2.5 p-2.5 sm:px-3 sm:py-2.5 rounded-xl border border-black/8 dark:border-white/10 bg-white/68 dark:bg-[#171F2E]/68 backdrop-blur-md hover:shadow-md hover:border-emerald-400/50 text-left transition-colors cursor-pointer"
                        >
                          <span className="h-8 w-8 rounded-lg bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                            <CheckSquare className="h-4 w-4" />
                          </span>
                          <span className="min-w-0 leading-tight">
                            <span className="block text-xs font-semibold truncate">
                              Quick Task
                            </span>
                            <span className="block text-[10.5px] text-[#6B7280] dark:text-[#8E96A4] truncate">
                              Checklist &amp; due
                            </span>
                          </span>
                        </motion.button>

                        <motion.button
                          type="button"
                          whileHover={{ y: -2 }}
                          whileTap={{ scale: 0.97 }}
                          onClick={() => {
                            const mins = localProfile.pomodoroWorkMinutes ?? 25;
                            setTimerLabel("Pomodoro");
                            setTimerTotal(mins * 60);
                            setTimerSeconds(mins * 60);
                            setTimerRunning(true);
                            setShowSoundscapes(true);
                            notify(`${mins}m focus sprint started.`);
                          }}
                          className="flex items-center gap-2.5 p-2.5 sm:px-3 sm:py-2.5 rounded-xl border border-black/8 dark:border-white/10 bg-white/68 dark:bg-[#171F2E]/68 backdrop-blur-md hover:shadow-md hover:border-indigo-400/50 text-left transition-colors cursor-pointer"
                        >
                          <span className="h-8 w-8 rounded-lg bg-indigo-500/14 text-indigo-500 dark:text-indigo-400 flex items-center justify-center shrink-0">
                            <Timer className="h-4 w-4" />
                          </span>
                          <span className="min-w-0 leading-tight">
                            <span className="block text-xs font-semibold truncate">
                              {localProfile.pomodoroWorkMinutes ?? 25}m Sprint
                            </span>
                            <span className="block text-[10.5px] text-[#6B7280] dark:text-[#8E96A4] truncate">
                              {timerRunning
                                ? formatClock(timerSeconds)
                                : "Focus stage"}
                            </span>
                          </span>
                        </motion.button>
                      </div>
                    </div>
                  ) : navFilter === "brief" ||
                    navFilter === "study" ||
                    navFilter === "ramadan" ||
                    navFilter === "finance" ? null : (
                    <div className="flex flex-wrap items-baseline justify-between gap-3 sm:gap-4 mb-5 sm:mb-8">
                      <div>
                        <div className="flex items-center gap-2.5">
                          {activeFolder && (
                            <span
                              className="h-3.5 w-3.5 rounded-sm shrink-0"
                              style={{
                                backgroundColor:
                                  activeFolder.customHex ??
                                  resolvePalette(
                                    activeFolder.color,
                                    customPalettes,
                                  ).swatch,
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
                          {navFilter === "reminders" ? (
                            <>
                              {reminderCount}{" "}
                              {reminderCount === 1
                                ? "active reminder"
                                : "active reminders"}
                            </>
                          ) : navFilter === "habits" ? (
                            <>
                              {todayHabitsDoneCount} of{" "}
                              {habitStore.habits.length} completed today ·
                              synced with Calendar
                            </>
                          ) : (
                            <>
                              {filteredNotes.length}{" "}
                              {navFilter === "drafts"
                                ? filteredNotes.length === 1
                                  ? "draft"
                                  : "drafts"
                                : filteredNotes.length === 1
                                  ? "note"
                                  : "notes"}
                            </>
                          )}
                          {colorFilter && (
                            <>
                              <span aria-hidden="true"> · </span>
                              <span>
                                {
                                  resolvePalette(colorFilter, customPalettes)
                                    .label
                                }
                              </span>
                            </>
                          )}
                          {tagFilter && (
                            <>
                              <span aria-hidden="true"> · </span>
                              <span>#{tagFilter}</span>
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
                                {localProfile.localAutoSave !== false ? (
                                  "Saved on this device"
                                ) : (
                                  <>
                                    Local session ·{" "}
                                    <button
                                      type="button"
                                      onClick={() => setShowVaultTransfer(true)}
                                      className="text-[var(--echo-accent)] hover:underline underline-offset-2 cursor-pointer font-medium"
                                    >
                                      Export backup
                                    </button>
                                  </>
                                )}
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
                          tagFilter ||
                          searchQuery.trim() ||
                          navFilter !== "all") && (
                          <button
                            type="button"
                            onClick={() => {
                              setColorFilter(null);
                              setTagFilter(null);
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
                  )}

                  {/* Mobile & Narrow-Screen Fluid View Switcher (Phones < 640px) */}
                  {navFilter !== "reminders" &&
                    navFilter !== "habits" &&
                    navFilter !== "brief" &&
                    navFilter !== "study" &&
                    navFilter !== "ramadan" &&
                    navFilter !== "finance" && (
                      <div className="sm:hidden -mx-4 px-4 mb-5 overflow-x-auto no-scrollbar no-print">
                        <div className="inline-flex items-center gap-1 p-1 rounded-xl border border-black/10 dark:border-white/10 bg-black/[0.03] dark:bg-white/[0.04]">
                          {(
                            [
                              {
                                id: "stacked" as ViewMode,
                                icon: Layers,
                                label: "Decks",
                              },
                              {
                                id: "grid" as ViewMode,
                                icon: LayoutGrid,
                                label: "Grid",
                              },
                              {
                                id: "list" as ViewMode,
                                icon: List,
                                label: "List",
                              },
                              {
                                id: "board" as ViewMode,
                                icon: Columns3,
                                label: "Board",
                              },
                              {
                                id: "calendar" as ViewMode,
                                icon: CalendarDays,
                                label: "Calendar",
                              },
                              {
                                id: "graph" as ViewMode,
                                icon: Network,
                                label: "Graph",
                              },
                              {
                                id: "canvas" as ViewMode,
                                icon: PenTool,
                                label: "Canvas",
                              },
                              {
                                id: "blocks" as ViewMode,
                                icon: NotebookTabs,
                                label: "Studio",
                              },
                            ] as const
                          ).map((m) => {
                            const active = viewMode === m.id;
                            return (
                              <button
                                key={m.id}
                                type="button"
                                onClick={() => setViewMode(m.id)}
                                className={`relative inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-medium transition-colors active:scale-95 cursor-pointer whitespace-nowrap shrink-0 ${
                                  active
                                    ? "text-[#14161A] dark:text-white font-semibold"
                                    : "text-[#6B7280] dark:text-[#8E96A4]"
                                }`}
                              >
                                {active && (
                                  <>
                                    <motion.span
                                      layoutId="mobile-view-pill"
                                      transition={{
                                        type: "spring",
                                        stiffness: 420,
                                        damping: 32,
                                      }}
                                      className="absolute inset-0 rounded-lg bg-white dark:bg-[#222732] shadow-xs"
                                    />
                                    <motion.span
                                      layoutId="mobile-view-glow"
                                      transition={{
                                        type: "spring",
                                        stiffness: 420,
                                        damping: 32,
                                      }}
                                      className="absolute inset-x-2 -bottom-0.5 h-0.5 rounded-full bg-[var(--echo-accent)] shadow-[0_0_8px_var(--echo-accent)]"
                                    />
                                  </>
                                )}
                                <m.icon className="relative z-10 h-3.5 w-3.5" />
                                <span className="relative z-10">{m.label}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                  {/* Pinned Smart View Quick-Filter Chips */}
                  {(localProfile.smartViews ?? []).some(
                    (sv) => sv.pinnedChip,
                  ) &&
                    navFilter !== "brief" &&
                    navFilter !== "habits" &&
                    navFilter !== "ramadan" &&
                    navFilter !== "finance" && (
                      <div className="mb-4 flex flex-wrap items-center gap-1.5">
                        {(localProfile.smartViews ?? [])
                          .filter((sv) => sv.pinnedChip)
                          .map((sv) => {
                            const key: NavFilter = `smart:${sv.id}`;
                            const active = navFilter === key;
                            return (
                              <button
                                key={sv.id}
                                type="button"
                                onClick={() =>
                                  setNavFilter(active ? "all" : key)
                                }
                                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-medium border transition-colors cursor-pointer ${
                                  active
                                    ? "border-amber-500/60 bg-amber-500/15 text-amber-600 dark:text-amber-300"
                                    : "border-black/10 dark:border-white/10 hover:bg-black/5 dark:hover:bg-white/8 opacity-80 hover:opacity-100"
                                }`}
                              >
                                <span
                                  className="h-2 w-2 rounded-full"
                                  style={{ backgroundColor: sv.colorHex }}
                                />
                                <span>{sv.name}</span>
                                <span className="opacity-60 tabular-nums">
                                  {evaluateSmartView(sv, notes).length}
                                </span>
                              </button>
                            );
                          })}
                      </div>
                    )}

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

                  {/* Dedicated Reminders / Habit Tracker / Graph / Kanban Board / Calendar / Stacked Decks */}
                  {navFilter === "reminders" ? (
                    <RemindersView
                      notes={liveNotes}
                      folders={folders}
                      customPalettes={customPalettes}
                      isDark={isDark}
                      defaultTone={localProfile.notificationTone ?? "chime"}
                      defaultLeadMinutes={
                        localProfile.defaultReminderLeadMinutes ?? 10
                      }
                      notificationsEnabled={Boolean(
                        localProfile.notificationsEnabled,
                      )}
                      searchQuery={searchQuery}
                      colorFilter={colorFilter}
                      onChangeColorFilter={setColorFilter}
                      onCreateReminder={handleCreateReminder}
                      onUpdateReminder={(updated) => commitNote(updated, true)}
                      onDeleteReminder={(n) => handleDeleteNote(n)}
                      onEditReminder={(n) => openReminderOrTodoEditor(n)}
                      onOpenAsNote={(n) => openFullNotebookEditor(n)}
                      onChangeDefaultTone={(tone) =>
                        handleUpdateProfile({
                          ...localProfile,
                          notificationTone: tone,
                        })
                      }
                      onToggleNotifications={handleToggleDesktopNotifications}
                      onTestPopup={handleTestReminderPopup}
                      onNotify={notify}
                    />
                  ) : navFilter === "brief" ? (
                    <DailyBriefView
                      displayName={localProfile.displayName}
                      notes={liveNotes}
                      decryptedMap={decryptedMap}
                      habitStore={habitStore}
                      focusLog={focusLog}
                      todayWords={todayWords}
                      dailyWordGoal={dailyWordGoal}
                      prayerConfig={prayerConfig}
                      prayerLog={prayerLog}
                      tasbihStore={tasbihStore}
                      onUpdatePrayerConfig={setPrayerConfig}
                      onTogglePrayerDone={(dayKey, prayerKey) => {
                        setPrayerLog((prev) => {
                          const existing = prev[dayKey] ?? {};
                          return {
                            ...prev,
                            [dayKey]: {
                              ...existing,
                              [prayerKey]: !existing[prayerKey],
                            },
                          };
                        });
                      }}
                      onTestPrayerAlert={(prayerKey) => {
                        const times = calculateDailyPrayerTimes(
                          new Date(),
                          prayerConfig,
                        );
                        triggerPrayerAlert(prayerKey, "due", times[prayerKey]);
                      }}
                      onUpdateTasbih={setTasbihStore}
                      onToggleHabit={handleToggleHabit}
                      onToggleTaskDone={(task) =>
                        void commitNote(
                          {
                            ...task,
                            reminderDone: !task.reminderDone,
                            completedAt: !task.reminderDone
                              ? Date.now()
                              : undefined,
                            updatedAt: Date.now(),
                            dirty: true,
                          },
                          true,
                        )
                      }
                      onRescheduleTask={(task, newDueAt) =>
                        void commitNote(
                          {
                            ...task,
                            dueAt: newDueAt,
                            updatedAt: Date.now(),
                            dirty: true,
                          },
                          true,
                        )
                      }
                      onOpenNote={(n) => openNoteTab(n.id)}
                      onOpenFlashcards={handleOpenGlobalFlashcards}
                      onOpenFocus={() => setShowSoundscapes(true)}
                      onOpenHabits={() => setNavFilter("habits")}
                      onOpenStudyHub={() => setNavFilter("study")}
                      onOpenRamadan={() => setNavFilter("ramadan")}
                      onNewJournalNote={(moodLabel, gratitude) => {
                        const today = new Date();
                        const dateLabel = today.toLocaleDateString(undefined, {
                          weekday: "long",
                          month: "long",
                          day: "numeric",
                          year: "numeric",
                        });
                        const hijri = getHijriDateLabel(today);
                        const body = [
                          `> **Date:** ${dateLabel} · **Hijri:** ${hijri}`,
                          moodLabel ? `> **Mood:** ${moodLabel}` : "",
                          gratitude ? `> **Grateful for:** ${gratitude}` : "",
                          "",
                          "## Reflections",
                          "- ",
                          "",
                          "## Intention for Tomorrow",
                          "- ",
                        ]
                          .filter((l) => l !== undefined)
                          .join("\n");
                        void handleCreateNote(
                          "Journal",
                          `Journal — ${today.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}`,
                          body,
                        );
                      }}
                      onOpenSoundStudio={() => setShowSoundStudio(true)}
                      onOpenChatbot={(prompt) =>
                        setThinkTarget({ note: null, content: prompt ?? "" })
                      }
                      onNewNote={() =>
                        void handleCreateNote("Ideas", "", "", false)
                      }
                      onNotify={notify}
                    />
                  ) : navFilter === "study" ? (
                    <StudyHubView
                      notes={liveNotes}
                      decryptedMap={decryptedMap}
                      focusLog={focusLog}
                      defaultTone={localProfile.notificationTone ?? "chime"}
                      onOpenFlashcards={handleOpenGlobalFlashcards}
                      onOpenSoundStudio={() => setShowSoundStudio(true)}
                      onLogStudySession={(mins, label) => {
                        const entry: FocusLogEntry = {
                          id: `flog-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                          taskId: null,
                          noteId: null,
                          taskTitle: label,
                          folder: "Study",
                          minutes: mins,
                          distractions: 0,
                          completedAt: Date.now(),
                        };
                        setFocusLog((prev) => [entry, ...prev]);
                        void echoDB.saveFocusLogEntry(
                          persistenceUserId ?? LOCAL_VAULT_ID,
                          entry,
                        );
                      }}
                      onNotify={notify}
                    />
                  ) : navFilter === "ramadan" ? (
                    <RamadanPlannerView
                      store={ramadanStore}
                      onUpdateStore={setRamadanStore}
                      prayerConfig={prayerConfig}
                      prayerLog={prayerLog}
                      onTogglePrayerDone={(dayKey, prayerKey) => {
                        setPrayerLog((prev) => {
                          const existing = prev[dayKey] ?? {};
                          return {
                            ...prev,
                            [dayKey]: {
                              ...existing,
                              [prayerKey]: !existing[prayerKey],
                            },
                          };
                        });
                      }}
                      tasbihStore={tasbihStore}
                      onUpdateTasbih={setTasbihStore}
                      onOpenPrayerBrief={() => setNavFilter("brief")}
                      onNotify={notify}
                    />
                  ) : navFilter === "finance" ? (
                    <FinancePlannerView
                      store={financeStore}
                      onUpdateStore={setFinanceStore}
                      onNotify={notify}
                    />
                  ) : navFilter === "habits" ? (
                    <HabitTrackerView
                      habitStore={habitStore}
                      onToggleHabit={handleToggleHabit}
                      onAddHabit={handleAddHabit}
                      onDeleteHabit={handleDeleteHabit}
                      onToggleFreeze={handleToggleHabitFreeze}
                      onSetHabitNote={handleSetHabitNote}
                      onSetReminderTime={(habitId, hhmm) => {
                        const next = setHabitReminderTime(
                          habitStore,
                          habitId,
                          hhmm,
                        );
                        setHabitStore(next);
                        notify(
                          hhmm
                            ? `Habit reminder set for ${hhmm} (respects Quiet Hours).`
                            : "Habit reminder cleared.",
                        );
                      }}
                      quietHoursActive={
                        timerRunning ||
                        isWithinQuietHours(
                          localProfile.quietHoursEnabled,
                          localProfile.quietHoursStart,
                          localProfile.quietHoursEnd,
                        )
                      }
                      onOpenCalendar={() => {
                        setNavFilter("all");
                        setViewMode("calendar");
                      }}
                    />
                  ) : viewMode === "canvas" ? (
                    <EchoCanvas
                      boards={canvases}
                      notes={liveNotes}
                      isDark={isDark}
                      onSaveBoard={(board) => {
                        setCanvases((prev) => {
                          const rest = prev.filter((b) => b.id !== board.id);
                          return [board, ...rest];
                        });
                        void echoDB.saveCanvas(
                          persistenceUserId ?? LOCAL_VAULT_ID,
                          board,
                        );
                      }}
                      onDeleteBoard={(id) => {
                        setCanvases((prev) => prev.filter((b) => b.id !== id));
                        void echoDB.deleteCanvas(
                          persistenceUserId ?? LOCAL_VAULT_ID,
                          id,
                        );
                      }}
                      onOpenNote={(n) => openNoteTab(n.id)}
                    />
                  ) : viewMode === "blocks" ? (
                    <BlockStudioView
                      notes={liveNotes}
                      canvases={canvases}
                      isDark={isDark}
                      onUpdateNote={(updated) => void commitNote(updated, true)}
                      onCreatePage={({
                        title,
                        parentPageId,
                        pageType,
                        blocks,
                      }) => {
                        const created: Note = {
                          id: `note-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                          title,
                          content: "",
                          category: folders[0]?.name ?? "Studio",
                          tags: [pageType],
                          color: localProfile.defaultNoteColor ?? "amber",
                          font: localProfile.defaultEditorFont ?? "sans",
                          fontSize: localProfile.defaultEditorFontSize ?? 16,
                          lineHeight: 1.65,
                          pinned: false,
                          archived: false,
                          parentPageId,
                          pageType,
                          blocks: blocks as ModularBlock[],
                          isEncrypted: false,
                          attachments: [],
                          createdAt: Date.now(),
                          updatedAt: Date.now(),
                          dirty: true,
                        };
                        void commitNote(created, true);
                        return created;
                      }}
                      onOpenNote={(n) => openNoteTab(n.id)}
                      onOpenCanvas={() => {
                        setNavFilter("all");
                        setViewMode("canvas");
                      }}
                    />
                  ) : viewMode === "graph" ? (
                    <KnowledgeGraph
                      notes={filteredNotes}
                      folders={folders}
                      customPalettes={customPalettes}
                      onSelectNote={(n) => setOverviewNoteId(n.id)}
                      onInsertWikiLink={(src, targetTitle) => {
                        if (src.isEncrypted) return;
                        const updatedContent = `${src.content}${src.content.trim() ? "\n\n" : ""}Related: [[${targetTitle}]]`;
                        void commitNote(
                          {
                            ...src,
                            content: updatedContent,
                            updatedAt: Date.now(),
                            dirty: true,
                          },
                          true,
                        );
                        notify(`Linked "${src.title}" → [[${targetTitle}]]`);
                      }}
                    />
                  ) : viewMode === "board" ? (
                    <KanbanBoard
                      notes={filteredNotes}
                      isDark={isDark}
                      customPalettes={customPalettes}
                      columns={localProfile.kanbanColumns}
                      onUpdateColumns={(nextCols: KanbanColumnConfig[]) => {
                        const next = {
                          ...localProfile,
                          kanbanColumns: nextCols,
                        };
                        setLocalProfile(next);
                        saveLocalProfile(next);
                        notify("Board columns saved.");
                      }}
                      onSelectNote={(n) => openReminderOrTodoEditor(n)}
                      onEditNote={(n) => openReminderOrTodoEditor(n)}
                      onChangeStatus={(n, nextStatus: BoardStatus) => {
                        void commitNote(
                          {
                            ...n,
                            boardStatus: nextStatus,
                            reminderDone: nextStatus === "done",
                            updatedAt: Date.now(),
                            dirty: true,
                          },
                          true,
                        );
                      }}
                      onCreateInStatus={(status: BoardStatus) =>
                        void handleCreateNote(
                          navFilter.startsWith("cat:")
                            ? navFilter.slice(4)
                            : "Work",
                          "New To-Do",
                          "",
                          false,
                          { boardStatus: status, tags: ["todo"] },
                        )
                      }
                    />
                  ) : viewMode === "calendar" ? (
                    <CalendarNotesView
                      notes={liveNotes.filter((n) => !n.archived)}
                      customPalettes={customPalettes}
                      habitStore={habitStore}
                      onToggleHabit={handleToggleHabit}
                      onAddHabit={handleAddHabit}
                      onDeleteHabit={handleDeleteHabit}
                      onSelectNote={(n) =>
                        isDedicatedReminderOrTodo(n)
                          ? openReminderOrTodoEditor(n)
                          : setOverviewNoteId(n.id)
                      }
                      onOpenDailyNote={handleOpenDailyNote}
                      onUpdateNote={(n) => void commitNote(n, true)}
                      onNotify={notify}
                      isDark={isDark}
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
                        openNoteTab(n.id);
                      }}
                      onToggleArchive={(n) => void handleToggleArchive(n)}
                      onRestoreNote={(n) => void handleRestoreNote(n)}
                      onDeleteNote={(n) => void handleDeleteNote(n)}
                      onReorderNotes={(src, tgt) =>
                        void handleReorderNotes(src, tgt)
                      }
                      onCreateInCategory={(cat) =>
                        void handleCreateNote(
                          navFilter.startsWith("cat:")
                            ? navFilter.slice(4)
                            : cat,
                          "",
                          "",
                          navFilter === "drafts",
                        )
                      }
                    />
                  )}
                </div>
              </div>

              {/* Spotlight Bottom Dock (Android Phones < 640px) */}
              <nav
                aria-label="Mobile quick actions"
                className="relative z-10 sm:hidden shrink-0 border-t border-black/8 dark:border-white/10 bg-[var(--echo-sidebar-light)]/95 dark:bg-[var(--echo-sidebar-dark)]/95 backdrop-blur-md pb-safe px-2.5 no-print"
              >
                <div className="grid grid-cols-4 h-15 items-center gap-1.5 py-1">
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.93 }}
                    onClick={() => setNavFilter("all")}
                    className={`relative flex flex-col items-center justify-center min-h-[44px] rounded-xl text-[10.5px] font-medium transition-colors cursor-pointer ${
                      !showSoundscapes && navFilter !== "reminders"
                        ? "text-[var(--echo-accent)] font-semibold"
                        : "text-[#6B7280] dark:text-[#9CA3AF]"
                    }`}
                  >
                    {!showSoundscapes && navFilter !== "reminders" && (
                      <motion.span
                        layoutId="spotlight-dock-glow"
                        transition={{
                          type: "spring",
                          stiffness: 420,
                          damping: 30,
                        }}
                        className="absolute inset-x-1 inset-y-0.5 rounded-xl bg-[var(--echo-accent)]/14 border border-[var(--echo-accent)]/25 shadow-[0_0_16px_-4px_var(--echo-accent)]"
                      />
                    )}
                    <Layers className="relative z-10 h-4.5 w-4.5 mb-0.5" />
                    <span className="relative z-10">Notes</span>
                  </motion.button>

                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.93 }}
                    onClick={() => setNavFilter("reminders")}
                    className={`relative flex flex-col items-center justify-center min-h-[44px] rounded-xl text-[10.5px] font-medium transition-colors cursor-pointer ${
                      !showSoundscapes && navFilter === "reminders"
                        ? "text-[var(--echo-accent)] font-semibold"
                        : "text-[#6B7280] dark:text-[#9CA3AF]"
                    }`}
                  >
                    {!showSoundscapes && navFilter === "reminders" && (
                      <motion.span
                        layoutId="spotlight-dock-glow"
                        transition={{
                          type: "spring",
                          stiffness: 420,
                          damping: 30,
                        }}
                        className="absolute inset-x-1 inset-y-0.5 rounded-xl bg-[var(--echo-accent)]/14 border border-[var(--echo-accent)]/25 shadow-[0_0_16px_-4px_var(--echo-accent)]"
                      />
                    )}
                    <span className="relative z-10">
                      <CalendarClock className="h-4.5 w-4.5 mb-0.5" />
                      {reminderCount > 0 && (
                        <span className="absolute -top-1 -right-2 min-w-[14px] h-[14px] px-1 rounded-full bg-rose-500 text-white text-[9px] font-bold flex items-center justify-center tabular-nums">
                          {reminderCount > 9 ? "9+" : reminderCount}
                        </span>
                      )}
                    </span>
                    <span className="relative z-10">Reminders</span>
                  </motion.button>

                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.93 }}
                    onClick={() => setShowSoundscapes(true)}
                    className={`relative flex flex-col items-center justify-center min-h-[44px] rounded-xl text-[10.5px] font-medium transition-colors cursor-pointer ${
                      showSoundscapes || audioPlaying || timerRunning
                        ? "text-[var(--echo-accent)] font-semibold"
                        : "text-[#6B7280] dark:text-[#9CA3AF]"
                    }`}
                  >
                    {(showSoundscapes || audioPlaying || timerRunning) && (
                      <motion.span
                        layoutId="spotlight-dock-glow"
                        transition={{
                          type: "spring",
                          stiffness: 420,
                          damping: 30,
                        }}
                        className="absolute inset-x-1 inset-y-0.5 rounded-xl bg-[var(--echo-accent)]/14 border border-[var(--echo-accent)]/25 shadow-[0_0_16px_-4px_var(--echo-accent)]"
                      />
                    )}
                    <Headphones className="relative z-10 h-4.5 w-4.5 mb-0.5" />
                    <span className="relative z-10 tabular-nums">
                      {timerRunning ? formatClock(timerSeconds) : "Focus"}
                    </span>
                  </motion.button>

                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.92 }}
                    onClick={() => {
                      if (navFilter === "reminders") {
                        const input = document.getElementById(
                          "quick-reminder-input",
                        );
                        if (input instanceof HTMLInputElement) {
                          input.scrollIntoView({
                            behavior: "smooth",
                            block: "center",
                          });
                          input.focus();
                        }
                        return;
                      }
                      if (navFilter === "habits") {
                        const input =
                          document.getElementById("new-habit-input");
                        if (input instanceof HTMLInputElement) {
                          input.scrollIntoView({
                            behavior: "smooth",
                            block: "center",
                          });
                          input.focus();
                        }
                        return;
                      }
                      void handleCreateNote(
                        navFilter.startsWith("cat:")
                          ? navFilter.slice(4)
                          : "Ideas",
                        "",
                        "",
                        navFilter === "drafts",
                      );
                    }}
                    className="flex flex-col items-center justify-center min-h-[44px] rounded-xl bg-[var(--echo-accent)] text-[var(--echo-accent-fg)] text-[10.5px] font-bold shadow-sm cursor-pointer"
                  >
                    <Plus className="h-4.5 w-4.5 mb-0.5" />
                    <span>
                      {navFilter === "reminders"
                        ? "Remind"
                        : navFilter === "habits"
                          ? "Habit"
                          : "New"}
                    </span>
                  </motion.button>
                </div>
              </nav>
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
                openNoteTab(n.id);
              }}
              onUnlock={handleUnlockNote}
              onOpenEncrypt={(n) => setEncryptTarget(n)}
              onOpenShare={(n) =>
                setShareTarget({
                  note: n,
                  content: n.isEncrypted
                    ? (decryptedMap[n.id] ?? "")
                    : n.content,
                })
              }
              onOpenThink={(n) =>
                setThinkTarget({
                  note: n,
                  content: n.isEncrypted
                    ? (decryptedMap[n.id] ?? "")
                    : n.content,
                })
              }
              onStudyFlashcards={(cards, title) =>
                setFlashcardTarget({ cards, title })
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
              onToggleChecklistItem={(n, nextContent) =>
                void handleSaveEditorDraft(
                  { ...n, updatedAt: Date.now(), dirty: true },
                  nextContent,
                )
              }
              onNotify={notify}
            />
          )}
        </AnimatePresence>

        {/* Reusable Templates & Starter Vault Packs Modal */}
        <AnimatePresence>
          {showTemplates && (
            <TemplatesModal
              authorName={activeDisplayName || undefined}
              onSelect={(tpl, asDraft) =>
                void handleCreateFromTemplate(tpl, asDraft)
              }
              onInstallPack={(pack: StarterVaultPack) => {
                const now = Date.now();
                pack.notes.forEach((pn, idx) => {
                  void handleCreateNote(
                    pack.folderName,
                    pn.title,
                    pn.content,
                    false,
                    {
                      color: pn.color,
                      font: pn.font,
                      tags: pn.tags,
                      wordGoal: pn.wordGoal,
                    },
                  );
                  if (
                    idx === 0 &&
                    !folders.some(
                      (f) =>
                        f.name.toLowerCase() === pack.folderName.toLowerCase(),
                    )
                  ) {
                    const newFolder: NoteFolder = {
                      id: `folder-${now}-${Math.random().toString(36).slice(2, 6)}`,
                      name: pack.folderName,
                      color: "amber",
                      customHex: pack.swatch,
                      createdAt: now,
                    };
                    setFolders((prev) => [...prev, newFolder]);
                    void echoDB.saveFolder(
                      persistenceUserId ?? LOCAL_VAULT_ID,
                      newFolder,
                    );
                  }
                });
                notify(
                  `Installed "${pack.name}" (${pack.notes.length} notes) into ${pack.folderName}!`,
                );
              }}
              onClose={() => setShowTemplates(false)}
            />
          )}
        </AnimatePresence>

        {/* Voice Note → Transcript → Flashcards & Tasks Studio */}
        <AnimatePresence>
          {showVoiceModal && (
            <VoiceCaptureModal
              onSaveTranscriptNote={(title, markdown, tags) =>
                void handleCreateNote("Research", title, markdown, false, {
                  tags,
                })
              }
              onCreateTask={(title, details) =>
                void handleCreateReminder({
                  title,
                  details,
                  dueAt: Date.now() + 2 * 60 * 60 * 1000,
                  color: "amber",
                  recurrence: "none",
                  category: "Tasks",
                  notificationTone: localProfile.notificationTone ?? "chime",
                  notifyBeforeMinutes:
                    localProfile.defaultReminderLeadMinutes ?? 10,
                })
              }
              onClose={() => setShowVoiceModal(false)}
              onNotify={notify}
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

        {/* Global Quick-Capture Command Palette (Ctrl+K / Ctrl+Shift+P) */}
        <AnimatePresence>
          {showCommandPalette && (
            <CommandPalette
              notes={notes}
              folders={folders}
              isDark={isDark}
              hasVaultPin={Boolean(localProfile.pinHash)}
              pomodoroWorkMinutes={localProfile.pomodoroWorkMinutes ?? 25}
              onNewNote={(initialTitle) =>
                void handleCreateNote(
                  navFilter.startsWith("cat:") ? navFilter.slice(4) : "Ideas",
                  initialTitle ?? "",
                  "",
                  false,
                )
              }
              onNewDraft={() => void handleCreateNote("Ideas", "", "", true)}
              onQuickTask={(rawInput) => {
                const parsed = parseNaturalReminderInput(rawInput, folders);
                const matchedFolder = parsed.category
                  ? folders.find(
                      (f) =>
                        f.name.toLowerCase() === parsed.category!.toLowerCase(),
                    )
                  : undefined;
                const category =
                  matchedFolder?.name ?? parsed.category ?? "Work";
                const dueAt = parsed.dueAt ?? Date.now() + 60 * 60_000;
                void handleCreateReminder({
                  title: parsed.cleanTitle || rawInput.trim(),
                  details: "- [ ] ",
                  dueAt,
                  color: matchedFolder?.color ?? "cobalt",
                  recurrence: parsed.recurrence ?? "none",
                  category,
                  notificationTone: localProfile.notificationTone ?? "chime",
                  notifyBeforeMinutes:
                    localProfile.defaultReminderLeadMinutes ?? 10,
                });
              }}
              onLaunchFocusSprint={() => {
                const mins = localProfile.pomodoroWorkMinutes ?? 25;
                setTimerLabel("Pomodoro");
                setTimerTotal(mins * 60);
                setTimerSeconds(mins * 60);
                setTimerRunning(true);
                setShowSoundscapes(true);
                notify(`${mins}m focus sprint started.`);
              }}
              onOpenTemplates={() => setShowTemplates(true)}
              onOpenNewFolder={() =>
                setFolderModalState({ open: true, editing: null })
              }
              onOpenScratchpad={() => setShowScratchpad((v) => !v)}
              onOpenImport={() => setShowImportModal(true)}
              onOpenWebClipper={() =>
                setWebClipperData({ open: true, initial: null })
              }
              onOpenVaultTransfer={() => setShowVaultTransfer(true)}
              onOpenReminders={() => {
                setEditingNoteId(null);
                setNavFilter("reminders");
              }}
              onOpenHabits={() => {
                setEditingNoteId(null);
                setNavFilter("habits");
              }}
              onOpenGraph={() => {
                setEditingNoteId(null);
                setViewMode("graph");
              }}
              onOpenBoard={() => {
                setEditingNoteId(null);
                setViewMode("board");
              }}
              onOpenCalendar={() => {
                setEditingNoteId(null);
                setViewMode("calendar");
              }}
              onOpenStacks={() => {
                setEditingNoteId(null);
                setViewMode("stacked");
              }}
              onOpenGrid={() => {
                setEditingNoteId(null);
                setViewMode("grid");
              }}
              onOpenList={() => {
                setEditingNoteId(null);
                setViewMode("list");
              }}
              onOpenCanvas={() => {
                setEditingNoteId(null);
                setViewMode("canvas");
              }}
              onOpenBlockStudio={() => {
                setEditingNoteId(null);
                setViewMode("blocks");
              }}
              onOpenSmartViews={() => setShowSmartViewsModal(true)}
              onOpenWeeklyReview={() => setShowWeeklyReviewModal(true)}
              onOpenFlashcards={handleOpenGlobalFlashcards}
              onOpenSoundscapes={() => setShowSoundscapes(true)}
              onOpenThink={() => setThinkTarget({ note: null, content: "" })}
              onOpenReleaseCarousel={() => setShowReleaseCarousel(true)}
              onLockVault={() => setVaultLocked(true)}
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

        {/* Cross-Device QR & Encrypted .echovault Transfer Modal */}
        <AnimatePresence>
          {showVaultTransfer && (
            <VaultTransferModal
              notes={notes}
              folders={folders}
              customPalettes={customPalettes}
              onImportVault={handleImportVault}
              onNotify={notify}
              onClose={() => setShowVaultTransfer(false)}
            />
          )}
        </AnimatePresence>

        {/* Smart Markdown Clipper & Android Share Target Modal */}
        <AnimatePresence>
          {webClipperData.open && (
            <WebClipperModal
              initialClip={webClipperData.initial}
              folders={folders}
              onSaveClip={({ title, content, category, tags, asDraft }) => {
                void handleCreateNote(category, title, content, asDraft, {
                  tags,
                });
                notify(`Saved clip "${title}".`);
              }}
              onClose={() => setWebClipperData({ open: false, initial: null })}
            />
          )}
        </AnimatePresence>

        {/* Flashcard Study Modal */}
        <AnimatePresence>
          {flashcardTarget && (
            <FlashcardModal
              cards={flashcardTarget.cards}
              title={flashcardTarget.title}
              isDark={isDark}
              onClose={() => setFlashcardTarget(null)}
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
                if (!persistenceUserId) setHasGuestEdits(true);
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
              allFolders={folders}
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
              onClose={() =>
                setFolderModalState({ open: false, editing: null })
              }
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

        {/* Sound Studio Modal (16 handcrafted chimes) */}
        <AnimatePresence>
          {showSoundStudio && (
            <SoundStudioModal
              reminderTone={localProfile.notificationTone ?? "chime"}
              prayerTone={prayerConfig.alertTone ?? "fajr-breeze"}
              startupSoundId={localProfile.startupSoundId ?? "aurora-bloom"}
              onChangeReminderTone={(tone) =>
                handleUpdateProfile({ ...localProfile, notificationTone: tone })
              }
              onChangePrayerTone={(tone) =>
                setPrayerConfig((prev) => ({ ...prev, alertTone: tone }))
              }
              onChangeStartupSound={(soundId) =>
                handleUpdateProfile({
                  ...localProfile,
                  startupSoundId: soundId,
                })
              }
              onClose={() => setShowSoundStudio(false)}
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
              activeTasks={liveNotes.filter(
                (n) => !n.archived && !n.isEncrypted,
              )}
              linkedTaskId={linkedFocusTaskId}
              onSelectLinkedTask={setLinkedFocusTaskId}
              customWorkMinutes={localProfile.pomodoroWorkMinutes ?? 25}
              customBreakMinutes={localProfile.pomodoroBreakMinutes ?? 5}
              binauralMode={binauralMode}
              onChangeBinauralMode={(mode: BinauralMode) => {
                setBinauralMode(mode);
                soundscapeEngine.setBinauralMode(mode);
              }}
              customMixPresets={localProfile.customMixPresets ?? []}
              onSaveCustomPreset={(presetName: string) => {
                const preset: CustomMixPreset = {
                  id: `mix-${Date.now()}`,
                  name: presetName.trim().slice(0, 32) || "Custom Mix",
                  volumes: { ...volumes },
                  binaural: binauralMode,
                };
                const next = {
                  ...localProfile,
                  customMixPresets: [
                    ...(localProfile.customMixPresets ?? []),
                    preset,
                  ],
                };
                setLocalProfile(next);
                saveLocalProfile(next);
                notify(`Saved mix preset "${preset.name}".`);
              }}
              onDeleteCustomPreset={(id: string) => {
                const next = {
                  ...localProfile,
                  customMixPresets: (
                    localProfile.customMixPresets ?? []
                  ).filter((p) => p.id !== id),
                };
                setLocalProfile(next);
                saveLocalProfile(next);
                notify("Preset removed.");
              }}
              sessionIntention={sessionIntention}
              onChangeIntention={setSessionIntention}
              distractionsCount={distractionsCount}
              onIncrementDistractions={() => setDistractionsCount((c) => c + 1)}
              focusLog={focusLog}
              onClose={() => setShowSoundscapes(false)}
            />
          )}
        </AnimatePresence>

        {/* Cloud Sync, Portable Vault & Custom Palettes Modal */}
        <AnimatePresence>
          {showSyncModal && (
            <SyncCloudModal
              isAuthenticated={isAuthenticated}
              localAutoSave={Boolean(localProfile.localAutoSave)}
              userEmail={authUser?.email}
              isOnline={isOnline}
              simulatedOffline={simulatedOffline}
              pendingCount={pendingCount}
              lastSyncedAt={lastSyncedAt}
              syncing={syncing}
              notes={notes}
              folders={folders}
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
                if (persistenceUserId) {
                  await echoDB.saveCustomPalette(persistenceUserId, p);
                } else {
                  setHasGuestEdits(true);
                }
              }}
              onDeleteCustomPalette={async (id) => {
                setCustomPalettes((prev) => prev.filter((p) => p.id !== id));
                if (colorFilter === `custom:${id}`) setColorFilter(null);
                if (persistenceUserId) {
                  await echoDB.deleteCustomPalette(persistenceUserId, id);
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
              onCreateTaskFromText={(title, details) =>
                void handleCreateReminder({
                  title,
                  details,
                  dueAt: Date.now() + 2 * 60 * 60 * 1000,
                  color: "amber",
                  recurrence: "none",
                  category: "Tasks",
                  notificationTone: localProfile.notificationTone ?? "chime",
                  notifyBeforeMinutes:
                    localProfile.defaultReminderLeadMinutes ?? 10,
                })
              }
              onCreateFlashcardNote={(title, md) =>
                void handleCreateNote("Study", title, md, false, {
                  tags: ["flashcard"],
                })
              }
              onOpenNoteById={(noteId) => {
                setThinkTarget(null);
                openNoteTab(noteId);
              }}
              onClose={() => setThinkTarget(null)}
              onNotify={notify}
            />
          )}
        </AnimatePresence>

        {/* Creator Support / Show Care Popup (Mustaquim Ahmad) */}
        <AnimatePresence>
          {showSupportModal && (
            <SupportCreatorModal
              onDismissForever={() => {
                try {
                  window.localStorage.setItem(SUPPORT_DISMISSED_KEY, "1");
                } catch {
                  // ignore
                }
                notify(
                  "Got it — automatic reminder disabled. You can open Show Care anytime in the sidebar.",
                );
              }}
              onClose={() => setShowSupportModal(false)}
              onNotify={notify}
            />
          )}
        </AnimatePresence>

        {/* Automatic Post-Update "What's New" Modal */}
        <AnimatePresence>
          {showWhatsNew && (
            <WhatsNewModal
              version={APP_VERSION}
              isDark={isDark}
              customNotes={whatsNewCustomNotes}
              onOpenReel={() => setShowReleaseCarousel(true)}
              onClose={dismissWhatsNew}
            />
          )}
        </AnimatePresence>

        {/* Non-Blocking Update Restart Overlay (prevents Windows "Not Responding") */}
        <AnimatePresence>
          {installingUpdate && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
              role="status"
              aria-live="polite"
            >
              <div
                className={`w-full max-w-sm rounded-2xl border p-6 text-center space-y-3 shadow-2xl ${
                  isDark
                    ? "bg-[#0E1117] border-white/12 text-[#F1F3F5]"
                    : "bg-white border-black/10 text-[#14161A]"
                }`}
              >
                <div className="mx-auto h-10 w-10 rounded-full border-2 border-[var(--echo-accent)]/25 border-t-[var(--echo-accent)] animate-spin" />
                <div className="text-sm font-bold">
                  Updating to EchoFlow v{installingUpdate.version}
                </div>
                <p
                  className={`text-xs leading-relaxed ${isDark ? "text-[#9BA3B0]" : "text-[#5B6472]"}`}
                >
                  {installingUpdate.slow
                    ? "Still preparing the installer. If Windows does not close EchoFlow automatically, close it from the system tray and reopen it to finish updating."
                    : "Saving your local vault and restarting safely. All notes, wallets, and settings are kept."}
                </p>
                {installingUpdate.slow && (
                  <button
                    type="button"
                    onClick={() => setInstallingUpdate(null)}
                    className="mt-1 inline-flex items-center justify-center px-4 py-1.5 rounded-lg text-xs font-semibold bg-[var(--echo-accent)] text-[var(--echo-accent-fg)] hover:opacity-90 cursor-pointer"
                  >
                    Close
                  </button>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* EchoFlow Latest-Version Interactive Release Reel */}
        <AnimatePresence>
          {showReleaseCarousel && (
            <ReleaseCarouselModal
              initialTheme={theme}
              onClose={() => setShowReleaseCarousel(false)}
              onNotify={notify}
            />
          )}
        </AnimatePresence>

        {/* Unified Reminder & To-Do Editor Modal (Checklist + Schedule + MS Word Formatting) */}
        <AnimatePresence>
          {reminderEditorNote && (
            <ReminderTodoEditorModal
              key={reminderEditorNote.id}
              note={reminderEditorNote}
              initialContent={
                reminderEditorNote.isEncrypted
                  ? (decryptedMap[reminderEditorNote.id] ?? "")
                  : reminderEditorNote.content
              }
              folders={folders}
              customPalettes={customPalettes}
              isDark={isDark}
              defaultTone={localProfile.notificationTone ?? "chime"}
              defaultLeadMinutes={localProfile.defaultReminderLeadMinutes ?? 10}
              onSave={(updated, plain) => handleSaveEditorDraft(updated, plain)}
              onDelete={(n) => handleDeleteNote(n)}
              onOpenFullNotebook={(updated, plain) => {
                void handleSaveEditorDraft(updated, plain);
                setReminderEditorNoteId(null);
                openNoteTab(updated.id);
              }}
              onClose={() => setReminderEditorNoteId(null)}
              onNotify={notify}
            />
          )}
        </AnimatePresence>

        {/* v3.0.0 Dynamic Smart Query Views Modal */}
        <SmartViewsModal
          open={showSmartViewsModal}
          onClose={() => setShowSmartViewsModal(false)}
          smartViews={localProfile.smartViews ?? []}
          notes={notes}
          folders={folders.map((f) => f.name)}
          isDark={isDark}
          onSaveSmartViews={(nextViews: SmartView[]) => {
            const next = { ...localProfile, smartViews: nextViews };
            setLocalProfile(next);
            saveLocalProfile(next);
            notify("Smart views updated.");
          }}
        />

        {/* v3.0.0 Automated Weekly & Monthly Review Studio */}
        <WeeklyReviewModal
          open={showWeeklyReviewModal}
          onClose={() => setShowWeeklyReviewModal(false)}
          notes={notes}
          decryptedMap={decryptedMap}
          habits={habitStore}
          focusLog={focusLog}
          isDark={isDark}
          onSaveAsJournal={(title, markdown) => {
            void handleCreateNote("Journal", title, markdown, false, {
              tags: ["review", "journal"],
            });
            setShowWeeklyReviewModal(false);
            notify(`Saved "${title}" to Journal.`);
          }}
        />

        {/* Interactive Floating Reminder & Scheduled Note Popups */}
        <ReminderPopup
          alerts={activeReminderPopups}
          customPalettes={customPalettes}
          isDark={isDark}
          onOpenNote={handleOpenPopupNote}
          onMarkDone={(alert) => void handleMarkPopupDone(alert)}
          onSnooze={(alert, mins) => void handleSnoozePopup(alert, mins)}
          onDismiss={(key) => {
            dismissDesktopReminderPopup(key);
            setActiveReminderPopups((prev) =>
              prev.filter((p) => p.key !== key),
            );
          }}
        />

        {/* Subtle Toast Notification */}
        <AnimatePresence>
          {toast && (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
              transition={{ duration: 0.18 }}
              role="status"
              className="fixed bottom-[calc(4.5rem+env(safe-area-inset-bottom,0px))] sm:bottom-5 right-4 sm:right-5 z-50 px-4 py-2.5 rounded-xl border border-black/12 dark:border-white/14 bg-[#14171D] dark:bg-[#F3F4F6] text-white dark:text-[#111419] text-xs font-medium shadow-xl no-print"
            >
              {toast}
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </MotionConfig>
  );
}
