import { createHash, randomBytes } from 'node:crypto';

export const REPO = 'opc04382-cyber/Zavi-ai-3';
export const INSTALLER = 'Faizan-Service-Setup.exe';
export const PAIR_TTL = 5 * 60 * 1000;
export const VOICES = Object.freeze({ female: 'Sweety', male: 'Amogh' });
export class Fault extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
const fail = (status, message) => { throw new Fault(status, message); };
const hash = value => createHash('sha256').update(value).digest('hex');
const keyPattern = /^[A-Za-z0-9_.-]{10,512}$/;
const modelPattern = /^gemini-[A-Za-z0-9._-]{1,100}$/;
const tokenPattern = /^[A-Za-z0-9_-]{43}$/;

export function approvedOrigin(raw) {
  const u = new URL(raw);
  if (u.username || u.password || u.pathname !== '/' || u.search || u.hash ||
      !(u.protocol === 'https:' || (u.protocol === 'http:' && ['localhost','127.0.0.1'].includes(u.hostname))))
    throw new Error('Use HTTPS or loopback HTTP origin');
  return u.origin;
}

export function selectRelease(data) {
  if (!data || data.draft !== false || data.prerelease !== false ||
      typeof data.tag_name !== 'string' || !/^v?[0-9][A-Za-z0-9._-]{0,60}$/.test(data.tag_name)) return null;
  const tag = data.tag_name;
  const expected = 'https://github.com/' + REPO + '/releases/download/' + encodeURIComponent(tag) + '/' + INSTALLER;
  const asset = (Array.isArray(data.assets) ? data.assets : []).find(a =>
    a.name === INSTALLER && a.state === 'uploaded' && Number.isSafeInteger(a.size) && a.size > 0 &&
    a.browser_download_url === expected && /^sha256:[a-fA-F0-9]{64}$/.test(a.digest ?? ''));
  return asset ? { version: tag, file: INSTALLER, url: expected, bytes: asset.size, sha256: asset.digest.slice(7) } : null;
}

export function makeControl({ db, origin, env = {}, now = Date.now, fetcher = fetch }) {
  origin = approvedOrigin(origin);
  // Prototype: provider secrets remain in this process only, never in response/database.
  const settings = { gemini: env.GEMINI_API_KEY || '', elevenlabs: env.ELEVENLABS_API_KEY || '',
    model: env.GEMINI_MODEL || '' };
  const status = () => ({ geminiConfigured: !!settings.gemini, elevenlabsConfigured: !!settings.elevenlabs,
    model: settings.model, voices: VOICES, storage: 'process-memory', providerCallsEnabled: false });
  async function identity(bearer) {
    if (typeof bearer !== 'string' || !/^Bearer [A-Za-z0-9._-]{10,8192}$/.test(bearer))
      fail(401, 'Sign in first');
    const user = await db.user(bearer.slice(7));
    if (!user?.id || !user.email_confirmed_at) fail(401, 'Verified account required');
    return user.id;
  }
  async function owner(uid) {
    if (await db.role(uid) !== 'owner') fail(403, 'Owner access required');
  }
  async function license(uid) {
    // Subscription is server-controlled. No implicit trial creation.
    if (!(await db.licensed(uid, new Date(now()).toISOString()))) fail(403, 'Active subscription required');
  }
  return {
    async handle(method, route, bearer, body = {}) {
      if (method === 'POST' && route === '/login') {
        if (typeof body.email !== 'string' || !body.email.includes('@') || body.email.length > 254 ||
            typeof body.password !== 'string' || !body.password || body.password.length > 1024)
          fail(400, 'Invalid login');
        return { accessToken: await db.login(body.email, body.password) };
      }
      if (method === 'GET' && route === '/release') {
        const result = await fetcher('https://api.github.com/repos/' + REPO + '/releases/latest',
          { headers: { Accept: 'application/vnd.github+json' }, redirect: 'error', signal: AbortSignal.timeout(10000) });
        if (result.status === 404) return { release: null };
        if (!result.ok) fail(502, 'Release service unavailable');
        return { release: selectRelease(await result.json()) };
      }
      const uid = await identity(bearer);
      if (method === 'GET' && route === '/me') return { owner: (await db.role(uid)) === 'owner' };
      if (route === '/settings') {
        await owner(uid);
        if (method === 'GET') return status();
        if (method !== 'POST') fail(405, 'Method not allowed');
        const allowed = new Set(['geminiKey','elevenlabsKey','model']);
        if (!body || typeof body !== 'object' || Array.isArray(body) ||
            !Object.keys(body).every(k => allowed.has(k))) fail(400, 'Unknown setting');
        for (const k of ['geminiKey','elevenlabsKey']) {
          if (k in body && (typeof body[k] !== 'string' || !keyPattern.test(body[k]))) fail(400, 'Invalid key format');
        }
        if ('model' in body && (typeof body.model !== 'string' || !modelPattern.test(body.model))) fail(400, 'Invalid model ID');
        if ('geminiKey' in body) settings.gemini = body.geminiKey;
        if ('elevenlabsKey' in body) settings.elevenlabs = body.elevenlabsKey;
        if ('model' in body) settings.model = body.model;
        return status();
      }
      if (method === 'POST' && route === '/pair/start') {
        await license(uid);
        const label = body.deviceLabel;
        if (typeof label !== 'string' || !label.trim() || label.length > 80) fail(400, 'Invalid laptop name');
        const token = randomBytes(32).toString('base64url');
        const expiresAt = new Date(now() + PAIR_TTL).toISOString();
        await db.issue({ user_id: uid, token_hash: hash(token), device_label: label.trim(), expires_at: expiresAt });
        return { url: origin + '/#pair=' + token, expiresAt };
      }
      if (method === 'POST' && route === '/pair/confirm') {
        await license(uid);
        if (body.confirm !== true || typeof body.token !== 'string' || !tokenPattern.test(body.token))
          fail(400, 'Explicit confirmation and valid token required');
        if (typeof body.deviceLabel !== 'string' || !body.deviceLabel.trim() || body.deviceLabel.length > 80)
          fail(400, 'Invalid phone name');
        // Conditional update atomically consumes the token for this user once.
        const consumed = await db.consume(uid, hash(body.token), new Date(now()).toISOString());
        if (!consumed) fail(409, 'Pairing code expired, used or unavailable');
        // If insert fails the token remains consumed: fail closed, issue a fresh QR.
        await db.register({ user_id: uid, device_name: body.deviceLabel.trim(), device_type: 'android',
          pairing_status: 'paired', camera_permission: false, microphone_permission: false });
        return { paired: true, laptop: consumed.device_label, permissions: 'none' };
      }
      fail(404, 'Not found');
    }
  };
}
