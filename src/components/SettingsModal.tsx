import { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "motion/react";
import {
  Bell,
  CalendarDays,
  Check,
  Clock,
  Cloud,
  Columns3,
  Database,
  Download,
  FolderSync,
  HardDrive,
  Heart,
  Info,
  KeyRound,
  Layers,
  LayoutGrid,
  List,
  Lock,
  LogIn,
  LogOut,
  MonitorSmartphone,
  Moon,
  MoonStar,
  Music2,
  Network,
  Palette,
  RefreshCw,
  RotateCcw,
  Search,
  Shield,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Timer,
  Trash2,
  Type,
  Upload,
  User,
  Volume2,
  X,
  Zap,
} from "lucide-react";
import type {
  AuthUser,
  BuiltInColorKey,
  CustomColorScheme,
  Note,
  NoteFolder,
  NoteFontKey,
  NotificationToneId,
  StartupSoundId,
  ViewMode,
} from "../types";
import {
  BUILT_IN_COLOR_KEYS,
  BUILT_IN_PALETTES,
  getFontOption,
  NOTE_FONTS,
  type NoteFontCategory,
  resolvePalette,
} from "../lib/palettes";
import {
  NOTIFICATION_TONES,
  soundscapeEngine,
  STARTUP_SOUNDS,
} from "../lib/soundscapes";
import { LATEST_RELEASE_VERSION } from "../lib/carouselRenderer";
import {
  DEFAULT_GITHUB_REPO,
  checkDesktopUpdates,
  downloadDesktopUpdate,
  getDesktopAutoLaunch,
  installDesktopUpdate,
  isDesktopApp,
  isNewerVersion,
  pickDesktopMirrorFolder,
  setDesktopAutoLaunch,
  subscribeDesktopUpdateEvents,
} from "../lib/desktopBridge";
import { REMINDER_LEAD_OPTIONS } from "./ReminderPopup";
import { LicenseKeyCard } from "./LicenseKeyCard";
import {
  exportEncryptedVault,
  exportVaultJson,
  parseVaultBackup,
} from "../lib/export";
import {
  getBackgroundPreset,
  resolveSolarBackground,
  type AnimatedBackgroundId,
  type BackgroundIntensity,
} from "../lib/backgrounds";
import { DEFAULT_PRAYER_CONFIG, type PrayerConfig } from "../lib/prayerTimes";
import {
  KEYSTROKE_SOUND_OPTIONS,
  tactileAudio,
  type KeystrokeSoundMode,
} from "../lib/tactileAudio";
import { AnimatedBackground } from "./AnimatedBackground";
import { BackgroundGalleryPicker } from "./BackgroundGalleryPicker";
import {
  ACCENT_PRESETS,
  DEFAULT_LOCAL_PROFILE,
  SURFACE_TINTS,
  applyProfileThemeVars,
  generatePinSalt,
  getContrastText,
  getGreeting,
  getInitials,
  hashVaultPin,
  type EditorWidthPreset,
  type LocalProfile,
  type SurfaceTintKey,
} from "../lib/profile";

export type SettingsTab =
  | "appearance"
  | "profile"
  | "workspace"
  | "security"
  | "about";

interface SettingsModalProps {
  initialTab?: SettingsTab;
  profile: LocalProfile;
  theme: "dark" | "light";
  viewMode: ViewMode;
  dailyWordGoal: number;
  authUser: AuthUser | null;
  appVersion: string;
  notes: Note[];
  folders: NoteFolder[];
  customPalettes: CustomColorScheme[];
  prayerConfig?: PrayerConfig;
  onUpdateProfile: (next: LocalProfile) => void;
  onChangeViewMode: (mode: ViewMode) => void;
  onChangeDailyWordGoal: (goal: number) => void;
  onOpenAuth: (mode: "login" | "signup") => void;
  onSignOut: () => void;
  onLockNow: () => void;
  onImportVault: (
    notes: Note[],
    palettes: CustomColorScheme[],
    folders?: NoteFolder[],
  ) => Promise<void>;
  onNotify: (msg: string) => void;
  onReopenWelcome: () => void;
  onOpenSupport?: () => void;
  onTestReminderPopup?: () => void;
  onSyncMirrorNow?: () => Promise<void>;
  onEmptyTrash?: () => Promise<void>;
  onClearReminderCache?: () => void;
  onOpenReleaseCarousel?: () => void;
  onClose: () => void;
}

const GOAL_PRESETS = [250, 500, 750, 1000, 1500, 2000];
const POMODORO_WORK_PRESETS = [15, 25, 45, 60];
const POMODORO_BREAK_PRESETS = [3, 5, 10, 15];

const SHORTCUTS = [
  { keys: "Ctrl + Shift + Space", label: "Global Quick Capture (Desktop)" },
  { keys: "Ctrl + K", label: "Open Quick-Capture Command Palette" },
  { keys: "Ctrl + F / Ctrl + H", label: "Find & Replace in Editor" },
  { keys: "Ctrl + B / I / U", label: "Bold, Italic, Underline" },
  { keys: "Ctrl + Shift + H", label: "Highlight selected text" },
  { keys: "Ctrl + Shift + P", label: "Toggle Command Palette" },
  { keys: "Ctrl + Shift + N", label: "Toggle Quick Scratchpad" },
  { keys: "/", label: "Slash commands inside editor" },
  { keys: "[[", label: "Link to another note" },
  { keys: "Esc", label: "Close open modal or drawer" },
];

export function SettingsModal({
  initialTab = "appearance",
  profile,
  theme,
  viewMode,
  dailyWordGoal,
  authUser,
  appVersion,
  notes,
  folders,
  customPalettes,
  prayerConfig,
  onUpdateProfile,
  onChangeViewMode,
  onChangeDailyWordGoal,
  onOpenAuth,
  onSignOut,
  onLockNow,
  onImportVault,
  onNotify,
  onReopenWelcome,
  onOpenSupport,
  onTestReminderPopup,
  onSyncMirrorNow,
  onEmptyTrash,
  onClearReminderCache,
  onOpenReleaseCarousel,
  onClose,
}: SettingsModalProps) {
  const [tab, setTab] = useState<SettingsTab>(initialTab);
  const [nameInput, setNameInput] = useState(
    profile.displayName || authUser?.name || "",
  );
  const [fontCategoryFilter, setFontCategoryFilter] = useState<
    "All" | NoteFontCategory
  >("All");
  const [fontSearch, setFontSearch] = useState("");

  // Vault PIN editor state
  const [newPin, setNewPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [pinError, setPinError] = useState("");
  const [decoyPinInput, setDecoyPinInput] = useState("");

  // Encrypted backup / restore & maintenance confirm state
  const [showEncExport, setShowEncExport] = useState(false);
  const [encPassphrase, setEncPassphrase] = useState("");
  const [pendingBackupRaw, setPendingBackupRaw] = useState<string | null>(null);
  const [importPassphrase, setImportPassphrase] = useState("");
  const [importError, setImportError] = useState("");
  const [confirmResetPrefs, setConfirmResetPrefs] = useState(false);
  const [confirmPurgeTrash, setConfirmPurgeTrash] = useState(false);
  const backupFileRef = useRef<HTMLInputElement>(null);
  const customToneFileRef = useRef<HTMLInputElement>(null);

  // Desktop preferences state
  const desktopMode = isDesktopApp();
  const [autoLaunch, setAutoLaunch] = useState(
    Boolean(profile.launchAtStartup),
  );
  const [mirroringBusy, setMirroringBusy] = useState(false);

  // Release / update checker state
  const [repoInput, setRepoInput] = useState(
    profile.githubRepo || DEFAULT_GITHUB_REPO,
  );
  const [checkingUpdate, setCheckingUpdate] = useState(false);
  const [updateStatus, setUpdateStatus] = useState<{
    kind: "latest" | "available" | "downloading" | "error";
    text: string;
    version?: string;
    percent?: number;
    url?: string;
    notes?: string;
    downloaded?: boolean;
    canAutoInstall?: boolean;
  } | null>(null);

  useEffect(() => {
    if (!desktopMode) return;
    void getDesktopAutoLaunch().then((enabled) => {
      setAutoLaunch(enabled);
    });
  }, [desktopMode]);

  useEffect(() => {
    if (!desktopMode) return;
    return subscribeDesktopUpdateEvents((evt) => {
      if (
        evt.status === "available" &&
        evt.version &&
        isNewerVersion(evt.version, appVersion)
      ) {
        const ver = evt.version.replace(/^v/i, "");
        setUpdateStatus({
          kind: "available",
          version: ver,
          text: `Update v${ver} is available.`,
          url: evt.url,
          canAutoInstall: true,
        });
      } else if (evt.status === "downloading" && evt.version) {
        const ver = evt.version.replace(/^v/i, "");
        const pct =
          typeof evt.percent === "number" ? Math.round(evt.percent) : undefined;
        setUpdateStatus({
          kind: "downloading",
          version: ver,
          percent: pct,
          text: `Downloading v${ver}…${pct !== undefined ? ` ${pct}%` : ""}`,
          url: evt.url,
          canAutoInstall: true,
        });
      } else if (evt.status === "downloaded" && evt.version) {
        const ver = evt.version.replace(/^v/i, "");
        setUpdateStatus({
          kind: "available",
          version: ver,
          percent: 100,
          text: `Update v${ver} downloaded and ready to install.`,
          url: evt.url,
          downloaded: true,
          canAutoInstall: true,
        });
      }
    });
  }, [desktopMode, appVersion]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  const isDark = theme === "dark";
  const accentFg = getContrastText(profile.accentHex);
  const isCustomAccent = !ACCENT_PRESETS.some(
    (p) => p.hex.toLowerCase() === profile.accentHex.toLowerCase(),
  );

  const previewTint =
    SURFACE_TINTS.find((t) => t.id === profile.surfaceTint) ?? SURFACE_TINTS[0];
  const previewCardPalette = resolvePalette(
    profile.defaultNoteColor,
    customPalettes,
  );
  const previewFontOption = getFontOption(profile.defaultEditorFont ?? "sans");

  const vaultStats = useMemo(() => {
    let activeCount = 0;
    let encryptedCount = 0;
    let trashedCount = 0;
    let wordCount = 0;
    for (const n of notes) {
      if (n.deletedAt) {
        trashedCount += 1;
        continue;
      }
      activeCount += 1;
      if (n.isEncrypted) {
        encryptedCount += 1;
      } else if (n.content.trim()) {
        wordCount += n.content.trim().split(/\s+/).length;
      }
    }
    let approxBytes = 0;
    try {
      approxBytes = new Blob([JSON.stringify(notes)]).size;
    } catch {
      approxBytes = JSON.stringify(notes).length;
    }
    const sizeLabel =
      approxBytes >= 1024 * 1024
        ? `${(approxBytes / (1024 * 1024)).toFixed(2)} MB`
        : `${Math.max(1, Math.round(approxBytes / 1024))} KB`;
    return { activeCount, encryptedCount, trashedCount, wordCount, sizeLabel };
  }, [notes]);

  const patchProfile = (partial: Partial<LocalProfile>) => {
    const next: LocalProfile = {
      ...profile,
      theme,
      ...partial,
      onboarded: true,
    };
    applyProfileThemeVars(next);
    onUpdateProfile(next);
  };

  const handleResetColors = () => {
    patchProfile({
      accentHex: DEFAULT_LOCAL_PROFILE.accentHex,
      surfaceTint: DEFAULT_LOCAL_PROFILE.surfaceTint,
      backgroundId: DEFAULT_LOCAL_PROFILE.backgroundId,
      backgroundIntensity: DEFAULT_LOCAL_PROFILE.backgroundIntensity,
      autoSyncBackgroundWithSun: false,
      nightBackgroundId: "starlight-mirage",
      keystrokeSound: "off",
      defaultNoteColor: DEFAULT_LOCAL_PROFILE.defaultNoteColor,
      defaultEditorFont: DEFAULT_LOCAL_PROFILE.defaultEditorFont,
      defaultEditorFontSize: DEFAULT_LOCAL_PROFILE.defaultEditorFontSize,
      editorMaxWidth: DEFAULT_LOCAL_PROFILE.editorMaxWidth,
      theme: "dark",
    });
    onNotify("Appearance colors, background & typography reset to defaults.");
  };

  const handleResetAllPreferences = () => {
    patchProfile({
      ...DEFAULT_LOCAL_PROFILE,
      displayName: profile.displayName,
      pinHash: profile.pinHash,
      pinSalt: profile.pinSalt,
      autoLockMinutes: profile.autoLockMinutes,
      localAutoSave: profile.localAutoSave,
      mirrorFolderPath: profile.mirrorFolderPath,
      onboarded: true,
    });
    onChangeViewMode(DEFAULT_LOCAL_PROFILE.defaultViewMode ?? "stacked");
    onChangeDailyWordGoal(DEFAULT_LOCAL_PROFILE.dailyWordGoal ?? 500);
    setConfirmResetPrefs(false);
    onNotify("Studio preferences reset (notes & Vault PIN preserved).");
  };

  const handleSavePin = async (e: React.FormEvent) => {
    e.preventDefault();
    setPinError("");
    const cleaned = newPin.trim();
    if (cleaned.length < 4) {
      setPinError("PIN must be at least 4 characters.");
      return;
    }
    if (cleaned !== confirmPin.trim()) {
      setPinError("PIN confirmation does not match.");
      return;
    }
    const salt = generatePinSalt();
    const hash = await hashVaultPin(cleaned, salt);
    patchProfile({
      pinSalt: salt,
      pinHash: hash,
      autoLockMinutes:
        profile.autoLockMinutes && profile.autoLockMinutes > 0
          ? profile.autoLockMinutes
          : 5,
    });
    setNewPin("");
    setConfirmPin("");
    onNotify("Master Vault PIN enabled.");
  };

  const handleClearPin = () => {
    patchProfile({
      pinSalt: undefined,
      pinHash: undefined,
      decoyPinSalt: undefined,
      decoyPinHash: undefined,
      autoLockMinutes: 0,
    });
    setNewPin("");
    setConfirmPin("");
    setDecoyPinInput("");
    setPinError("");
    onNotify("Master Vault PIN removed.");
  };

  const handleSaveDecoyPin = async () => {
    const cleaned = decoyPinInput.trim();
    if (cleaned.length < 4) {
      setPinError("Decoy PIN must be at least 4 characters.");
      return;
    }
    const salt = generatePinSalt();
    const hash = await hashVaultPin(cleaned, salt);
    patchProfile({ decoyPinSalt: salt, decoyPinHash: hash });
    setDecoyPinInput("");
    setPinError("");
    onNotify("Duress / Decoy PIN configured.");
  };

  const handleToggleNotifications = async () => {
    if (profile.notificationsEnabled) {
      patchProfile({ notificationsEnabled: false });
      onNotify("Desktop reminder notifications turned off.");
      return;
    }
    if (typeof Notification === "undefined") {
      onNotify("Notifications are not supported in this browser.");
      return;
    }
    let perm = Notification.permission;
    if (perm === "default") {
      perm = await Notification.requestPermission();
    }
    if (perm !== "granted") {
      onNotify("Notification permission denied by browser/OS.");
      return;
    }
    patchProfile({ notificationsEnabled: true });
    onNotify("Desktop reminder notifications enabled.");
  };

  const handleImportBackupFile = async (
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      setImportError("");
      try {
        const data = await parseVaultBackup(text);
        await onImportVault(data.notes, data.customPalettes, data.folders);
        onNotify(`Restored ${data.notes.length} notes from backup.`);
      } catch (err) {
        if (err instanceof Error && err.message === "PASSPHRASE_REQUIRED") {
          setPendingBackupRaw(text);
          setImportPassphrase("");
        } else {
          throw err;
        }
      }
    } catch {
      onNotify("Invalid backup file.");
    } finally {
      e.target.value = "";
    }
  };

  const handleDecryptBackupImport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingBackupRaw || !importPassphrase.trim()) return;
    setImportError("");
    try {
      const data = await parseVaultBackup(
        pendingBackupRaw,
        importPassphrase.trim(),
      );
      await onImportVault(data.notes, data.customPalettes, data.folders);
      setPendingBackupRaw(null);
      setImportPassphrase("");
      onNotify(`Decrypted & restored ${data.notes.length} notes.`);
    } catch {
      setImportError("Incorrect backup passphrase.");
    }
  };

  const handleUploadCustomTone = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (file.size > 450 * 1024) {
      onNotify("Custom alert sound must be under 450 KB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      if (!result.startsWith("data:audio/")) {
        onNotify("Please choose an audio file (MP3, WAV, OGG, or M4A).");
        return;
      }
      soundscapeEngine.setCustomAlertToneUrl(result);
      patchProfile({
        notificationTone: "custom",
        customAlertToneUrl: result,
        customAlertToneName: file.name,
      });
      soundscapeEngine.playNotificationTone("custom");
      onNotify(`Custom alert sound "${file.name}" saved.`);
    };
    reader.readAsDataURL(file);
  };

  const handleToggleAutoLaunch = async () => {
    const next = !autoLaunch;
    const applied = await setDesktopAutoLaunch(next);
    setAutoLaunch(applied);
    patchProfile({ launchAtStartup: applied });
    onNotify(
      applied
        ? "EchoFlow will launch quietly to System Tray on Windows startup."
        : "Disabled Windows startup launch.",
    );
  };

  const handlePickMirrorFolder = async () => {
    const picked = await pickDesktopMirrorFolder();
    if (!picked) return;
    patchProfile({ mirrorFolderPath: picked });
    onNotify("Local Markdown mirror folder selected. Syncing notes...");
    if (onSyncMirrorNow) {
      setMirroringBusy(true);
      try {
        await onSyncMirrorNow();
      } finally {
        setMirroringBusy(false);
      }
    }
  };

  const handleCheckUpdates = async () => {
    const cleanRepo = (repoInput.trim() || DEFAULT_GITHUB_REPO)
      .replace(/^https?:\/\/github\.com\//i, "")
      .replace(/\/+$/, "");
    patchProfile({ githubRepo: cleanRepo });
    setCheckingUpdate(true);
    setUpdateStatus(null);
    try {
      const desktopRes = await checkDesktopUpdates();
      if (desktopRes.supported) {
        if (desktopRes.error && (!cleanRepo || !cleanRepo.includes("/"))) {
          setUpdateStatus({ kind: "error", text: desktopRes.error });
          return;
        }
        if (!desktopRes.error) {
          const latest = (desktopRes.version ?? "").replace(/^v/i, "");
          if (
            desktopRes.updateAvailable &&
            latest &&
            isNewerVersion(latest, appVersion)
          ) {
            if (desktopRes.downloading) {
              setUpdateStatus({
                kind: "downloading",
                version: latest,
                percent: desktopRes.percent,
                text: `Downloading v${latest}…${typeof desktopRes.percent === "number" ? ` ${Math.round(desktopRes.percent)}%` : ""}`,
                url: desktopRes.url,
                canAutoInstall: true,
              });
            } else {
              setUpdateStatus({
                kind: "available",
                version: latest,
                text: desktopRes.downloaded
                  ? `Update v${latest} downloaded and ready to install.`
                  : `Version v${latest} is available.`,
                url: desktopRes.url,
                downloaded: desktopRes.downloaded,
                canAutoInstall: true,
              });
            }
          } else {
            setUpdateStatus({
              kind: "latest",
              text: `You are on the latest version (v${appVersion}).`,
              url: desktopRes.url,
            });
          }
          return;
        }
      }

      if (!cleanRepo || !cleanRepo.includes("/")) {
        setUpdateStatus({
          kind: "error",
          text: "Enter your GitHub repository (e.g. octesybd/echo-flow-notebook) to check releases.",
        });
        return;
      }

      const response = await fetch(
        `https://api.github.com/repos/${cleanRepo}/releases/latest`,
        {
          headers: { Accept: "application/vnd.github+json" },
        },
      );
      if (!response.ok) {
        throw new Error(`GitHub returned ${response.status}`);
      }
      const data = (await response.json()) as {
        tag_name?: string;
        html_url?: string;
      };
      const remoteVer = (data.tag_name ?? "").replace(/^v/i, "");
      if (!remoteVer) {
        setUpdateStatus({
          kind: "error",
          text: "No published GitHub releases found yet.",
        });
      } else if (isNewerVersion(remoteVer, appVersion)) {
        setUpdateStatus({
          kind: "available",
          version: remoteVer,
          text: `Update v${remoteVer} available (current: v${appVersion}).`,
          url: data.html_url,
          canAutoInstall: false,
        });
      } else {
        setUpdateStatus({
          kind: "latest",
          text: `Up to date — running v${appVersion}.`,
          url: data.html_url,
        });
      }
    } catch {
      setUpdateStatus({
        kind: "error",
        text: "Could not reach GitHub Releases. Check your connection or repository name.",
      });
    } finally {
      setCheckingUpdate(false);
    }
  };

  const navItems: { id: SettingsTab; label: string; icon: typeof Palette }[] = [
    { id: "appearance", label: "Appearance", icon: Palette },
    { id: "profile", label: "Profile & Cloud", icon: User },
    { id: "workspace", label: "Workspace", icon: SlidersHorizontal },
    { id: "security", label: "Security & Vault", icon: Shield },
    { id: "about", label: "About", icon: Info },
  ];

  const liveName = nameInput.trim() || authUser?.name || "";

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.18 }}
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-0 sm:p-6 bg-black/60 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="EchoFlow Settings"
    >
      <motion.div
        initial={{ opacity: 0, y: 14, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 10, scale: 0.98 }}
        transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-4xl h-dvh sm:h-auto sm:max-h-[88vh] rounded-none sm:rounded-2xl overflow-hidden border-0 sm:border border-black/10 dark:border-white/14 bg-white/88 dark:bg-[#101622]/86 backdrop-blur-2xl text-[#14161A] dark:text-[#F1F3F5] shadow-2xl flex flex-col sm:flex-row pt-safe sm:pt-0"
      >
        {/* Left Settings Rail */}
        <div className="sm:w-60 shrink-0 border-b sm:border-b-0 sm:border-r border-black/8 dark:border-white/10 bg-black/[0.02] dark:bg-black/22 p-3.5 sm:p-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between px-1 sm:px-2 mb-3 sm:mb-4">
              <div>
                <h2
                  className="text-base font-bold tracking-tight"
                  style={{ fontFamily: "var(--font-display)" }}
                >
                  Settings
                </h2>
                <p className="text-[11px] text-[#6B7280] dark:text-[#8E96A4]">
                  Saved locally · No login needed
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close settings"
                className="sm:hidden p-2 rounded-lg hover:bg-black/8 dark:hover:bg-white/10 cursor-pointer min-h-9 min-w-9 flex items-center justify-center"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <nav className="flex sm:flex-col gap-1.5 sm:gap-1 overflow-x-auto no-scrollbar pb-1 sm:pb-0">
              {navItems.map((item) => {
                const active = tab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setTab(item.id)}
                    className={`inline-flex items-center gap-2 sm:gap-2.5 px-3 py-2 min-h-9 rounded-xl text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      active
                        ? "bg-(--echo-accent) text-(--echo-accent-fg) font-semibold"
                        : "text-[#4B5563] dark:text-[#9CA3AF] hover:bg-black/6 dark:hover:bg-white/7 hover:text-[#14161A] dark:hover:text-white"
                    }`}
                  >
                    <item.icon className="h-3.5 w-3.5 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>

            {onOpenReleaseCarousel && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenReleaseCarousel();
                }}
                className="mt-2.5 sm:mt-3 w-full inline-flex items-center justify-between gap-2 px-3 py-2 min-h-9 rounded-xl text-xs font-semibold border border-(--echo-accent)/35 bg-(--echo-accent)/12 text-[#14161A] dark:text-[#F1F3F5] hover:bg-(--echo-accent)/20 transition-colors cursor-pointer whitespace-nowrap"
              >
                <span className="inline-flex items-center gap-2 min-w-0">
                  <Sparkles className="h-3.5 w-3.5 text-(--echo-accent) shrink-0" />
                  <span className="truncate">
                    v{LATEST_RELEASE_VERSION} Release Reel
                  </span>
                </span>
                <Download className="h-3.5 w-3.5 text-(--echo-accent) shrink-0" />
              </button>
            )}
          </div>

          <div className="hidden sm:block pt-4 mt-4 border-t border-black/8 dark:border-white/8 px-2">
            <div className="text-[11px] font-mono text-[#6B7280] dark:text-[#8E96A4]">
              EchoFlow v{appVersion}
            </div>
            <div className="text-[10.5px] text-[#8E96A4] dark:text-[#6B7280] mt-0.5">
              Powered by Octesy
            </div>
          </div>
        </div>

        {/* Right Content Pane */}
        <div className="flex-1 min-w-0 min-h-0 flex flex-col sm:max-h-[86vh]">
          <div className="hidden sm:flex items-center justify-between px-6 py-4 border-b border-black/8 dark:border-white/8 shrink-0">
            <h3 className="text-sm font-semibold">
              {navItems.find((n) => n.id === tab)?.label}
            </h3>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close settings"
              className="p-1.5 rounded-lg text-[#6B7280] dark:text-[#8E96A4] hover:bg-black/8 dark:hover:bg-white/10 hover:text-[#14161A] dark:hover:text-white transition-colors cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 sm:p-6 pb-safe space-y-6">
            {tab === "appearance" && (
              <>
                {/* Live Studio Theme & Animated Background Preview */}
                <section
                  className="relative rounded-2xl border overflow-hidden transition-colors"
                  style={{
                    background:
                      (profile.backgroundId ?? "aurora-dawn") !== "none"
                        ? isDark
                          ? getBackgroundPreset(profile.backgroundId)
                              .previewDark
                          : getBackgroundPreset(profile.backgroundId)
                              .previewLight
                        : isDark
                          ? previewTint.darkBg
                          : previewTint.lightBg,
                    borderColor: isDark
                      ? "rgba(255,255,255,0.14)"
                      : "rgba(17,24,39,0.12)",
                  }}
                >
                  {(profile.backgroundId ?? "aurora-dawn") !== "none" && (
                    <AnimatedBackground
                      backgroundId={profile.backgroundId ?? "aurora-dawn"}
                      intensity={profile.backgroundIntensity ?? "balanced"}
                      isDark={isDark}
                      reduceMotion={profile.reduceMotion}
                      compact
                    />
                  )}
                  <div className="relative z-10 grid grid-cols-1 sm:grid-cols-[140px_1fr]">
                    <div
                      className={`p-3 border-b sm:border-b-0 sm:border-r flex sm:flex-col justify-between gap-2 backdrop-blur-md ${
                        isDark
                          ? "bg-black/28 border-white/10"
                          : "bg-white/55 border-black/8"
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className="h-6 w-6 rounded-md flex items-center justify-center text-[10px] font-bold shrink-0"
                          style={{
                            backgroundColor: profile.accentHex,
                            color: accentFg,
                          }}
                        >
                          {getInitials(liveName)}
                        </span>
                        <span className="text-xs font-semibold truncate">
                          {liveName || "EchoFlow"}
                        </span>
                      </div>
                      <span
                        className="inline-flex items-center justify-center px-2.5 py-1 rounded-md text-[11px] font-semibold whitespace-nowrap"
                        style={{
                          backgroundColor: profile.accentHex,
                          color: accentFg,
                        }}
                      >
                        New Note
                      </span>
                    </div>

                    <div className="p-3.5">
                      <div
                        className="rounded-xl border p-3 transition-colors backdrop-blur-md"
                        style={{
                          backgroundColor: isDark
                            ? `${previewCardPalette.darkBg}D9`
                            : `${previewCardPalette.lightBg}E6`,
                          borderColor: isDark
                            ? previewCardPalette.darkBorder
                            : previewCardPalette.lightBorder,
                          color: isDark
                            ? previewCardPalette.darkText
                            : previewCardPalette.lightText,
                        }}
                      >
                        <div className="flex items-center justify-between gap-2 text-[11px] opacity-75 mb-1">
                          <span className="truncate">
                            {getBackgroundPreset(profile.backgroundId).name} ·{" "}
                            {previewCardPalette.label} ·{" "}
                            {previewFontOption.label}
                          </span>
                          <span className="font-mono tabular-nums shrink-0">
                            {profile.defaultEditorFontSize ?? 16}px
                          </span>
                        </div>
                        <div
                          className="font-semibold truncate"
                          style={{
                            fontFamily: previewFontOption.cssFamily,
                            fontSize: `${Math.min(19, Math.max(13, (profile.defaultEditorFontSize ?? 16) + 1))}px`,
                          }}
                        >
                          Live Workspace Preview
                        </div>
                        <p
                          className="mt-0.5 opacity-85 truncate"
                          style={{
                            fontFamily: previewFontOption.cssFamily,
                            fontSize: `${Math.min(16, Math.max(12, (profile.defaultEditorFontSize ?? 16) - 2))}px`,
                          }}
                        >
                          {previewFontOption.sample}
                        </p>
                      </div>
                    </div>
                  </div>
                </section>

                {/* Animated Backgrounds Gallery */}
                <section>
                  <div className="flex items-center justify-between gap-2 mb-2.5">
                    <span className="text-xs font-semibold text-[#6B7280] dark:text-[#9CA3AF]">
                      Animated Backgrounds
                    </span>
                    <span className="text-[11px] text-[#6B7280] dark:text-[#8E96A4] truncate">
                      {getBackgroundPreset(profile.backgroundId).name} ·{" "}
                      {getBackgroundPreset(profile.backgroundId).categoryLabel}
                    </span>
                  </div>
                  <BackgroundGalleryPicker
                    selectedId={
                      (profile.backgroundId ??
                        "aurora-dawn") as AnimatedBackgroundId
                    }
                    intensity={
                      (profile.backgroundIntensity ??
                        "balanced") as BackgroundIntensity
                    }
                    isDark={isDark}
                    accentHex={profile.accentHex}
                    accentFg={accentFg}
                    reduceMotion={profile.reduceMotion}
                    onSelectBackground={(id) =>
                      patchProfile({ backgroundId: id })
                    }
                    onSelectIntensity={(intensity) =>
                      patchProfile({ backgroundIntensity: intensity })
                    }
                    onApplyRecommendedAccent={(hex) => {
                      patchProfile({ accentHex: hex });
                      onNotify("Accent matched to background.");
                    }}
                  />

                  {/* Auto Time-of-Day Background Sync (Solar / Prayer Times) */}
                  {(() => {
                    const solar = resolveSolarBackground(
                      new Date(),
                      prayerConfig ?? DEFAULT_PRAYER_CONFIG,
                      profile.nightBackgroundId ?? "starlight-mirage",
                    );
                    const autoOn = Boolean(profile.autoSyncBackgroundWithSun);
                    return (
                      <div className="mt-3 p-3.5 rounded-xl border border-black/10 dark:border-white/12 bg-black/[0.025] dark:bg-white/[0.03] space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <Sun className="h-4 w-4 text-amber-400 shrink-0" />
                            <div className="min-w-0">
                              <div className="text-xs font-semibold">
                                Auto Time-of-Day Sync
                              </div>
                              <div className="text-[11px] text-[#6B7280] dark:text-[#8E96A4] truncate">
                                Now: {solar.phaseLabel} →{" "}
                                {getBackgroundPreset(solar.backgroundId).name}
                              </div>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              const next = !autoOn;
                              patchProfile({ autoSyncBackgroundWithSun: next });
                              onNotify(
                                next
                                  ? `Auto sun sync enabled (${solar.phaseLabel}).`
                                  : "Auto sun sync paused — manual background active.",
                              );
                            }}
                            className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer shrink-0 ${
                              autoOn
                                ? "border-transparent bg-(--echo-accent) text-(--echo-accent-fg)"
                                : "border-black/12 dark:border-white/14 hover:bg-black/5 dark:hover:bg-white/8"
                            }`}
                          >
                            {autoOn ? "Synced" : "Enable"}
                          </button>
                        </div>
                        {autoOn && (
                          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-black/8 dark:border-white/8">
                            <span className="text-[11px] text-[#6B7280] dark:text-[#8E96A4]">
                              After-Isha Night Scene
                            </span>
                            <div className="inline-flex items-center gap-1 p-0.5 rounded-lg border border-black/10 dark:border-white/10 bg-black/4 dark:bg-white/5">
                              {(
                                [
                                  {
                                    id: "starlight-mirage",
                                    label: "Starlight Mirage",
                                  },
                                  { id: "study-ember", label: "Study Ember" },
                                ] as const
                              ).map((opt) => {
                                const active =
                                  (profile.nightBackgroundId ??
                                    "starlight-mirage") === opt.id;
                                return (
                                  <button
                                    key={opt.id}
                                    type="button"
                                    onClick={() =>
                                      patchProfile({
                                        nightBackgroundId: opt.id,
                                      })
                                    }
                                    className={`px-2.5 py-1 rounded-md text-[10.5px] font-semibold cursor-pointer transition-colors ${
                                      active
                                        ? "bg-(--echo-accent) text-(--echo-accent-fg)"
                                        : "opacity-70 hover:opacity-100"
                                    }`}
                                  >
                                    {opt.label}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })()}
                </section>

                {/* Theme Mode */}
                <section>
                  <div className="text-xs font-semibold uppercase tracking-[0.12em] text-[#6B7280] dark:text-[#8E96A4] mb-2.5">
                    Theme Mode
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => patchProfile({ theme: "dark" })}
                      className={`flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                        isDark
                          ? "border-transparent shadow-sm"
                          : "border-black/12 hover:bg-black/5"
                      }`}
                      style={
                        isDark
                          ? {
                              backgroundColor: profile.accentHex,
                              color: accentFg,
                            }
                          : undefined
                      }
                    >
                      <Moon className="h-4 w-4" />
                      Dark Studio
                    </button>
                    <button
                      type="button"
                      onClick={() => patchProfile({ theme: "light" })}
                      className={`flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                        !isDark
                          ? "border-transparent shadow-sm"
                          : "border-white/12 hover:bg-white/5"
                      }`}
                      style={
                        !isDark
                          ? {
                              backgroundColor: profile.accentHex,
                              color: accentFg,
                            }
                          : undefined
                      }
                    >
                      <Sun className="h-4 w-4" />
                      Light Paper
                    </button>
                  </div>
                </section>

                {/* Accent Color */}
                <section>
                  <div className="flex items-center justify-between mb-2.5">
                    <span className="text-xs font-semibold uppercase tracking-[0.12em] text-[#6B7280] dark:text-[#8E96A4]">
                      Accent Color
                    </span>
                    <span className="text-[11px] font-mono text-[#6B7280] dark:text-[#8E96A4] uppercase">
                      {profile.accentHex}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    {ACCENT_PRESETS.map((preset) => {
                      const selected =
                        preset.hex.toLowerCase() ===
                        profile.accentHex.toLowerCase();
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          title={preset.label}
                          aria-label={preset.label}
                          onClick={() =>
                            patchProfile({ accentHex: preset.hex })
                          }
                          className={`h-9 w-9 rounded-xl flex items-center justify-center transition-transform cursor-pointer ${
                            selected
                              ? "scale-110 ring-2 ring-offset-2 ring-current"
                              : "hover:scale-105"
                          }`}
                          style={{
                            backgroundColor: preset.hex,
                            color: getContrastText(preset.hex),
                          }}
                        >
                          {selected && (
                            <Check className="h-4 w-4 stroke-[2.6]" />
                          )}
                        </button>
                      );
                    })}

                    <label
                      title="Pick any custom color"
                      className={`relative h-9 px-3 rounded-xl border border-black/15 dark:border-white/15 inline-flex items-center gap-1.5 text-xs font-medium hover:bg-black/5 dark:hover:bg-white/8 cursor-pointer transition-colors ${
                        isCustomAccent ? "ring-2 ring-(--echo-accent)" : ""
                      }`}
                    >
                      <Palette className="h-3.5 w-3.5" />
                      <span>Custom</span>
                      <input
                        type="color"
                        value={profile.accentHex}
                        onChange={(e) =>
                          patchProfile({ accentHex: e.target.value })
                        }
                        aria-label="Pick custom accent color"
                        className="absolute inset-0 opacity-0 cursor-pointer"
                      />
                    </label>
                  </div>
                </section>

                {/* Canvas Atmosphere */}
                <section>
                  <div className="text-xs font-semibold uppercase tracking-[0.12em] text-[#6B7280] dark:text-[#8E96A4] mb-2.5">
                    Canvas Atmosphere
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {SURFACE_TINTS.map((tint) => {
                      const selected = tint.id === profile.surfaceTint;
                      const swatchBg = isDark ? tint.darkBg : tint.lightBg;
                      const swatchSide = isDark
                        ? tint.darkSidebar
                        : tint.lightSidebar;
                      return (
                        <button
                          key={tint.id}
                          type="button"
                          onClick={() =>
                            patchProfile({
                              surfaceTint: tint.id as SurfaceTintKey,
                            })
                          }
                          className={`flex items-center gap-2 px-3 py-2.5 rounded-xl border text-xs font-medium transition-all cursor-pointer ${
                            selected
                              ? "border-(--echo-accent) bg-black/4 dark:bg-white/6"
                              : "border-black/10 dark:border-white/10 hover:border-black/25 dark:hover:border-white/25"
                          }`}
                        >
                          <span
                            className="h-4 w-4 rounded-md border border-black/20 dark:border-white/20 overflow-hidden flex shrink-0"
                            aria-hidden="true"
                          >
                            <span
                              className="w-1/2 h-full"
                              style={{ backgroundColor: swatchSide }}
                            />
                            <span
                              className="w-1/2 h-full"
                              style={{ backgroundColor: swatchBg }}
                            />
                          </span>
                          <span className="truncate">{tint.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </section>

                {/* Default Note Deck Color */}
                <section>
                  <div className="text-xs font-semibold uppercase tracking-[0.12em] text-[#6B7280] dark:text-[#8E96A4] mb-2.5">
                    Default Note Card Color
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {BUILT_IN_COLOR_KEYS.map((key) => {
                      const palette = BUILT_IN_PALETTES[key];
                      const selected = profile.defaultNoteColor === key;
                      return (
                        <button
                          key={key}
                          type="button"
                          title={palette.label}
                          aria-label={palette.label}
                          onClick={() =>
                            patchProfile({
                              defaultNoteColor: key as BuiltInColorKey,
                            })
                          }
                          className={`h-8 w-8 rounded-lg flex items-center justify-center transition-transform cursor-pointer ${
                            selected
                              ? "scale-110 ring-2 ring-current"
                              : "opacity-80 hover:opacity-100"
                          }`}
                          style={{
                            backgroundColor: palette.swatch,
                            color: getContrastText(palette.swatch),
                          }}
                        >
                          {selected && (
                            <Check className="h-3.5 w-3.5 stroke-[2.6]" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </section>

                {/* Default Editor Typography & Motion */}
                <section className="p-4 rounded-2xl border border-black/8 dark:border-white/10 space-y-4">
                  <div className="text-xs font-semibold flex items-center gap-1.5">
                    <Type className="h-3.5 w-3.5 text-(--echo-accent)" />
                    Default Editor Typography &amp; Canvas
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-medium text-[#6B7280] dark:text-[#8E96A4]">
                        Default Font for New Notes
                      </span>
                      <span className="px-1.5 py-0.5 rounded-full text-[9px] font-mono font-semibold bg-(--echo-accent)/12 text-(--echo-accent)">
                        {NOTE_FONTS.length} Fonts
                      </span>
                    </div>
                    <span className="text-[11px] text-[#6B7280] dark:text-[#8E96A4]">
                      Active:{" "}
                      <strong className="text-[#14161A] dark:text-white">
                        {
                          getFontOption(profile.defaultEditorFont ?? "sans")
                            .label
                        }
                      </strong>
                    </span>
                  </div>

                  {/* Category pills + search */}
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="flex flex-wrap items-center gap-1 p-0.5 rounded-xl border border-black/10 dark:border-white/10 bg-black/3 dark:bg-white/4">
                      {(
                        [
                          "All",
                          "Sans",
                          "Serif",
                          "Display",
                          "Mono",
                          "Handwriting",
                        ] as const
                      ).map((cat) => {
                        const active = fontCategoryFilter === cat;
                        return (
                          <button
                            key={cat}
                            type="button"
                            onClick={() => setFontCategoryFilter(cat)}
                            className={`px-2.5 py-1 rounded-lg text-[10.5px] font-medium transition-all cursor-pointer whitespace-nowrap ${
                              active
                                ? "bg-(--echo-accent) text-(--echo-accent-fg) font-semibold shadow-sm"
                                : "text-[#6B7280] dark:text-[#8E96A4] hover:text-[#14161A] dark:hover:text-white"
                            }`}
                          >
                            {cat}
                          </button>
                        );
                      })}
                    </div>
                    <div className="relative flex-1 min-w-[140px]">
                      <Search className="h-3.5 w-3.5 text-[#8E96A4] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        value={fontSearch}
                        onChange={(e) => setFontSearch(e.target.value)}
                        placeholder="Search fonts..."
                        aria-label="Search fonts"
                        className="w-full pl-8 pr-3 py-1.5 rounded-xl text-[11px] border border-black/10 dark:border-white/10 bg-white/70 dark:bg-white/4 outline-none focus:border-(--echo-accent)/60 transition-colors"
                      />
                    </div>
                  </div>

                  {/* Live-preview font gallery */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[268px] overflow-y-auto pr-1 custom-scrollbar">
                    {NOTE_FONTS.filter((f) => {
                      if (
                        fontCategoryFilter !== "All" &&
                        f.category !== fontCategoryFilter
                      ) {
                        return false;
                      }
                      const q = fontSearch.trim().toLowerCase();
                      if (!q) return true;
                      return (
                        f.label.toLowerCase().includes(q) ||
                        f.category.toLowerCase().includes(q) ||
                        f.sample.toLowerCase().includes(q)
                      );
                    }).map((f) => {
                      const active =
                        (profile.defaultEditorFont ?? "sans") === f.key;
                      return (
                        <button
                          key={f.key}
                          type="button"
                          onClick={() =>
                            patchProfile({ defaultEditorFont: f.key })
                          }
                          className={`group text-left p-3 rounded-xl border transition-all cursor-pointer relative overflow-hidden ${
                            active
                              ? "border-(--echo-accent) bg-(--echo-accent)/10 ring-1 ring-(--echo-accent)/40 shadow-sm"
                              : "border-black/8 dark:border-white/10 bg-black/2 dark:bg-white/3 hover:border-(--echo-accent)/45 hover:bg-black/4 dark:hover:bg-white/6"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 mb-1">
                            <span className="text-[11px] font-semibold truncate">
                              {f.label}
                            </span>
                            <div className="flex items-center gap-1 shrink-0">
                              <span className="text-[9px] font-mono uppercase tracking-wider px-1.5 py-0.5 rounded bg-black/6 dark:bg-white/8 text-[#6B7280] dark:text-[#9CA3AF]">
                                {f.category}
                              </span>
                              {active && (
                                <span className="h-4 w-4 rounded-full bg-(--echo-accent) text-(--echo-accent-fg) flex items-center justify-center">
                                  <Check className="h-2.5 w-2.5 stroke-[3]" />
                                </span>
                              )}
                            </div>
                          </div>
                          <div
                            className="text-[15px] leading-snug text-[#14161A] dark:text-[#F3F4F6] truncate transition-transform group-hover:translate-x-0.5"
                            style={{ fontFamily: f.cssFamily }}
                          >
                            {f.sample}
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Live specimen + font size slider */}
                  <div className="p-3 rounded-xl border border-black/8 dark:border-white/10 bg-black/2 dark:bg-white/3 space-y-2.5">
                    <div
                      className="text-[#14161A] dark:text-[#F3F4F6] leading-relaxed"
                      style={{
                        fontFamily: getFontOption(
                          profile.defaultEditorFont ?? "sans",
                        ).cssFamily,
                        fontSize: `${profile.defaultEditorFontSize ?? 16}px`,
                      }}
                    >
                      The quiet mind sees clearly — 0123456789
                    </div>
                    <div className="flex items-center gap-3 pt-1 border-t border-black/6 dark:border-white/6">
                      <span className="text-[11px] text-[#6B7280] dark:text-[#8E96A4] shrink-0">
                        Default Size
                      </span>
                      <input
                        type="range"
                        min={13}
                        max={22}
                        step={1}
                        value={profile.defaultEditorFontSize ?? 16}
                        onChange={(e) =>
                          patchProfile({
                            defaultEditorFontSize: Number(e.target.value),
                          })
                        }
                        aria-label="Default editor font size"
                        className="flex-1 accent-(--echo-accent) cursor-pointer"
                      />
                      <span className="font-mono text-[11px] font-semibold tabular-nums text-(--echo-accent) w-9 text-right">
                        {profile.defaultEditorFontSize ?? 16}px
                      </span>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-black/8 dark:border-white/8 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs text-[#6B7280] dark:text-[#8E96A4]">
                      Writing Column Width
                    </span>
                    <div className="inline-flex items-center gap-1 p-0.5 rounded-lg border border-black/10 dark:border-white/10 bg-black/3 dark:bg-white/4">
                      {(
                        [
                          {
                            id: "narrow" as EditorWidthPreset,
                            label: "Focused",
                          },
                          {
                            id: "standard" as EditorWidthPreset,
                            label: "Balanced",
                          },
                          { id: "wide" as EditorWidthPreset, label: "Wide" },
                        ] as const
                      ).map((w) => {
                        const active =
                          (profile.editorMaxWidth ?? "standard") === w.id;
                        return (
                          <button
                            key={w.id}
                            type="button"
                            onClick={() =>
                              patchProfile({ editorMaxWidth: w.id })
                            }
                            className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                              active
                                ? "bg-(--echo-accent) text-(--echo-accent-fg) font-semibold"
                                : "text-[#6B7280] dark:text-[#8E96A4] hover:text-[#14161A] dark:hover:text-white"
                            }`}
                          >
                            {w.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-black/8 dark:border-white/8 grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <span className="text-xs font-medium block">
                          Editor Spellcheck
                        </span>
                        <span className="text-[11px] text-[#6B7280] dark:text-[#8E96A4]">
                          Underline typos while typing
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          patchProfile({
                            editorSpellCheck:
                              profile.editorSpellCheck === false,
                          })
                        }
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer shrink-0 ${
                          profile.editorSpellCheck !== false
                            ? "border-transparent bg-(--echo-accent) text-(--echo-accent-fg)"
                            : "border-black/12 dark:border-white/12 hover:bg-black/5 dark:hover:bg-white/8"
                        }`}
                      >
                        {profile.editorSpellCheck !== false ? "On" : "Off"}
                      </button>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <span className="text-xs font-medium block">
                          Reduce Animations
                        </span>
                        <span className="text-[11px] text-[#6B7280] dark:text-[#8E96A4]">
                          Snappier instant UI transitions
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          patchProfile({ reduceMotion: !profile.reduceMotion })
                        }
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer shrink-0 ${
                          profile.reduceMotion
                            ? "border-transparent bg-(--echo-accent) text-(--echo-accent-fg)"
                            : "border-black/12 dark:border-white/12 hover:bg-black/5 dark:hover:bg-white/8"
                        }`}
                      >
                        {profile.reduceMotion ? "Reduced" : "Normal"}
                      </button>
                    </div>
                  </div>

                  {/* Soft Tactile Paper & Keystroke Sounds */}
                  <div className="pt-3 border-t border-black/8 dark:border-white/8 space-y-2">
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="text-xs font-medium block">
                          Tactile Keystroke Sounds
                        </span>
                        <span className="text-[11px] text-[#6B7280] dark:text-[#8E96A4]">
                          Subtle offline paper &amp; typewriter cues while
                          typing
                        </span>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {KEYSTROKE_SOUND_OPTIONS.map((opt) => {
                        const active =
                          (profile.keystrokeSound ?? "off") === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => {
                              patchProfile({
                                keystrokeSound: opt.id as KeystrokeSoundMode,
                              });
                              if (opt.id !== "off") {
                                tactileAudio.playKey(opt.id, "a");
                              }
                            }}
                            className={`px-2.5 py-2 rounded-xl border text-left transition-colors cursor-pointer ${
                              active
                                ? "border-transparent bg-(--echo-accent) text-(--echo-accent-fg)"
                                : "border-black/10 dark:border-white/12 hover:bg-black/4 dark:hover:bg-white/6"
                            }`}
                          >
                            <div className="text-[11px] font-semibold truncate">
                              {opt.label}
                            </div>
                            <div className="text-[9.5px] opacity-75 truncate">
                              {opt.desc}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </section>

                <div className="pt-2 border-t border-black/8 dark:border-white/8 flex items-center justify-between">
                  <button
                    type="button"
                    onClick={handleResetColors}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6B7280] dark:text-[#8E96A4] hover:text-[#14161A] dark:hover:text-white cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Reset appearance defaults
                  </button>
                  <span className="text-[11px] text-[#6B7280] dark:text-[#8E96A4]">
                    Changes apply immediately
                  </span>
                </div>
              </>
            )}

            {tab === "profile" && (
              <>
                {/* Live Identity Preview */}
                <div className="flex items-center gap-4 p-4 rounded-2xl border border-black/8 dark:border-white/10 bg-black/2.5 dark:bg-white/3">
                  <div
                    className="h-12 w-12 rounded-xl flex items-center justify-center text-sm font-bold shrink-0 shadow-sm"
                    style={{
                      backgroundColor: profile.accentHex,
                      color: accentFg,
                    }}
                  >
                    {getInitials(liveName)}
                  </div>
                  <div className="min-w-0">
                    <div className="text-[11px] font-medium text-(--echo-accent)">
                      {getGreeting()}
                    </div>
                    <div className="text-base font-semibold truncate">
                      {liveName || "Your Name"}
                    </div>
                    <div className="text-[11px] text-[#6B7280] dark:text-[#8E96A4] truncate">
                      {authUser
                        ? `Signed in · ${authUser.email}`
                        : "Local mode · Saved on this device"}
                    </div>
                  </div>
                </div>

                {/* Display Name Editor */}
                <section>
                  <label
                    htmlFor="settings-display-name"
                    className="block text-xs font-semibold uppercase tracking-[0.12em] text-[#6B7280] dark:text-[#8E96A4] mb-2"
                  >
                    Display Name
                  </label>
                  <input
                    id="settings-display-name"
                    type="text"
                    maxLength={48}
                    value={nameInput}
                    onChange={(e) => {
                      const val = e.target.value;
                      setNameInput(val);
                      patchProfile({ displayName: val.trim() });
                    }}
                    placeholder="Enter your name"
                    className="w-full px-3.5 py-2.5 rounded-xl text-sm border border-black/12 dark:border-white/12 bg-white/70 dark:bg-white/4 focus:outline-none focus:ring-2 focus:ring-(--echo-accent)"
                  />
                  <p className="mt-1.5 text-[11px] text-[#6B7280] dark:text-[#8E96A4]">
                    Shown in the top bar and workspace greeting even when you
                    aren&apos;t signed in.
                  </p>
                </section>

                {/* Cloud Account Section */}
                <section className="p-4 rounded-2xl border border-black/8 dark:border-white/10 space-y-3">
                  <div className="flex items-center gap-2 text-xs font-semibold">
                    <Cloud className="h-4 w-4 text-(--echo-accent)" />
                    <span>Cloud Save &amp; Sync</span>
                  </div>
                  {authUser ? (
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="text-xs text-[#6B7280] dark:text-[#8E96A4]">
                        Signed in as{" "}
                        <b className="text-[#14161A] dark:text-white">
                          {authUser.email}
                        </b>
                        . Your notes sync automatically when online.
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onSignOut();
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-black/12 dark:border-white/12 hover:bg-black/5 dark:hover:bg-white/8 cursor-pointer"
                      >
                        <LogOut className="h-3.5 w-3.5" />
                        Sign out
                      </button>
                    </div>
                  ) : (
                    <>
                      <p className="text-xs leading-relaxed text-[#6B7280] dark:text-[#8E96A4]">
                        Logging in is completely optional. Sign in only if you
                        want persistent vault storage and cloud sync.
                      </p>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onOpenAuth("login");
                          }}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-(--echo-accent) text-(--echo-accent-fg) hover:opacity-90 transition-opacity cursor-pointer"
                        >
                          <LogIn className="h-3.5 w-3.5" />
                          Sign In
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onOpenAuth("signup");
                          }}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium border border-black/12 dark:border-white/12 hover:bg-black/5 dark:hover:bg-white/8 cursor-pointer"
                        >
                          Create Account
                        </button>
                      </div>
                    </>
                  )}
                </section>
              </>
            )}

            {tab === "workspace" && (
              <>
                {/* Default View Mode */}
                <section>
                  <div className="text-xs font-semibold uppercase tracking-[0.12em] text-[#6B7280] dark:text-[#8E96A4] mb-2.5">
                    Default Library View
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {(
                      [
                        {
                          id: "stacked" as ViewMode,
                          label: "Stacked",
                          icon: Layers,
                        },
                        {
                          id: "grid" as ViewMode,
                          label: "Grid",
                          icon: LayoutGrid,
                        },
                        { id: "list" as ViewMode, label: "List", icon: List },
                        {
                          id: "board" as ViewMode,
                          label: "Board",
                          icon: Columns3,
                        },
                        {
                          id: "calendar" as ViewMode,
                          label: "Calendar",
                          icon: CalendarDays,
                        },
                        {
                          id: "graph" as ViewMode,
                          label: "Graph",
                          icon: Network,
                        },
                      ] as const
                    ).map((m) => {
                      const selected = viewMode === m.id;
                      return (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => {
                            onChangeViewMode(m.id);
                            patchProfile({ defaultViewMode: m.id });
                          }}
                          className={`flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl text-xs font-medium border transition-all cursor-pointer ${
                            selected
                              ? "border-transparent font-semibold"
                              : "border-black/10 dark:border-white/10 hover:bg-black/5 dark:hover:bg-white/6"
                          }`}
                          style={
                            selected
                              ? {
                                  backgroundColor: profile.accentHex,
                                  color: accentFg,
                                }
                              : undefined
                          }
                        >
                          <m.icon className="h-3.5 w-3.5" />
                          <span>{m.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </section>

                {/* Daily Word Goal */}
                <section>
                  <div className="flex items-center justify-between mb-2.5">
                    <span className="text-xs font-semibold uppercase tracking-[0.12em] text-[#6B7280] dark:text-[#8E96A4]">
                      Daily Writing Goal
                    </span>
                    <span className="text-xs font-mono font-semibold text-(--echo-accent) tabular-nums">
                      {dailyWordGoal} words / day
                    </span>
                  </div>
                  <input
                    type="range"
                    min={100}
                    max={3000}
                    step={50}
                    value={dailyWordGoal}
                    onChange={(e) => {
                      const nextGoal = Number(e.target.value);
                      onChangeDailyWordGoal(nextGoal);
                      patchProfile({ dailyWordGoal: nextGoal });
                    }}
                    className="w-full accent-(--echo-accent) cursor-pointer"
                  />
                  <div className="flex flex-wrap gap-1.5 mt-2.5">
                    {GOAL_PRESETS.map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => {
                          onChangeDailyWordGoal(preset);
                          patchProfile({ dailyWordGoal: preset });
                        }}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-mono border transition-colors cursor-pointer ${
                          dailyWordGoal === preset
                            ? "border-(--echo-accent) text-(--echo-accent) bg-black/4 dark:bg-white/6 font-semibold"
                            : "border-black/10 dark:border-white/10 text-[#6B7280] dark:text-[#8E96A4] hover:text-[#14161A] dark:hover:text-white"
                        }`}
                      >
                        {preset}w
                      </button>
                    ))}
                  </div>
                </section>

                {/* Focus Timer & Pomodoro Durations */}
                <section className="p-4 rounded-2xl border border-black/8 dark:border-white/10 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="text-xs font-semibold flex items-center gap-1.5">
                      <Timer className="h-3.5 w-3.5 text-(--echo-accent)" />
                      Focus &amp; Pomodoro Timings
                    </div>
                    <span className="text-[11px] font-mono tabular-nums text-[#6B7280] dark:text-[#8E96A4]">
                      {profile.pomodoroWorkMinutes ?? 25}m work ·{" "}
                      {profile.pomodoroBreakMinutes ?? 5}m break
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    <div>
                      <span className="text-[11px] text-[#6B7280] dark:text-[#8E96A4] block mb-1.5">
                        Focus Session Length
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {POMODORO_WORK_PRESETS.map((mins) => {
                          const active =
                            (profile.pomodoroWorkMinutes ?? 25) === mins;
                          return (
                            <button
                              key={mins}
                              type="button"
                              onClick={() => {
                                patchProfile({ pomodoroWorkMinutes: mins });
                                onNotify(
                                  `Focus timer default set to ${mins} minutes.`,
                                );
                              }}
                              className={`px-2.5 py-1 rounded-lg text-[11px] font-mono tabular-nums border cursor-pointer ${
                                active
                                  ? "border-transparent bg-(--echo-accent) text-(--echo-accent-fg) font-semibold"
                                  : "border-black/10 dark:border-white/10 hover:bg-black/5 dark:hover:bg-white/8"
                              }`}
                            >
                              {mins}m
                            </button>
                          );
                        })}
                      </div>
                    </div>
                    <div>
                      <span className="text-[11px] text-[#6B7280] dark:text-[#8E96A4] block mb-1.5">
                        Short Break Length
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {POMODORO_BREAK_PRESETS.map((mins) => {
                          const active =
                            (profile.pomodoroBreakMinutes ?? 5) === mins;
                          return (
                            <button
                              key={mins}
                              type="button"
                              onClick={() => {
                                patchProfile({ pomodoroBreakMinutes: mins });
                                onNotify(
                                  `Short break default set to ${mins} minutes.`,
                                );
                              }}
                              className={`px-2.5 py-1 rounded-lg text-[11px] font-mono tabular-nums border cursor-pointer ${
                                active
                                  ? "border-transparent bg-(--echo-accent) text-(--echo-accent-fg) font-semibold"
                                  : "border-black/10 dark:border-white/10 hover:bg-black/5 dark:hover:bg-white/8"
                              }`}
                            >
                              {mins}m
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </section>

                {/* Desktop Reminder Notifications & Alert Tone */}
                <section className="p-4 rounded-2xl border border-black/8 dark:border-white/10 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="text-xs font-semibold flex items-center gap-1.5">
                        <Bell className="h-3.5 w-3.5 text-(--echo-accent)" />
                        Reminder Notifications
                      </div>
                      <p className="text-[11px] text-[#6B7280] dark:text-[#8E96A4] mt-0.5">
                        Trigger native desktop notifications when due reminders
                        arrive (with daily &amp; weekly auto-repeat).
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleToggleNotifications()}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                        profile.notificationsEnabled
                          ? "border-transparent bg-(--echo-accent) text-(--echo-accent-fg)"
                          : "border-black/12 dark:border-white/12 hover:bg-black/5 dark:hover:bg-white/8"
                      }`}
                    >
                      {profile.notificationsEnabled ? "Enabled" : "Enable"}
                    </button>
                  </div>

                  <div className="pt-3 border-t border-black/8 dark:border-white/8 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs text-[#6B7280] dark:text-[#8E96A4]">
                      Default Notification Tone
                    </span>
                    <div className="flex items-center gap-2">
                      <select
                        value={profile.notificationTone ?? "chime"}
                        onChange={(e) => {
                          const tone = e.target.value as NotificationToneId;
                          patchProfile({ notificationTone: tone });
                          soundscapeEngine.playNotificationTone(tone);
                        }}
                        aria-label="Default reminder notification tone"
                        className="px-2.5 py-1.5 rounded-lg text-xs border border-black/12 dark:border-white/12 bg-white dark:bg-[#181B24] cursor-pointer"
                      >
                        {NOTIFICATION_TONES.map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.label}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() =>
                          soundscapeEngine.playNotificationTone(
                            profile.notificationTone ?? "chime",
                          )
                        }
                        title="Preview selected tone"
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-black/12 dark:border-white/12 hover:bg-black/5 dark:hover:bg-white/8 cursor-pointer"
                      >
                        <Volume2 className="h-3.5 w-3.5" />
                        <span>Preview</span>
                      </button>
                      {onTestReminderPopup && (
                        <button
                          type="button"
                          onClick={onTestReminderPopup}
                          title="Preview floating reminder popup card"
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-black/12 dark:border-white/12 hover:bg-black/5 dark:hover:bg-white/8 cursor-pointer"
                        >
                          <Bell className="h-3.5 w-3.5 text-(--echo-accent)" />
                          <span>Test Popup</span>
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-black/8 dark:border-white/8 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="text-xs text-[#6B7280] dark:text-[#8E96A4] block">
                        Custom Alert Sound
                      </span>
                      <span className="text-[11px] text-[#6B7280]/80 dark:text-[#8E96A4]/80">
                        {profile.customAlertToneName
                          ? `Loaded: ${profile.customAlertToneName}`
                          : "Upload MP3, WAV, or OGG (max 450 KB)"}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        ref={customToneFileRef}
                        type="file"
                        accept="audio/*"
                        onChange={handleUploadCustomTone}
                        className="hidden"
                      />
                      <button
                        type="button"
                        onClick={() => customToneFileRef.current?.click()}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-black/12 dark:border-white/12 hover:bg-black/5 dark:hover:bg-white/8 cursor-pointer"
                      >
                        <Music2 className="h-3.5 w-3.5 text-(--echo-accent)" />
                        <span>
                          {profile.customAlertToneUrl
                            ? "Replace Audio"
                            : "Upload Audio"}
                        </span>
                      </button>
                      {profile.customAlertToneUrl && (
                        <button
                          type="button"
                          onClick={() => {
                            soundscapeEngine.setCustomAlertToneUrl(null);
                            patchProfile({
                              customAlertToneUrl: undefined,
                              customAlertToneName: undefined,
                              notificationTone:
                                profile.notificationTone === "custom"
                                  ? "chime"
                                  : profile.notificationTone,
                            });
                            onNotify("Custom alert sound removed.");
                          }}
                          title="Remove custom alert sound"
                          className="p-1.5 rounded-lg text-rose-500 border border-rose-500/25 hover:bg-rose-500/10 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-black/8 dark:border-white/8 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="text-xs text-[#6B7280] dark:text-[#8E96A4] block">
                        Default Early Alert
                      </span>
                      <span className="text-[11px] text-[#6B7280]/80 dark:text-[#8E96A4]/80">
                        Popup ahead of scheduled time (plus on-time popup)
                      </span>
                    </div>
                    <select
                      value={String(profile.defaultReminderLeadMinutes ?? 10)}
                      onChange={(e) => {
                        const mins = Number(e.target.value);
                        patchProfile({ defaultReminderLeadMinutes: mins });
                        onNotify(
                          mins === 0
                            ? "Default alerts set to exact due time."
                            : `Default early alert set to ${mins} min before due time.`,
                        );
                      }}
                      aria-label="Default early reminder alert timing"
                      className="px-2.5 py-1.5 rounded-lg text-xs border border-black/12 dark:border-white/12 bg-white dark:bg-[#181B24] cursor-pointer"
                    >
                      {REMINDER_LEAD_OPTIONS.map((opt) => (
                        <option key={opt.minutes} value={String(opt.minutes)}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Quiet Hours / Do Not Disturb */}
                  <div className="pt-3 border-t border-black/8 dark:border-white/8 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="text-xs text-[#6B7280] dark:text-[#8E96A4] inline-flex items-center gap-1.5">
                          <MoonStar className="h-3.5 w-3.5 text-(--echo-accent)" />
                          Quiet Hours (Mute Alert Chimes)
                        </span>
                        <span className="text-[11px] text-[#6B7280]/80 dark:text-[#8E96A4]/80 block">
                          Popups stay visible silently without ringing during
                          your rest window
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const next = !profile.quietHoursEnabled;
                          patchProfile({ quietHoursEnabled: next });
                          onNotify(
                            next
                              ? "Quiet Hours enabled."
                              : "Quiet Hours turned off.",
                          );
                        }}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                          profile.quietHoursEnabled
                            ? "border-transparent bg-(--echo-accent) text-(--echo-accent-fg)"
                            : "border-black/12 dark:border-white/12 hover:bg-black/5 dark:hover:bg-white/8"
                        }`}
                      >
                        {profile.quietHoursEnabled ? "Active" : "Off"}
                      </button>
                    </div>
                    {profile.quietHoursEnabled && (
                      <div className="flex flex-wrap items-center gap-3 text-xs pl-1">
                        <label className="inline-flex items-center gap-1.5">
                          <Clock className="h-3 w-3 opacity-70" />
                          <span className="text-[#6B7280] dark:text-[#8E96A4]">
                            From
                          </span>
                          <input
                            type="time"
                            value={profile.quietHoursStart ?? "22:00"}
                            onChange={(e) =>
                              patchProfile({ quietHoursStart: e.target.value })
                            }
                            className="px-2 py-1 rounded-md border border-black/12 dark:border-white/12 bg-white dark:bg-[#181B24] font-mono text-xs"
                          />
                        </label>
                        <label className="inline-flex items-center gap-1.5">
                          <span className="text-[#6B7280] dark:text-[#8E96A4]">
                            Until
                          </span>
                          <input
                            type="time"
                            value={profile.quietHoursEnd ?? "07:00"}
                            onChange={(e) =>
                              patchProfile({ quietHoursEnd: e.target.value })
                            }
                            className="px-2 py-1 rounded-md border border-black/12 dark:border-white/12 bg-white dark:bg-[#181B24] font-mono text-xs"
                          />
                        </label>
                      </div>
                    )}
                  </div>
                </section>

                {/* Desktop App Integration (Startup & Global Hotkey) */}
                <section className="p-4 rounded-2xl border border-black/8 dark:border-white/10 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="text-xs font-semibold flex items-center gap-1.5">
                        <MonitorSmartphone className="h-3.5 w-3.5 text-(--echo-accent)" />
                        Windows Startup &amp; Global Quick Capture
                      </div>
                      <p className="text-[11px] text-[#6B7280] dark:text-[#8E96A4] mt-0.5">
                        Start EchoFlow quietly in the System Tray at login so
                        scheduled reminder popups work immediately.
                      </p>
                    </div>
                    {desktopMode ? (
                      <button
                        type="button"
                        onClick={() => void handleToggleAutoLaunch()}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                          autoLaunch
                            ? "border-transparent bg-(--echo-accent) text-(--echo-accent-fg)"
                            : "border-black/12 dark:border-white/12 hover:bg-black/5 dark:hover:bg-white/8"
                        }`}
                      >
                        {autoLaunch ? "Start on Login" : "Manual Start"}
                      </button>
                    ) : (
                      <span className="px-2.5 py-1 rounded-md text-[11px] font-medium border border-black/10 dark:border-white/10 text-[#6B7280] dark:text-[#8E96A4]">
                        Desktop App
                      </span>
                    )}
                  </div>

                  <div className="pt-3 border-t border-black/8 dark:border-white/8 flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs text-[#6B7280] dark:text-[#8E96A4]">
                      <Zap className="h-3.5 w-3.5 text-(--echo-accent)" />
                      System-wide Quick Capture hotkey
                    </span>
                    <kbd className="px-2 py-0.5 rounded-md font-mono text-[11px] bg-black/6 dark:bg-white/8 border border-black/10 dark:border-white/10">
                      Ctrl + Shift + Space
                    </kbd>
                  </div>
                </section>

                {/* Startup Studio Sound Selector */}
                <section className="p-4 rounded-2xl border border-black/8 dark:border-white/10 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="text-xs font-semibold flex items-center gap-1.5">
                        <Volume2 className="h-3.5 w-3.5 text-(--echo-accent)" />
                        Startup Loader Sound
                      </div>
                      <p className="text-[11px] text-[#6B7280] dark:text-[#8E96A4] mt-0.5">
                        Choose a soothing chime for the celestial boot loader
                        (Classic Bloom stays default).
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <select
                        value={profile.startupSoundId ?? "aurora-bloom"}
                        onChange={(e) => {
                          const nextSound = e.target.value as StartupSoundId;
                          patchProfile({
                            startupSoundId: nextSound,
                            startupSoundEnabled: nextSound !== "off",
                          });
                          if (nextSound !== "off") {
                            void soundscapeEngine.playStartupSound({
                              soundId: nextSound,
                            });
                          }
                          const meta = STARTUP_SOUNDS.find(
                            (s) => s.id === nextSound,
                          );
                          onNotify(
                            `Startup sound set to ${meta?.label ?? nextSound}.`,
                          );
                        }}
                        aria-label="Startup sound theme"
                        className="px-2.5 py-1.5 rounded-lg text-xs border border-black/12 dark:border-white/12 bg-white dark:bg-[#181B24] cursor-pointer"
                      >
                        {STARTUP_SOUNDS.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.label}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() =>
                          void soundscapeEngine.playStartupSound({
                            soundId: profile.startupSoundId ?? "aurora-bloom",
                          })
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-black/12 dark:border-white/12 hover:bg-black/5 dark:hover:bg-white/8 cursor-pointer"
                      >
                        <Volume2 className="h-3.5 w-3.5" />
                        <span>Preview</span>
                      </button>
                    </div>
                  </div>
                </section>

                {/* Custom CSS Overrides */}
                <section className="p-4 rounded-2xl border border-black/8 dark:border-white/10 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <div className="text-xs font-semibold flex items-center gap-1.5">
                      <SlidersHorizontal className="h-3.5 w-3.5 text-(--echo-accent)" />
                      Custom Workspace CSS
                    </div>
                    {profile.customCss && (
                      <button
                        type="button"
                        onClick={() => {
                          patchProfile({ customCss: "" });
                          onNotify("Cleared custom CSS.");
                        }}
                        className="text-[11px] text-rose-500 hover:underline cursor-pointer"
                      >
                        Reset CSS
                      </button>
                    )}
                  </div>
                  <p className="text-[11px] text-[#6B7280] dark:text-[#8E96A4]">
                    Fine-tune typography, accent spacing, or custom card
                    aesthetics live across EchoFlow.
                  </p>
                  <textarea
                    rows={4}
                    value={profile.customCss ?? ""}
                    onChange={(e) =>
                      patchProfile({ customCss: e.target.value })
                    }
                    placeholder="/* e.g. :root { --echo-accent: #7AA2F7; } */"
                    className="w-full px-3 py-2 rounded-xl text-[11.5px] font-mono border border-black/12 dark:border-white/12 bg-black/[0.02] dark:bg-[#0D1016] focus:outline-none focus:ring-2 focus:ring-(--echo-accent)"
                  />
                </section>

                {/* Re-open Welcome Screen */}
                <section className="p-4 rounded-2xl border border-black/8 dark:border-white/10 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-semibold flex items-center gap-1.5">
                      <Sparkles className="h-3.5 w-3.5 text-(--echo-accent)" />
                      Welcome Screen
                    </div>
                    <p className="text-[11px] text-[#6B7280] dark:text-[#8E96A4] mt-0.5">
                      Re-open the full-screen setup &amp; live studio preview
                      anytime.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onReopenWelcome();
                    }}
                    className="px-3 py-1.5 rounded-lg text-xs font-medium border border-black/12 dark:border-white/12 hover:bg-black/5 dark:hover:bg-white/8 cursor-pointer"
                  >
                    Open Welcome
                  </button>
                </section>
              </>
            )}

            {tab === "security" && (
              <>
                {/* Vault Storage Overview */}
                <section className="p-4 rounded-2xl border border-black/8 dark:border-white/10 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-xs font-semibold flex items-center gap-1.5">
                      <Database className="h-3.5 w-3.5 text-(--echo-accent)" />
                      Local Vault Summary
                    </div>
                    <span className="text-[11px] font-mono tabular-nums text-[#6B7280] dark:text-[#8E96A4]">
                      {folders.length} folders · {vaultStats.sizeLabel} stored
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
                    <div className="px-3 py-2 rounded-xl border border-black/8 dark:border-white/8 bg-black/2 dark:bg-white/2">
                      <div className="text-[11px] text-[#6B7280] dark:text-[#8E96A4]">
                        Notes &amp; Tasks
                      </div>
                      <div className="text-base font-semibold font-mono tabular-nums mt-0.5">
                        {vaultStats.activeCount}
                      </div>
                    </div>
                    <div className="px-3 py-2 rounded-xl border border-black/8 dark:border-white/8 bg-black/2 dark:bg-white/2">
                      <div className="text-[11px] text-[#6B7280] dark:text-[#8E96A4]">
                        Total Words
                      </div>
                      <div className="text-base font-semibold font-mono tabular-nums mt-0.5">
                        {vaultStats.wordCount.toLocaleString()}
                      </div>
                    </div>
                    <div className="px-3 py-2 rounded-xl border border-black/8 dark:border-white/8 bg-black/2 dark:bg-white/2">
                      <div className="text-[11px] text-[#6B7280] dark:text-[#8E96A4]">
                        Encrypted
                      </div>
                      <div className="text-base font-semibold font-mono tabular-nums mt-0.5">
                        {vaultStats.encryptedCount}
                      </div>
                    </div>
                    <div className="px-3 py-2 rounded-xl border border-black/8 dark:border-white/8 bg-black/2 dark:bg-white/2">
                      <div className="text-[11px] text-[#6B7280] dark:text-[#8E96A4]">
                        In Trash
                      </div>
                      <div className="text-base font-semibold font-mono tabular-nums mt-0.5">
                        {vaultStats.trashedCount}
                      </div>
                    </div>
                  </div>
                </section>

                {/* Local PC Auto-Save */}
                <section className="p-4 rounded-2xl border border-black/8 dark:border-white/10 flex flex-wrap items-center justify-between gap-3">
                  <div className="max-w-md">
                    <div className="text-xs font-semibold flex items-center gap-1.5">
                      <HardDrive className="h-3.5 w-3.5 text-(--echo-accent)" />
                      Auto-save on this device (no account)
                    </div>
                    <p className="text-[11px] text-[#6B7280] dark:text-[#8E96A4] mt-1 leading-relaxed">
                      On by default: notes, drafts, folders, Kanban statuses,
                      Calendar entries, reminders, and custom palettes
                      automatically persist locally in IndexedDB without signing
                      in. Turn off only for ephemeral Guest Mode.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const nextVal = !profile.localAutoSave;
                      patchProfile({ localAutoSave: nextVal });
                      onNotify(
                        nextVal
                          ? "Local device auto-save enabled."
                          : "Local auto-save disabled (Guest Mode active).",
                      );
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer shrink-0 ${
                      profile.localAutoSave
                        ? "border-transparent bg-(--echo-accent) text-(--echo-accent-fg)"
                        : "border-black/12 dark:border-white/12 hover:bg-black/5 dark:hover:bg-white/8"
                    }`}
                  >
                    {profile.localAutoSave
                      ? "Saving Locally"
                      : "Off (Guest Mode)"}
                  </button>
                </section>

                {/* Master Vault PIN & Auto-Lock */}
                <section className="p-4 rounded-2xl border border-black/8 dark:border-white/10 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="text-xs font-semibold flex items-center gap-1.5">
                        <KeyRound className="h-3.5 w-3.5 text-(--echo-accent)" />
                        Master Vault Lock PIN
                      </div>
                      <p className="text-[11px] text-[#6B7280] dark:text-[#8E96A4] mt-0.5">
                        {profile.pinHash
                          ? "PIN protection is active. Your workspace locks on startup and after idle timeouts."
                          : "Protect your entire EchoFlow window with a local SHA-256 salted PIN."}
                      </p>
                    </div>
                    {profile.pinHash && (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onLockNow();
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-(--echo-accent) text-(--echo-accent-fg) hover:opacity-90 cursor-pointer"
                        >
                          <Lock className="h-3 w-3" />
                          Lock Now
                        </button>
                        <button
                          type="button"
                          onClick={handleClearPin}
                          className="px-2.5 py-1.5 rounded-lg text-xs font-medium text-rose-500 border border-rose-500/30 hover:bg-rose-500/10 cursor-pointer"
                        >
                          Remove PIN
                        </button>
                      </div>
                    )}
                  </div>

                  <form
                    onSubmit={(e) => void handleSavePin(e)}
                    className="grid grid-cols-1 sm:grid-cols-3 gap-2"
                  >
                    <input
                      type="password"
                      inputMode="numeric"
                      value={newPin}
                      onChange={(e) => setNewPin(e.target.value)}
                      placeholder={
                        profile.pinHash
                          ? "New PIN (4+ chars)"
                          : "Set PIN (4+ chars)"
                      }
                      className="px-3 py-2 rounded-lg text-xs border border-black/12 dark:border-white/12 bg-white/70 dark:bg-white/4 focus:outline-none focus:ring-2 focus:ring-(--echo-accent)"
                    />
                    <input
                      type="password"
                      inputMode="numeric"
                      value={confirmPin}
                      onChange={(e) => setConfirmPin(e.target.value)}
                      placeholder="Confirm PIN"
                      className="px-3 py-2 rounded-lg text-xs border border-black/12 dark:border-white/12 bg-white/70 dark:bg-white/4 focus:outline-none focus:ring-2 focus:ring-(--echo-accent)"
                    />
                    <button
                      type="submit"
                      className="px-3 py-2 rounded-lg text-xs font-semibold border border-black/15 dark:border-white/15 hover:bg-black/5 dark:hover:bg-white/8 cursor-pointer"
                    >
                      {profile.pinHash ? "Update PIN" : "Enable Vault PIN"}
                    </button>
                  </form>
                  {pinError && (
                    <p className="text-[11px] text-rose-500">{pinError}</p>
                  )}

                  {profile.pinHash && (
                    <>
                      <div className="pt-2 border-t border-black/8 dark:border-white/8 flex items-center justify-between gap-3">
                        <span className="text-xs text-[#6B7280] dark:text-[#8E96A4]">
                          Auto-lock after inactivity
                        </span>
                        <select
                          value={profile.autoLockMinutes ?? 0}
                          onChange={(e) =>
                            patchProfile({
                              autoLockMinutes: Number(e.target.value),
                            })
                          }
                          className="px-2.5 py-1.5 rounded-lg text-xs border border-black/12 dark:border-white/12 bg-white dark:bg-[#181B24] cursor-pointer"
                          aria-label="Auto-lock idle duration"
                        >
                          <option value={0}>Off (startup only)</option>
                          <option value={1}>1 minute</option>
                          <option value={5}>5 minutes</option>
                          <option value={15}>15 minutes</option>
                          <option value={30}>30 minutes</option>
                        </select>
                      </div>

                      <div className="pt-3 border-t border-black/8 dark:border-white/8 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <div className="text-xs font-semibold">
                              Duress / Decoy PIN (Optional)
                            </div>
                            <p className="text-[11px] text-[#6B7280] dark:text-[#8E96A4]">
                              Opens a clean decoy workspace without showing
                              encrypted or personal notes.
                            </p>
                          </div>
                          {profile.decoyPinHash && (
                            <button
                              type="button"
                              onClick={() => {
                                patchProfile({
                                  decoyPinHash: undefined,
                                  decoyPinSalt: undefined,
                                });
                                onNotify("Decoy PIN removed.");
                              }}
                              className="text-[11px] text-rose-500 hover:underline cursor-pointer shrink-0"
                            >
                              Clear Decoy
                            </button>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          <input
                            type="password"
                            inputMode="numeric"
                            value={decoyPinInput}
                            onChange={(e) => setDecoyPinInput(e.target.value)}
                            placeholder={
                              profile.decoyPinHash
                                ? "Replace decoy PIN"
                                : "Set decoy PIN (4+ chars)"
                            }
                            className="flex-1 px-3 py-2 rounded-lg text-xs border border-black/12 dark:border-white/12 bg-white/70 dark:bg-white/4 focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => void handleSaveDecoyPin()}
                            disabled={decoyPinInput.trim().length < 4}
                            className="px-3 py-2 rounded-lg text-xs font-semibold border border-black/15 dark:border-white/15 hover:bg-black/5 dark:hover:bg-white/8 disabled:opacity-45 cursor-pointer"
                          >
                            Save Decoy PIN
                          </button>
                        </div>
                      </div>
                    </>
                  )}
                </section>

                {/* Encrypted Portable Vault (.echoflow & JSON) */}
                <section className="p-4 rounded-2xl border border-black/8 dark:border-white/10 space-y-3">
                  <div>
                    <div className="text-xs font-semibold flex items-center gap-1.5">
                      <Lock className="h-3.5 w-3.5 text-(--echo-accent)" />
                      Portable Encrypted Vault Backup
                    </div>
                    <p className="text-[11px] text-[#6B7280] dark:text-[#8E96A4] mt-0.5">
                      Export your entire notebook, folders, audio memos, and
                      custom palettes as an AES-GCM-256{" "}
                      <code className="font-mono">.echoflow</code> archive or
                      plain JSON.
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setShowEncExport((v) => !v)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-(--echo-accent) text-(--echo-accent-fg) hover:opacity-90 cursor-pointer"
                    >
                      <Lock className="h-3.5 w-3.5" />
                      Export Encrypted (.echoflow)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        exportVaultJson(notes, customPalettes, folders);
                        onNotify(`Exported ${notes.length} notes as JSON.`);
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border border-black/12 dark:border-white/12 hover:bg-black/5 dark:hover:bg-white/8 cursor-pointer"
                    >
                      <Download className="h-3.5 w-3.5" />
                      Export JSON
                    </button>
                    <button
                      type="button"
                      onClick={() => backupFileRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border border-black/12 dark:border-white/12 hover:bg-black/5 dark:hover:bg-white/8 cursor-pointer"
                    >
                      <Upload className="h-3.5 w-3.5" />
                      Restore Backup
                    </button>
                    <input
                      ref={backupFileRef}
                      type="file"
                      accept=".echovault,.echoflow,.json,application/json"
                      onChange={(e) => void handleImportBackupFile(e)}
                      className="hidden"
                    />
                  </div>

                  {showEncExport && (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (encPassphrase.trim().length < 4) return;
                        void exportEncryptedVault(
                          {
                            notes,
                            folders,
                            customPalettes,
                          },
                          encPassphrase.trim(),
                        ).then(() => {
                          setEncPassphrase("");
                          setShowEncExport(false);
                          onNotify(
                            "Downloaded AES-GCM-256 .echoflow vault backup.",
                          );
                        });
                      }}
                      className="flex flex-wrap items-center gap-2 pt-2 border-t border-black/8 dark:border-white/8"
                    >
                      <input
                        type="password"
                        value={encPassphrase}
                        onChange={(e) => setEncPassphrase(e.target.value)}
                        placeholder="Passphrase to lock .echoflow backup (4+ chars)"
                        className="flex-1 min-w-50 px-3 py-1.5 rounded-lg text-xs border border-black/12 dark:border-white/12 bg-white/70 dark:bg-white/4"
                      />
                      <button
                        type="submit"
                        disabled={encPassphrase.trim().length < 4}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-(--echo-accent) text-(--echo-accent-fg) disabled:opacity-40 cursor-pointer"
                      >
                        Download
                      </button>
                    </form>
                  )}

                  {pendingBackupRaw && (
                    <form
                      onSubmit={(e) => void handleDecryptBackupImport(e)}
                      className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 space-y-2"
                    >
                      <div className="text-xs font-medium">
                        Encrypted backup detected — enter passphrase to restore:
                      </div>
                      <div className="flex gap-2">
                        <input
                          type="password"
                          value={importPassphrase}
                          onChange={(e) => setImportPassphrase(e.target.value)}
                          placeholder="Backup passphrase"
                          className="flex-1 px-3 py-1.5 rounded-lg text-xs border border-black/12 dark:border-white/12 bg-white dark:bg-[#14171F]"
                        />
                        <button
                          type="submit"
                          className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-(--echo-accent) text-(--echo-accent-fg) cursor-pointer"
                        >
                          Unlock &amp; Restore
                        </button>
                      </div>
                      {importError && (
                        <p className="text-[11px] text-rose-500">
                          {importError}
                        </p>
                      )}
                    </form>
                  )}
                </section>

                {/* Local Markdown Mirror Vault Folder (Desktop) */}
                <section className="p-4 rounded-2xl border border-black/8 dark:border-white/10 space-y-3">
                  <div>
                    <div className="text-xs font-semibold flex items-center gap-1.5">
                      <FolderSync className="h-3.5 w-3.5 text-(--echo-accent)" />
                      Local Markdown Mirror Folder
                    </div>
                    <p className="text-[11px] text-[#6B7280] dark:text-[#8E96A4] mt-0.5 leading-relaxed">
                      Automatically mirror all unencrypted notes as
                      human-readable <code className="font-mono">.md</code>{" "}
                      files inside any folder on your PC (Obsidian, OneDrive, or
                      Dropbox compatible).
                    </p>
                  </div>

                  {desktopMode ? (
                    <>
                      {profile.mirrorFolderPath ? (
                        <div className="px-3 py-2 rounded-lg text-[11px] font-mono bg-black/4 dark:bg-white/5 border border-black/8 dark:border-white/8 truncate">
                          {profile.mirrorFolderPath}
                        </div>
                      ) : null}
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => void handlePickMirrorFolder()}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-(--echo-accent) text-(--echo-accent-fg) hover:opacity-90 cursor-pointer"
                        >
                          <FolderSync className="h-3.5 w-3.5" />
                          {profile.mirrorFolderPath
                            ? "Change Folder"
                            : "Choose Mirror Folder"}
                        </button>
                        {profile.mirrorFolderPath && onSyncMirrorNow && (
                          <button
                            type="button"
                            disabled={mirroringBusy}
                            onClick={() => {
                              setMirroringBusy(true);
                              void onSyncMirrorNow().finally(() =>
                                setMirroringBusy(false),
                              );
                            }}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-black/12 dark:border-white/12 hover:bg-black/5 dark:hover:bg-white/8 disabled:opacity-50 cursor-pointer"
                          >
                            <RefreshCw
                              className={`h-3.5 w-3.5 ${mirroringBusy ? "animate-spin" : ""}`}
                            />
                            Sync Now
                          </button>
                        )}
                        {profile.mirrorFolderPath && (
                          <button
                            type="button"
                            onClick={() => {
                              patchProfile({ mirrorFolderPath: undefined });
                              onNotify(
                                "Stopped local Markdown folder mirroring.",
                              );
                            }}
                            className="px-3 py-1.5 rounded-lg text-xs font-medium text-rose-500 border border-rose-500/30 hover:bg-rose-500/10 cursor-pointer"
                          >
                            Stop Mirroring
                          </button>
                        )}
                      </div>
                    </>
                  ) : (
                    <div className="text-[11px] text-[#6B7280] dark:text-[#8E96A4] px-3 py-2 rounded-lg bg-black/3 dark:bg-white/4">
                      Available in the EchoFlow Windows Desktop app (uses native
                      folder access). In the web app, use Export JSON or
                      .echoflow backups above.
                    </div>
                  )}
                </section>

                {/* Vault Maintenance & Reset */}
                <section className="p-4 rounded-2xl border border-black/8 dark:border-white/10 space-y-3">
                  <div>
                    <div className="text-xs font-semibold flex items-center gap-1.5">
                      <RotateCcw className="h-3.5 w-3.5 text-(--echo-accent)" />
                      Maintenance &amp; Reset
                    </div>
                    <p className="text-[11px] text-[#6B7280] dark:text-[#8E96A4] mt-0.5">
                      Clean up reminder history, permanently purge trashed
                      notes, or reset studio preferences without touching your
                      notes.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {onClearReminderCache && (
                      <button
                        type="button"
                        onClick={onClearReminderCache}
                        className="px-3 py-1.5 rounded-lg text-xs font-medium border border-black/12 dark:border-white/12 hover:bg-black/5 dark:hover:bg-white/8 cursor-pointer"
                      >
                        Reset Reminder Alert Cache
                      </button>
                    )}

                    {onEmptyTrash &&
                      vaultStats.trashedCount > 0 &&
                      (!confirmPurgeTrash ? (
                        <button
                          type="button"
                          onClick={() => setConfirmPurgeTrash(true)}
                          className="px-3 py-1.5 rounded-lg text-xs font-medium text-rose-500 border border-rose-500/30 hover:bg-rose-500/10 cursor-pointer"
                        >
                          Empty Trash ({vaultStats.trashedCount})
                        </button>
                      ) : (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              void onEmptyTrash().then(() =>
                                setConfirmPurgeTrash(false),
                              );
                            }}
                            className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-rose-600 text-white hover:bg-rose-700 cursor-pointer"
                          >
                            Confirm Purge ({vaultStats.trashedCount})
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmPurgeTrash(false)}
                            className="px-2 py-1.5 text-xs opacity-70 hover:opacity-100 cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      ))}

                    {!confirmResetPrefs ? (
                      <button
                        type="button"
                        onClick={() => setConfirmResetPrefs(true)}
                        className="px-3 py-1.5 rounded-lg text-xs font-medium border border-black/12 dark:border-white/12 hover:bg-black/5 dark:hover:bg-white/8 cursor-pointer"
                      >
                        Reset Studio Preferences
                      </button>
                    ) : (
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={handleResetAllPreferences}
                          className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-amber-600 text-white hover:bg-amber-700 cursor-pointer"
                        >
                          Confirm Reset Settings
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmResetPrefs(false)}
                          className="px-2 py-1.5 text-xs opacity-70 hover:opacity-100 cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    )}
                  </div>
                </section>
              </>
            )}

            {tab === "about" && (
              <>
                <div className="flex items-center gap-4 p-4 rounded-2xl border border-black/8 dark:border-white/10 bg-black/2.5 dark:bg-white/3">
                  <svg
                    width="42"
                    height="42"
                    viewBox="0 0 36 36"
                    fill="none"
                    aria-hidden="true"
                  >
                    <rect
                      x="3"
                      y="11"
                      width="20"
                      height="20"
                      rx="4.5"
                      fill="#4F86E8"
                      opacity="0.78"
                      transform="rotate(-11 13 21)"
                    />
                    <rect
                      x="10"
                      y="7"
                      width="20"
                      height="20"
                      rx="4.5"
                      fill="#5EA37A"
                      opacity="0.88"
                      transform="rotate(7 20 17)"
                    />
                    <rect
                      x="8"
                      y="6"
                      width="20"
                      height="20"
                      rx="4.5"
                      fill="var(--echo-accent)"
                    />
                  </svg>
                  <div>
                    <div className="flex items-baseline gap-2">
                      <span
                        className="text-lg font-bold tracking-tight"
                        style={{ fontFamily: "var(--font-display)" }}
                      >
                        EchoFlow
                      </span>
                      <span className="text-xs font-mono font-semibold text-(--echo-accent)">
                        v{appVersion}
                      </span>
                    </div>
                    <div className="text-xs text-[#6B7280] dark:text-[#8E96A4]">
                      Powered by Octesy · Offline-first encrypted notebook
                    </div>
                  </div>
                </div>

                {onOpenReleaseCarousel && (
                  <section className="p-4 rounded-2xl border border-(--echo-accent)/30 bg-(--echo-accent)/8 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="text-xs font-semibold flex items-center gap-1.5">
                        <Sparkles className="h-3.5 w-3.5 text-(--echo-accent)" />
                        v{LATEST_RELEASE_VERSION} Interactive Release Reel
                      </div>
                      <p className="text-[11px] text-[#6B7280] dark:text-[#8E96A4] mt-0.5">
                        Watch the animated launch reel showcasing the latest
                        EchoFlow update, or export as a .webm video, PNG, ZIP,
                        or PDF.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenReleaseCarousel();
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-(--echo-accent) text-(--echo-accent-fg) hover:opacity-90 cursor-pointer whitespace-nowrap"
                    >
                      <Download className="h-3.5 w-3.5" />
                      Open Reel
                    </button>
                  </section>
                )}

                {/* Release & Auto-Update Controls */}
                <section className="p-4 rounded-2xl border border-black/8 dark:border-white/10 space-y-3.5">
                  <div>
                    <div className="text-xs font-semibold uppercase tracking-[0.12em] text-[#6B7280] dark:text-[#8E96A4]">
                      Updates &amp; Auto-Updater
                    </div>
                    <p className="text-[11px] text-[#6B7280] dark:text-[#8E96A4] mt-1">
                      Updates install directly over your existing copy — your
                      notes, habits, Vault PIN, and settings are never deleted.
                    </p>
                  </div>

                  {/* Auto-Check & Auto-Download Toggles */}
                  <div className="space-y-2 pt-0.5">
                    <label className="flex items-center justify-between gap-3 p-2.5 rounded-xl border border-black/8 dark:border-white/8 bg-black/[0.02] dark:bg-white/[0.02] cursor-pointer">
                      <div className="min-w-0">
                        <div className="text-xs font-medium">
                          Auto-check for updates
                        </div>
                        <div className="text-[11px] text-[#6B7280] dark:text-[#8E96A4]">
                          Checks GitHub Releases on launch and every 30 minutes,
                          showing an &ldquo;Update available&rdquo; banner.
                        </div>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={profile.autoCheckUpdates !== false}
                        onClick={() =>
                          patchProfile({
                            autoCheckUpdates:
                              profile.autoCheckUpdates === false,
                          })
                        }
                        className={`relative inline-flex h-5 w-9 shrink-0 rounded-full border-2 border-transparent transition-colors cursor-pointer ${
                          profile.autoCheckUpdates !== false
                            ? "bg-(--echo-accent)"
                            : "bg-black/20 dark:bg-white/20"
                        }`}
                      >
                        <span
                          className={`pointer-events-none inline-block h-4 w-4 rounded-full bg-white shadow transform transition ${
                            profile.autoCheckUpdates !== false
                              ? "translate-x-4"
                              : "translate-x-0"
                          }`}
                        />
                      </button>
                    </label>

                    <label className="flex items-center justify-between gap-3 p-2.5 rounded-xl border border-black/8 dark:border-white/8 bg-black/[0.02] dark:bg-white/[0.02] cursor-pointer">
                      <div className="min-w-0">
                        <div className="text-xs font-medium">
                          Auto-download updates in background
                        </div>
                        <div className="text-[11px] text-[#6B7280] dark:text-[#8E96A4]">
                          Installed desktop app downloads silently and lets you
                          restart when ready (skipped on portable builds).
                        </div>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={profile.autoDownloadUpdates !== false}
                        onClick={() =>
                          patchProfile({
                            autoDownloadUpdates:
                              profile.autoDownloadUpdates === false,
                          })
                        }
                        className={`relative inline-flex h-5 w-9 shrink-0 rounded-full border-2 border-transparent transition-colors cursor-pointer ${
                          profile.autoDownloadUpdates !== false
                            ? "bg-(--echo-accent)"
                            : "bg-black/20 dark:bg-white/20"
                        }`}
                      >
                        <span
                          className={`pointer-events-none inline-block h-4 w-4 rounded-full bg-white shadow transform transition ${
                            profile.autoDownloadUpdates !== false
                              ? "translate-x-4"
                              : "translate-x-0"
                          }`}
                        />
                      </button>
                    </label>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <input
                      type="text"
                      value={repoInput}
                      onChange={(e) => setRepoInput(e.target.value)}
                      placeholder="owner/repo (e.g. octesybd/echo-flow-notebook)"
                      className="flex-1 min-w-50 px-3 py-2 rounded-lg text-xs border border-black/12 dark:border-white/12 bg-white/70 dark:bg-white/4"
                    />
                    <button
                      type="button"
                      disabled={checkingUpdate}
                      onClick={() => void handleCheckUpdates()}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-(--echo-accent) text-(--echo-accent-fg) hover:opacity-90 disabled:opacity-50 cursor-pointer whitespace-nowrap"
                    >
                      <RefreshCw
                        className={`h-3.5 w-3.5 ${checkingUpdate ? "animate-spin" : ""}`}
                      />
                      {checkingUpdate ? "Checking…" : "Check Now"}
                    </button>
                  </div>

                  {updateStatus && (
                    <div className="space-y-2">
                      <div
                        className={`text-xs flex flex-wrap items-center gap-2.5 ${
                          updateStatus.kind === "available" ||
                          updateStatus.kind === "downloading"
                            ? "text-amber-500"
                            : updateStatus.kind === "latest"
                              ? "text-emerald-500"
                              : "text-[#6B7280] dark:text-[#8E96A4]"
                        }`}
                      >
                        <span>{updateStatus.text}</span>
                        {updateStatus.downloaded &&
                          updateStatus.canAutoInstall && (
                            <button
                              type="button"
                              onClick={() => void installDesktopUpdate()}
                              className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-emerald-600 text-white hover:bg-emerald-700 cursor-pointer"
                            >
                              Restart &amp; Install Update
                            </button>
                          )}
                        {!updateStatus.downloaded &&
                          updateStatus.kind === "available" &&
                          updateStatus.canAutoInstall && (
                            <button
                              type="button"
                              onClick={() => {
                                setUpdateStatus({
                                  kind: "downloading",
                                  version: updateStatus.version,
                                  percent: 0,
                                  text: `Downloading v${updateStatus.version ?? ""}…`,
                                  url: updateStatus.url,
                                  canAutoInstall: true,
                                });
                                void downloadDesktopUpdate();
                              }}
                              className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-amber-500 text-neutral-950 hover:bg-amber-400 cursor-pointer"
                            >
                              Download Update
                            </button>
                          )}
                        {updateStatus.url && (
                          <a
                            href={updateStatus.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="underline font-medium"
                          >
                            View release
                          </a>
                        )}
                      </div>
                      {updateStatus.kind === "downloading" && (
                        <div className="h-1.5 w-full rounded-full overflow-hidden bg-black/10 dark:bg-white/10">
                          <div
                            className="h-full rounded-full bg-amber-500 transition-all duration-300"
                            style={{
                              width: `${Math.max(4, Math.min(100, updateStatus.percent ?? 8))}%`,
                            }}
                          />
                        </div>
                      )}
                      {updateStatus.notes && (
                        <div className="rounded-xl border border-black/8 dark:border-white/10 bg-black/[0.02] dark:bg-white/[0.03] p-2.5 text-[11px] whitespace-pre-wrap max-h-28 overflow-y-auto opacity-80">
                          {updateStatus.notes.slice(0, 600)}
                        </div>
                      )}
                    </div>
                  )}
                </section>

                <LicenseKeyCard onNotify={onNotify} />

                {onOpenSupport && (
                  <section className="p-4 rounded-2xl border border-black/8 dark:border-white/10 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="text-xs font-semibold flex items-center gap-1.5">
                        <Heart className="h-3.5 w-3.5 text-rose-500" />
                        100% Free Forever · Support the Creator
                      </div>
                      <p className="text-[11px] text-[#6B7280] dark:text-[#8E96A4] mt-0.5">
                        Built with care by Mustaquim Ahmad. Every menu is free —
                        support via bKash or Nagad if you&apos;d like.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenSupport();
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-(--echo-accent) text-(--echo-accent-fg) hover:opacity-90 cursor-pointer"
                    >
                      <Heart className="h-3.5 w-3.5" />
                      Show Care
                    </button>
                  </section>
                )}

                <div className="flex items-start gap-2.5 text-xs text-[#6B7280] dark:text-[#8E96A4] leading-relaxed">
                  <Lock className="h-4 w-4 text-(--echo-accent) shrink-0 mt-0.5" />
                  <span>
                    Locked notes are encrypted client-side with{" "}
                    <b className="text-[#14161A] dark:text-white">
                      AES-GCM-256
                    </b>
                    . Your name, theme, and color preferences stay stored
                    privately on this device.
                  </span>
                </div>

                <section>
                  <div className="text-xs font-semibold uppercase tracking-[0.12em] text-[#6B7280] dark:text-[#8E96A4] mb-2.5">
                    Keyboard Shortcuts
                  </div>
                  <div className="rounded-xl border border-black/8 dark:border-white/10 divide-y divide-black/6 dark:divide-white/6 overflow-hidden">
                    {SHORTCUTS.map((s) => (
                      <div
                        key={s.keys}
                        className="flex items-center justify-between px-3.5 py-2 text-xs"
                      >
                        <span className="text-[#4B5563] dark:text-[#9CA3AF]">
                          {s.label}
                        </span>
                        <kbd className="px-2 py-0.5 rounded-md font-mono text-[11px] bg-black/6 dark:bg-white/8 border border-black/10 dark:border-white/10">
                          {s.keys}
                        </kbd>
                      </div>
                    ))}
                  </div>
                </section>
              </>
            )}
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
