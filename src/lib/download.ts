import { notifyApp } from "./notify";
import { verifyLatestWindowsRelease } from "./releaseService";

const AUTO_DOWNLOAD_FLAG_KEY = "zavi.download.autoStartPending";

export function consumeAutoDownloadFlag(): boolean {
  try {
    const pending = window.sessionStorage.getItem(AUTO_DOWNLOAD_FLAG_KEY);
    if (pending === "1") {
      window.sessionStorage.removeItem(AUTO_DOWNLOAD_FLAG_KEY);
      return true;
    }
  } catch {
    // Ignore storage errors
  }
  return false;
}

export function startVerifiedInstallerDownload(
  downloadUrl: string,
  fileName: string,
): boolean {
  try {
    if (!downloadUrl.startsWith("https://")) {
      notifyApp("Download URL could not be verified.", "error");
      return false;
    }

    if (window.zaviDesktop?.isDesktop) {
      void window.zaviDesktop.openExternal(downloadUrl);
      notifyApp(`Opening ${fileName} download in your browser...`, "info");
      return true;
    }

    const link = document.createElement("a");
    link.href = downloadUrl;
    link.download = fileName;
    link.rel = "noopener noreferrer";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    notifyApp(`Downloading ${fileName} for Windows (64-bit)...`, "success");
    return true;
  } catch {
    notifyApp("Download could not start. Please retry.", "error");
    return false;
  }
}

export function triggerWindowsDownload(_source: string): boolean {
  try {
    if (window.zaviDesktop?.isDesktop) {
      notifyApp(
        `Zavi AI Desktop v${window.zaviDesktop.appVersion} is installed and running on Windows.`,
        "success",
      );
      return true;
    }

    try {
      window.sessionStorage.setItem(AUTO_DOWNLOAD_FLAG_KEY, "1");
    } catch {
      // Ignore storage errors
    }

    if (window.location.hash !== "#download") {
      window.location.hash = "#download";
    } else {
      void verifyLatestWindowsRelease(true).then((result) => {
        if (result.status === "verified") {
          startVerifiedInstallerDownload(result.downloadUrl, result.assetName);
        } else {
          notifyApp(
            "Official Windows installer is awaiting release verification.",
            "info",
          );
        }
      });
    }

    return true;
  } catch {
    notifyApp("Unable to open the download page. Please retry.", "error");
    return false;
  }
}
