const {
  app,
  BrowserWindow,
  Tray,
  Menu,
  nativeImage,
  dialog,
  ipcMain,
  screen,
  Notification,
  globalShortcut,
  shell,
} = require("electron");
const fs = require("fs");
const path = require("path");

let autoUpdater = null;
try {
  autoUpdater = require("electron-updater").autoUpdater;
} catch {
  autoUpdater = null;
}

const DESKTOP_DEFAULT_PORT = 47910;
const GITHUB_RELEASES_URL =
  "https://github.com/octesybd/echo-flow-notebook/releases/latest";

const isPortableBuild = Boolean(process.env.PORTABLE_EXECUTABLE_DIR);

let mainWindow = null;
let serverInstance = null;
let tray = null;
let isQuitting = false;
let isQuittingForUpdate = false;
let trayHintShown = false;

// Updater state
let updaterInitialized = false;
let checkInFlight = null;
let isDownloadingUpdate = false;
let updateDownloaded = false;
let latestKnownUpdateVersion = "";
let lastDownloadPercent = 0;
let updaterPrefs = {
  autoCheckUpdates: true,
  autoDownloadUpdates: true,
};

let ipcRegistered = false;
let currentPreloadPath = "";
let currentPopupPreloadPath = "";
let currentIconPath = undefined;

const popupWindows = new Map();

// Prevent multiple hidden background instances
const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.exit(0);
}

// Keep reminder timers and Web Audio chimes reliable while minimized to tray
app.commandLine.appendSwitch("autoplay-policy", "no-user-gesture-required");
app.commandLine.appendSwitch("disable-renderer-backgrounding");
app.commandLine.appendSwitch("disable-background-timer-throttling");

if (process.platform === "win32") {
  app.setAppUserModelId("com.octesy.echoflow");
}

function isAutoUpdateSupported() {
  return Boolean(
    autoUpdater && app.isPackaged && !process.env.PORTABLE_EXECUTABLE_DIR,
  );
}

function getUpdaterPrefsPath() {
  return path.join(app.getPath("userData"), "updater-prefs.json");
}

function loadUpdaterPrefs() {
  try {
    const file = getUpdaterPrefsPath();
    if (!fs.existsSync(file)) return;
    const raw = JSON.parse(fs.readFileSync(file, "utf-8"));
    if (raw && typeof raw === "object") {
      updaterPrefs = {
        autoCheckUpdates: raw.autoCheckUpdates !== false,
        autoDownloadUpdates: raw.autoDownloadUpdates !== false,
      };
    }
  } catch {
    // Keep defaults if prefs file is unreadable
  }
}

function saveUpdaterPrefs() {
  try {
    const dir = app.getPath("userData");
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(
      getUpdaterPrefsPath(),
      JSON.stringify(updaterPrefs, null, 2),
      "utf-8",
    );
  } catch {
    // Ignore prefs write errors
  }
}

function parseSemver(version) {
  const cleaned = String(version || "")
    .trim()
    .replace(/^v/i, "")
    .split("-")[0];
  const parts = cleaned.split(".").map((n) => parseInt(n, 10));
  if (parts.length === 0 || parts.some((n) => !Number.isFinite(n))) {
    return [0, 0, 0];
  }
  while (parts.length < 3) parts.push(0);
  return parts.slice(0, 3);
}

function isNewerVersion(remoteVersion, currentVersion) {
  const r = parseSemver(remoteVersion);
  const c = parseSemver(currentVersion);
  for (let i = 0; i < 3; i += 1) {
    if (r[i] > c[i]) return true;
    if (r[i] < c[i]) return false;
  }
  return false;
}

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function safeHexColor(value, fallback = "#F5B82E") {
  const s = String(value || "").trim();
  return /^#[0-9a-fA-F]{3,8}$/.test(s) ? s : fallback;
}

function logUpdaterError(label, err) {
  try {
    const logDir = app.getPath("userData");
    fs.mkdirSync(logDir, { recursive: true });
    const msg =
      err instanceof Error ? `${err.message}\n${err.stack || ""}` : String(err);
    fs.appendFileSync(
      path.join(logDir, "echoflow-updater.log"),
      `[${new Date().toISOString()}] ${label}\n${msg}\n\n`,
      "utf-8",
    );
  } catch {
    // Ignore log write errors
  }
}

function showMainWindow() {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  if (mainWindow.isMinimized()) mainWindow.restore();
  mainWindow.show();
  mainWindow.focus();
}

function emitUpdateEvent(payload) {
  if (mainWindow && !mainWindow.isDestroyed()) {
    try {
      mainWindow.webContents.send("echo:update-event", payload);
    } catch {
      // Ignore send errors during teardown
    }
  }
}

app.on("second-instance", () => {
  if (isQuittingForUpdate) return;
  showMainWindow();
});

function stopServer() {
  if (!serverInstance) return;
  const srv = serverInstance;
  serverInstance = null;
  try {
    if (typeof srv.closeIdleConnections === "function") {
      srv.closeIdleConnections();
    }
    if (typeof srv.closeAllConnections === "function") {
      srv.closeAllConnections();
    }
    srv.close();
    if (typeof srv.unref === "function") {
      srv.unref();
    }
  } catch {
    // Ignore close errors during shutdown
  }
}

function destroyTray() {
  if (!tray) return;
  try {
    tray.destroy();
  } catch {
    // Ignore tray destroy errors
  }
  tray = null;
}

function closeAllPopups() {
  for (const win of popupWindows.values()) {
    try {
      if (win && !win.isDestroyed()) win.destroy();
    } catch {
      // Ignore popup close errors
    }
  }
  popupWindows.clear();
}

function showFatalAndExit(title, err) {
  const details =
    err instanceof Error ? `${err.message}\n\n${err.stack || ""}` : String(err);
  try {
    const logDir = app.getPath("userData");
    fs.mkdirSync(logDir, { recursive: true });
    fs.writeFileSync(
      path.join(logDir, "echoflow-error.log"),
      `[${new Date().toISOString()}] ${title}\n${details}\n`,
      "utf-8",
    );
  } catch {
    // Ignore log write errors
  }
  try {
    dialog.showErrorBox(title, details.slice(0, 1200));
  } catch {
    // Ignore dialog errors during exit
  }
  isQuitting = true;
  closeAllPopups();
  destroyTray();
  stopServer();
  app.exit(1);
}

function resolveIconPath() {
  const candidates = [
    path.join(__dirname, "..", "public", "pwa-512x512.png"),
    path.join(app.getAppPath(), "public", "pwa-512x512.png"),
    path.join(app.getAppPath(), "dist", "pwa-512x512.png"),
    path.join(__dirname, "..", "public", "icon.ico"),
  ];
  for (const candidate of candidates) {
    try {
      if (fs.existsSync(candidate)) {
        const img = nativeImage.createFromPath(candidate);
        if (!img.isEmpty()) {
          return candidate;
        }
      }
    } catch {
      // Continue checking candidates
    }
  }
  return undefined;
}

function ensurePreloadScripts() {
  const preloadDir = path.join(app.getPath("userData"), "preloads");
  fs.mkdirSync(preloadDir, { recursive: true });

  const mainPreload = [
    'const { contextBridge, ipcRenderer } = require("electron");',
    'contextBridge.exposeInMainWorld("echoDesktop", {',
    "  isElectron: true,",
    "  showReminderPopup: (payload) => ipcRenderer.send('echo:show-reminder-popup', payload),",
    "  dismissReminderPopup: (key) => ipcRenderer.send('echo:dismiss-reminder-popup', key),",
    "  onReminderAction: (cb) => {",
    "    if (typeof cb !== 'function') return () => {};",
    "    const listener = (_event, action) => cb(action);",
    "    ipcRenderer.on('echo:reminder-action', listener);",
    "    return () => ipcRenderer.removeListener('echo:reminder-action', listener);",
    "  },",
    "  getAutoLaunch: () => ipcRenderer.invoke('echo:get-auto-launch'),",
    "  setAutoLaunch: (enabled) => ipcRenderer.invoke('echo:set-auto-launch', Boolean(enabled)),",
    "  pickMirrorFolder: () => ipcRenderer.invoke('echo:pick-mirror-folder'),",
    "  syncMirrorVault: (folderPath, files) => ipcRenderer.invoke('echo:sync-mirror-vault', folderPath, files),",
    "  onQuickCapture: (cb) => {",
    "    if (typeof cb !== 'function') return () => {};",
    "    const listener = () => cb();",
    "    ipcRenderer.on('echo:quick-capture', listener);",
    "    return () => ipcRenderer.removeListener('echo:quick-capture', listener);",
    "  },",
    "  checkForUpdates: () => ipcRenderer.invoke('echo:check-for-updates'),",
    "  downloadUpdate: () => ipcRenderer.invoke('echo:download-update'),",
    "  installUpdate: () => ipcRenderer.invoke('echo:install-update'),",
    "  setUpdaterPrefs: (prefs) => ipcRenderer.invoke('echo:set-updater-prefs', prefs),",
    "  onUpdateEvent: (cb) => {",
    "    if (typeof cb !== 'function') return () => {};",
    "    const listener = (_event, payload) => cb(payload);",
    "    ipcRenderer.on('echo:update-event', listener);",
    "    return () => ipcRenderer.removeListener('echo:update-event', listener);",
    "  },",
    "});",
    "",
  ].join("\n");

  const popupPreload = [
    'const { contextBridge, ipcRenderer } = require("electron");',
    'contextBridge.exposeInMainWorld("echoPopup", {',
    "  sendAction: (action, snoozeMinutes) => ipcRenderer.send('echo:popup-action', { action, snoozeMinutes }),",
    "});",
    "",
  ].join("\n");

  currentPreloadPath = path.join(preloadDir, "echo-preload.cjs");
  currentPopupPreloadPath = path.join(preloadDir, "echo-popup-preload.cjs");

  fs.writeFileSync(currentPreloadPath, mainPreload, "utf-8");
  fs.writeFileSync(currentPopupPreloadPath, popupPreload, "utf-8");
}

function repositionPopups() {
  const display = screen.getPrimaryDisplay();
  const { x, y, width, height } = display.workArea;
  const gap = 10;
  let offsetY = 16;

  for (const win of popupWindows.values()) {
    if (!win || win.isDestroyed()) continue;
    const [w, h] = win.getSize();
    const posX = Math.round(x + width - w - 16);
    const posY = Math.round(y + height - h - offsetY);
    win.setPosition(posX, posY, false);
    offsetY += h + gap;
  }
}

function dismissPopup(key) {
  const win = popupWindows.get(key);
  popupWindows.delete(key);
  if (win && !win.isDestroyed()) {
    try {
      win.destroy();
    } catch {
      // Ignore close errors
    }
  }
  repositionPopups();
}

function showReminderPopup(payload) {
  if (!payload || !payload.key || !currentPopupPreloadPath) return;

  const key = String(payload.key);
  const noteId = String(payload.noteId || "");
  if (popupWindows.has(key)) {
    dismissPopup(key);
  }

  const isDark = Boolean(payload.isDark);
  const bg = isDark ? "#171A21" : "#FFFFFF";
  const fg = isDark ? "#F1F3F5" : "#14161A";
  const muted = isDark ? "#9CA3AF" : "#5B6472";
  const border = isDark ? "rgba(255,255,255,0.12)" : "rgba(20,22,26,0.12)";
  const btnBg = isDark ? "rgba(255,255,255,0.08)" : "rgba(20,22,26,0.06)";
  const swatch = safeHexColor(payload.swatch);

  const badgeText =
    payload.phase === "early"
      ? `In ${Math.max(1, Number(payload.leadMinutes) || 10)}m`
      : "Due now";
  const title = escapeHtml(payload.title || "EchoFlow Reminder");
  const preview = payload.isEncrypted
    ? "Encrypted note — open EchoFlow to unlock."
    : escapeHtml(payload.preview || "Open EchoFlow to view details.");
  const category = escapeHtml(payload.category || "Reminder");

  const html = `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    width: 100%; height: 100%; overflow: hidden;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    background: transparent; color: ${fg}; user-select: none;
  }
  .card {
    width: 100%; height: 100%;
    background: ${bg};
    border: 1px solid ${border};
    border-left: 4px solid ${swatch};
    border-radius: 14px;
    padding: 12px 14px;
    display: flex; flex-direction: column; justify-content: space-between;
  }
  .top { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
  .meta { font-size: 10.5px; font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase; color: ${swatch}; }
  .close {
    border: 0; background: transparent; color: ${muted}; cursor: pointer;
    font-size: 16px; line-height: 1; padding: 2px 4px;
  }
  .title { font-size: 13.5px; font-weight: 700; margin-top: 4px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .preview { font-size: 11.5px; color: ${muted}; margin-top: 2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .actions { display: flex; gap: 6px; margin-top: 10px; }
  button.act {
    flex: 1; border: 1px solid ${border}; background: ${btnBg}; color: ${fg};
    border-radius: 8px; padding: 6px 8px; font-size: 11px; font-weight: 600; cursor: pointer;
  }
  button.primary { background: ${swatch}; border-color: ${swatch}; color: #111318; }
</style>
</head>
<body>
  <div class="card">
    <div>
      <div class="top">
        <span class="meta">${category} · ${escapeHtml(badgeText)}</span>
        <button class="close" id="btnDismiss" title="Dismiss">&times;</button>
      </div>
      <div class="title">${title}</div>
      <div class="preview">${preview}</div>
    </div>
    <div class="actions">
      <button class="act primary" id="btnOpen">Open</button>
      <button class="act" id="btnDone">Done</button>
      <button class="act" id="btnSnooze">10m</button>
    </div>
  </div>
  <script>
    document.getElementById("btnOpen").addEventListener("click", () => window.echoPopup.sendAction("open"));
    document.getElementById("btnDone").addEventListener("click", () => window.echoPopup.sendAction("done"));
    document.getElementById("btnSnooze").addEventListener("click", () => window.echoPopup.sendAction("snooze", 10));
    document.getElementById("btnDismiss").addEventListener("click", () => window.echoPopup.sendAction("dismiss"));
    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape") window.echoPopup.sendAction("dismiss");
    });
  </script>
</body>
</html>`;

  const win = new BrowserWindow({
    width: 340,
    height: 136,
    frame: false,
    transparent: true,
    resizable: false,
    movable: false,
    minimizable: false,
    maximizable: false,
    skipTaskbar: true,
    alwaysOnTop: true,
    focusable: false,
    show: false,
    webPreferences: {
      preload: currentPopupPreloadPath,
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });

  win.__echoMeta = { key, noteId };
  popupWindows.set(key, win);

  win.on("closed", () => {
    popupWindows.delete(key);
    repositionPopups();
  });

  win.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(html)}`);
  win.once("ready-to-show", () => {
    if (win.isDestroyed()) return;
    repositionPopups();
    win.showInactive();
  });
}

function setupAutoUpdater() {
  if (!isAutoUpdateSupported() || updaterInitialized) return;
  updaterInitialized = true;

  autoUpdater.autoDownload = updaterPrefs.autoDownloadUpdates;
  autoUpdater.autoInstallOnAppQuit = true;
  autoUpdater.allowDowngrade = false;

  autoUpdater.on("checking-for-update", () => {
    emitUpdateEvent({ status: "checking" });
  });

  autoUpdater.on("update-available", (info) => {
    const version =
      info && info.version ? String(info.version).replace(/^v/i, "") : "";
    if (!isNewerVersion(version, app.getVersion())) {
      emitUpdateEvent({
        status: "latest",
        version: app.getVersion(),
        url: GITHUB_RELEASES_URL,
      });
      return;
    }

    latestKnownUpdateVersion = version;
    if (updaterPrefs.autoDownloadUpdates) {
      isDownloadingUpdate = true;
    }

    emitUpdateEvent({
      status: updaterPrefs.autoDownloadUpdates ? "downloading" : "available",
      version,
      percent: updaterPrefs.autoDownloadUpdates
        ? lastDownloadPercent
        : undefined,
      url: GITHUB_RELEASES_URL,
    });

    if (Notification.isSupported()) {
      const note = new Notification({
        title: `EchoFlow v${version} Available`,
        body: updaterPrefs.autoDownloadUpdates
          ? "Downloading update in the background. Your notes stay safe."
          : "Open EchoFlow to download and install this update.",
        icon: currentIconPath,
      });
      note.on("click", showMainWindow);
      note.show();
    }
  });

  autoUpdater.on("update-not-available", () => {
    isDownloadingUpdate = false;
    emitUpdateEvent({
      status: "latest",
      version: app.getVersion(),
      url: GITHUB_RELEASES_URL,
    });
  });

  autoUpdater.on("download-progress", (progress) => {
    isDownloadingUpdate = true;
    const pct = Math.max(
      0,
      Math.min(100, Math.round((progress && progress.percent) || 0)),
    );
    lastDownloadPercent = pct;
    emitUpdateEvent({
      status: "downloading",
      version: latestKnownUpdateVersion,
      percent: pct,
      url: GITHUB_RELEASES_URL,
    });
  });

  autoUpdater.on("update-downloaded", (info) => {
    const version =
      info && info.version
        ? String(info.version).replace(/^v/i, "")
        : latestKnownUpdateVersion;
    if (!isNewerVersion(version, app.getVersion())) return;

    isDownloadingUpdate = false;
    updateDownloaded = true;
    latestKnownUpdateVersion = version;
    lastDownloadPercent = 100;

    emitUpdateEvent({
      status: "downloaded",
      version,
      percent: 100,
      url: GITHUB_RELEASES_URL,
    });

    if (Notification.isSupported()) {
      const note = new Notification({
        title: `EchoFlow v${version} Ready to Install`,
        body: "Click Restart & Update inside EchoFlow — your notes and PIN are kept.",
        icon: currentIconPath,
      });
      note.on("click", showMainWindow);
      note.show();
    }
  });

  autoUpdater.on("error", (err) => {
    isDownloadingUpdate = false;
    logUpdaterError("autoUpdater error event", err);
    emitUpdateEvent({
      status: "error",
      error:
        err instanceof Error ? err.message : "Could not check for updates.",
      url: GITHUB_RELEASES_URL,
    });
  });
}

async function runUpdateCheck({ manual = false } = {}) {
  if (isPortableBuild) {
    return {
      supported: false,
      isPortable: true,
      error: "Auto-update is disabled in the portable build.",
      url: GITHUB_RELEASES_URL,
    };
  }
  if (!isAutoUpdateSupported()) {
    return {
      supported: false,
      error: "Auto-update is only available in the installed desktop app.",
      url: GITHUB_RELEASES_URL,
    };
  }

  setupAutoUpdater();

  if (updateDownloaded && latestKnownUpdateVersion) {
    return {
      supported: true,
      updateAvailable: true,
      downloaded: true,
      percent: 100,
      version: latestKnownUpdateVersion,
      url: GITHUB_RELEASES_URL,
    };
  }

  if (isDownloadingUpdate && latestKnownUpdateVersion) {
    return {
      supported: true,
      updateAvailable: true,
      downloading: true,
      percent: lastDownloadPercent,
      version: latestKnownUpdateVersion,
      url: GITHUB_RELEASES_URL,
    };
  }

  if (checkInFlight) return checkInFlight;

  checkInFlight = (async () => {
    try {
      autoUpdater.autoDownload = updaterPrefs.autoDownloadUpdates;
      const result = await autoUpdater.checkForUpdates();
      const remoteVersion =
        result && result.updateInfo && result.updateInfo.version
          ? String(result.updateInfo.version).replace(/^v/i, "")
          : "";
      const hasUpdate = isNewerVersion(remoteVersion, app.getVersion());

      if (hasUpdate) {
        latestKnownUpdateVersion = remoteVersion;
      }

      if (manual && !hasUpdate && Notification.isSupported()) {
        new Notification({
          title: "EchoFlow is Up to Date",
          body: `You are running the latest version (v${app.getVersion()}).`,
          icon: currentIconPath,
        }).show();
      }

      return {
        supported: true,
        updateAvailable: hasUpdate,
        downloading: hasUpdate && isDownloadingUpdate,
        downloaded: hasUpdate && updateDownloaded,
        percent: hasUpdate ? lastDownloadPercent : undefined,
        version: remoteVersion || app.getVersion(),
        url: GITHUB_RELEASES_URL,
      };
    } catch (err) {
      logUpdaterError("runUpdateCheck failed", err);
      return {
        supported: false,
        error: err instanceof Error ? err.message : "Update check failed.",
        url: GITHUB_RELEASES_URL,
      };
    } finally {
      checkInFlight = null;
    }
  })();

  return checkInFlight;
}

function performSafeQuitAndInstall() {
  if (isQuittingForUpdate) return;
  isQuittingForUpdate = true;
  isQuitting = true;

  try {
    globalShortcut.unregisterAll();
  } catch {
    // Ignore shortcut errors
  }

  closeAllPopups();
  destroyTray();

  // Detach listeners so minimize-to-tray or window-all-closed never blocks NSIS
  app.removeAllListeners("window-all-closed");

  // Hide the main window immediately so Windows never marks it "Not Responding"
  if (mainWindow && !mainWindow.isDestroyed()) {
    try {
      mainWindow.removeAllListeners("close");
      mainWindow.hide();
    } catch {
      // Ignore hide errors
    }
  }

  stopServer();

  // Release single-instance lock so the freshly installed EchoFlow.exe opens cleanly
  try {
    app.releaseSingleInstanceLock();
  } catch {
    // Ignore lock release errors
  }

  // Give Windows a brief moment to release file/window handles before launching NSIS
  setTimeout(() => {
    try {
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.destroy();
      }
    } catch {
      // Ignore destroy errors
    }
    try {
      // isSilent = true (no blocking wizard), isForceRunAfter = true (reopens updated app)
      autoUpdater.quitAndInstall(true, true);
    } catch (err) {
      logUpdaterError("quitAndInstall failed", err);
      isQuittingForUpdate = false;
      isQuitting = false;
      try {
        dialog.showErrorBox(
          "EchoFlow Update Failed",
          "Could not start the installer automatically. Please download the latest setup from GitHub Releases.",
        );
      } catch {
        // Ignore dialog error
      }
      app.exit(1);
    }
  }, 250);
}

function registerIpcHandlers() {
  if (ipcRegistered) return;
  ipcRegistered = true;

  ipcMain.on("echo:show-reminder-popup", (_event, payload) => {
    try {
      showReminderPopup(payload);
    } catch {
      // Ignore popup render errors
    }
  });

  ipcMain.on("echo:dismiss-reminder-popup", (_event, key) => {
    if (typeof key === "string" && key) {
      dismissPopup(key);
    }
  });

  ipcMain.on("echo:popup-action", (event, data) => {
    const senderWin = BrowserWindow.fromWebContents(event.sender);
    if (!senderWin || !senderWin.__echoMeta) return;
    const { key, noteId } = senderWin.__echoMeta;
    const action = data && data.action ? String(data.action) : "dismiss";
    const snoozeMinutes =
      data && Number.isFinite(Number(data.snoozeMinutes))
        ? Number(data.snoozeMinutes)
        : undefined;

    dismissPopup(key);

    if (action === "open") {
      showMainWindow();
    }
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send("echo:reminder-action", {
        key,
        noteId,
        action,
        snoozeMinutes,
      });
    }
  });

  ipcMain.handle("echo:get-auto-launch", () => {
    if (isPortableBuild) return false;
    try {
      return Boolean(app.getLoginItemSettings().openAtLogin);
    } catch {
      return false;
    }
  });

  ipcMain.handle("echo:set-auto-launch", (_event, enabled) => {
    if (isPortableBuild) return false;
    try {
      app.setLoginItemSettings({
        openAtLogin: Boolean(enabled),
        openAsHidden: true,
      });
      return Boolean(app.getLoginItemSettings().openAtLogin);
    } catch {
      return false;
    }
  });

  ipcMain.handle("echo:pick-mirror-folder", async () => {
    try {
      const result = await dialog.showOpenDialog(mainWindow || undefined, {
        title: "Choose EchoFlow Mirror Vault Folder",
        properties: ["openDirectory", "createDirectory"],
      });
      if (
        result.canceled ||
        !result.filePaths ||
        result.filePaths.length === 0
      ) {
        return null;
      }
      return result.filePaths[0];
    } catch {
      return null;
    }
  });

  ipcMain.handle(
    "echo:sync-mirror-vault",
    async (_event, folderPath, files) => {
      try {
        if (typeof folderPath !== "string" || !folderPath.trim()) {
          return { ok: false, error: "Invalid folder path." };
        }
        if (!Array.isArray(files)) {
          return { ok: false, error: "Invalid file list." };
        }
        const targetRoot = path.resolve(folderPath.trim());
        fs.mkdirSync(targetRoot, { recursive: true });

        let count = 0;
        for (const file of files) {
          if (!file || typeof file.filename !== "string") continue;
          const safeName = path
            .basename(file.filename)
            .replace(/[<>:"/\\|?*\x00-\x1f]/g, "_");
          if (!safeName || safeName === "." || safeName === "..") continue;
          const dest = path.resolve(targetRoot, safeName);
          if (!dest.startsWith(targetRoot + path.sep)) continue;
          fs.writeFileSync(dest, String(file.content ?? ""), "utf-8");
          count += 1;
        }
        return { ok: true, count };
      } catch (err) {
        return {
          ok: false,
          error:
            err instanceof Error
              ? err.message
              : "Failed to sync mirror folder.",
        };
      }
    },
  );

  ipcMain.handle("echo:set-updater-prefs", (_event, prefs) => {
    if (!prefs || typeof prefs !== "object") return;
    updaterPrefs = {
      autoCheckUpdates: prefs.autoCheckUpdates !== false,
      autoDownloadUpdates: prefs.autoDownloadUpdates !== false,
    };
    saveUpdaterPrefs();
    if (autoUpdater) {
      autoUpdater.autoDownload = updaterPrefs.autoDownloadUpdates;
    }
  });

  ipcMain.handle("echo:check-for-updates", async () => {
    return runUpdateCheck({ manual: false });
  });

  ipcMain.handle("echo:download-update", () => {
    if (!isAutoUpdateSupported()) {
      return {
        supported: false,
        isPortable: isPortableBuild,
        error: "Auto-download is only available in the installed desktop app.",
        url: GITHUB_RELEASES_URL,
      };
    }
    if (updateDownloaded) {
      return {
        supported: true,
        updateAvailable: true,
        downloaded: true,
        percent: 100,
        version: latestKnownUpdateVersion,
        url: GITHUB_RELEASES_URL,
      };
    }
    try {
      setupAutoUpdater();
      if (!isDownloadingUpdate) {
        isDownloadingUpdate = true;
        lastDownloadPercent = 0;
        emitUpdateEvent({
          status: "downloading",
          version: latestKnownUpdateVersion,
          percent: 0,
          url: GITHUB_RELEASES_URL,
        });
        // Non-blocking: return immediately while progress streams via echo:update-event
        void autoUpdater.downloadUpdate().catch((err) => {
          isDownloadingUpdate = false;
          const message =
            err instanceof Error ? err.message : "Download failed.";
          logUpdaterError("downloadUpdate failed", err);
          emitUpdateEvent({
            status: "error",
            error: message,
            url: GITHUB_RELEASES_URL,
          });
        });
      }
      return {
        supported: true,
        updateAvailable: true,
        downloading: true,
        percent: lastDownloadPercent,
        version: latestKnownUpdateVersion,
        url: GITHUB_RELEASES_URL,
      };
    } catch (err) {
      isDownloadingUpdate = false;
      const message = err instanceof Error ? err.message : "Download failed.";
      logUpdaterError("downloadUpdate threw", err);
      emitUpdateEvent({
        status: "error",
        error: message,
        url: GITHUB_RELEASES_URL,
      });
      return { supported: false, error: message, url: GITHUB_RELEASES_URL };
    }
  });

  ipcMain.handle("echo:install-update", () => {
    if (!isAutoUpdateSupported() || !updateDownloaded) {
      return { ok: false };
    }
    // Reply to renderer first, then cleanly tear down and run NSIS off the IPC turn
    setImmediate(() => {
      performSafeQuitAndInstall();
    });
    return { ok: true };
  });
}

function createTray() {
  if (tray) return;
  try {
    const icon = currentIconPath
      ? nativeImage
          .createFromPath(currentIconPath)
          .resize({ width: 16, height: 16 })
      : nativeImage.createEmpty();
    tray = new Tray(icon);
    tray.setToolTip("EchoFlow");

    const template = [
      { label: "Open EchoFlow", click: () => showMainWindow() },
      {
        label: "Quick Capture (Ctrl+Shift+N)",
        click: () => {
          showMainWindow();
          if (mainWindow && !mainWindow.isDestroyed()) {
            mainWindow.webContents.send("echo:quick-capture");
          }
        },
      },
    ];

    if (isAutoUpdateSupported()) {
      template.push({
        label: "Check for Updates",
        click: () => {
          showMainWindow();
          void runUpdateCheck({ manual: true });
        },
      });
    }

    template.push(
      { type: "separator" },
      {
        label: "Quit EchoFlow",
        click: () => {
          isQuitting = true;
          app.quit();
        },
      },
    );

    tray.setContextMenu(Menu.buildFromTemplate(template));
    tray.on("click", () => showMainWindow());
    tray.on("double-click", () => showMainWindow());
  } catch {
    tray = null;
  }
}

async function startEmbeddedServer() {
  process.env.ECHOFLOW_EMBEDDED = "1";
  process.env.ECHOFLOW_DATA_DIR = path.join(
    app.getPath("userData"),
    ".echoflow-sync",
  );
  process.env.ECHOFLOW_DIST_DIR = path.join(app.getAppPath(), "dist");

  const bundlePath = path.join(__dirname, "server.bundle.cjs");
  if (!fs.existsSync(bundlePath)) {
    throw new Error(`Missing embedded server bundle at ${bundlePath}`);
  }

  const serverMod = require(bundlePath);
  const startFn =
    typeof serverMod.startEchoFlowServer === "function"
      ? serverMod.startEchoFlowServer
      : serverMod.default &&
          typeof serverMod.default.startEchoFlowServer === "function"
        ? serverMod.default.startEchoFlowServer
        : null;

  if (!startFn) {
    throw new Error("server.bundle.cjs does not export startEchoFlowServer.");
  }

  const started = await startFn(DESKTOP_DEFAULT_PORT);
  serverInstance = started && started.server ? started.server : null;
  const port =
    started && Number.isFinite(started.port)
      ? started.port
      : DESKTOP_DEFAULT_PORT;
  return `http://127.0.0.1:${port}`;
}

function createMainWindow(startUrl) {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 900,
    minHeight: 620,
    show: false,
    title: "EchoFlow",
    icon: currentIconPath,
    backgroundColor: "#0F1115",
    autoHideMenuBar: true,
    webPreferences: {
      preload: currentPreloadPath,
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//i.test(url)) {
      shell.openExternal(url).catch(() => {});
    }
    return { action: "deny" };
  });

  mainWindow.once("ready-to-show", () => {
    showMainWindow();
  });

  mainWindow.on("close", (event) => {
    if (isQuitting || isQuittingForUpdate || !tray) return;
    event.preventDefault();
    mainWindow.hide();
    if (!trayHintShown && Notification.isSupported()) {
      trayHintShown = true;
      new Notification({
        title: "EchoFlow is still running",
        body: "Reminders stay active in the system tray. Right-click the tray icon to quit.",
        icon: currentIconPath,
      }).show();
    }
  });

  mainWindow.on("closed", () => {
    mainWindow = null;
  });

  mainWindow.loadURL(startUrl);
}

app.whenReady().then(async () => {
  if (!gotLock) return;

  try {
    loadUpdaterPrefs();
    currentIconPath = resolveIconPath();
    ensurePreloadScripts();
    registerIpcHandlers();

    const startUrl = await startEmbeddedServer();
    createMainWindow(startUrl);
    createTray();

    try {
      globalShortcut.register("CommandOrControl+Shift+N", () => {
        showMainWindow();
        if (mainWindow && !mainWindow.isDestroyed()) {
          mainWindow.webContents.send("echo:quick-capture");
        }
      });
    } catch {
      // Ignore global shortcut conflict
    }

    if (autoUpdater && app.isPackaged && !process.env.PORTABLE_EXECUTABLE_DIR) {
      setupAutoUpdater();
      setTimeout(() => {
        if (updaterPrefs.autoCheckUpdates && !isQuitting) {
          void runUpdateCheck({ manual: false });
        }
      }, 4500);
    }
  } catch (err) {
    showFatalAndExit("EchoFlow Failed to Start", err);
  }
});

app.on("activate", () => {
  if (!isQuittingForUpdate) showMainWindow();
});

app.on("window-all-closed", () => {
  if (isQuitting || isQuittingForUpdate || !tray) {
    app.quit();
  }
});

app.on("before-quit", () => {
  isQuitting = true;
  globalShortcut.unregisterAll();
  closeAllPopups();
  destroyTray();
  stopServer();
});
