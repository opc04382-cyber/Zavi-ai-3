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
    assert.deepEqual(await res.json(), {ok:true,service:'zavi-web',cloudAiConfigured:false,providerChecks:'not_run',chatEndpoint:'not_available_on_this_deployment'});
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
