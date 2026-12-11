const { app, BrowserWindow, dialog } = require("electron");
const fs = require("fs");
const path = require("path");

let mainWindow = null;
let serverInstance = null;

// Prevent multiple hidden background instances
const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
  process.exit(0);
}

// Allow Web Audio startup chime and notification tones to play automatically without a click
app.commandLine.appendSwitch("autoplay-policy", "no-user-gesture-required");

app.on("second-instance", () => {
  if (mainWindow) {
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.show();
    mainWindow.focus();
  }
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
  stopServer();
  app.exit(1);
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
    },
  });

  mainWindow.once("ready-to-show", () => {
    if (mainWindow) {
      mainWindow.show();
      mainWindow.focus();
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
    mainWindow.show();
    mainWindow.focus();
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
  stopServer();
});

app.on("window-all-closed", () => {
  stopServer();
  if (process.platform !== "darwin") {
    app.quit();
    setTimeout(() => app.exit(0), 250).unref();
  }
});
