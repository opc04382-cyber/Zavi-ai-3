type ReleaseAsset = {
  name?: string;
  state?: string;
  size?: number;
  download_count?: number;
  browser_download_url?: string;
  digest?: string | null;
};

export function selectOfficialInstaller(
  owner: string, repo: string, assetName: string, tag: string | undefined,
  assets: ReleaseAsset[],
): ReleaseAsset | undefined {
  if (owner !== "opc04382-cyber" || repo !== "Zavi-ai-3" ||
      assetName !== "Faizan-Service-Setup.exe" ||
      typeof tag !== "string" || !/^v?[0-9][A-Za-z0-9._-]{0,60}$/.test(tag)) return undefined;
  const url = "https://github.com/" + owner + "/" + repo + "/releases/download/" +
    encodeURIComponent(tag) + "/" + assetName;
  return assets.find(asset => asset.name === assetName && asset.state === "uploaded" &&
    typeof asset.size === "number" && Number.isSafeInteger(asset.size) && asset.size > 0 &&
    asset.browser_download_url === url && /^sha256:[a-fA-F0-9]{64}$/.test(asset.digest ?? ""));
}
