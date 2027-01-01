export interface DesktopReminderPayload {
  key: string;
  noteId: string;
  title: string;
  preview: string;
  category: string;
  phase: 'early' | 'due';
  leadMinutes: number;
  dueAt: number;
  swatch: string;
  isDark: boolean;
  isEncrypted?: boolean;
}

export interface DesktopReminderAction {
  key: string;
  noteId: string;
  action: 'open' | 'done' | 'snooze' | 'dismiss';
  snoozeMinutes?: number;
}

export interface DesktopMirrorFile {
  filename: string;
  content: string;
}

export const DEFAULT_GITHUB_REPO = 'octesybd/echo-flow-notebook';

export interface DesktopUpdateResult {
  supported: boolean;
  updateAvailable?: boolean;
  downloading?: boolean;
  downloaded?: boolean;
  percent?: number;
  version?: string;
  url?: string;
  error?: string;
  isPortable?: boolean;
}

export interface DesktopUpdateEvent {
  status: 'checking' | 'available' | 'downloading' | 'downloaded' | 'latest' | 'error';
  version?: string;
  percent?: number;
  url?: string;
  error?: string;
}

export interface DesktopUpdaterPrefs {
  autoCheckUpdates: boolean;
  autoDownloadUpdates: boolean;
}

export interface EchoDesktopBridge {
  isElectron?: boolean;
  showReminderPopup?: (payload: DesktopReminderPayload) => void;
  dismissReminderPopup?: (key: string) => void;
  onReminderAction?: (cb: (action: DesktopReminderAction) => void) => () => void;
  getAutoLaunch?: () => Promise<boolean>;
  setAutoLaunch?: (enabled: boolean) => Promise<boolean>;
  pickMirrorFolder?: () => Promise<string | null>;
  syncMirrorVault?: (
    folderPath: string,
    files: DesktopMirrorFile[]
  ) => Promise<{ ok: boolean; count?: number; error?: string }>;
  onQuickCapture?: (cb: () => void) => () => void;
  checkForUpdates?: () => Promise<DesktopUpdateResult>;
  downloadUpdate?: () => Promise<DesktopUpdateResult>;
  installUpdate?: () => Promise<void>;
  setUpdaterPrefs?: (prefs: DesktopUpdaterPrefs) => Promise<void>;
  onUpdateEvent?: (cb: (event: DesktopUpdateEvent) => void) => () => void;
}

declare global {
  interface Window {
    echoDesktop?: EchoDesktopBridge;
  }
}

export function isDesktopApp(): boolean {
  return typeof window !== 'undefined' && Boolean(window.echoDesktop?.isElectron);
}

export function sendDesktopReminderPopup(payload: DesktopReminderPayload): void {
  try {
    window.echoDesktop?.showReminderPopup?.(payload);
  } catch {
    // Ignore when running outside Electron desktop wrapper
  }
}

export function dismissDesktopReminderPopup(key: string): void {
  try {
    window.echoDesktop?.dismissReminderPopup?.(key);
  } catch {
    // Ignore when running outside Electron desktop wrapper
  }
}

export function subscribeDesktopReminderActions(
  cb: (action: DesktopReminderAction) => void
): () => void {
  try {
    if (window.echoDesktop?.onReminderAction) {
      return window.echoDesktop.onReminderAction(cb);
    }
  } catch {
    // Ignore when running outside Electron desktop wrapper
  }
  return () => {};
}

export function subscribeDesktopQuickCapture(cb: () => void): () => void {
  try {
    if (window.echoDesktop?.onQuickCapture) {
      return window.echoDesktop.onQuickCapture(cb);
    }
  } catch {
    // Ignore when running outside Electron desktop wrapper
  }
  return () => {};
}

export async function getDesktopAutoLaunch(): Promise<boolean> {
  try {
    if (window.echoDesktop?.getAutoLaunch) {
      return await window.echoDesktop.getAutoLaunch();
    }
  } catch {
    // Ignore outside Electron
  }
  return false;
}

export async function setDesktopAutoLaunch(enabled: boolean): Promise<boolean> {
  try {
    if (window.echoDesktop?.setAutoLaunch) {
      return await window.echoDesktop.setAutoLaunch(enabled);
    }
  } catch {
    // Ignore outside Electron
  }
  return false;
}

export async function pickDesktopMirrorFolder(): Promise<string | null> {
  try {
    if (window.echoDesktop?.pickMirrorFolder) {
      return await window.echoDesktop.pickMirrorFolder();
    }
  } catch {
    // Ignore outside Electron
  }
  return null;
}

export async function syncDesktopMirrorVault(
  folderPath: string,
  files: DesktopMirrorFile[]
): Promise<{ ok: boolean; count?: number; error?: string }> {
  try {
    if (window.echoDesktop?.syncMirrorVault && folderPath.trim()) {
      return await window.echoDesktop.syncMirrorVault(folderPath, files);
    }
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Sync failed' };
  }
  return { ok: false, error: 'Desktop mirror unavailable' };
}

export async function checkDesktopUpdates(): Promise<DesktopUpdateResult> {
  try {
    if (window.echoDesktop?.checkForUpdates) {
      return await window.echoDesktop.checkForUpdates();
    }
  } catch (err) {
    return {
      supported: false,
      error: err instanceof Error ? err.message : 'Update check failed',
    };
  }
  return { supported: false };
}

export function parseSemverParts(version: string): [number, number, number] {
  const cleaned = String(version || '')
    .trim()
    .replace(/^v/i, '')
    .split('-')[0];
  const parts = cleaned.split('.').map((n) => parseInt(n, 10));
  if (parts.length === 0 || parts.some((n) => !Number.isFinite(n))) {
    return [0, 0, 0];
  }
  while (parts.length < 3) parts.push(0);
  return [parts[0], parts[1], parts[2]];
}

export function isNewerVersion(remoteVersion: string, currentVersion: string): boolean {
  const r = parseSemverParts(remoteVersion);
  const c = parseSemverParts(currentVersion);
  for (let i = 0; i < 3; i += 1) {
    if (r[i] > c[i]) return true;
    if (r[i] < c[i]) return false;
  }
  return false;
}

export function subscribeDesktopUpdateEvents(
  cb: (event: DesktopUpdateEvent) => void
): () => void {
  try {
    if (window.echoDesktop?.onUpdateEvent) {
      return window.echoDesktop.onUpdateEvent(cb);
    }
  } catch {
    // Ignore outside Electron
  }
  return () => {};
}

export async function syncDesktopUpdaterPrefs(
  prefs: DesktopUpdaterPrefs
): Promise<void> {
  try {
    await window.echoDesktop?.setUpdaterPrefs?.(prefs);
  } catch {
    // Ignore outside Electron
  }
}

export async function downloadDesktopUpdate(): Promise<DesktopUpdateResult> {
  try {
    if (window.echoDesktop?.downloadUpdate) {
      return await window.echoDesktop.downloadUpdate();
    }
  } catch (err) {
    return {
      supported: false,
      error: err instanceof Error ? err.message : 'Update download failed',
    };
  }
  return { supported: false };
}

export async function installDesktopUpdate(): Promise<boolean> {
  try {
    if (!window.echoDesktop?.installUpdate) return false;
    await Promise.race([
      Promise.resolve(window.echoDesktop.installUpdate()),
      new Promise<void>((resolve) => window.setTimeout(resolve, 6000)),
    ]);
    return true;
  } catch {
    return false;
  }
}

