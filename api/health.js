// Runtime configuration status only. Never return secrets, credentials or provider responses.
export default function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.setHeader('Allow', 'GET, HEAD');
    res.statusCode = 405;
    return res.end(JSON.stringify({ error: 'method_not_allowed' }));
  }
  res.statusCode = 200;
  if (req.method === 'HEAD') return res.end();
  const cloudAiConfigured = Boolean(process.env.GEMINI_API_KEY?.trim());
  const cloudAiEnabled = cloudAiConfigured && process.env.ZAVI_GEMINI_ENABLED === 'true'
    && Boolean(process.env.ZAVI_GEMINI_TEST_UID?.trim())
    && /^gemini-[a-zA-Z0-9._-]{1,100}$/.test(process.env.GEMINI_MODEL?.trim() ?? '');
  return res.end(JSON.stringify({
    ok: true, service: 'zavi-web', cloudAiConfigured, cloudAiEnabled,
    chatEndpoint: 'owner_only_preview',
    providerChecks: 'not_run',
    voiceProvider: 'elevenlabs',
    voiceEndpointAvailable: false
  }));
}
