const { app, BrowserWindow } = require("electron");
const path = require("path");

let serverInstance = null;

async function createWindow() {
  // Configure embedded Express server before requiring the bundle
  process.env.NODE_ENV = "production";
  process.env.ECHOFLOW_EMBEDDED = "1";
  process.env.HOST = "127.0.0.1";
  process.env.PORT = "41735";
  process.env.ECHOFLOW_DIST_DIR = path.join(__dirname, "..", "dist");
  process.env.ECHOFLOW_DATA_DIR = app.getPath("userData");

  const { startServer } = require("./server.bundle.cjs");
  const { server, port } = await startServer();
  serverInstance = server;

  const win = new BrowserWindow({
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

  await win.loadURL(`http://127.0.0.1:${port}`);
}

app.whenReady().then(createWindow);

app.on("window-all-closed", () => {
  if (serverInstance) serverInstance.close();
  if (process.platform !== "darwin") app.quit();
});
