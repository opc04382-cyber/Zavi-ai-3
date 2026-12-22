import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import handler from '../api/health.js';

async function withServer(run) {
  const server = createServer(handler);
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  try { await run(`http://127.0.0.1:${server.address().port}/api/health`); }
  finally { await new Promise(resolve => server.close(resolve)); }
}
test('live HTTP GET reports only runtime health, never claims AI works', async () => {
  await withServer(async url => {
    const res = await fetch(url);
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('cache-control'), 'no-store');
    assert.deepEqual(await res.json(), {ok:true,service:'zavi-web',cloudAiConfigured:false,cloudAiEnabled:false,chatEndpoint:'owner_only_preview',providerChecks:'not_run',voiceProvider:'elevenlabs',voiceEndpointAvailable:false});
  });
});
test('HEAD returns empty body; POST cannot trigger provider calls', async () => {
  await withServer(async url => {
    const head = await fetch(url,{method:'HEAD'});
    assert.equal(head.status,200); assert.equal(await head.text(),'');
    const post = await fetch(url,{method:'POST',body:'test'});
    assert.equal(post.status,405); assert.equal(post.headers.get('allow'),'GET, HEAD');
  });
});

test('configured key alone never activates billable chat and secrets never appear in status', async (t) => {
  const before = process.env.GEMINI_API_KEY; const beforeEnabled = process.env.ZAVI_GEMINI_ENABLED;
  t.after(() => { if (before === undefined) delete process.env.GEMINI_API_KEY; else process.env.GEMINI_API_KEY = before; if (beforeEnabled === undefined) delete process.env.ZAVI_GEMINI_ENABLED; else process.env.ZAVI_GEMINI_ENABLED = beforeEnabled; });
  process.env.GEMINI_API_KEY = 'test-only-not-real';
  process.env.ZAVI_GEMINI_ENABLED = 'false';
  await withServer(async url => { const body = await (await fetch(url)).json(); assert.equal(body.cloudAiConfigured,true); assert.equal(body.cloudAiEnabled,false); assert.equal(body.voiceEndpointAvailable,false); assert.ok(!JSON.stringify(body).includes('test-only-not-real')); });
});
