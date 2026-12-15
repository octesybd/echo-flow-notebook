export interface DesktopReminderPayload {
  key: string;
  noteId: string;
  title: string;
  preview: string;
  category: string;
  phase: "early" | "due";
  leadMinutes: number;
  dueAt: number;
  swatch: string;
  isDark: boolean;
  isEncrypted?: boolean;
}

export interface DesktopReminderAction {
  key: string;
  noteId: string;
  action: "open" | "done" | "snooze" | "dismiss";
  snoozeMinutes?: number;
}

export interface DesktopMirrorFile {
  filename: string;
  content: string;
}

export interface DesktopUpdateResult {
  supported: boolean;
  updateAvailable?: boolean;
  downloaded?: boolean;
  version?: string;
  url?: string;
  error?: string;
}

export interface EchoDesktopBridge {
  isElectron?: boolean;
  showReminderPopup?: (payload: DesktopReminderPayload) => void;
  dismissReminderPopup?: (key: string) => void;
  onReminderAction?: (
    cb: (action: DesktopReminderAction) => void,
  ) => () => void;
  getAutoLaunch?: () => Promise<boolean>;
  setAutoLaunch?: (enabled: boolean) => Promise<boolean>;
  pickMirrorFolder?: () => Promise<string | null>;
  syncMirrorVault?: (
    folderPath: string,
    files: DesktopMirrorFile[],
  ) => Promise<{ ok: boolean; count?: number; error?: string }>;
  onQuickCapture?: (cb: () => void) => () => void;
  checkForUpdates?: () => Promise<DesktopUpdateResult>;
  installUpdate?: () => Promise<void>;
}

declare global {
  interface Window {
    echoDesktop?: EchoDesktopBridge;
  }
}

export function isDesktopApp(): boolean {
  return (
    typeof window !== "undefined" && Boolean(window.echoDesktop?.isElectron)
  );
}

export function sendDesktopReminderPopup(
  payload: DesktopReminderPayload,
): void {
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
  cb: (action: DesktopReminderAction) => void,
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
  files: DesktopMirrorFile[],
): Promise<{ ok: boolean; count?: number; error?: string }> {
  try {
    if (window.echoDesktop?.syncMirrorVault && folderPath.trim()) {
      return await window.echoDesktop.syncMirrorVault(folderPath, files);
    }
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Sync failed",
    };
  }
  return { ok: false, error: "Desktop mirror unavailable" };
}

export async function checkDesktopUpdates(): Promise<DesktopUpdateResult> {
  try {
    if (window.echoDesktop?.checkForUpdates) {
      return await window.echoDesktop.checkForUpdates();
    }
  } catch (err) {
    return {
      supported: false,
      error: err instanceof Error ? err.message : "Update check failed",
    };
  }
  return { supported: false };
}

export async function installDesktopUpdate(): Promise<void> {
  try {
    await window.echoDesktop?.installUpdate?.();
  } catch {
    // Ignore outside Electron
  }
}
