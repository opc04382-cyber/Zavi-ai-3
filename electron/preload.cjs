const { contextBridge, ipcRenderer } = require("electron");

const versionArg = process.argv.find((arg) =>
  arg.startsWith("--faizan-app-version="),
);
const appVersion = versionArg
  ? versionArg.slice("--faizan-app-version=".length)
  : "1.0.0";

const desktopBridge = {
  isDesktop: true,
  platform: process.platform,
  appName: "ZAVI AI",
  appVersion,
  openExternal: (url) => ipcRenderer.invoke("faizan:open-external", url),
};

contextBridge.exposeInMainWorld("faizanDesktop", desktopBridge);
contextBridge.exposeInMainWorld("zaviDesktop", desktopBridge);
