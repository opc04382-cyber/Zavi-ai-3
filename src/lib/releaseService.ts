import {
  DEFAULT_RELEASE_DISTRIBUTION,
  SUPER_ADMIN_SETTINGS_STORAGE_KEY,
} from "../config/integrations";
import {
  ReleaseDistributionConfig,
  SuperAdminSettings,
} from "../types/superAdmin";

type GitHubReleaseAsset = {
  name?: string;
  size?: number;
  browser_download_url?: string;
  download_count?: number;
  state?: string;
  digest?: string | null;
};

type GitHubReleaseResponse = {
  tag_name?: string;
  name?: string;
  body?: string;
  draft?: boolean;
  prerelease?: boolean;
  published_at?: string;
  html_url?: string;
  assets?: GitHubReleaseAsset[];
};

export type ReleaseVerificationResult =
  | {
      status: "verified";
      owner: string;
      repo: string;
      version: string;
      releaseName: string;
      publishedAt: string;
      releaseNotes: string;
      releasePageUrl: string;
      assetName: string;
      assetSizeBytes: number;
      downloadUrl: string;
      downloadCount: number;
      sha256Digest: string | null;
      checkedAt: string;
    }
  | {
      status: "unpublished" | "error";
      owner: string;
      repo: string;
      expectedVersion: string;
      expectedAssetName: string;
      reason: string;
      checkedAt: string;
    };

let cachedKey: string | null = null;
let cachedResult: ReleaseVerificationResult | null = null;
let inFlightPromise: Promise<ReleaseVerificationResult> | null = null;

export function getActiveReleaseConfig(): ReleaseDistributionConfig {
  try {
    const raw = window.localStorage.getItem(SUPER_ADMIN_SETTINGS_STORAGE_KEY);
    if (!raw) {
      return DEFAULT_RELEASE_DISTRIBUTION;
    }
    const parsed = JSON.parse(raw) as Partial<SuperAdminSettings>;
    const release = parsed.release;
    if (!release) {
      return DEFAULT_RELEASE_DISTRIBUTION;
    }
    return {
      githubOwner:
        release.githubOwner?.trim() || DEFAULT_RELEASE_DISTRIBUTION.githubOwner,
      githubRepo:
        release.githubRepo?.trim() || DEFAULT_RELEASE_DISTRIBUTION.githubRepo,
      installerAssetName:
        release.installerAssetName?.trim() ||
        DEFAULT_RELEASE_DISTRIBUTION.installerAssetName,
      appVersion:
        release.appVersion?.trim() || DEFAULT_RELEASE_DISTRIBUTION.appVersion,
      releaseChannel: "stable",
    };
  } catch {
    return DEFAULT_RELEASE_DISTRIBUTION;
  }
}

export function clearReleaseVerificationCache(): void {
  cachedKey = null;
  cachedResult = null;
  inFlightPromise = null;
}

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) {
    return "Unknown size";
  }
  const mb = bytes / (1024 * 1024);
  if (mb >= 1) {
    return `${mb.toFixed(1)} MB`;
  }
  const kb = bytes / 1024;
  return `${Math.round(kb)} KB`;
}

export function formatReleaseDate(isoString: string): string {
  if (!isoString) {
    return "Pending";
  }
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return "Pending";
  }
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function normalizeVersionTag(tag: string | undefined, fallback: string): string {
  const clean = (tag ?? "").trim();
  if (!clean) {
    return fallback.startsWith("v") ? fallback : `v${fallback}`;
  }
  return clean.startsWith("v") ? clean : `v${clean}`;
}

export async function verifyLatestWindowsRelease(
  forceRefresh = false,
): Promise<ReleaseVerificationResult> {
  const config = getActiveReleaseConfig();
  const cacheSignature = `${config.githubOwner}/${config.githubRepo}:${config.installerAssetName}`;

  if (!forceRefresh && cachedResult && cachedKey === cacheSignature) {
    return cachedResult;
  }

  if (!forceRefresh && inFlightPromise && cachedKey === cacheSignature) {
    return inFlightPromise;
  }

  cachedKey = cacheSignature;

  const task = (async (): Promise<ReleaseVerificationResult> => {
    const checkedAt = new Date().toISOString();
    const apiUrl = `https://api.github.com/repos/${encodeURIComponent(config.githubOwner)}/${encodeURIComponent(config.githubRepo)}/releases/latest`;

    try {
      const response = await fetch(apiUrl, {
        headers: {
          Accept: "application/vnd.github+json",
        },
        cache: "no-store",
      });

      if (response.status === 404) {
        return {
          status: "unpublished",
          owner: config.githubOwner,
          repo: config.githubRepo,
          expectedVersion: normalizeVersionTag(
            config.appVersion,
            config.appVersion,
          ),
          expectedAssetName: config.installerAssetName,
          reason:
            "No published stable GitHub Release has been uploaded yet.",
          checkedAt,
        };
      }

      if (!response.ok) {
        return {
          status: "error",
          owner: config.githubOwner,
          repo: config.githubRepo,
          expectedVersion: normalizeVersionTag(
            config.appVersion,
            config.appVersion,
          ),
          expectedAssetName: config.installerAssetName,
          reason: `Release verification returned HTTP ${response.status}.`,
          checkedAt,
        };
      }

      const data = (await response.json()) as GitHubReleaseResponse;
      if (data.draft || data.prerelease) {
        return {
          status: "unpublished",
          owner: config.githubOwner,
          repo: config.githubRepo,
          expectedVersion: normalizeVersionTag(
            config.appVersion,
            config.appVersion,
          ),
          expectedAssetName: config.installerAssetName,
          reason: "Latest release is marked as draft or prerelease.",
          checkedAt,
        };
      }

      const assets = Array.isArray(data.assets) ? data.assets : [];
      const targetNameLower = config.installerAssetName.toLowerCase();

      const matchedAsset =
        assets.find(
          (asset) =>
            (asset.name ?? "").toLowerCase() === targetNameLower &&
            asset.state !== "starter" &&
            typeof asset.size === "number" &&
            asset.size > 0 &&
            typeof asset.browser_download_url === "string" &&
            asset.browser_download_url.startsWith("https://github.com/"),
        ) ??
        assets.find(
          (asset) =>
            (asset.name ?? "").toLowerCase().endsWith(".exe") &&
            asset.state !== "starter" &&
            typeof asset.size === "number" &&
            asset.size > 0 &&
            typeof asset.browser_download_url === "string" &&
            asset.browser_download_url.startsWith("https://github.com/"),
        );

      if (!matchedAsset || !matchedAsset.browser_download_url) {
        return {
          status: "unpublished",
          owner: config.githubOwner,
          repo: config.githubRepo,
          expectedVersion: normalizeVersionTag(
            data.tag_name,
            config.appVersion,
          ),
          expectedAssetName: config.installerAssetName,
          reason: `Release ${data.tag_name ?? ""} does not contain a verified ${config.installerAssetName} asset yet.`,
          checkedAt,
        };
      }

      return {
        status: "verified",
        owner: config.githubOwner,
        repo: config.githubRepo,
        version: normalizeVersionTag(data.tag_name, config.appVersion),
        releaseName:
          data.name?.trim() ||
          `Zavi AI ${normalizeVersionTag(data.tag_name, config.appVersion)}`,
        publishedAt: data.published_at ?? "",
        releaseNotes: data.body?.trim() ?? "",
        releasePageUrl:
          data.html_url ??
          `https://github.com/${config.githubOwner}/${config.githubRepo}/releases/latest`,
        assetName: matchedAsset.name ?? config.installerAssetName,
        assetSizeBytes: matchedAsset.size ?? 0,
        downloadUrl: matchedAsset.browser_download_url,
        downloadCount: matchedAsset.download_count ?? 0,
        sha256Digest: matchedAsset.digest ?? null,
        checkedAt,
      };
    } catch {
      return {
        status: "error",
        owner: config.githubOwner,
        repo: config.githubRepo,
        expectedVersion: normalizeVersionTag(
          config.appVersion,
          config.appVersion,
        ),
        expectedAssetName: config.installerAssetName,
        reason: "Unable to reach the official release service right now.",
        checkedAt,
      };
    }
  })();

  inFlightPromise = task;
  const resolved = await task;
  cachedResult = resolved;
  if (inFlightPromise === task) {
    inFlightPromise = null;
  }
  return resolved;
}
