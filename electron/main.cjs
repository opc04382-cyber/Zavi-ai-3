const { app, BrowserWindow, Menu, ipcMain, shell } = require("electron");
const fs = require("node:fs");
const path = require("node:path");

const APP_NAME = "ZAVI AI";
const APP_ID = "com.faizanservice.desktop";
const IS_PREVIEW = process.argv.includes("--zavi-preview");

// Preserve the previous Electron user-data location while changing the visible name.
app.setName(APP_NAME);
app.setPath("userData", path.join(app.getPath("appData"), IS_PREVIEW ? "ZAVI AI Preview" : "Faizan Service"));
if (process.platform === "win32") {
  app.setAppUserModelId(IS_PREVIEW ? `${APP_ID}.preview` : APP_ID);
}

let mainWindow = null;

function resolveAppIcon() {
  const icoPath = path.join(__dirname, "../build/icon.ico");
  const pngPath = path.join(__dirname, "../build/icon.png");

  if (process.platform === "win32" && fs.existsSync(icoPath)) {
    return icoPath;
  }
  if (fs.existsSync(pngPath)) {
    return pngPath;
  }
  return undefined;
}

function isAllowedExternalUrl(targetUrl) {
  try {
    const parsed = new URL(targetUrl);
    return (
      parsed.protocol === "https:" ||
      parsed.protocol === "http:" ||
      parsed.protocol === "mailto:"
    );
  } catch {
    return false;
  }
}

function buildAppMenu() {
  const isDev = Boolean(process.env.ELECTRON_RENDERER_URL);

  const template = [
    {
      label: "File",
      submenu: [
        {
          label: "Desktop Workspace",
          click: () => {
            if (mainWindow && !mainWindow.isDestroyed()) {
              mainWindow.webContents.executeJavaScript(
                'window.location.hash = "#app";',
              );
            }
          },
        },
        {
          label: "Reload",
          accelerator: "CmdOrCtrl+R",
          click: () => mainWindow?.webContents.reload(),
        },
        { type: "separator" },
        {
          label: "Exit",
          accelerator: "Alt+F4",
          click: () => app.quit(),
        },
      ],
    },
    {
      label: "Edit",
      submenu: [
        { role: "undo" },
        { role: "redo" },
        { type: "separator" },
        { role: "cut" },
        { role: "copy" },
        { role: "paste" },
        { role: "selectAll" },
      ],
    },
    {
      label: "View",
      submenu: [
        { role: "resetZoom" },
        { role: "zoomIn" },
        { role: "zoomOut" },
        { type: "separator" },
        { role: "togglefullscreen" },
        ...(isDev
          ? [{ type: "separator" }, { role: "toggleDevTools" }]
          : []),
      ],
    },
    {
      label: "Help",
      submenu: [
        {
          label: "Website Home",
          click: () => {
            if (mainWindow && !mainWindow.isDestroyed()) {
              mainWindow.webContents.executeJavaScript(
                'window.location.hash = "#home";',
              );
            }
          },
        },
        {
          label: "Check Windows Updates & Releases",
          click: () => {
            if (mainWindow && !mainWindow.isDestroyed()) {
              mainWindow.webContents.executeJavaScript(
                'window.location.hash = "#download";',
              );
            }
          },
        },
        {
          label: "Owner Admin Panel",
          click: () => {
            if (mainWindow && !mainWindow.isDestroyed()) {
              mainWindow.webContents.executeJavaScript(
                'window.location.hash = "#super-admin";',
              );
            }
          },
        },
      ],
    },
  ];

  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

function createMainWindow() {
  const distIndexPath = path.join(__dirname, "../dist/index.html");
  const devServerUrl = process.env.ELECTRON_RENDERER_URL;

  mainWindow = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 960,
    minHeight: 640,
    title: IS_PREVIEW ? `${APP_NAME} — Preview` : APP_NAME,
    backgroundColor: "#000000",
    icon: resolveAppIcon(),
    show: false,
    autoHideMenuBar: false,
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      additionalArguments: [`--faizan-app-version=${app.getVersion()}`],
    },
  });

  mainWindow.once("ready-to-show", () => {
    mainWindow?.show();
  });

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (isAllowedExternalUrl(url)) {
      void shell.openExternal(url);
    }
    return { action: "deny" };
  });

  mainWindow.webContents.on("will-navigate", (event, url) => {
    const isFileUrl = url.startsWith("file://");
    const isLocalDev = Boolean(devServerUrl && url.startsWith(devServerUrl));
    if (!isFileUrl && !isLocalDev) {
      event.preventDefault();
      if (isAllowedExternalUrl(url)) {
        void shell.openExternal(url);
      }
    }
  });

  if (devServerUrl) {
    void mainWindow.loadURL(devServerUrl);
  } else {
    void mainWindow.loadFile(distIndexPath, { hash: "#app" }).catch((err) => {
      console.error("Failed to load production bundle:", distIndexPath, err);
    });
  }

  mainWindow.on("closed", () => {
    mainWindow = null;
  });
}

const gotSingleInstanceLock = app.requestSingleInstanceLock();

if (!gotSingleInstanceLock) {
  app.quit();
} else {
  app.on("second-instance", () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) {
        mainWindow.restore();
      }
      mainWindow.focus();
    }
  });

  app.whenReady().then(() => {
    ipcMain.handle("faizan:open-external", async (_event, url) => {
      if (typeof url === "string" && isAllowedExternalUrl(url)) {
        await shell.openExternal(url);
        return true;
      }
      return false;
    });

    buildAppMenu();
    createMainWindow();

    app.on("activate", () => {
      if (BrowserWindow.getAllWindows().length === 0) {
        createMainWindow();
      }
    });
  });

  app.on("window-all-closed", () => {
    if (process.platform !== "darwin") {
      app.quit();
    }
  });
}
