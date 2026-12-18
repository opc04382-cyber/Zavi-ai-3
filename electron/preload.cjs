const { contextBridge, ipcRenderer } = require("electron");

const versionArg = process.argv.find((arg) =>
  arg.startsWith("--zavi-app-version="),
);
const appVersion = versionArg
  ? versionArg.slice("--zavi-app-version=".length)
  : "1.0.0";

contextBridge.exposeInMainWorld("zaviDesktop", {
  isDesktop: true,
  platform: process.platform,
  appName: "Zavi AI",
  appVersion,
  openExternal: (url) => ipcRenderer.invoke("zavi:open-external", url),
});
