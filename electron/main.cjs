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

let mainWindow = null;
let serverInstance = null;
let tray = null;
let isQuitting = false;
let trayHintShown = false;
let updateDownloaded = false;
let ipcRegistered = false;
let currentPopupPreloadPath = "";
let currentIconPath = undefined;

const popupWindows = new Map();

// Prevent multiple hidden background instances
const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.exit(0);
}

// Allow Web Audio chimes and keep reminder timers running reliably in tray/background
app.commandLine.appendSwitch("autoplay-policy", "no-user-gesture-required");
app.commandLine.appendSwitch("disable-renderer-backgrounding");
app.commandLine.appendSwitch("disable-background-timer-throttling");

if (process.platform === "win32") {
  app.setAppUserModelId("com.octesy.echoflow");
}

function isNewerVersion(remote, local) {
  const parse = (v) =>
    String(v || "0.0.0")
      .replace(/^v/i, "")
      .split(".")
      .map((n) => parseInt(n, 10) || 0);
  const a = parse(remote);
  const b = parse(local);
  for (let i = 0; i < Math.max(a.length, b.length); i += 1) {
    if ((a[i] || 0) > (b[i] || 0)) return true;
    if ((a[i] || 0) < (b[i] || 0)) return false;
  }
  return false;
}

function showMainWindow() {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  if (mainWindow.isMinimized()) mainWindow.restore();
  mainWindow.show();
  mainWindow.focus();
}

app.on("second-instance", () => {
  showMainWindow();
});

function stopServer() {
  if (!serverInstance) return;
  try {
    if (typeof serverInstance.closeAllConnections === "function") {
      serverInstance.closeAllConnections();
    }
    serverInstance.close();
  } catch {
    // Ignore close errors during shutdown
  }
  serverInstance = null;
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
    const logPath = path.join(app.getPath("userData"), "startup-error.log");
    fs.writeFileSync(
      logPath,
      `${new Date().toISOString()}\n${details}\n`,
      "utf-8",
    );
  } catch {
    // Ignore log write failure
  }
  dialog.showErrorBox(title, details.slice(0, 1500));
  isQuitting = true;
  closeAllPopups();
  stopServer();
  app.exit(1);
}

function ensurePreloadScripts() {
  const userData = app.getPath("userData");
  const mainPreloadPath = path.join(userData, "echoflow-preload.cjs");
  const popupPreloadPath = path.join(userData, "echoflow-popup-preload.cjs");

  const mainPreloadCode = `
const { contextBridge, ipcRenderer } = require("electron");
contextBridge.exposeInMainWorld("echoDesktop", {
  isElectron: true,
  showReminderPopup: (payload) => ipcRenderer.send("echoflow:reminder-popup", payload),
  dismissReminderPopup: (key) => ipcRenderer.send("echoflow:reminder-dismiss", key),
  onReminderAction: (cb) => {
    const listener = (_event, data) => cb(data);
    ipcRenderer.on("echoflow:reminder-action", listener);
    return () => ipcRenderer.removeListener("echoflow:reminder-action", listener);
  },
  getAutoLaunch: () => ipcRenderer.invoke("echoflow:get-auto-launch"),
  setAutoLaunch: (enabled) => ipcRenderer.invoke("echoflow:set-auto-launch", enabled),
  pickMirrorFolder: () => ipcRenderer.invoke("echoflow:pick-mirror-folder"),
  syncMirrorVault: (folderPath, files) =>
    ipcRenderer.invoke("echoflow:sync-mirror-vault", { folderPath, files }),
  onQuickCapture: (cb) => {
    const listener = () => cb();
    ipcRenderer.on("echoflow:quick-capture", listener);
    return () => ipcRenderer.removeListener("echoflow:quick-capture", listener);
  },
  checkForUpdates: () => ipcRenderer.invoke("echoflow:check-updates"),
  installUpdate: () => ipcRenderer.invoke("echoflow:install-update"),
});
`.trim();

  const popupPreloadCode = `
const { contextBridge, ipcRenderer } = require("electron");
contextBridge.exposeInMainWorld("echoPopupBridge", {
  sendAction: (data) => ipcRenderer.send("echoflow:popup-button", data),
});
`.trim();

  fs.writeFileSync(mainPreloadPath, mainPreloadCode, "utf-8");
  fs.writeFileSync(popupPreloadPath, popupPreloadCode, "utf-8");
  return { mainPreloadPath, popupPreloadPath };
}

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function layoutPopups() {
  const workArea = screen.getPrimaryDisplay().workArea;
  const gap = 12;
  let offsetY = 16;

  const entries = Array.from(popupWindows.values()).reverse();
  for (const win of entries) {
    if (!win || win.isDestroyed()) continue;
    const [w, h] = win.getSize();
    const x = Math.round(workArea.x + workArea.width - w - 16);
    const y = Math.round(workArea.y + workArea.height - h - offsetY);
    win.setPosition(x, Math.max(workArea.y + 8, y), false);
    offsetY += h + gap;
  }
}

function closePopupByKey(key) {
  const win = popupWindows.get(key);
  if (win && !win.isDestroyed()) {
    win.close();
  }
  popupWindows.delete(key);
  layoutPopups();
}

function buildPopupHtml(payload) {
  const isDark = payload.isDark !== false;
  const bg = isDark ? "#151922" : "#FFFFFF";
  const fg = isDark ? "#F3F4F6" : "#111827";
  const muted = isDark ? "#9CA3AF" : "#4B5563";
  const border = isDark ? "rgba(255,255,255,0.14)" : "rgba(17,24,39,0.12)";
  const btnBg = isDark ? "rgba(255,255,255,0.08)" : "rgba(17,24,39,0.06)";
  const swatch = /^#[0-9a-fA-F]{3,8}$/.test(payload.swatch || "")
    ? payload.swatch
    : "#E5A235";

  const dueDate = new Date(payload.dueAt || Date.now());
  const dueStr = dueDate.toLocaleTimeString([], {
    hour: "numeric",
    minute: "2-digit",
  });
  const minsLeft = Math.max(
    1,
    Math.round(((payload.dueAt || Date.now()) - Date.now()) / 60000),
  );
  const badgeText =
    payload.phase === "due"
      ? `Due Now · ${dueStr}`
      : `In ${minsLeft || payload.leadMinutes || 5}m · ${dueStr}`;
  const badgeBg =
    payload.phase === "due" ? "rgba(244,63,94,0.18)" : "rgba(245,158,11,0.20)";
  const badgeFg = payload.phase === "due" ? "#F43F5E" : "#F59E0B";

  const safeData = JSON.stringify({
    key: String(payload.key || ""),
    noteId: String(payload.noteId || ""),
  }).replace(/</g, "\\u003c");

  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; font-family: "Segoe UI", system-ui, -apple-system, sans-serif; }
  html, body { width: 100%; height: 100%; background: ${bg}; color: ${fg}; overflow: hidden; }
  .card {
    width: 100%; height: 100%;
    border: 1px solid ${border};
    border-left: 5px solid ${swatch};
    padding: 13px 14px;
    display: flex; flex-direction: column; justify-content: space-between;
  }
  .top { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
  .meta { display: flex; align-items: center; gap: 6px; min-width: 0; }
  .badge {
    font-size: 11px; font-weight: 700; padding: 2px 7px; border-radius: 6px;
    background: ${badgeBg}; color: ${badgeFg}; white-space: nowrap;
  }
  .cat { font-size: 11px; color: ${muted}; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .close-btn {
    border: none; background: transparent; color: ${muted}; cursor: pointer;
    font-size: 16px; line-height: 1; padding: 2px 6px; border-radius: 6px;
  }
  .close-btn:hover { background: ${btnBg}; color: ${fg}; }
  .title {
    margin-top: 6px; font-size: 14px; font-weight: 700; line-height: 1.3;
    overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
  }
  .preview {
    margin-top: 4px; font-size: 12px; color: ${muted}; line-height: 1.4;
    display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;
  }
  .actions {
    margin-top: 10px; padding-top: 8px; border-top: 1px solid ${border};
    display: flex; align-items: center; justify-content: space-between; gap: 6px;
  }
  .left-btns, .right-btns { display: flex; align-items: center; gap: 6px; }
  button.act {
    border: 1px solid ${border}; background: ${btnBg}; color: ${fg};
    padding: 5px 9px; border-radius: 7px; font-size: 11.5px; font-weight: 600; cursor: pointer;
  }
  button.act:hover { opacity: 0.88; }
  button.primary {
    border: none; background: ${swatch}; color: #14161A; font-weight: 700;
  }
</style>
</head>
<body>
  <div class="card">
    <div>
      <div class="top">
        <div class="meta">
          <span class="badge">${escapeHtml(badgeText)}</span>
          <span class="cat">${escapeHtml(payload.category || "Reminder")}</span>
        </div>
        <button class="close-btn" onclick="act('dismiss')" title="Dismiss">&times;</button>
      </div>
      <div class="title">${escapeHtml(payload.title || "Scheduled Reminder")}</div>
      ${payload.preview ? `<div class="preview">${escapeHtml(payload.preview)}</div>` : ""}
    </div>
    <div class="actions">
      <div class="left-btns">
        <button class="act primary" onclick="act('open')">Open Reminder</button>
        <button class="act" onclick="act('done')">Done</button>
      </div>
      <div class="right-btns">
        <button class="act" onclick="act('snooze', 5)">+5m</button>
        <button class="act" onclick="act('snooze', 10)">+10m</button>
      </div>
    </div>
  </div>
  <script>
    const META = ${safeData};
    function act(action, snoozeMinutes) {
      if (window.echoPopupBridge) {
        window.echoPopupBridge.sendAction({
          key: META.key,
          noteId: META.noteId,
          action: action,
          snoozeMinutes: snoozeMinutes,
        });
      }
    }
  </script>
</body>
</html>`;
}

function showDesktopPopupWindow(payload, popupPreloadPath, iconPath) {
  if (!payload || !payload.key) return;
  if (popupWindows.has(payload.key)) {
    closePopupByKey(payload.key);
  }

  if (popupWindows.size >= 3) {
    const oldestKey = popupWindows.keys().next().value;
    if (oldestKey) closePopupByKey(oldestKey);
  }

  const hasPreview = Boolean(payload.preview && payload.preview.trim());
  const width = 376;
  const height = hasPreview ? 156 : 124;

  const popup = new BrowserWindow({
    width,
    height,
    frame: false,
    resizable: false,
    minimizable: false,
    maximizable: false,
    alwaysOnTop: true,
    skipTaskbar: true,
    focusable: true,
    show: false,
    icon: iconPath,
    backgroundColor: payload.isDark !== false ? "#151922" : "#FFFFFF",
    webPreferences: {
      preload: popupPreloadPath,
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  popup.setAlwaysOnTop(true, "screen-saver");
  popup.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  popupWindows.set(payload.key, popup);
  layoutPopups();

  popup.loadURL(
    "data:text/html;charset=utf-8," +
      encodeURIComponent(buildPopupHtml(payload)),
  );
  popup.once("ready-to-show", () => {
    if (!popup.isDestroyed()) {
      popup.showInactive();
    }
  });
  popup.on("closed", () => {
    popupWindows.delete(payload.key);
    layoutPopups();
  });
}

function resolveBundledServerEntry() {
  const candidates = [
    path.join(__dirname, "server.bundle.cjs"),
    path.join(__dirname, "..", "dist-server", "server.bundle.cjs"),
    path.join(app.getAppPath(), "dist-server", "server.bundle.cjs"),
  ];
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  return null;
}

function resolveDistDir() {
  const candidates = [
    path.join(__dirname, "..", "dist"),
    path.join(app.getAppPath(), "dist"),
    process.resourcesPath
      ? path.join(process.resourcesPath, "app", "dist")
      : "",
    process.resourcesPath ? path.join(process.resourcesPath, "dist") : "",
  ].filter(Boolean);
  for (const dir of candidates) {
    if (fs.existsSync(path.join(dir, "index.html"))) {
      return dir;
    }
  }
  return path.join(__dirname, "..", "dist");
}

function resolveIconPath() {
  const candidates = [
    path.join(__dirname, "icon.ico"),
    path.join(__dirname, "..", "build", "icon.ico"),
    path.join(app.getAppPath(), "build", "icon.ico"),
    path.join(__dirname, "..", "public", "pwa-512x512.png"),
    path.join(app.getAppPath(), "public", "pwa-512x512.png"),
  ];
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  return undefined;
}

function createTray(iconPath) {
  if (tray) return;
  const img = iconPath
    ? nativeImage.createFromPath(iconPath).resize({ width: 16, height: 16 })
    : nativeImage.createEmpty();
  tray = new Tray(img);
  tray.setToolTip("EchoFlow — Powered by Octesy");

  const menu = Menu.buildFromTemplate([
    { label: "Open EchoFlow", click: () => showMainWindow() },
    {
      label: "Quick Capture (Ctrl+Shift+Space)",
      click: () => {
        showMainWindow();
        if (mainWindow && !mainWindow.isDestroyed()) {
          mainWindow.webContents.send("echoflow:quick-capture");
        }
      },
    },
    { type: "separator" },
    {
      label: "Quit EchoFlow",
      click: () => {
        isQuitting = true;
        closeAllPopups();
        stopServer();
        app.quit();
      },
    },
  ]);
  tray.setContextMenu(menu);
  tray.on("click", () => showMainWindow());
}

function registerIpcHandlers() {
  if (ipcRegistered) return;
  ipcRegistered = true;

  ipcMain.on("echoflow:reminder-popup", (_ev, payload) => {
    showDesktopPopupWindow(payload, currentPopupPreloadPath, currentIconPath);
  });

  ipcMain.on("echoflow:reminder-dismiss", (_ev, key) => {
    if (key) closePopupByKey(String(key));
  });

  ipcMain.on("echoflow:popup-button", (_ev, data) => {
    if (!data) return;
    if (data.key) closePopupByKey(String(data.key));
    if (data.action === "open") {
      showMainWindow();
    }
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send("echoflow:reminder-action", data);
    }
  });

  // Auto-launch at login (hidden in tray)
  ipcMain.handle("echoflow:get-auto-launch", () => {
    try {
      const settings = app.getLoginItemSettings({ args: ["--hidden"] });
      return Boolean(settings.openAtLogin);
    } catch {
      return false;
    }
  });

  ipcMain.handle("echoflow:set-auto-launch", (_ev, enabled) => {
    try {
      const openAtLogin = Boolean(enabled);
      app.setLoginItemSettings({
        openAtLogin,
        path: process.execPath,
        args: openAtLogin ? ["--hidden"] : [],
      });
      return openAtLogin;
    } catch {
      return false;
    }
  });

  // Local Markdown Mirror Vault Folder
  ipcMain.handle("echoflow:pick-mirror-folder", async () => {
    const res = await dialog.showOpenDialog(mainWindow || undefined, {
      title: "Select Local Markdown Mirror Folder",
      properties: ["openDirectory", "createDirectory"],
    });
    if (res.canceled || !res.filePaths || res.filePaths.length === 0) {
      return null;
    }
    return res.filePaths[0];
  });

  ipcMain.handle(
    "echoflow:sync-mirror-vault",
    async (_ev, { folderPath, files }) => {
      try {
        if (!folderPath || !Array.isArray(files)) {
          return { ok: false, error: "Invalid mirror folder payload" };
        }
        const rootDir = path.resolve(String(folderPath));
        if (!fs.existsSync(rootDir)) {
          fs.mkdirSync(rootDir, { recursive: true });
        }
        const keepNames = new Set();
        let count = 0;
        for (const file of files) {
          if (!file || !file.filename) continue;
          const safeName = path.basename(String(file.filename));
          if (!safeName.endsWith(".md")) continue;
          const dest = path.resolve(rootDir, safeName);
          if (!dest.startsWith(rootDir + path.sep)) continue;
          fs.writeFileSync(dest, String(file.content || ""), "utf-8");
          keepNames.add(safeName);
          count += 1;
        }
        // Prune stale .md mirror files deleted inside EchoFlow
        for (const existing of fs.readdirSync(rootDir)) {
          if (
            existing.endsWith(".md") &&
            /__[a-z0-9]{4,8}\.md$/i.test(existing) &&
            !keepNames.has(existing)
          ) {
            try {
              fs.unlinkSync(path.join(rootDir, existing));
            } catch {
              // Ignore single file cleanup errors
            }
          }
        }
        return { ok: true, count };
      } catch (err) {
        return {
          ok: false,
          error: err instanceof Error ? err.message : "Failed to mirror files",
        };
      }
    },
  );

  // In-app updater IPC (electron-updater via GitHub Releases)
  if (autoUpdater) {
    autoUpdater.autoDownload = true;
    autoUpdater.autoInstallOnAppQuit = true;
    autoUpdater.on("update-downloaded", (info) => {
      updateDownloaded = true;
      if (Notification.isSupported()) {
        try {
          new Notification({
            title: `EchoFlow v${info?.version || ""} is ready`,
            body: "Open Settings → About and click Install & Restart, or quit EchoFlow to update automatically.",
          }).show();
        } catch {
          // Ignore notification failure
        }
      }
    });
    autoUpdater.on("error", () => {
      // Prevent unhandled updater error dialogs when offline
    });
  }

  ipcMain.handle("echoflow:check-updates", async () => {
    if (!autoUpdater || !app.isPackaged) {
      return { supported: false };
    }
    try {
      const result = await autoUpdater.checkForUpdates();
      const rawLatest = result?.updateInfo?.version || app.getVersion();
      const latest = String(rawLatest).replace(/^v/i, "");
      const current = String(app.getVersion()).replace(/^v/i, "");
      const updateAvailable = isNewerVersion(latest, current);
      return {
        supported: true,
        updateAvailable,
        downloaded: updateDownloaded,
        version: latest,
      };
    } catch (err) {
      return {
        supported: true,
        error: err instanceof Error ? err.message : "Update check failed",
      };
    }
  });

  ipcMain.handle("echoflow:install-update", () => {
    if (autoUpdater && updateDownloaded) {
      isQuitting = true;
      closeAllPopups();
      stopServer();
      autoUpdater.quitAndInstall(false, true);
    }
  });
}

async function createWindow() {
  // CRITICAL: Set embedded production flags BEFORE requiring server.bundle.cjs
  const appRoot = path.join(__dirname, "..");
  process.env.ECHOFLOW_EMBEDDED = "1";
  process.env.NODE_ENV = "production";
  process.env.APP_ROOT = appRoot;
  process.env.ECHOFLOW_DIST_DIR = resolveDistDir();
  process.env.ECHOFLOW_DATA_DIR = path.join(
    app.getPath("userData"),
    "sync-data",
  );

  if (!serverInstance) {
    const bundlePath = resolveBundledServerEntry();
    if (!bundlePath) {
      throw new Error(
        "Missing compiled server.bundle.cjs. Run npm run desktop:exe or npm run desktop:server first.",
      );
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
      throw new Error("server.bundle.cjs did not export startEchoFlowServer");
    }

    const { server, port } = await startFn(DESKTOP_DEFAULT_PORT);
    serverInstance = server;
    process.env.ECHOFLOW_ACTIVE_PORT = String(port);
  }

  const activePort =
    Number(process.env.ECHOFLOW_ACTIVE_PORT) || DESKTOP_DEFAULT_PORT;
  const { mainPreloadPath, popupPreloadPath } = ensurePreloadScripts();
  const iconPath = resolveIconPath();
  currentPopupPreloadPath = popupPreloadPath;
  currentIconPath = iconPath;

  registerIpcHandlers();

  const launchedHidden = process.argv.includes("--hidden");

  mainWindow = new BrowserWindow({
    width: 1320,
    height: 860,
    minWidth: 960,
    minHeight: 620,
    title: "EchoFlow — Powered by Octesy",
    icon: iconPath,
    autoHideMenuBar: true,
    show: !launchedHidden,
    backgroundColor: "#0B0D10",
    webPreferences: {
      preload: mainPreloadPath,
      contextIsolation: true,
      nodeIntegration: false,
      backgroundThrottling: false,
    },
  });

  // Open external links in the system browser instead of a blank Electron window
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//i.test(url)) {
      void shell.openExternal(url);
    }
    return { action: "deny" };
  });

  createTray(iconPath);

  // Global Quick Capture Hotkey (Ctrl+Shift+Space)
  try {
    globalShortcut.unregister("CommandOrControl+Shift+Space");
    globalShortcut.register("CommandOrControl+Shift+Space", () => {
      showMainWindow();
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.send("echoflow:quick-capture");
      }
    });
  } catch {
    // Ignore global shortcut registration conflicts
  }

  mainWindow.on("close", (event) => {
    if (!isQuitting) {
      event.preventDefault();
      mainWindow.hide();
      if (!trayHintShown && Notification.isSupported()) {
        trayHintShown = true;
        try {
          new Notification({
            title: "EchoFlow stays active in System Tray",
            body: "Scheduled reminder popups will keep firing. Right-click the tray icon to quit.",
          }).show();
        } catch {
          // Ignore tray notification failure
        }
      }
    }
  });

  mainWindow.on("closed", () => {
    mainWindow = null;
  });

  await mainWindow.loadURL(`http://127.0.0.1:${activePort}`);
}

app.whenReady().then(() => {
  if (!gotLock) return;
  createWindow().catch((err) => {
    showFatalAndExit("EchoFlow Failed to Start", err);
  });
});

app.on("before-quit", () => {
  isQuitting = true;
  globalShortcut.unregisterAll();
  closeAllPopups();
  if (tray) {
    try {
      tray.destroy();
    } catch {
      // Ignore tray destroy error
    }
    tray = null;
  }
  stopServer();
});

app.on("window-all-closed", () => {
  if (isQuitting && process.platform !== "darwin") {
    app.quit();
  }
});

app.on("activate", () => {
  if (!mainWindow || mainWindow.isDestroyed()) {
    createWindow().catch((err) => {
      showFatalAndExit("EchoFlow Failed to Start", err);
    });
  } else {
    showMainWindow();
  }
});
