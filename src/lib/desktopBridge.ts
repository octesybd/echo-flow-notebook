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

export interface EchoDesktopBridge {
  isElectron?: boolean;
  showReminderPopup?: (payload: DesktopReminderPayload) => void;
  dismissReminderPopup?: (key: string) => void;
  onReminderAction?: (
    cb: (action: DesktopReminderAction) => void,
  ) => () => void;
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
