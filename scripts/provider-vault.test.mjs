import {test} from 'node:test';
import assert from 'node:assert/strict';
import {encryptCredential,decryptCredential,createProviderHandler} from '../api/admin/provider-keys.js';
const master=Buffer.alloc(32,7);
const env={ZAVI_VAULT_MASTER_KEY:master.toString('hex'),ZAVI_VAULT_OWNER_UID:'owner'};
const token='Bearer '+ 'a'.repeat(30);
const fakeKey='synthetic-test-key-only';
test('encrypted and authenticated, provider bound',()=>{const a=encryptCredential(fakeKey,'gemini',master),b=encryptCredential(fakeKey,'gemini',master);assert.notEqual(a,b);assert(!a.includes(fakeKey));assert.equal(decryptCredential(a,'gemini',master),fakeKey);assert.throws(()=>decryptCredential(a,'elevenlabs',master));});
async function call(handler,method='POST',authorization=token,body={provider:'gemini',key:fakeKey}){let out;const res={setHeader(){},end(s){out=JSON.parse(s)}};await handler({method,headers:{authorization},body},res);return [res.statusCode,out];}
test('no token or master fails closed',async()=>{const handler=createProviderHandler({env:{},request:()=>{throw Error('unexpected')}});assert.equal((await call(handler,'POST',''))[0],401);assert.equal((await call(handler))[0],503);});
const account={email:'opc04382@gmail.com',localId:'owner',emailVerified:true};
test('non-owner cannot write',async()=>{let n=0;const handler=createProviderHandler({env,request:async()=>{n++;return {ok:true,json:async()=>({users:[{...account,localId:'other'}]})}}});assert.equal((await call(handler))[0],403);assert.equal(n,1);});
test('owner write sends ciphertext only, response never returns key',async()=>{let n=0;const handler=createProviderHandler({env,request:async(url,opts)=>{n++;if(n===1)return {ok:true,json:async()=>({users:[account]})};assert.match(url,/providerVault\/gemini$/);assert(!opts.body.includes(fakeKey));assert.equal(decryptCredential(JSON.parse(opts.body).fields.ciphertext.stringValue,'gemini',master),fakeKey);return {ok:true};}});assert.deepEqual(await call(handler),[200,{saved:true}]);assert.equal(n,2);});

test('saved key check performs metadata GET, never synthesis and returns no secret',async()=>{let n=0;const handler=createProviderHandler({env,request:async(url,opts)=>{n++;if(n===1)return {ok:true,json:async()=>({users:[account]})};if(n===2)return {ok:true,json:async()=>({fields:{ciphertext:{stringValue:encryptCredential(fakeKey,'gemini',master)}}})};assert.match(url,/\/v1beta\/models\?pageSize=1$/);assert.equal(opts.headers['x-goog-api-key'],fakeKey);assert.equal(opts.method,undefined);assert.equal(opts.body,undefined);return {ok:true};}});assert.deepEqual(await call(handler,'POST',token,{provider:'gemini',action:'check'}),[200,{verified:true,provider:'gemini'}]);assert.equal(n,3);});
