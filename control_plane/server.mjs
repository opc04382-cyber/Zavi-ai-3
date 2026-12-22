import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import QRCode from 'qrcode';
import { makeControl, Fault, approvedOrigin } from './core.mjs';
import { supabaseAdapter } from './supabase.mjs';

export function createServer({ db, origin, env = {}, fetcher = fetch, clock = Date.now }) {
  origin = approvedOrigin(origin);
  const control = makeControl({ db, origin, env, fetcher, now: clock });
  const limits = new Map();
  const host = new URL(origin).host;
  const assets = {
    '/': ['text/html; charset=utf-8', new URL('./index.html', import.meta.url)],
    '/client.js': ['text/javascript; charset=utf-8', new URL('./client.js', import.meta.url)],
  };
  return http.createServer(async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Security-Policy', "default-src 'none'; script-src 'self'; style-src 'unsafe-inline'; img-src data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'");
    const send = (code, data) => {
      res.writeHead(code, {'Content-Type':'application/json; charset=utf-8'});
      res.end(JSON.stringify(data));
    };
    try {
      if (req.headers.host !== host) return send(403, {error:'Invalid host'});
      const route = new URL(req.url, origin).pathname;
      if (req.method === 'GET' && assets[route]) {
        const [type, file] = assets[route];
        res.writeHead(200, {'Content-Type':type});
        return res.end(await readFile(file));
      }
      if (!route.startsWith('/api/')) return send(404, {error:'Not found'});
      if (req.method !== 'GET' && req.method !== 'POST') return send(405,{error:'Method not allowed'});
      if (req.method === 'POST' && req.headers.origin !== origin) return send(403,{error:'Invalid origin'});
      const ip = req.socket.remoteAddress ?? 'unknown';
      const now = clock();
      if (limits.size > 1000) for (const [k,v] of limits) if (v.until <= now) limits.delete(k);
      const limitKey = ip + (route === '/api/login' ? ':login' : ':api');
      let bucket = limits.get(limitKey);
      if (!bucket || bucket.until <= now) {
        if (!bucket && limits.size >= 2000) return send(429,{error:'Try later'});
        bucket = {until:now+60000,count:0}; limits.set(limitKey,bucket);
      }
      if (++bucket.count > (route === '/api/login' ? 8 : 60)) return send(429,{error:'Try later'});
      let body = {};
      if (req.method === 'POST') {
        if (!/^application\/json(?:;|$)/i.test(req.headers['content-type'] ?? '')) return send(415,{error:'JSON required'});
        const chunks=[]; let size=0;
        for await (const chunk of req) {
          size += chunk.length;
          if (size > 8192) { send(413,{error:'Request too large'}); return; }
          chunks.push(chunk);
        }
        try { body=JSON.parse(Buffer.concat(chunks).toString()); } catch { return send(400,{error:'Malformed JSON'}); }
        if (!body || typeof body !== 'object' || Array.isArray(body)) return send(400,{error:'Object required'});
      }
      const output = await control.handle(req.method, route.slice(4), req.headers.authorization, body);
      if (route === '/api/pair/start') {
        output.qr = await QRCode.toDataURL(output.url, { errorCorrectionLevel:'M', width:300, margin:3 });
      }
      send(200, output);
    } catch (err) { send(err instanceof Fault ? err.status : 502, {error:err instanceof Fault ? err.message : 'Request failed'}); }
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const origin = approvedOrigin(process.env.ZAVI_CONTROL_ORIGIN || 'http://127.0.0.1:8787');
  const db = supabaseAdapter({ url: process.env.SUPABASE_URL, publicKey: process.env.SUPABASE_ANON_KEY,
    serviceKey: process.env.SUPABASE_SERVICE_ROLE_KEY });
  const port = Number(process.env.ZAVI_CONTROL_PORT || 8787);
  // No public listener. HTTPS remote access needs a trusted reverse proxy.
  createServer({ db, origin, env:process.env }).listen(port,'127.0.0.1', () => console.log('ZAVI control panel listening on loopback'));
}
