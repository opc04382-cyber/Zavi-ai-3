const { app, BrowserWindow, Menu, ipcMain, shell } = require("electron");
const fs = require("node:fs");
const path = require("node:path");
const { isAllowedExternalUrl, getLocalDevUrl, createNavigationPolicy, isTrustedSender } = require("./navigation-policy.cjs");

const APP_NAME = "Faizan Service";
const APP_ID = "com.faizanservice.desktop";

app.setName(APP_NAME);
if (process.platform === "win32") {
  app.setAppUserModelId(APP_ID);
}

let mainWindow = null;
const distIndexPath = path.join(__dirname, "../dist/index.html");
const devServerUrl = getLocalDevUrl(process.env.ELECTRON_RENDERER_URL, app.isPackaged);
const isTrustedNavigation = createNavigationPolicy(distIndexPath, devServerUrl);

function openExternalSafely(url) {
  return shell.openExternal(url).then(() => true, () => false);
}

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

function buildAppMenu() {
  const isDev = Boolean(devServerUrl);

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
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 960,
    minHeight: 640,
    title: APP_NAME,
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
      void openExternalSafely(url);
    }
    return { action: "deny" };
  });

  mainWindow.webContents.on("will-navigate", (event, url) => {
    const target = typeof url === "string" ? url : event.url;
    if (isTrustedNavigation(target)) return;
    event.preventDefault();
    if (isAllowedExternalUrl(target)) void openExternalSafely(target);
  });

  mainWindow.webContents.on("will-redirect", (event, url) => {
    const target = typeof url === "string" ? url : event.url;
    if (!isTrustedNavigation(target)) event.preventDefault();
  });

  if (devServerUrl) {
    void mainWindow.loadURL(devServerUrl.href);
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
    ipcMain.handle("faizan:open-external", async (event, url) => {
      if (!mainWindow || mainWindow.isDestroyed() ||
          !isTrustedSender(event, mainWindow.webContents, isTrustedNavigation) ||
          !isAllowedExternalUrl(url)) return false;
      return openExternalSafely(url);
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
