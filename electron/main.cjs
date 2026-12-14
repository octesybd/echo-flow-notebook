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
} = require("electron");
const fs = require("fs");
const path = require("path");

let mainWindow = null;
let serverInstance = null;
let tray = null;
let isQuitting = false;
let trayHintShown = false;

const popupWindows = new Map();

// Prevent multiple hidden background instances
const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
  process.exit(0);
}

// Allow Web Audio chimes and keep reminder timers running reliably in tray/background
app.commandLine.appendSwitch("autoplay-policy", "no-user-gesture-required");
app.commandLine.appendSwitch("disable-renderer-backgrounding");
app.commandLine.appendSwitch("disable-background-timer-throttling");

if (process.platform === "win32") {
  app.setAppUserModelId("com.octesy.echoflow");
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

  // Cap simultaneous popups to 3 oldest-evicted
  if (popupWindows.size >= 3) {
    const oldestKey = popupWindows.keys().next().value;
    if (oldestKey) closePopupByKey(oldestKey);
  }

  const hasPreview = Boolean(payload.preview && String(payload.preview).trim());
  const winHeight = hasPreview ? 172 : 138;
  const winWidth = 376;

  const popupWin = new BrowserWindow({
    width: winWidth,
    height: winHeight,
    frame: false,
    resizable: false,
    movable: false,
    minimizable: false,
    maximizable: false,
    skipTaskbar: true,
    alwaysOnTop: true,
    focusable: true,
    show: false,
    icon: fs.existsSync(iconPath) ? iconPath : undefined,
    webPreferences: {
      preload: popupPreloadPath,
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });

  popupWin.setAlwaysOnTop(true, "screen-saver");
  popupWin.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });

  const html = buildPopupHtml(payload);
  popupWin.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(html)}`);

  popupWin.once("ready-to-show", () => {
    if (popupWin.isDestroyed()) return;
    popupWindows.set(payload.key, popupWin);
    layoutPopups();
    popupWin.showInactive();
  });

  popupWin.on("closed", () => {
    popupWindows.delete(payload.key);
    layoutPopups();
  });

  // Also send an OS Action Center toast as a subtle backup
  try {
    if (Notification.isSupported()) {
      const osToast = new Notification({
        title:
          payload.phase === "due"
            ? "EchoFlow Reminder Due"
            : "EchoFlow Upcoming Reminder",
        body: payload.title || "Scheduled Reminder",
        silent: true,
      });
      osToast.on("click", () => {
        showMainWindow();
        if (mainWindow && !mainWindow.isDestroyed()) {
          mainWindow.webContents.send("echoflow:reminder-action", {
            key: payload.key,
            noteId: payload.noteId,
            action: "open",
          });
        }
        closePopupByKey(payload.key);
      });
      osToast.show();
    }
  } catch {
    // Ignore native OS toast error; custom floating popup already displays
  }
}

function createTray(iconPath) {
  if (tray) return;
  const trayImg = fs.existsSync(iconPath)
    ? nativeImage.createFromPath(iconPath).resize({ width: 16, height: 16 })
    : nativeImage.createEmpty();

  tray = new Tray(trayImg);
  tray.setToolTip("EchoFlow — Running in background");

  const contextMenu = Menu.buildFromTemplate([
    { label: "Open EchoFlow", click: showMainWindow },
    { type: "separator" },
    {
      label: "Quit EchoFlow",
      click: () => {
        isQuitting = true;
        app.quit();
      },
    },
  ]);

  tray.setContextMenu(contextMenu);
  tray.on("click", showMainWindow);
  tray.on("double-click", showMainWindow);
}

async function createWindow() {
  const distDir = path.join(__dirname, "..", "dist");
  const bundlePath = path.join(__dirname, "server.bundle.cjs");
  const iconPath = path.join(__dirname, "..", "public", "pwa-512x512.png");

  if (!fs.existsSync(bundlePath)) {
    throw new Error(
      `Missing bundled server at ${bundlePath}. Run "npm run desktop:exe" to build first.`,
    );
  }
  if (!fs.existsSync(distDir)) {
    throw new Error(
      `Missing built frontend at ${distDir}. Run "npm run build" first.`,
    );
  }

  const { mainPreloadPath, popupPreloadPath } = ensurePreloadScripts();

  // Start local offline Express server on an available loopback port
  process.env.NODE_ENV = "production";
  process.env.ECHOFLOW_EMBEDDED = "1";
  process.env.ECHOFLOW_DIST_DIR = distDir;
  process.env.ECHOFLOW_DATA_DIR = path.join(
    app.getPath("userData"),
    "echoflow-sync",
  );
  process.env.PORT = "0";

  const serverModule = require(bundlePath);
  const startFn =
    serverModule.startEchoFlowServer ||
    serverModule.default?.startEchoFlowServer;
  if (typeof startFn !== "function") {
    throw new Error("server.bundle.cjs did not export startEchoFlowServer");
  }
  const started = await startFn(0);
  serverInstance = started.server;
  const baseUrl = `http://127.0.0.1:${started.port}`;

  ipcMain.on("echoflow:reminder-popup", (_event, payload) => {
    showDesktopPopupWindow(payload, popupPreloadPath, iconPath);
  });

  ipcMain.on("echoflow:reminder-dismiss", (_event, key) => {
    if (key) closePopupByKey(key);
  });

  ipcMain.on("echoflow:popup-button", (_event, data) => {
    if (!data || !data.key) return;
    closePopupByKey(data.key);
    if (data.action === "open") {
      showMainWindow();
    }
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send("echoflow:reminder-action", data);
    }
  });

  createTray(iconPath);

  mainWindow = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 920,
    minHeight: 640,
    show: false,
    title: "EchoFlow — Powered by Octesy",
    icon: fs.existsSync(iconPath) ? iconPath : undefined,
    webPreferences: {
      preload: mainPreloadPath,
      contextIsolation: true,
      nodeIntegration: false,
      backgroundThrottling: false,
    },
  });

  mainWindow.setMenuBarVisibility(false);
  mainWindow.once("ready-to-show", () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.show();
    }
  });

  // Closing the window hides it to System Tray instead of killing reminder timers
  mainWindow.on("close", (event) => {
    if (!isQuitting) {
      event.preventDefault();
      mainWindow.hide();
      if (!trayHintShown && tray && process.platform === "win32") {
        trayHintShown = true;
        try {
          tray.displayBalloon({
            title: "EchoFlow is running in background",
            content:
              "Reminders will pop up right on your screen. Right-click the tray icon to Quit.",
          });
        } catch {
          // Ignore balloon errors
        }
      }
    }
  });

  mainWindow.on("closed", () => {
    mainWindow = null;
  });

  await mainWindow.loadURL(baseUrl);
}

app.whenReady().then(() => {
  createWindow().catch((err) =>
    showFatalAndExit("EchoFlow Failed to Start", err),
  );
});

app.on("activate", () => {
  if (!mainWindow || mainWindow.isDestroyed()) {
    createWindow().catch((err) =>
      showFatalAndExit("EchoFlow Failed to Start", err),
    );
  } else {
    showMainWindow();
  }
});

app.on("before-quit", () => {
  isQuitting = true;
  for (const win of popupWindows.values()) {
    if (win && !win.isDestroyed()) win.destroy();
  }
  popupWindows.clear();
  stopServer();
});

app.on("window-all-closed", () => {
  if (isQuitting) {
    stopServer();
    app.quit();
  }
});
