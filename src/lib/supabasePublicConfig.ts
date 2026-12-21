type PublicConfig = { brand_name: string; app_version: string; cloud_ai_enabled: boolean };
export async function readPublicConfig(
  env: Record<string, string | undefined>,
  request: typeof fetch = fetch,
): Promise<PublicConfig> {
  const key = env.SUPABASE_PUBLISHABLE_KEY?.trim();
  const url = new URL(env.SUPABASE_URL || "https://jqfftncirnnbcwadoawu.supabase.co");
  if (url.origin !== "https://jqfftncirnnbcwadoawu.supabase.co" ||
      url.username || url.password || url.pathname !== "/" || url.search || url.hash ||
      !key?.startsWith("sb_publishable_")) {
    throw new Error("Supabase public configuration unavailable");
  }
  const endpoint = new URL("/rest/v1/app_public_config", url);
  endpoint.searchParams.set("id", "eq.1");
  endpoint.searchParams.set("select", "brand_name,app_version,cloud_ai_enabled");
  const response = await request(endpoint, {
    method: "GET", headers: { apikey: key, Accept: "application/json" },
    redirect: "error", signal: AbortSignal.timeout(5000),
  });
  if (!response.ok) throw new Error("Supabase public configuration unavailable");
  const rows: unknown = await response.json();
  if (!Array.isArray(rows) || rows.length !== 1) throw new Error("Invalid public configuration");
  const row = rows[0];
  if (!row || typeof row.brand_name !== "string" || typeof row.app_version !== "string" ||
      typeof row.cloud_ai_enabled !== "boolean") throw new Error("Invalid public configuration");
  return {brand_name: row.brand_name, app_version: row.app_version, cloud_ai_enabled: row.cloud_ai_enabled};
}
