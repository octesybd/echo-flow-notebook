import type { BuiltInColorKey, NotificationToneId, ViewMode } from "../types";

export type SurfaceTintKey = "default" | "warm" | "cool" | "forest";

export interface LocalProfile {
  displayName: string;
  accentHex: string;
  surfaceTint: SurfaceTintKey;
  theme: "dark" | "light";
  defaultNoteColor: BuiltInColorKey;
  defaultViewMode?: ViewMode;
  dailyWordGoal?: number;
  localAutoSave?: boolean;
  startupSoundEnabled?: boolean;
  notificationsEnabled?: boolean;
  notificationTone?: NotificationToneId;
  defaultReminderLeadMinutes?: number;
  pinHash?: string;
  pinSalt?: string;
  autoLockMinutes?: number;
  githubRepo?: string;
  onboarded: boolean;
}

export interface AccentPreset {
  id: string;
  label: string;
  hex: string;
}

export interface SurfaceTintPreset {
  id: SurfaceTintKey;
  label: string;
  darkBg: string;
  darkSidebar: string;
  lightBg: string;
  lightSidebar: string;
}

export const ACCENT_PRESETS: AccentPreset[] = [
  { id: "amber", label: "Amber Gold", hex: "#E5A235" },
  { id: "cobalt", label: "Cobalt Blue", hex: "#4F86E8" },
  { id: "sage", label: "Sage Green", hex: "#5EA37A" },
  { id: "rose", label: "Rose Coral", hex: "#E06D7A" },
  { id: "violet", label: "Violet Dusk", hex: "#9B7BF7" },
  { id: "teal", label: "Teal Mist", hex: "#3CA6A6" },
];

export const SURFACE_TINTS: SurfaceTintPreset[] = [
  {
    id: "default",
    label: "Obsidian",
    darkBg: "#0B0D10",
    darkSidebar: "#111419",
    lightBg: "#F6F5F1",
    lightSidebar: "#EFECE5",
  },
  {
    id: "warm",
    label: "Espresso",
    darkBg: "#120F0D",
    darkSidebar: "#1A1512",
    lightBg: "#FAF5EE",
    lightSidebar: "#F2E9DC",
  },
  {
    id: "cool",
    label: "Midnight",
    darkBg: "#0A0E16",
    darkSidebar: "#101622",
    lightBg: "#F2F5FA",
    lightSidebar: "#E6ECF5",
  },
  {
    id: "forest",
    label: "Pine",
    darkBg: "#0B120E",
    darkSidebar: "#111B15",
    lightBg: "#F1F6F2",
    lightSidebar: "#E4EDE6",
  },
];

const STORAGE_KEY = "echoflow_profile_v1";
const AUTOSAVE_MIGRATED_KEY = "echoflow_autosave_default_v2";
const VALID_VIEW_MODES: ViewMode[] = [
  "stacked",
  "grid",
  "list",
  "board",
  "calendar",
  "graph",
];
const VALID_TONES: NotificationToneId[] = [
  "chime",
  "crystal",
  "marimba",
  "zen",
  "pulse",
  "aurora",
  "silent",
];

export const DEFAULT_LOCAL_PROFILE: LocalProfile = {
  displayName: "",
  accentHex: "#E5A235",
  surfaceTint: "default",
  theme: "dark",
  defaultNoteColor: "amber",
  defaultViewMode: "stacked",
  dailyWordGoal: 500,
  localAutoSave: true,
  startupSoundEnabled: true,
  notificationsEnabled: true,
  notificationTone: "chime",
  defaultReminderLeadMinutes: 10,
  autoLockMinutes: 0,
  githubRepo: "",
  onboarded: false,
};

export function isValidHexColor(hex: string): boolean {
  return /^#[0-9a-fA-F]{6}$/.test(hex);
}

/** Returns dark ink or pure white depending on perceptual luminance of a hex color. */
export function getContrastText(hex: string): string {
  if (!isValidHexColor(hex)) return "#171208";
  const r = parseInt(hex.slice(1, 3), 16) / 255;
  const g = parseInt(hex.slice(3, 5), 16) / 255;
  const b = parseInt(hex.slice(5, 7), 16) / 255;
  const lum = 0.299 * r + 0.587 * g + 0.114 * b;
  return lum > 0.57 ? "#171208" : "#FFFFFF";
}

export function getInitials(name: string): string {
  const cleaned = name.trim();
  if (!cleaned) return "EF";
  return cleaned
    .split(/\s+/)
    .map((word) => word[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

export function getGreeting(now = new Date()): string {
  const hour = now.getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

export function generatePinSalt(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

export async function hashVaultPin(pin: string, salt: string): Promise<string> {
  const data = new TextEncoder().encode(`${salt}::${pin}`);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(digest), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
}

export async function verifyVaultPin(
  pin: string,
  salt: string | undefined,
  expectedHash: string | undefined,
): Promise<boolean> {
  if (!salt || !expectedHash) return true;
  const candidate = await hashVaultPin(pin, salt);
  return candidate === expectedHash;
}

export function loadLocalProfile(): LocalProfile {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      window.localStorage.setItem(AUTOSAVE_MIGRATED_KEY, "1");
      return { ...DEFAULT_LOCAL_PROFILE };
    }
    const parsed = JSON.parse(raw) as Partial<LocalProfile>;
    // Upgrade earlier installs that inherited localAutoSave: false by default once
    let resolvedAutoSave =
      typeof parsed.localAutoSave === "boolean" ? parsed.localAutoSave : true;
    const migrated = window.localStorage.getItem(AUTOSAVE_MIGRATED_KEY) === "1";
    if (!migrated) {
      resolvedAutoSave = true;
      window.localStorage.setItem(AUTOSAVE_MIGRATED_KEY, "1");
    }

    const result: LocalProfile = {
      displayName:
        typeof parsed.displayName === "string"
          ? parsed.displayName.slice(0, 48)
          : "",
      accentHex:
        typeof parsed.accentHex === "string" &&
        isValidHexColor(parsed.accentHex)
          ? parsed.accentHex
          : DEFAULT_LOCAL_PROFILE.accentHex,
      surfaceTint: SURFACE_TINTS.some((t) => t.id === parsed.surfaceTint)
        ? (parsed.surfaceTint as SurfaceTintKey)
        : DEFAULT_LOCAL_PROFILE.surfaceTint,
      theme: parsed.theme === "light" ? "light" : "dark",
      defaultNoteColor:
        typeof parsed.defaultNoteColor === "string"
          ? (parsed.defaultNoteColor as BuiltInColorKey)
          : DEFAULT_LOCAL_PROFILE.defaultNoteColor,
      defaultViewMode:
        typeof parsed.defaultViewMode === "string" &&
        VALID_VIEW_MODES.includes(parsed.defaultViewMode as ViewMode)
          ? (parsed.defaultViewMode as ViewMode)
          : DEFAULT_LOCAL_PROFILE.defaultViewMode,
      dailyWordGoal:
        typeof parsed.dailyWordGoal === "number" &&
        Number.isFinite(parsed.dailyWordGoal) &&
        parsed.dailyWordGoal >= 50 &&
        parsed.dailyWordGoal <= 10000
          ? Math.round(parsed.dailyWordGoal)
          : DEFAULT_LOCAL_PROFILE.dailyWordGoal,
      localAutoSave: resolvedAutoSave,
      startupSoundEnabled:
        typeof parsed.startupSoundEnabled === "boolean"
          ? parsed.startupSoundEnabled
          : DEFAULT_LOCAL_PROFILE.startupSoundEnabled,
      notificationsEnabled:
        typeof parsed.notificationsEnabled === "boolean"
          ? parsed.notificationsEnabled
          : DEFAULT_LOCAL_PROFILE.notificationsEnabled,
      notificationTone:
        typeof parsed.notificationTone === "string" &&
        VALID_TONES.includes(parsed.notificationTone as NotificationToneId)
          ? (parsed.notificationTone as NotificationToneId)
          : DEFAULT_LOCAL_PROFILE.notificationTone,
      defaultReminderLeadMinutes:
        typeof parsed.defaultReminderLeadMinutes === "number" &&
        Number.isFinite(parsed.defaultReminderLeadMinutes) &&
        parsed.defaultReminderLeadMinutes >= 0 &&
        parsed.defaultReminderLeadMinutes <= 1440
          ? Math.round(parsed.defaultReminderLeadMinutes)
          : DEFAULT_LOCAL_PROFILE.defaultReminderLeadMinutes,
      pinHash: typeof parsed.pinHash === "string" ? parsed.pinHash : undefined,
      pinSalt: typeof parsed.pinSalt === "string" ? parsed.pinSalt : undefined,
      autoLockMinutes:
        typeof parsed.autoLockMinutes === "number" &&
        Number.isFinite(parsed.autoLockMinutes) &&
        parsed.autoLockMinutes >= 0
          ? parsed.autoLockMinutes
          : 0,
      githubRepo:
        typeof parsed.githubRepo === "string"
          ? parsed.githubRepo.slice(0, 120)
          : "",
      onboarded: Boolean(parsed.onboarded),
    };
    if (!migrated) {
      saveLocalProfile(result);
    }
    return result;
  } catch {
    return { ...DEFAULT_LOCAL_PROFILE };
  }
}

export function saveLocalProfile(profile: LocalProfile): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export function applyProfileThemeVars(profile: LocalProfile): void {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  const accent = isValidHexColor(profile.accentHex)
    ? profile.accentHex
    : DEFAULT_LOCAL_PROFILE.accentHex;
  const tint =
    SURFACE_TINTS.find((t) => t.id === profile.surfaceTint) ?? SURFACE_TINTS[0];

  root.style.setProperty("--echo-accent", accent);
  root.style.setProperty("--echo-accent-fg", getContrastText(accent));
  root.style.setProperty("--echo-bg-dark", tint.darkBg);
  root.style.setProperty("--echo-sidebar-dark", tint.darkSidebar);
  root.style.setProperty("--echo-bg-light", tint.lightBg);
  root.style.setProperty("--echo-sidebar-light", tint.lightSidebar);
}
