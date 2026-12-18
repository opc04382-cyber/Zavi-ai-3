import { useCallback, useEffect, useState } from "react";
import {
  consumeAutoDownloadFlag,
  startVerifiedInstallerDownload,
} from "../lib/download";
import {
  formatFileSize,
  formatReleaseDate,
  getActiveReleaseConfig,
  type ReleaseVerificationResult,
  verifyLatestWindowsRelease,
} from "../lib/releaseService";
import logoUrl from "../assets/faizan-service-logo.svg";

type DownloadPageProps = {
  onBackHome: () => void;
};

const installHighlights = [
  {
    title: "One-Click Desktop Setup",
    description:
      "Self-contained Windows installer with everything included. No extra runtimes or additional software needed.",
  },
  {
    title: "Desktop & Start Menu Shortcuts",
    description:
      "Creates clean Zavi AI shortcuts on your Desktop and Start Menu so you can launch it anytime.",
  },
  {
    title: "Launch Right After Install",
    description:
      "Keep the launch option checked on the final setup screen to open Zavi AI immediately.",
  },
  {
    title: "Standard Windows Uninstall",
    description:
      "Manage or remove Zavi AI cleanly at any time from Windows Settings under Installed apps.",
  },
];

const systemRequirements = [
  { label: "Operating System", value: "Windows 10 or Windows 11 (64-bit)" },
  { label: "Architecture", value: "x64 (64-bit PC)" },
  { label: "Memory", value: "4 GB RAM or higher recommended" },
  { label: "Storage Space", value: "350 MB free disk space" },
  { label: "Audio & Network", value: "Microphone and internet connection" },
];

export function DownloadPage({ onBackHome }: DownloadPageProps) {
  const [isChecking, setIsChecking] = useState(true);
  const [release, setRelease] = useState<ReleaseVerificationResult | null>(null);
  const [hasAutoStarted, setHasAutoStarted] = useState(false);

  const releaseConfig = getActiveReleaseConfig();
  const isDesktopApp = Boolean(window.zaviDesktop?.isDesktop);
  const installedVersion = window.zaviDesktop?.appVersion;

  const checkRelease = useCallback(async (forceRefresh: boolean) => {
    setIsChecking(true);
    const result = await verifyLatestWindowsRelease(forceRefresh);
    setRelease(result);
    setIsChecking(false);

    if (
      result.status === "verified" &&
      !window.zaviDesktop?.isDesktop &&
      consumeAutoDownloadFlag()
    ) {
      setHasAutoStarted(true);
      startVerifiedInstallerDownload(result.downloadUrl, result.assetName);
    }
  }, []);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
    void checkRelease(false);
  }, [checkRelease]);

  const activeVersion =
    release?.status === "verified"
      ? release.version
      : `v${releaseConfig.appVersion}`;

  return (
    <main className="relative z-10 min-h-screen pt-28 pb-20 px-4 sm:px-6">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 h-[420px] bg-[radial-gradient(ellipse_at_top,rgba(88,207,224,0.12),transparent_70%)]"
      />

      <div className="relative mx-auto max-w-5xl space-y-12">
        <div className="text-center space-y-5">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.18em] text-[#a6ecf5]">
            <span className="size-1.5 rounded-full bg-[#58cfe0]" />
            Official Windows Distribution
          </div>

          <div className="flex flex-col items-center gap-4">
            <div className="flex size-16 items-center justify-center rounded-2xl border border-white/15 bg-white/[0.04] shadow-[0_20px_50px_-15px_rgba(88,207,224,0.35)]">
              <img
                src={logoUrl}
                alt="Zavi AI icon"
                className="size-10 object-contain"
              />
            </div>

            <h1 className="bg-[linear-gradient(to_bottom,#ffffff,#ffffff_55%,rgba(255,255,255,0.6))] bg-clip-text text-[clamp(2.2rem,5vw,3.75rem)] font-semibold leading-[1.06] tracking-[-0.04em] text-transparent">
              Download Zavi AI for Windows
            </h1>
          </div>

          <p className="mx-auto max-w-2xl text-base leading-relaxed text-[#a1a1a6] sm:text-lg">
            The AI character that lives inside your Windows PC. Install once,
            launch from your Desktop or Start Menu, and talk naturally anytime.
          </p>

          {isDesktopApp ? (
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-500/10 px-4 py-1.5 text-xs font-semibold text-emerald-200">
              <span className="size-2 rounded-full bg-emerald-400" />
              Running Zavi AI Desktop v{installedVersion} on Windows
            </div>
          ) : null}
        </div>

        <section
          aria-label="Official Windows Installer Release"
          className="lt-glass overflow-hidden rounded-3xl border border-white/12 p-6 sm:p-10"
        >
          <div className="grid gap-8 lg:grid-cols-[1.25fr_0.9fr] lg:items-center">
            <div className="space-y-6">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="rounded-full border border-blue-400/25 bg-blue-500/10 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.16em] text-blue-200">
                  {activeVersion} · Stable
                </span>
                <span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[11px] font-semibold text-gray-300">
                  Windows 10 &amp; 11 (64-bit)
                </span>
                {release?.status === "verified" ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/25 bg-emerald-500/10 px-3 py-1 text-[11px] font-semibold text-emerald-200">
                    <span className="size-1.5 rounded-full bg-emerald-400" />
                    Verified Release
                  </span>
                ) : null}
              </div>

              {isChecking ? (
                <div className="rounded-2xl border border-white/10 bg-black/40 p-5 text-sm text-gray-300">
                  Checking official release availability for Windows 64-bit...
                </div>
              ) : release?.status === "verified" ? (
                <div className="space-y-5">
                  <div>
                    <h2 className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">
                      {release.releaseName}
                    </h2>
                    <p className="mt-2 text-sm leading-relaxed text-gray-300">
                      {hasAutoStarted
                        ? "Your download has started automatically. If it did not begin, use the direct download button below."
                        : "Ready for direct installation on Windows 10 and Windows 11 (64-bit)."}
                    </p>
                  </div>

                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                    <a
                      href={release.downloadUrl}
                      download={release.assetName}
                      rel="noopener noreferrer"
                      onClick={(event) => {
                        if (window.zaviDesktop?.isDesktop) {
                          event.preventDefault();
                        }
                        startVerifiedInstallerDownload(
                          release.downloadUrl,
                          release.assetName,
                        );
                      }}
                      className="btn-pill inline-flex items-center justify-center gap-3 bg-[#f5f5f7] px-7 py-4 text-base font-semibold text-[#050508] shadow-[0_10px_40px_-10px_rgba(255,255,255,0.35)] transition-all hover:bg-white hover:-translate-y-0.5"
                    >
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="size-5"
                      >
                        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                        <polyline points="7 10 12 15 17 10" />
                        <line x1="12" x2="12" y1="15" y2="3" />
                      </svg>
                      Download {release.assetName}
                    </a>

                    <button
                      type="button"
                      onClick={() => void checkRelease(true)}
                      className="rounded-full border border-white/15 bg-white/[0.04] px-5 py-3.5 text-sm font-semibold text-gray-200 transition-colors hover:bg-white/10"
                    >
                      Refresh Release
                    </button>
                  </div>

                  <div className="rounded-2xl border border-white/10 bg-black/40 p-4 text-xs text-gray-400 space-y-1.5">
                    <p className="font-semibold text-gray-200">
                      Official Verified Download Link
                    </p>
                    <p className="break-all text-gray-300">
                      {release.downloadUrl}
                    </p>
                    {release.sha256Digest ? (
                      <p className="break-all text-[11px] text-gray-400">
                        SHA-256: {release.sha256Digest}
                      </p>
                    ) : null}
                  </div>
                </div>
              ) : (
                <div className="space-y-5">
                  <div>
                    <h2 className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">
                      Official Release Pending Verification
                    </h2>
                    <p className="mt-2 text-sm leading-relaxed text-gray-300">
                      The Windows 64-bit installer (
                      <span className="font-medium text-white">
                        {releaseConfig.installerAssetName}
                      </span>
                      ) for Zavi AI {activeVersion} has not been published to the
                      official release channel yet. To protect users, a direct
                      download link is only shown once the uploaded installer is
                      verified.
                    </p>
                  </div>

                  <div className="rounded-2xl border border-amber-400/20 bg-amber-500/10 p-4 text-xs leading-relaxed text-amber-100">
                    {release?.reason ??
                      "Checking official release availability."}
                  </div>

                  <div className="flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={() => void checkRelease(true)}
                      className="rounded-full bg-white px-6 py-3 text-sm font-semibold text-black transition-colors hover:bg-gray-100"
                    >
                      Check Again
                    </button>
                    <button
                      type="button"
                      onClick={onBackHome}
                      className="rounded-full border border-white/20 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-white/10"
                    >
                      Back to Overview
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-white/10 bg-black/50 p-6 space-y-5">
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-gray-400">
                Release Information
              </p>

              <dl className="divide-y divide-white/10 text-sm">
                <div className="flex items-center justify-between py-2.5 gap-4">
                  <dt className="text-gray-400">Application</dt>
                  <dd className="font-semibold text-white">Zavi AI</dd>
                </div>
                <div className="flex items-center justify-between py-2.5 gap-4">
                  <dt className="text-gray-400">Version</dt>
                  <dd className="font-semibold text-white">{activeVersion}</dd>
                </div>
                <div className="flex items-center justify-between py-2.5 gap-4">
                  <dt className="text-gray-400">Installer File</dt>
                  <dd className="font-semibold text-white">
                    {release?.status === "verified"
                      ? release.assetName
                      : releaseConfig.installerAssetName}
                  </dd>
                </div>
                <div className="flex items-center justify-between py-2.5 gap-4">
                  <dt className="text-gray-400">File Size</dt>
                  <dd className="font-semibold text-white">
                    {release?.status === "verified"
                      ? formatFileSize(release.assetSizeBytes)
                      : "Available after upload"}
                  </dd>
                </div>
                <div className="flex items-center justify-between py-2.5 gap-4">
                  <dt className="text-gray-400">Release Date</dt>
                  <dd className="font-semibold text-white">
                    {release?.status === "verified"
                      ? formatReleaseDate(release.publishedAt)
                      : "Pending release"}
                  </dd>
                </div>
                <div className="flex items-center justify-between py-2.5 gap-4">
                  <dt className="text-gray-400">Platform</dt>
                  <dd className="font-semibold text-white">
                    Windows 10 / 11 (64-bit)
                  </dd>
                </div>
                <div className="flex items-center justify-between py-2.5 gap-4">
                  <dt className="text-gray-400">Edition</dt>
                  <dd className="font-semibold text-emerald-300">
                    Free Release
                  </dd>
                </div>
              </dl>
            </div>
          </div>

          {release?.status === "verified" && release.releaseNotes ? (
            <div className="mt-8 border-t border-white/10 pt-6 space-y-2">
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-gray-400">
                Release Notes
              </p>
              <p className="whitespace-pre-line text-sm leading-relaxed text-gray-300">
                {release.releaseNotes}
              </p>
            </div>
          ) : null}
        </section>

        <section
          aria-label="Simple Windows Setup Experience"
          className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
        >
          {installHighlights.map((item) => (
            <div
              key={item.title}
              className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 space-y-2"
            >
              <h3 className="text-sm font-semibold text-white">{item.title}</h3>
              <p className="text-xs leading-relaxed text-gray-400">
                {item.description}
              </p>
            </div>
          ))}
        </section>

        <section
          aria-label="How to Install and System Requirements"
          className="grid gap-6 md:grid-cols-2"
        >
          <div className="rounded-3xl border border-white/10 bg-white/[0.02] p-6 sm:p-8 space-y-4">
            <h2 className="text-lg font-semibold text-white">
              How to Install on Windows
            </h2>
            <ol className="space-y-3 text-sm text-gray-300">
              <li className="flex gap-3">
                <span className="flex size-6 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/[0.06] text-xs font-bold text-white">
                  1
                </span>
                <span>
                  Download and open{" "}
                  <span className="font-semibold text-white">
                    Zavi-AI-Setup.exe
                  </span>{" "}
                  on your Windows 10 or Windows 11 PC.
                </span>
              </li>
              <li className="flex gap-3">
                <span className="flex size-6 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/[0.06] text-xs font-bold text-white">
                  2
                </span>
                <span>
                  Choose your preferred install folder and keep Desktop and Start
                  Menu shortcuts selected.
                </span>
              </li>
              <li className="flex gap-3">
                <span className="flex size-6 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/[0.06] text-xs font-bold text-white">
                  3
                </span>
                <span>
                  Keep <span className="font-semibold text-white">Run Zavi AI</span>{" "}
                  checked on the final setup screen to launch automatically.
                </span>
              </li>
            </ol>
          </div>

          <div className="rounded-3xl border border-white/10 bg-white/[0.02] p-6 sm:p-8 space-y-4">
            <h2 className="text-lg font-semibold text-white">
              System Requirements
            </h2>
            <dl className="divide-y divide-white/10 text-sm">
              {systemRequirements.map((req) => (
                <div
                  key={req.label}
                  className="flex items-center justify-between gap-4 py-2.5"
                >
                  <dt className="text-gray-400">{req.label}</dt>
                  <dd className="text-right font-medium text-gray-200">
                    {req.value}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </section>
      </div>
    </main>
  );
}
