import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import {
  Bell,
  CalendarDays,
  Check,
  Cloud,
  Columns3,
  Download,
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
  Moon,
  Network,
  Palette,
  RefreshCw,
  RotateCcw,
  Shield,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Upload,
  User,
  Volume2,
  X,
} from "lucide-react";
import type {
  AuthUser,
  BuiltInColorKey,
  CustomColorScheme,
  Note,
  NoteFolder,
  NotificationToneId,
  ViewMode,
} from "../types";
import { BUILT_IN_COLOR_KEYS, BUILT_IN_PALETTES } from "../lib/palettes";
import { NOTIFICATION_TONES, soundscapeEngine } from "../lib/soundscapes";
import { REMINDER_LEAD_OPTIONS } from "./ReminderPopup";
import {
  exportEncryptedVault,
  exportVaultJson,
  parseVaultBackup,
} from "../lib/export";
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
  onClose: () => void;
}

const GOAL_PRESETS = [250, 500, 750, 1000, 1500, 2000];

const SHORTCUTS = [
  { keys: "Ctrl + K", label: "Focus search bar" },
  { keys: "Ctrl + Shift + P", label: "Open Command Palette" },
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
  onClose,
}: SettingsModalProps) {
  const [tab, setTab] = useState<SettingsTab>(initialTab);
  const [nameInput, setNameInput] = useState(
    profile.displayName || authUser?.name || "",
  );

  // Vault PIN editor state
  const [newPin, setNewPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [pinError, setPinError] = useState("");

  // Encrypted backup / restore state
  const [showEncExport, setShowEncExport] = useState(false);
  const [encPassphrase, setEncPassphrase] = useState("");
  const [pendingBackupRaw, setPendingBackupRaw] = useState<string | null>(null);
  const [importPassphrase, setImportPassphrase] = useState("");
  const [importError, setImportError] = useState("");
  const backupFileRef = useRef<HTMLInputElement>(null);

  // Release / update checker state
  const [repoInput, setRepoInput] = useState(profile.githubRepo || "");
  const [checkingUpdate, setCheckingUpdate] = useState(false);
  const [updateStatus, setUpdateStatus] = useState<{
    kind: "latest" | "available" | "error";
    text: string;
    url?: string;
  } | null>(null);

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
      defaultNoteColor: DEFAULT_LOCAL_PROFILE.defaultNoteColor,
      theme: "dark",
    });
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
      autoLockMinutes: 0,
    });
    setNewPin("");
    setConfirmPin("");
    setPinError("");
    onNotify("Master Vault PIN removed.");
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

  const handleCheckUpdates = async () => {
    const cleanRepo = repoInput
      .trim()
      .replace(/^https?:\/\/github\.com\//i, "")
      .replace(/\/+$/, "");
    patchProfile({ githubRepo: cleanRepo });
    setCheckingUpdate(true);
    setUpdateStatus(null);
    try {
      const desktopBridge = (
        window as unknown as {
          echoflowDesktop?: {
            checkForUpdates?: () => Promise<{ version: string; url?: string }>;
          };
        }
      ).echoflowDesktop;
      if (desktopBridge?.checkForUpdates) {
        const res = await desktopBridge.checkForUpdates();
        const latest = res.version.replace(/^v/i, "");
        if (latest && latest !== appVersion) {
          setUpdateStatus({
            kind: "available",
            text: `Version v${latest} is available.`,
            url: res.url,
          });
        } else {
          setUpdateStatus({
            kind: "latest",
            text: `You are on the latest version (v${appVersion}).`,
          });
        }
        return;
      }

      if (!cleanRepo || !cleanRepo.includes("/")) {
        setUpdateStatus({
          kind: "error",
          text: "Enter your GitHub repository (e.g. octesy/echo-flow-notebook) to check releases.",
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
      } else if (remoteVer !== appVersion) {
        setUpdateStatus({
          kind: "available",
          text: `Update v${remoteVer} available (current: v${appVersion}).`,
          url: data.html_url,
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
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/60 backdrop-blur-sm"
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
        className="w-full max-w-3xl max-h-[86vh] rounded-2xl overflow-hidden border border-black/10 dark:border-white/10 bg-[var(--echo-bg-light)] dark:bg-[var(--echo-bg-dark)] text-[#14161A] dark:text-[#F1F3F5] shadow-2xl flex flex-col sm:flex-row"
      >
        {/* Left Settings Rail */}
        <div className="sm:w-56 shrink-0 border-b sm:border-b-0 sm:border-r border-black/8 dark:border-white/8 bg-[var(--echo-sidebar-light)] dark:bg-[var(--echo-sidebar-dark)] p-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between px-2 mb-4">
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
                className="sm:hidden p-1.5 rounded-lg hover:bg-black/8 dark:hover:bg-white/10 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <nav className="flex sm:flex-col gap-1 overflow-x-auto pb-1 sm:pb-0">
              {navItems.map((item) => {
                const active = tab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setTab(item.id)}
                    className={`inline-flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? "bg-[var(--echo-accent)] text-[var(--echo-accent-fg)] font-semibold"
                        : "text-[#4B5563] dark:text-[#9CA3AF] hover:bg-black/6 dark:hover:bg-white/7 hover:text-[#14161A] dark:hover:text-white"
                    }`}
                  >
                    <item.icon className="h-3.5 w-3.5 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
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
        <div className="flex-1 min-w-0 flex flex-col max-h-[75vh] sm:max-h-[86vh]">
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

          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            {tab === "appearance" && (
              <>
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
                        isCustomAccent ? "ring-2 ring-[var(--echo-accent)]" : ""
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
                              ? "border-[var(--echo-accent)] bg-black/[0.04] dark:bg-white/[0.06]"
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

                <div className="pt-2 border-t border-black/8 dark:border-white/8 flex items-center justify-between">
                  <button
                    type="button"
                    onClick={handleResetColors}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6B7280] dark:text-[#8E96A4] hover:text-[#14161A] dark:hover:text-white cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Reset default colors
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
                <div className="flex items-center gap-4 p-4 rounded-2xl border border-black/8 dark:border-white/10 bg-black/[0.025] dark:bg-white/[0.03]">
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
                    <div className="text-[11px] font-medium text-[var(--echo-accent)]">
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
                    className="w-full px-3.5 py-2.5 rounded-xl text-sm border border-black/12 dark:border-white/12 bg-white/70 dark:bg-white/[0.04] focus:outline-none focus:ring-2 focus:ring-[var(--echo-accent)]"
                  />
                  <p className="mt-1.5 text-[11px] text-[#6B7280] dark:text-[#8E96A4]">
                    Shown in the top bar and workspace greeting even when you
                    aren&apos;t signed in.
                  </p>
                </section>

                {/* Cloud Account Section */}
                <section className="p-4 rounded-2xl border border-black/8 dark:border-white/10 space-y-3">
                  <div className="flex items-center gap-2 text-xs font-semibold">
                    <Cloud className="h-4 w-4 text-[var(--echo-accent)]" />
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
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-[var(--echo-accent)] text-[var(--echo-accent-fg)] hover:opacity-90 transition-opacity cursor-pointer"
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
                    <span className="text-xs font-mono font-semibold text-[var(--echo-accent)] tabular-nums">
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
                    className="w-full accent-[var(--echo-accent)] cursor-pointer"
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
                            ? "border-[var(--echo-accent)] text-[var(--echo-accent)] bg-black/[0.04] dark:bg-white/[0.06] font-semibold"
                            : "border-black/10 dark:border-white/10 text-[#6B7280] dark:text-[#8E96A4] hover:text-[#14161A] dark:hover:text-white"
                        }`}
                      >
                        {preset}w
                      </button>
                    ))}
                  </div>
                </section>

                {/* Desktop Reminder Notifications & Alert Tone */}
                <section className="p-4 rounded-2xl border border-black/8 dark:border-white/10 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="text-xs font-semibold flex items-center gap-1.5">
                        <Bell className="h-3.5 w-3.5 text-[var(--echo-accent)]" />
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
                          ? "border-transparent bg-[var(--echo-accent)] text-[var(--echo-accent-fg)]"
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
                          <Bell className="h-3.5 w-3.5 text-[var(--echo-accent)]" />
                          <span>Test Popup</span>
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
                </section>

                {/* Startup Studio Sound */}
                <section className="p-4 rounded-2xl border border-black/8 dark:border-white/10 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-semibold flex items-center gap-1.5">
                      <Volume2 className="h-3.5 w-3.5 text-[var(--echo-accent)]" />
                      Startup Studio Chime
                    </div>
                    <p className="text-[11px] text-[#6B7280] dark:text-[#8E96A4] mt-0.5">
                      Play a warm harmonic chime bloom whenever EchoFlow opens.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void soundscapeEngine.playStartupSound()}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-black/12 dark:border-white/12 hover:bg-black/5 dark:hover:bg-white/8 cursor-pointer"
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                      <span>Preview</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const nextVal = profile.startupSoundEnabled === false;
                        patchProfile({ startupSoundEnabled: nextVal });
                        if (nextVal) void soundscapeEngine.playStartupSound();
                        onNotify(
                          nextVal
                            ? "Startup chime enabled."
                            : "Startup chime muted.",
                        );
                      }}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                        profile.startupSoundEnabled !== false
                          ? "border-transparent bg-[var(--echo-accent)] text-[var(--echo-accent-fg)]"
                          : "border-black/12 dark:border-white/12 hover:bg-black/5 dark:hover:bg-white/8"
                      }`}
                    >
                      {profile.startupSoundEnabled !== false
                        ? "Enabled"
                        : "Muted"}
                    </button>
                  </div>
                </section>

                {/* Re-open Welcome Screen */}
                <section className="p-4 rounded-2xl border border-black/8 dark:border-white/10 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-semibold flex items-center gap-1.5">
                      <Sparkles className="h-3.5 w-3.5 text-[var(--echo-accent)]" />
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
                {/* Local PC Auto-Save */}
                <section className="p-4 rounded-2xl border border-black/8 dark:border-white/10 flex flex-wrap items-center justify-between gap-3">
                  <div className="max-w-md">
                    <div className="text-xs font-semibold flex items-center gap-1.5">
                      <HardDrive className="h-3.5 w-3.5 text-[var(--echo-accent)]" />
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
                        ? "border-transparent bg-[var(--echo-accent)] text-[var(--echo-accent-fg)]"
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
                        <KeyRound className="h-3.5 w-3.5 text-[var(--echo-accent)]" />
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
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-[var(--echo-accent)] text-[var(--echo-accent-fg)] hover:opacity-90 cursor-pointer"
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
                      className="px-3 py-2 rounded-lg text-xs border border-black/12 dark:border-white/12 bg-white/70 dark:bg-white/[0.04] focus:outline-none focus:ring-2 focus:ring-[var(--echo-accent)]"
                    />
                    <input
                      type="password"
                      inputMode="numeric"
                      value={confirmPin}
                      onChange={(e) => setConfirmPin(e.target.value)}
                      placeholder="Confirm PIN"
                      className="px-3 py-2 rounded-lg text-xs border border-black/12 dark:border-white/12 bg-white/70 dark:bg-white/[0.04] focus:outline-none focus:ring-2 focus:ring-[var(--echo-accent)]"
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
                  )}
                </section>

                {/* Encrypted Portable Vault (.echoflow & JSON) */}
                <section className="p-4 rounded-2xl border border-black/8 dark:border-white/10 space-y-3">
                  <div>
                    <div className="text-xs font-semibold flex items-center gap-1.5">
                      <Lock className="h-3.5 w-3.5 text-[var(--echo-accent)]" />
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
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-[var(--echo-accent)] text-[var(--echo-accent-fg)] hover:opacity-90 cursor-pointer"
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
                      accept=".echoflow,.json,application/json"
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
                        className="flex-1 min-w-[200px] px-3 py-1.5 rounded-lg text-xs border border-black/12 dark:border-white/12 bg-white/70 dark:bg-white/[0.04]"
                      />
                      <button
                        type="submit"
                        disabled={encPassphrase.trim().length < 4}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-[var(--echo-accent)] text-[var(--echo-accent-fg)] disabled:opacity-40 cursor-pointer"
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
                          className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-[var(--echo-accent)] text-[var(--echo-accent-fg)] cursor-pointer"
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
              </>
            )}

            {tab === "about" && (
              <>
                <div className="flex items-center gap-4 p-4 rounded-2xl border border-black/8 dark:border-white/10 bg-black/[0.025] dark:bg-white/[0.03]">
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
                      <span className="text-xs font-mono font-semibold text-[var(--echo-accent)]">
                        v{appVersion}
                      </span>
                    </div>
                    <div className="text-xs text-[#6B7280] dark:text-[#8E96A4]">
                      Powered by Octesy · Offline-first encrypted notebook
                    </div>
                  </div>
                </div>

                {/* Release & Update Checker */}
                <section className="p-4 rounded-2xl border border-black/8 dark:border-white/10 space-y-2.5">
                  <div className="text-xs font-semibold uppercase tracking-[0.12em] text-[#6B7280] dark:text-[#8E96A4]">
                    Check for Updates
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <input
                      type="text"
                      value={repoInput}
                      onChange={(e) => setRepoInput(e.target.value)}
                      placeholder="owner/repo (e.g. octesy/echo-flow-notebook)"
                      className="flex-1 min-w-[200px] px-3 py-2 rounded-lg text-xs border border-black/12 dark:border-white/12 bg-white/70 dark:bg-white/[0.04]"
                    />
                    <button
                      type="button"
                      disabled={checkingUpdate}
                      onClick={() => void handleCheckUpdates()}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-[var(--echo-accent)] text-[var(--echo-accent-fg)] hover:opacity-90 disabled:opacity-50 cursor-pointer"
                    >
                      <RefreshCw
                        className={`h-3.5 w-3.5 ${checkingUpdate ? "animate-spin" : ""}`}
                      />
                      {checkingUpdate ? "Checking…" : "Check Releases"}
                    </button>
                  </div>
                  {updateStatus && (
                    <div
                      className={`text-xs flex flex-wrap items-center gap-2 ${
                        updateStatus.kind === "available"
                          ? "text-amber-500"
                          : updateStatus.kind === "latest"
                            ? "text-emerald-500"
                            : "text-[#6B7280] dark:text-[#8E96A4]"
                      }`}
                    >
                      <span>{updateStatus.text}</span>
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
                  )}
                </section>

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
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[var(--echo-accent)] text-[var(--echo-accent-fg)] hover:opacity-90 cursor-pointer"
                    >
                      <Heart className="h-3.5 w-3.5" />
                      Show Care
                    </button>
                  </section>
                )}

                <div className="flex items-start gap-2.5 text-xs text-[#6B7280] dark:text-[#8E96A4] leading-relaxed">
                  <Lock className="h-4 w-4 text-[var(--echo-accent)] shrink-0 mt-0.5" />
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
                        <kbd className="px-2 py-0.5 rounded-md font-mono text-[11px] bg-black/[0.06] dark:bg-white/[0.08] border border-black/10 dark:border-white/10">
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
