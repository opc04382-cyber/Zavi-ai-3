import { WINDOWS_INSTALLER_DOWNLOAD_URL } from "../config/integrations";

const FALLBACK_GUIDE_FILE_NAME = "faizan-service-windows-setup.txt";

function triggerFallbackGuideDownload() {
  const fileBody = [
    "Faizan Service - Windows Download Package",
    "Version: Gen 3",
    "",
    "Installer abhi configure nahi hua.",
    "Agar .exe required ho to owner support se contact karein.",
    "",
    "Support Email: support@faizanservice.com",
    "WhatsApp Channel: https://whatsapp.com/channel/0029Vb7xmNY9WtBy6r5igW0y",
    "",
    "Steps:",
    "1) Is file ko save karein.",
    "2) Support se latest installer link request karein.",
    "3) Installer run karke setup complete karein.",
  ].join("\n");

  const blob = new Blob([fileBody], { type: "text/plain;charset=utf-8" });
  const objectUrl = URL.createObjectURL(blob);

  const anchor = document.createElement("a");
  anchor.href = objectUrl;
  anchor.download = FALLBACK_GUIDE_FILE_NAME;

  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(objectUrl);
}

export function triggerWindowsDownload(_source: string): boolean {
  try {
    if (WINDOWS_INSTALLER_DOWNLOAD_URL) {
      window.location.href = WINDOWS_INSTALLER_DOWNLOAD_URL;
      return true;
    }

    triggerFallbackGuideDownload();
    return true;
  } catch {
    return false;
  }
}
