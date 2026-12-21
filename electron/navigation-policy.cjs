const { pathToFileURL } = require("node:url");

function parseUrl(value) {
  if (typeof value !== "string" || !value.trim()) return null;
  try {
    return new URL(value);
  } catch {
    return null;
  }
}

function isAllowedExternalUrl(value) {
  const url = parseUrl(value);
  return Boolean(url && ["http:", "https:", "mailto:"].includes(url.protocol)
    && !url.username && !url.password);
}

function getLocalDevUrl(value, isPackaged) {
  if (isPackaged) return null;
  const url = parseUrl(value);
  return url && ["http:", "https:"].includes(url.protocol)
    && ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)
    && !url.username && !url.password ? url : null;
}

function createNavigationPolicy(distIndexPath, devServerUrl) {
  const appUrl = pathToFileURL(distIndexPath);
  return function isTrustedNavigation(value) {
    const url = parseUrl(value);
    if (!url || url.username || url.password) return false;
    if (devServerUrl) {
      return ["http:", "https:"].includes(url.protocol)
        && url.origin === devServerUrl.origin;
    }
    return url.protocol === "file:" && url.host === appUrl.host
      && url.pathname === appUrl.pathname;
  };
}

function isTrustedSender(event, webContents, isTrustedNavigation) {
  if (!event || !webContents || event.sender !== webContents) return false;
  const frame = event.senderFrame;
  return Boolean(frame && frame === webContents.mainFrame
    && isTrustedNavigation(frame.url));
}

module.exports = { isAllowedExternalUrl, getLocalDevUrl, createNavigationPolicy, isTrustedSender };
