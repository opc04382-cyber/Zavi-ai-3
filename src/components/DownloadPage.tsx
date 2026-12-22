import { useCallback, useEffect, useState } from "react";
import {
  consumeAutoDownloadFlag,
  startVerifiedInstallerDownload,
} from "../lib/download";
import {
  formatFileSize,
  formatReleaseDate,
  getActiveReleaseConfig,
  setRuntimeReleaseOverride,
  type ReleaseVerificationResult,
  verifyLatestWindowsRelease,
} from "../lib/releaseService";
import {
  OFFICIAL_INSTALLER_FILENAME,
  OFFICIAL_LOGO_SRC,
  OFFICIAL_PRODUCT_NAME,
} from "../config/brand";
import { useFirebase } from "../contexts/FirebaseContext";

type DownloadPageProps = {
  onBackHome: () => void;
};

const installHighlights = [
  {
    title: "One-Click Desktop Setup",
    description:
      "Self-contained Windows installer with everything included. No Node.js, npm, or external software needed.",
  },
  {
    title: "Desktop & Start Menu Shortcuts",
    description: `Creates branded ${OFFICIAL_PRODUCT_NAME} shortcuts on your Desktop and Start Menu.`,
  },
  {
    title: "Launch Right After Install",
    description: `Keep the launch checkbox enabled on the final wizard screen to open ${OFFICIAL_PRODUCT_NAME} right away.`,
  },
  {
    title: "Standard Windows Uninstall",
    description: `Manage or remove ${OFFICIAL_PRODUCT_NAME} cleanly anytime via Windows Settings → Installed apps.`,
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
  const { publicConfig,user,isVerified,authReady,openAuthModal } = useFirebase();
  const [isChecking, setIsChecking] = useState(true);
  const [release, setRelease] = useState<ReleaseVerificationResult | null>(null);
  const [hasAutoStarted, setHasAutoStarted] = useState(false);

  const bridge = window.faizanDesktop ?? window.zaviDesktop;
  const isDesktopApp = Boolean(bridge?.isDesktop);
  const installedVersion = bridge?.appVersion;

  const checkRelease = useCallback(
    async (forceRefresh: boolean) => {
      setRuntimeReleaseOverride({
        githubOwner: publicConfig.githubOwner,
        githubRepo: publicConfig.githubRepo,
        installerAssetName: publicConfig.installerAssetName,
        appVersion: publicConfig.appVersion,
      });
      setIsChecking(true);
      const result = await verifyLatestWindowsRelease(forceRefresh);
      setRelease(result);
      setIsChecking(false);

      if (
        result.status === "verified" && user && isVerified &&
        !bridge?.isDesktop &&
        consumeAutoDownloadFlag()
      ) {
        setHasAutoStarted(true);
        startVerifiedInstallerDownload(result.downloadUrl, result.assetName);
      }
    },
    [
      bridge?.isDesktop,user,isVerified,
      publicConfig.appVersion,
      publicConfig.githubOwner,
      publicConfig.githubRepo,
      publicConfig.installerAssetName,
    ],
  );

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
    void checkRelease(false);
  }, [checkRelease]);

  if(!authReady||!user||!isVerified) return <main className="min-h-screen p-8 text-white"><h1 className="text-3xl font-bold">Sign in before downloading ZAVI AI</h1><p className="my-4">{!authReady?"Checking your account…":user?"Verify your email to continue.":"Use Google or create a verified email account."}</p>{authReady&&!user&&<><button onClick={()=>openAuthModal("signin")} className="zavi-theme-button">Sign In / Google</button><button onClick={()=>openAuthModal("signup")} className="zavi-theme-button">Create account</button></>}<button className="zavi-theme-button" onClick={onBackHome}>Back to website</button></main>;
  const releaseConfig = getActiveReleaseConfig();
  const activeVersion =
    release?.status === "verified"
      ? release.version
      : `v${releaseConfig.appVersion}`;

  return (
    <main className="relative z-10 min-h-screen pt-28 pb-20 px-4 sm:px-6">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 h-[420px] bg-[radial-gradient(ellipse_at_top,rgba(141,198,63,0.14),rgba(0,191,255,0.06)_50%,transparent_75%)]"
      />

      <div className="relative mx-auto max-w-5xl space-y-12">
        <div className="text-center space-y-5">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#8DC63F]/30 bg-[#8DC63F]/10 px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.18em] text-[#8DC63F]">
            <span className="size-1.5 rounded-full bg-[#00BFFF]" />
            Official Windows Distribution
          </div>

          <div className="flex flex-col items-center gap-4">
            <div className="flex size-18 items-center justify-center rounded-2xl border border-[#8DC63F]/40 bg-black p-1.5 shadow-[0_20px_50px_-15px_rgba(141,198,63,0.4)]">
              <img
                src={OFFICIAL_LOGO_SRC}
                alt={`${OFFICIAL_PRODUCT_NAME} official logo`}
                className="size-full rounded-xl object-contain"
              />
            </div>

            <h1 className="bg-[linear-gradient(to_bottom,#ffffff,#ffffff_60%,#C0C0C0)] bg-clip-text text-[clamp(2.2rem,5vw,3.75rem)] font-semibold leading-[1.06] tracking-[-0.04em] text-transparent">
              Download {OFFICIAL_PRODUCT_NAME} for Windows
            </h1>
          </div>

          <p className="mx-auto max-w-2xl text-base leading-relaxed text-[#C0C0C0] sm:text-lg">
            The AI character that lives inside your Windows PC. Install once,
            launch from your Desktop or Start Menu, and sync effortlessly with
            your {OFFICIAL_PRODUCT_NAME} Cloud account.
          </p>

          {isDesktopApp ? (
            <div className="inline-flex items-center gap-2 rounded-full border border-[#8DC63F]/40 bg-[#8DC63F]/10 px-4 py-1.5 text-xs font-semibold text-[#8DC63F]">
              <span className="size-2 rounded-full bg-[#00A651]" />
              Running {OFFICIAL_PRODUCT_NAME} Desktop v{installedVersion} on Windows
            </div>
          ) : null}
        </div>

        <section
          aria-label="Official Windows Installer Release"
          className="lt-glass overflow-hidden rounded-3xl border border-[#8DC63F]/25 p-6 sm:p-10"
        >
          <div className="grid gap-8 lg:grid-cols-[1.25fr_0.9fr] lg:items-center">
            <div className="space-y-6">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="rounded-full border border-[#00BFFF]/30 bg-[#00BFFF]/10 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.16em] text-[#00BFFF]">
                  {activeVersion} · Stable
                </span>
                <span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[11px] font-semibold text-[#C0C0C0]">
                  Windows 10 &amp; 11 (64-bit)
                </span>
                {release?.status === "verified" ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#8DC63F]/35 bg-[#8DC63F]/10 px-3 py-1 text-[11px] font-semibold text-[#8DC63F]">
                    <span className="size-1.5 rounded-full bg-[#8DC63F]" />
                    Verified Release
                  </span>
                ) : null}
              </div>

              {isChecking ? (
                <div className="rounded-2xl border border-white/10 bg-black/40 p-5 text-sm text-[#C0C0C0]">
                  Checking official release availability for Windows 64-bit...
                </div>
              ) : release?.status === "verified" ? (
                <div className="space-y-5">
                  <div>
                    <h2 className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">
                      {release.releaseName}
                    </h2>
                    <p className="mt-2 text-sm leading-relaxed text-[#C0C0C0]">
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
                        if (bridge?.isDesktop) {
                          event.preventDefault();
                        }
                        startVerifiedInstallerDownload(
                          release.downloadUrl,
                          release.assetName,
                        );
                      }}
                      className="btn-pill inline-flex items-center justify-center gap-3 bg-gradient-to-r from-[#8DC63F] to-[#00A651] px-7 py-4 text-base font-semibold text-black shadow-[0_12px_40px_-10px_rgba(141,198,63,0.45)] transition-all hover:brightness-110 hover:-translate-y-0.5"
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
                    <p className="mt-2 text-sm leading-relaxed text-[#C0C0C0]">
                      The Windows 64-bit installer (
                      <span className="font-medium text-white">
                        {releaseConfig.installerAssetName}
                      </span>
                      ) for {OFFICIAL_PRODUCT_NAME} {activeVersion} has not been
                      published to the official GitHub Release channel yet. A
                      verified direct link will appear automatically once
                      uploaded.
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
                      className="rounded-full bg-[#8DC63F] px-6 py-3 text-sm font-semibold text-black transition-colors hover:bg-[#00A651] hover:text-white"
                    >
                      Check Again
                    </button>
                    <a
                      href="#app"
                      className="rounded-full border border-[#00BFFF]/40 bg-[#00BFFF]/10 px-6 py-3 text-sm font-semibold text-[#00BFFF] transition-colors hover:bg-[#00BFFF]/20"
                    >
                      Use Web Workspace Now
                    </a>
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

            <div className="rounded-2xl border border-white/10 bg-black/60 p-6 space-y-5">
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#8DC63F]">
                Release Information
              </p>

              <dl className="divide-y divide-white/10 text-sm">
                <div className="flex items-center justify-between py-2.5 gap-4">
                  <dt className="text-gray-400">Application</dt>
                  <dd className="font-semibold text-white">
                    {OFFICIAL_PRODUCT_NAME}
                  </dd>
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
                  <dd className="font-semibold text-[#8DC63F]">
                    {publicConfig.freeReleaseActive
                      ? "Free Release"
                      : publicConfig.lifetimePriceLabel}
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
              <p className="text-xs leading-relaxed text-[#C0C0C0]">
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
            <ol className="space-y-3 text-sm text-[#C0C0C0]">
              <li className="flex gap-3">
                <span className="flex size-6 shrink-0 items-center justify-center rounded-full border border-[#8DC63F]/40 bg-[#8DC63F]/15 text-xs font-bold text-[#8DC63F]">
                  1
                </span>
                <span>
                  Download and open{" "}
                  <span className="font-semibold text-white">
                    {OFFICIAL_INSTALLER_FILENAME}
                  </span>{" "}
                  on your Windows 10 or Windows 11 PC.
                </span>
              </li>
              <li className="flex gap-3">
                <span className="flex size-6 shrink-0 items-center justify-center rounded-full border border-[#8DC63F]/40 bg-[#8DC63F]/15 text-xs font-bold text-[#8DC63F]">
                  2
                </span>
                <span>
                  Choose your preferred install folder and keep Desktop and Start
                  Menu shortcuts selected.
                </span>
              </li>
              <li className="flex gap-3">
                <span className="flex size-6 shrink-0 items-center justify-center rounded-full border border-[#8DC63F]/40 bg-[#8DC63F]/15 text-xs font-bold text-[#8DC63F]">
                  3
                </span>
                <span>
                  Keep{" "}
                  <span className="font-semibold text-white">
                    Run {OFFICIAL_PRODUCT_NAME}
                  </span>{" "}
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
