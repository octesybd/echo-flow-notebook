import {
  DEFAULT_KANBAN_COLUMNS,
  type BuiltInColorKey,
  type CustomMixPreset,
  type KanbanColumnConfig,
  type NoteFontKey,
  type NotificationToneId,
  type PaperTextureKey,
  type SmartView,
  type StartupSoundId,
  type ViewMode,
} from '../types';
import { NOTE_FONTS } from './palettes';
import {
  VALID_BACKGROUND_IDS,
  VALID_BACKGROUND_INTENSITIES,
  type AnimatedBackgroundId,
  type BackgroundIntensity,
} from './backgrounds';
import type { KeystrokeSoundMode } from './tactileAudio';

export type SurfaceTintKey =
  | 'default'
  | 'warm'
  | 'cool'
  | 'forest'
  | 'tokyo-ink'
  | 'nordic-paper'
  | 'warm-sepia'
  | 'forest-moss'
  | 'oled-pitch';

export type EditorWidthPreset = 'narrow' | 'standard' | 'wide';

export interface LocalProfile {
  displayName: string;
  accentHex: string;
  surfaceTint: SurfaceTintKey;
  theme: 'dark' | 'light';
  backgroundId?: AnimatedBackgroundId;
  backgroundIntensity?: BackgroundIntensity;
  autoSyncBackgroundWithSun?: boolean;
  nightBackgroundId?: 'starlight-mirage' | 'study-ember';
  keystrokeSound?: KeystrokeSoundMode;
  defaultNoteColor: BuiltInColorKey;
  defaultViewMode?: ViewMode;
  dailyWordGoal?: number;
  defaultEditorFont?: NoteFontKey;
  defaultEditorFontSize?: number;
  defaultPaperTexture?: PaperTextureKey;
  editorMaxWidth?: EditorWidthPreset;
  editorSpellCheck?: boolean;
  reduceMotion?: boolean;
  customCss?: string;
  pomodoroWorkMinutes?: number;
  pomodoroBreakMinutes?: number;
  quietHoursEnabled?: boolean;
  quietHoursStart?: string;
  quietHoursEnd?: string;
  localAutoSave?: boolean;
  startupSoundEnabled?: boolean;
  startupSoundId?: StartupSoundId;
  notificationsEnabled?: boolean;
  notificationTone?: NotificationToneId;
  defaultReminderLeadMinutes?: number;
  pinHash?: string;
  pinSalt?: string;
  decoyPinHash?: string;
  decoyPinSalt?: string;
  autoLockMinutes?: number;
  githubRepo?: string;
  autoCheckUpdates?: boolean;
  autoDownloadUpdates?: boolean;
  launchAtStartup?: boolean;
  mirrorFolderPath?: string;
  customAlertToneUrl?: string;
  customAlertToneName?: string;
  kanbanColumns?: KanbanColumnConfig[];
  smartViews?: SmartView[];
  customMixPresets?: CustomMixPreset[];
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
  tagline?: string;
  suggestedAccent?: string;
  darkBg: string;
  darkSidebar: string;
  lightBg: string;
  lightSidebar: string;
}

export const ACCENT_PRESETS: AccentPreset[] = [
  { id: 'amber', label: 'Amber Gold', hex: '#E5A235' },
  { id: 'cobalt', label: 'Cobalt Blue', hex: '#4F86E8' },
  { id: 'sage', label: 'Sage Green', hex: '#5EA37A' },
  { id: 'rose', label: 'Rose Coral', hex: '#E06D7A' },
  { id: 'violet', label: 'Violet Dusk', hex: '#9B7BF7' },
  { id: 'teal', label: 'Teal Mist', hex: '#3CA6A6' },
];

export const SURFACE_TINTS: SurfaceTintPreset[] = [
  {
    id: 'default',
    label: 'Obsidian',
    tagline: 'Balanced dark slate',
    suggestedAccent: '#E5A235',
    darkBg: '#0F131A',
    darkSidebar: '#141923',
    lightBg: '#F6F5F1',
    lightSidebar: '#EFECE5',
  },
  {
    id: 'warm',
    label: 'Espresso',
    tagline: 'Warm roast study',
    suggestedAccent: '#E5A235',
    darkBg: '#120F0D',
    darkSidebar: '#1A1512',
    lightBg: '#FAF5EE',
    lightSidebar: '#F2E9DC',
  },
  {
    id: 'cool',
    label: 'Midnight',
    tagline: 'Deep indigo calm',
    suggestedAccent: '#4F86E8',
    darkBg: '#0A0E16',
    darkSidebar: '#101622',
    lightBg: '#F2F5FA',
    lightSidebar: '#E6ECF5',
  },
  {
    id: 'forest',
    label: 'Pine',
    tagline: 'Botanical focus',
    suggestedAccent: '#5EA37A',
    darkBg: '#0B120E',
    darkSidebar: '#111B15',
    lightBg: '#F1F6F2',
    lightSidebar: '#E4EDE6',
  },
  {
    id: 'tokyo-ink',
    label: 'Tokyo Ink',
    tagline: 'Night indigo & plum',
    suggestedAccent: '#7AA2F7',
    darkBg: '#16161E',
    darkSidebar: '#1A1B26',
    lightBg: '#EAECEF',
    lightSidebar: '#DFDFE8',
  },
  {
    id: 'nordic-paper',
    label: 'Nordic Paper',
    tagline: 'Crisp matte frost',
    suggestedAccent: '#5E81AC',
    darkBg: '#1B2028',
    darkSidebar: '#222832',
    lightBg: '#F4F6F9',
    lightSidebar: '#E8EDF3',
  },
  {
    id: 'warm-sepia',
    label: 'Warm Sepia',
    tagline: 'Archival book cloth',
    suggestedAccent: '#C07A3D',
    darkBg: '#181410',
    darkSidebar: '#221C16',
    lightBg: '#F5EFE2',
    lightSidebar: '#EBE2D0',
  },
  {
    id: 'forest-moss',
    label: 'Forest Moss',
    tagline: 'Deep moss & lichen',
    suggestedAccent: '#73B37E',
    darkBg: '#101511',
    darkSidebar: '#161E17',
    lightBg: '#EEF3EC',
    lightSidebar: '#E2EADF',
  },
  {
    id: 'oled-pitch',
    label: 'OLED Pitch',
    tagline: 'True zero-glow black',
    suggestedAccent: '#E5A235',
    darkBg: '#000000',
    darkSidebar: '#08090B',
    lightBg: '#FFFFFF',
    lightSidebar: '#F5F5F5',
  },
];

const STORAGE_KEY = 'echoflow_profile_v1';
const AUTOSAVE_MIGRATED_KEY = 'echoflow_autosave_default_v2';
const VALID_VIEW_MODES: ViewMode[] = [
  'stacked',
  'grid',
  'list',
  'board',
  'calendar',
  'graph',
  'canvas',
  'blocks',
];
const VALID_TONES: NotificationToneId[] = [
  'chime',
  'crystal',
  'marimba',
  'zen',
  'pulse',
  'aurora',
  'celestial-harp',
  'kalimba',
  'wind-chime',
  'fajr-breeze',
  'ocean-bell',
  'music-box',
  'morning-dew',
  'sanctuary',
  'custom',
  'silent',
];
const VALID_STARTUP_SOUNDS: StartupSoundId[] = [
  'aurora-bloom',
  'crystal-harp',
  'velvet-bowl',
  'minimal-pulse',
  'midnight-chime',
  'off',
];

export const DEFAULT_LOCAL_PROFILE: LocalProfile = {
  displayName: '',
  accentHex: '#E5A235',
  surfaceTint: 'default',
  theme: 'dark',
  backgroundId: 'aurora-dawn',
  backgroundIntensity: 'balanced',
  autoSyncBackgroundWithSun: false,
  nightBackgroundId: 'starlight-mirage',
  keystrokeSound: 'off',
  defaultNoteColor: 'amber',
  defaultViewMode: 'stacked',
  dailyWordGoal: 500,
  defaultEditorFont: 'sans',
  defaultEditorFontSize: 16,
  defaultPaperTexture: 'minimal',
  editorMaxWidth: 'standard',
  editorSpellCheck: true,
  reduceMotion: false,
  customCss: '',
  pomodoroWorkMinutes: 25,
  pomodoroBreakMinutes: 5,
  quietHoursEnabled: false,
  quietHoursStart: '22:00',
  quietHoursEnd: '07:00',
  localAutoSave: true,
  startupSoundEnabled: true,
  startupSoundId: 'aurora-bloom',
  notificationsEnabled: true,
  notificationTone: 'chime',
  defaultReminderLeadMinutes: 10,
  autoLockMinutes: 0,
  githubRepo: 'octesybd/echo-flow-notebook',
  autoCheckUpdates: true,
  autoDownloadUpdates: true,
  launchAtStartup: false,
  mirrorFolderPath: '',
  customAlertToneUrl: '',
  customAlertToneName: '',
  kanbanColumns: DEFAULT_KANBAN_COLUMNS,
  smartViews: [],
  customMixPresets: [],
  onboarded: false,
};

export function isValidHexColor(hex: string): boolean {
  return /^#[0-9a-fA-F]{6}$/.test(hex);
}

export function getContrastText(hex: string): string {
  if (!isValidHexColor(hex)) return '#171208';
  const r = parseInt(hex.slice(1, 3), 16) / 255;
  const g = parseInt(hex.slice(3, 5), 16) / 255;
  const b = parseInt(hex.slice(5, 7), 16) / 255;
  const lum = 0.299 * r + 0.587 * g + 0.114 * b;
  return lum > 0.57 ? '#171208' : '#FFFFFF';
}

export function getInitials(name: string): string {
  const cleaned = name.trim();
  if (!cleaned) return 'EF';
  return cleaned
    .split(/\s+/)
    .map((word) => word[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

export function getGreeting(now = new Date()): string {
  const hour = now.getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export function generatePinSalt(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

export async function hashVaultPin(pin: string, salt: string): Promise<string> {
  const data = new TextEncoder().encode(`${salt}::${pin}`);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest), (b) =>
    b.toString(16).padStart(2, '0')
  ).join('');
}

export async function verifyVaultPin(
  pin: string,
  salt: string | undefined,
  expectedHash: string | undefined
): Promise<boolean> {
  if (!salt || !expectedHash) return true;
  const candidate = await hashVaultPin(pin, salt);
  return candidate === expectedHash;
}

export function loadLocalProfile(): LocalProfile {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      window.localStorage.setItem(AUTOSAVE_MIGRATED_KEY, '1');
      return { ...DEFAULT_LOCAL_PROFILE };
    }
    const parsed = JSON.parse(raw) as Partial<LocalProfile>;
    let resolvedAutoSave =
      typeof parsed.localAutoSave === 'boolean' ? parsed.localAutoSave : true;
    const migrated = window.localStorage.getItem(AUTOSAVE_MIGRATED_KEY) === '1';
    if (!migrated) {
      resolvedAutoSave = true;
      window.localStorage.setItem(AUTOSAVE_MIGRATED_KEY, '1');
    }

    const result: LocalProfile = {
      displayName:
        typeof parsed.displayName === 'string' ? parsed.displayName.slice(0, 48) : '',
      accentHex:
        typeof parsed.accentHex === 'string' && isValidHexColor(parsed.accentHex)
          ? parsed.accentHex
          : DEFAULT_LOCAL_PROFILE.accentHex,
      surfaceTint: SURFACE_TINTS.some((t) => t.id === parsed.surfaceTint)
        ? (parsed.surfaceTint as SurfaceTintKey)
        : DEFAULT_LOCAL_PROFILE.surfaceTint,
      theme: parsed.theme === 'light' ? 'light' : 'dark',
      backgroundId:
        typeof parsed.backgroundId === 'string' &&
        VALID_BACKGROUND_IDS.includes(parsed.backgroundId as AnimatedBackgroundId)
          ? (parsed.backgroundId as AnimatedBackgroundId)
          : DEFAULT_LOCAL_PROFILE.backgroundId,
      backgroundIntensity:
        typeof parsed.backgroundIntensity === 'string' &&
        VALID_BACKGROUND_INTENSITIES.includes(
          parsed.backgroundIntensity as BackgroundIntensity
        )
          ? (parsed.backgroundIntensity as BackgroundIntensity)
          : DEFAULT_LOCAL_PROFILE.backgroundIntensity,
      autoSyncBackgroundWithSun: Boolean(parsed.autoSyncBackgroundWithSun),
      nightBackgroundId:
        parsed.nightBackgroundId === 'study-ember' ? 'study-ember' : 'starlight-mirage',
      keystrokeSound:
        parsed.keystrokeSound === 'typewriter' ||
        parsed.keystrokeSound === 'fountain-pen' ||
        parsed.keystrokeSound === 'soft-thock'
          ? parsed.keystrokeSound
          : 'off',
      defaultNoteColor:
        typeof parsed.defaultNoteColor === 'string'
          ? (parsed.defaultNoteColor as BuiltInColorKey)
          : DEFAULT_LOCAL_PROFILE.defaultNoteColor,
      defaultViewMode:
        typeof parsed.defaultViewMode === 'string' &&
        VALID_VIEW_MODES.includes(parsed.defaultViewMode as ViewMode)
          ? (parsed.defaultViewMode as ViewMode)
          : DEFAULT_LOCAL_PROFILE.defaultViewMode,
      dailyWordGoal:
        typeof parsed.dailyWordGoal === 'number' &&
        Number.isFinite(parsed.dailyWordGoal) &&
        parsed.dailyWordGoal >= 50 &&
        parsed.dailyWordGoal <= 10000
          ? Math.round(parsed.dailyWordGoal)
          : DEFAULT_LOCAL_PROFILE.dailyWordGoal,
      defaultEditorFont:
        typeof parsed.defaultEditorFont === 'string' &&
        NOTE_FONTS.some((f) => f.key === parsed.defaultEditorFont)
          ? (parsed.defaultEditorFont as NoteFontKey)
          : DEFAULT_LOCAL_PROFILE.defaultEditorFont,
      defaultPaperTexture:
        parsed.defaultPaperTexture === 'dot-grid' ||
        parsed.defaultPaperTexture === 'ruled' ||
        parsed.defaultPaperTexture === 'linen' ||
        parsed.defaultPaperTexture === 'minimal'
          ? parsed.defaultPaperTexture
          : 'minimal',
      defaultEditorFontSize:
        typeof parsed.defaultEditorFontSize === 'number' &&
        Number.isFinite(parsed.defaultEditorFontSize) &&
        parsed.defaultEditorFontSize >= 13 &&
        parsed.defaultEditorFontSize <= 24
          ? Math.round(parsed.defaultEditorFontSize)
          : DEFAULT_LOCAL_PROFILE.defaultEditorFontSize,
      editorMaxWidth:
        parsed.editorMaxWidth === 'narrow' ||
        parsed.editorMaxWidth === 'standard' ||
        parsed.editorMaxWidth === 'wide'
          ? parsed.editorMaxWidth
          : DEFAULT_LOCAL_PROFILE.editorMaxWidth,
      editorSpellCheck:
        typeof parsed.editorSpellCheck === 'boolean' ? parsed.editorSpellCheck : true,
      reduceMotion: typeof parsed.reduceMotion === 'boolean' ? parsed.reduceMotion : false,
      customCss: typeof parsed.customCss === 'string' ? parsed.customCss.slice(0, 8000) : '',
      pomodoroWorkMinutes:
        typeof parsed.pomodoroWorkMinutes === 'number' &&
        Number.isFinite(parsed.pomodoroWorkMinutes) &&
        parsed.pomodoroWorkMinutes >= 5 &&
        parsed.pomodoroWorkMinutes <= 90
          ? Math.round(parsed.pomodoroWorkMinutes)
          : DEFAULT_LOCAL_PROFILE.pomodoroWorkMinutes,
      pomodoroBreakMinutes:
        typeof parsed.pomodoroBreakMinutes === 'number' &&
        Number.isFinite(parsed.pomodoroBreakMinutes) &&
        parsed.pomodoroBreakMinutes >= 1 &&
        parsed.pomodoroBreakMinutes <= 45
          ? Math.round(parsed.pomodoroBreakMinutes)
          : DEFAULT_LOCAL_PROFILE.pomodoroBreakMinutes,
      quietHoursEnabled:
        typeof parsed.quietHoursEnabled === 'boolean' ? parsed.quietHoursEnabled : false,
      quietHoursStart:
        typeof parsed.quietHoursStart === 'string' &&
        /^\d{2}:\d{2}$/.test(parsed.quietHoursStart)
          ? parsed.quietHoursStart
          : '22:00',
      quietHoursEnd:
        typeof parsed.quietHoursEnd === 'string' && /^\d{2}:\d{2}$/.test(parsed.quietHoursEnd)
          ? parsed.quietHoursEnd
          : '07:00',
      localAutoSave: resolvedAutoSave,
      startupSoundEnabled:
        typeof parsed.startupSoundEnabled === 'boolean'
          ? parsed.startupSoundEnabled
          : DEFAULT_LOCAL_PROFILE.startupSoundEnabled,
      startupSoundId:
        typeof parsed.startupSoundId === 'string' &&
        VALID_STARTUP_SOUNDS.includes(parsed.startupSoundId as StartupSoundId)
          ? (parsed.startupSoundId as StartupSoundId)
          : 'aurora-bloom',
      notificationsEnabled:
        typeof parsed.notificationsEnabled === 'boolean'
          ? parsed.notificationsEnabled
          : DEFAULT_LOCAL_PROFILE.notificationsEnabled,
      notificationTone:
        typeof parsed.notificationTone === 'string' &&
        VALID_TONES.includes(parsed.notificationTone as NotificationToneId)
          ? (parsed.notificationTone as NotificationToneId)
          : DEFAULT_LOCAL_PROFILE.notificationTone,
      defaultReminderLeadMinutes:
        typeof parsed.defaultReminderLeadMinutes === 'number' &&
        Number.isFinite(parsed.defaultReminderLeadMinutes) &&
        parsed.defaultReminderLeadMinutes >= 0 &&
        parsed.defaultReminderLeadMinutes <= 1440
          ? Math.round(parsed.defaultReminderLeadMinutes)
          : DEFAULT_LOCAL_PROFILE.defaultReminderLeadMinutes,
      pinHash: typeof parsed.pinHash === 'string' ? parsed.pinHash : undefined,
      pinSalt: typeof parsed.pinSalt === 'string' ? parsed.pinSalt : undefined,
      decoyPinHash:
        typeof parsed.decoyPinHash === 'string' ? parsed.decoyPinHash : undefined,
      decoyPinSalt:
        typeof parsed.decoyPinSalt === 'string' ? parsed.decoyPinSalt : undefined,
      autoLockMinutes:
        typeof parsed.autoLockMinutes === 'number' &&
        Number.isFinite(parsed.autoLockMinutes) &&
        parsed.autoLockMinutes >= 0
          ? parsed.autoLockMinutes
          : 0,
      githubRepo:
        typeof parsed.githubRepo === 'string' && parsed.githubRepo.trim()
          ? parsed.githubRepo.trim().slice(0, 120)
          : DEFAULT_LOCAL_PROFILE.githubRepo,
      autoCheckUpdates:
        typeof parsed.autoCheckUpdates === 'boolean' ? parsed.autoCheckUpdates : true,
      autoDownloadUpdates:
        typeof parsed.autoDownloadUpdates === 'boolean' ? parsed.autoDownloadUpdates : true,
      launchAtStartup:
        typeof parsed.launchAtStartup === 'boolean' ? parsed.launchAtStartup : false,
      mirrorFolderPath:
        typeof parsed.mirrorFolderPath === 'string' ? parsed.mirrorFolderPath.slice(0, 320) : '',
      customAlertToneUrl:
        typeof parsed.customAlertToneUrl === 'string' &&
        parsed.customAlertToneUrl.startsWith('data:audio/')
          ? parsed.customAlertToneUrl
          : '',
      customAlertToneName:
        typeof parsed.customAlertToneName === 'string'
          ? parsed.customAlertToneName.slice(0, 120)
          : '',
      kanbanColumns:
        Array.isArray(parsed.kanbanColumns) && parsed.kanbanColumns.length > 0
          ? parsed.kanbanColumns
          : DEFAULT_KANBAN_COLUMNS,
      smartViews: Array.isArray(parsed.smartViews) ? parsed.smartViews : [],
      customMixPresets: Array.isArray(parsed.customMixPresets)
        ? parsed.customMixPresets
        : [],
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
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  const accent = isValidHexColor(profile.accentHex)
    ? profile.accentHex
    : DEFAULT_LOCAL_PROFILE.accentHex;
  const tint =
    SURFACE_TINTS.find((t) => t.id === profile.surfaceTint) ?? SURFACE_TINTS[0];

  root.style.setProperty('--echo-accent', accent);
  root.style.setProperty('--echo-accent-fg', getContrastText(accent));
  root.style.setProperty('--echo-bg-dark', tint.darkBg);
  root.style.setProperty('--echo-sidebar-dark', tint.darkSidebar);
  root.style.setProperty('--echo-bg-light', tint.lightBg);
  root.style.setProperty('--echo-sidebar-light', tint.lightSidebar);

  // Safely apply user Custom CSS block (never script tags)
  const styleId = 'echo-user-custom-css';
  let styleEl = document.getElementById(styleId) as HTMLStyleElement | null;
  const safeCss = (profile.customCss ?? '').replace(/<\/?style/gi, '');
  if (safeCss.trim()) {
    if (!styleEl) {
      styleEl = document.createElement('style');
      styleEl.id = styleId;
      document.head.appendChild(styleEl);
    }
    styleEl.textContent = safeCss;
  } else if (styleEl) {
    styleEl.remove();
  }
}

export function isInQuietHours(profile: LocalProfile, now = new Date()): boolean {
  if (!profile.quietHoursEnabled) return false;
  const startStr = profile.quietHoursStart ?? '22:00';
  const endStr = profile.quietHoursEnd ?? '07:00';
  const [sh, sm] = startStr.split(':').map(Number);
  const [eh, em] = endStr.split(':').map(Number);
  if (!Number.isFinite(sh) || !Number.isFinite(sm) || !Number.isFinite(eh) || !Number.isFinite(em)) {
    return false;
  }
  const curMins = now.getHours() * 60 + now.getMinutes();
  const startMins = sh * 60 + sm;
  const endMins = eh * 60 + em;
  if (startMins === endMins) return false;
  if (startMins < endMins) {
    return curMins >= startMins && curMins < endMins;
  }
  return curMins >= startMins || curMins < endMins;
}
