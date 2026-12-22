import test from 'node:test';
import assert from 'node:assert/strict';
import { createChatHandler } from '../api/ai/chat.js';
const env = { ZAVI_GEMINI_ENABLED:'true', GEMINI_API_KEY:'fake-secret', ZAVI_GEMINI_TEST_UID:'owner-id', GEMINI_MODEL:'gemini-test' };
const token = 'test.token.abcdefghijklmnop';
async function invoke({settings=env, user={localId:'owner-id',emailVerified:true}, auth=true, message='hello', method='POST', providerStatus=200}={}) {
  const calls=[]; const res={setHeader(){},end(v){this.body=JSON.parse(v)}};
  const request=async (url,opts)=>{calls.push({url,opts});return url.includes('identitytoolkit')?new Response(JSON.stringify({users:[user]})):new Response(JSON.stringify({candidates:[{content:{parts:[{text:'Hello'}]}}]}),{status:providerStatus});};
  await createChatHandler({env:settings,request,firebaseKey:'fake-firebase'} )({method,headers:auth?{authorization:'Bearer '+token}:{},body:{message,memories:[{content:'private memory'}]}},res);
  return {status:res.statusCode,body:res.body,calls};
}
test('disabled by default; no provider access',async()=>{const r=await invoke({settings:{}});assert.equal(r.status,503);assert.equal(r.calls.length,0)});
test('requires bearer and rejects non-POST',async()=>{assert.equal((await invoke({auth:false})).status,401);assert.equal((await invoke({method:'GET'})).status,405)});
test('other, unverified and disabled accounts cannot use Gemini',async()=>{for(const user of [{localId:'other',emailVerified:true},{localId:'owner-id',emailVerified:false},{localId:'owner-id',emailVerified:true,disabled:true}]){const r=await invoke({user});assert.equal(r.status,403);assert.equal(r.calls.length,1)}});
test('verified owner receives reply; secret only in upstream header and no memories sent',async()=>{const r=await invoke();assert.equal(r.status,200);assert.equal(r.body.reply,'Hello');assert.equal(r.calls.length,2);assert.equal(r.calls[1].opts.headers['x-goog-api-key'],'fake-secret');assert.ok(!r.calls[1].url.includes('fake-secret'));assert.ok(!r.calls[1].opts.body.includes('private memory'));assert.ok(!JSON.stringify(r.body).includes('fake-secret'))});
test('oversize input rejected and quota errors sanitized',async()=>{assert.equal((await invoke({message:'a'.repeat(2001)})).status,400);assert.equal((await invoke({providerStatus:429})).status,429)});
