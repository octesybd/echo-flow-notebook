const {
  app,
  BrowserWindow,
  Tray,
  Menu,
  nativeImage,
  dialog,
} = require("electron");
const fs = require("fs");
const path = require("path");

let mainWindow = null;
let serverInstance = null;
let tray = null;
let isQuitting = false;
let trayHintShown = false;

// Prevent multiple hidden background instances
const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
  process.exit(0);
}

// Allow Web Audio startup chime and notification tones to play automatically without a click
app.commandLine.appendSwitch("autoplay-policy", "no-user-gesture-required");

// Ensure Windows 10/11 displays native desktop reminder notifications reliably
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
      `Missing server bundle at:\n${bundlePath}\n\nRun "npm run desktop:exe" to rebuild.`,
    );
  }
  if (!fs.existsSync(path.join(distDir, "index.html"))) {
    throw new Error(`Missing built frontend at:\n${distDir}`);
  }

  process.env.NODE_ENV = "production";
  process.env.ECHOFLOW_EMBEDDED = "1";
  process.env.HOST = "127.0.0.1";
  process.env.PORT = "41735";
  process.env.ECHOFLOW_DIST_DIR = distDir;
  process.env.ECHOFLOW_DATA_DIR = app.getPath("userData");

  const { startServer } = require(bundlePath);
  if (typeof startServer !== "function") {
    throw new Error(
      'server.bundle.cjs did not export startServer(). Make sure server.ts has "export async function startServer()".',
    );
  }

  const { server, port } = await startServer();
  serverInstance = server;

  createTray(iconPath);

  mainWindow = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 900,
    minHeight: 600,
    center: true,
    show: false,
    title: "EchoFlow",
    icon: fs.existsSync(iconPath) ? iconPath : undefined,
    autoHideMenuBar: true,
    backgroundColor: "#0B0D10",
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      backgroundThrottling: false,
    },
  });

  mainWindow.once("ready-to-show", () => {
    showMainWindow();
  });

  // Minimize to Windows System Tray instead of quitting on close
  mainWindow.on("close", (event) => {
    if (!isQuitting) {
      event.preventDefault();
      mainWindow.hide();
      if (tray && process.platform === "win32" && !trayHintShown) {
        trayHintShown = true;
        tray.displayBalloon({
          title: "EchoFlow is running in the background",
          content:
            "Reminders & alerts stay active. Click the tray icon to reopen, or right-click → Quit EchoFlow to exit.",
        });
      }
    }
  });

  mainWindow.webContents.on("did-fail-load", (_event, code, desc, url) => {
    showFatalAndExit(
      "EchoFlow failed to load page",
      `Code ${code}: ${desc}\nURL: ${url}`,
    );
  });

  mainWindow.on("closed", () => {
    mainWindow = null;
  });

  // Clear old PWA service-worker and HTTP caches so updated builds show immediately
  // (keeps IndexedDB notes and localStorage profile/colors untouched)
  try {
    await mainWindow.webContents.session.clearCache();
    await mainWindow.webContents.session.clearStorageData({
      storages: ["serviceworkers", "cachestorage"],
    });
  } catch {
    // Ignore cache clear failures
  }

  await mainWindow.loadURL(`http://127.0.0.1:${port}`);
  if (mainWindow && !mainWindow.isVisible()) {
    showMainWindow();
  }
}

process.on("uncaughtException", (err) =>
  showFatalAndExit("EchoFlow Startup Error", err),
);
process.on("unhandledRejection", (err) =>
  showFatalAndExit("EchoFlow Startup Error", err),
);

app
  .whenReady()
  .then(createWindow)
  .catch((err) => showFatalAndExit("EchoFlow Failed to Start", err));

app.on("before-quit", () => {
  isQuitting = true;
  stopServer();
  if (tray) {
    tray.destroy();
    tray = null;
  }
});

app.on("window-all-closed", () => {
  if (isQuitting) {
    stopServer();
    if (process.platform !== "darwin") {
      app.quit();
      setTimeout(() => app.exit(0), 250).unref();
    }
  }
});
