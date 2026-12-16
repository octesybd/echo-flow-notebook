// Lightweight, zero-dependency bridge for Capacitor Android runtime (safe on Web & Electron)

interface CapacitorStatusBarPlugin {
  setStyle?: (opts: { style: "DARK" | "LIGHT" | "DEFAULT" }) => Promise<void>;
  setBackgroundColor?: (opts: { color: string }) => Promise<void>;
  setOverlaysWebView?: (opts: { overlay: boolean }) => Promise<void>;
}

interface CapacitorSplashScreenPlugin {
  hide?: (opts?: { fadeOutDuration?: number }) => Promise<void>;
}

interface CapacitorAppPlugin {
  addListener?: (
    eventName: "backButton",
    cb: (event: { canGoBack: boolean }) => void,
  ) => Promise<{ remove: () => Promise<void> }>;
  exitApp?: () => Promise<void>;
}

interface CapacitorWindow extends Window {
  Capacitor?: {
    isNativePlatform?: () => boolean;
    getPlatform?: () => string;
    Plugins?: {
      StatusBar?: CapacitorStatusBarPlugin;
      SplashScreen?: CapacitorSplashScreenPlugin;
      App?: CapacitorAppPlugin;
    };
  };
}

export function isAndroidNativeApp(): boolean {
  if (typeof window === "undefined") return false;
  const cap = (window as CapacitorWindow).Capacitor;
  if (!cap?.isNativePlatform?.()) return false;
  return cap.getPlatform?.() === "android";
}

export async function syncAndroidSystemBars(isDark: boolean): Promise<void> {
  if (typeof window === "undefined") return;
  const cap = (window as CapacitorWindow).Capacitor;
  if (!cap?.isNativePlatform?.()) return;

  const statusBar = cap.Plugins?.StatusBar;
  if (!statusBar) return;

  try {
    // Use solid bar color matching the active EchoFlow canvas so the system bar never flashes white
    await statusBar.setOverlaysWebView?.({ overlay: false });
    await statusBar.setBackgroundColor?.({
      color: isDark ? "#0B0D10" : "#F6F5F1",
    });
    await statusBar.setStyle?.({ style: isDark ? "DARK" : "LIGHT" });
  } catch {
    // Ignore on platforms where StatusBar methods are unsupported
  }
}

export async function hideAndroidSplashScreen(): Promise<void> {
  if (typeof window === "undefined") return;
  const cap = (window as CapacitorWindow).Capacitor;
  if (!cap?.isNativePlatform?.()) return;
  try {
    await cap.Plugins?.SplashScreen?.hide?.({ fadeOutDuration: 260 });
  } catch {
    // Ignore
  }
}

export function subscribeAndroidBackButton(
  onBackPress: () => boolean,
): () => void {
  if (typeof window === "undefined") return () => {};
  const cap = (window as CapacitorWindow).Capacitor;
  const appPlugin = cap?.Plugins?.App;
  if (!cap?.isNativePlatform?.() || !appPlugin?.addListener) {
    return () => {};
  }

  let removed = false;
  let handle: { remove: () => Promise<void> } | null = null;

  void appPlugin
    .addListener("backButton", () => {
      const handled = onBackPress();
      if (!handled) {
        void appPlugin.exitApp?.();
      }
    })
    .then((listenerHandle) => {
      if (removed) {
        void listenerHandle.remove();
      } else {
        handle = listenerHandle;
      }
    })
    .catch(() => {
      // Ignore registration failure
    });

  return () => {
    removed = true;
    if (handle) {
      void handle.remove();
    }
  };
}
