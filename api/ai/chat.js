// Opt-in, owner-only Gemini preview. No provider calls until both gates pass.
import firebaseConfig from '../../firebase-applet-config.json' with { type: 'json' };

import { readVaultKey } from '../admin/provider-keys.js';

export function createChatHandler({env = process.env, request = fetch, firebaseKey = firebaseConfig.apiKey} = {}) {
  return async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    const send = (status, body) => { res.statusCode = status; return res.end(JSON.stringify(body)); };
    if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return send(405, { error: 'POST required.' }); }
    let key = env.GEMINI_API_KEY?.trim();
    const uid = env.ZAVI_GEMINI_TEST_UID?.trim();
    const model = env.GEMINI_MODEL?.trim();
    if (env.ZAVI_GEMINI_ENABLED !== 'true' || !uid || !firebaseKey || !model || !/^gemini-[a-zA-Z0-9._-]{1,100}$/.test(model)) {
      return send(503, { error: 'Gemini preview is not enabled or configured.' });
    }
    const token = /^Bearer ([A-Za-z0-9._-]{20,8192})$/.exec(req.headers.authorization ?? '')?.[1];
    if (!token) return send(401, { error: 'Sign in first.' });
    const prompt = typeof req.body?.message === 'string' ? req.body.message.trim() : '';
    if (!prompt || prompt.length > 2000) return send(400, { error: 'Message must be 1–2000 characters.' });
    try {
      const auth = await request('https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=' + encodeURIComponent(firebaseKey), {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ idToken: token }), signal: AbortSignal.timeout(8000), redirect: 'error'
      });
      if (!auth.ok) return send(401, { error: 'Session verification failed. Sign in again.' });
      const account = (await auth.json()).users?.[0];
      if (!account || account.localId !== uid || account.emailVerified !== true || account.disabled === true) return send(403, { error: 'Gemini preview is restricted to the verified test account.' });
      if (!key && env.ZAVI_VAULT_OWNER_UID === uid) key = await readVaultKey('gemini', token, env, request);
      if (!key) return send(503, { error: 'Gemini key is not configured.' });
      // Only the current message is forwarded in this preview, not saved memories or skills.
      const answer = await request('https://generativelanguage.googleapis.com/v1beta/models/' + model + ':generateContent', {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
        body: JSON.stringify({ systemInstruction: { parts: [{ text: 'You are ZAVI AI, a helpful assistant from Faizan Service. Reply in the user’s language. Do not claim to control their device.' }] }, contents: [{ role: 'user', parts: [{ text: prompt }] }], generationConfig: { maxOutputTokens: 256 } }), signal: AbortSignal.timeout(20000), redirect: 'error'
      });
      if (!answer.ok) return send(answer.status === 429 ? 429 : 502, { error: 'Gemini provider request failed. Check model, API settings and quota.' });
      const data = await answer.json();
      const reply = data.candidates?.[0]?.content?.parts?.filter(p => !p.thought && typeof p.text === 'string').map(p => p.text).join('').trim();
      return reply ? send(200, { reply, model, provider: 'gemini' }) : send(502, { error: 'Gemini returned no text.' });
    } catch { return send(502, { error: 'Gemini or authentication service unavailable.' }); }
  };
}
export default createChatHandler();
