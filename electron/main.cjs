const { app, BrowserWindow } = require("electron");
const path = require("path");

let mainWindow = null;
let serverInstance = null;

// Prevent multiple hidden background instances of EchoFlow
const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
  process.exit(0);
}

app.on("second-instance", () => {
  if (mainWindow) {
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.focus();
  }
});

function stopServer() {
  if (!serverInstance) return;
  try {
    // Force-close Express HTTP keep-alive sockets so EchoFlow.exe exits immediately
    if (typeof serverInstance.closeAllConnections === "function") {
      serverInstance.closeAllConnections();
    }
    serverInstance.close();
  } catch {
    // Ignore close errors during shutdown
  }
  serverInstance = null;
}

async function createWindow() {
  process.env.NODE_ENV = "production";
  process.env.ECHOFLOW_EMBEDDED = "1";
  process.env.HOST = "127.0.0.1";
  process.env.PORT = "41735";
  process.env.ECHOFLOW_DIST_DIR = path.join(__dirname, "..", "dist");
  process.env.ECHOFLOW_DATA_DIR = app.getPath("userData");

  const { startServer } = require("./server.bundle.cjs");
  const { server, port } = await startServer();
  serverInstance = server;

  mainWindow = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 900,
    minHeight: 600,
    title: "EchoFlow",
    icon: path.join(__dirname, "..", "public", "pwa-512x512.png"),
    autoHideMenuBar: true,
    backgroundColor: "#0B0D10",
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  mainWindow.on("closed", () => {
    mainWindow = null;
  });

  await mainWindow.loadURL(`http://127.0.0.1:${port}`);
}

app.whenReady().then(createWindow);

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
