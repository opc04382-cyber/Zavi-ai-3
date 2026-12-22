import { Fault } from './core.mjs';

export function supabaseAdapter({ url, publicKey, serviceKey, fetcher = fetch }) {
  const base = new URL(url);
  if (base.protocol !== 'https:' || !/^[a-z0-9]+\.supabase\.co$/.test(base.hostname) ||
      base.port || base.username || base.password || base.pathname !== '/' || base.search || base.hash ||
      !publicKey || !serviceKey) throw new Error('Configure Supabase server credentials');
  async function call(path, { key = serviceKey, token = serviceKey, method = 'GET', body, prefer } = {}) {
    const headers = { apikey: key, Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' };
    if (prefer) headers.Prefer = prefer;
    const result = await fetcher(base.origin + path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(10000), redirect: 'error' });
    if (!result.ok) throw new Fault(result.status === 401 || result.status === 403 ? 401 : 502, 'Backend request failed');
    if (result.status === 204) return null;
    return result.json();
  }
  const rest = (table, params) => '/rest/v1/' + table + '?' + new URLSearchParams(params);
  const userFilter = uid => ({ user_id: 'eq.' + uid });
  return {
    async login(email, password) {
      const session = await call('/auth/v1/token?grant_type=password', {key: publicKey, token: publicKey,
        method:'POST', body: { email, password }});
      if (!session.access_token) throw new Fault(401, 'Login failed');
      return session.access_token;
    },
    user(token) { return call('/auth/v1/user', { key: publicKey, token }); },
    async role(uid) {
      const rows = await call(rest('user_roles', {...userFilter(uid), select:'role', limit:'1'}));
      return rows[0]?.role;
    },
    async licensed(uid, now) {
      const rows = await call(rest('desktop_plan_subscriptions', {...userFilter(uid), status:'in.(trialing,active)',
        current_period_end:'gt.' + now, select:'id', limit:'1'}));
      return rows.length > 0;
    },
    issue(row) { return call('/rest/v1/desktop_pairing_tokens', {method:'POST',body:row,prefer:'return=minimal'}); },
    async consume(uid, digest, now) {
      const rows = await call(rest('desktop_pairing_tokens', {...userFilter(uid), token_hash:'eq.' + digest,
        consumed_at:'is.null', expires_at:'gt.'+now, select:'id,device_label'}), {
        method:'PATCH', body:{consumed_at: now},prefer:'return=representation'});
      return rows.length === 1 ? rows[0] : null;
    },
    register(row) { return call('/rest/v1/paired_devices', {method:'POST',body:row,prefer:'return=minimal'}); },
  };
}
