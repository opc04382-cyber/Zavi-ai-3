// Vercel runtime health, not proof of provider authentication or a live AI call.
// Never return environment variables, identity data, or provider responses.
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
  return res.end(JSON.stringify({
    ok: true,
    service: 'zavi-web',
    cloudAiConfigured: false,
    providerChecks: 'not_run',
    chatEndpoint: 'not_available_on_this_deployment'
  }));
}
