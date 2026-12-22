import test from 'node:test';
import http from 'node:http';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { makeControl, selectRelease, REPO, INSTALLER } from './core.mjs';
import { createServer } from './server.mjs';
import { supabaseAdapter } from './supabase.mjs';

const ORIGIN='http://127.0.0.1:8787';
const OWNER='Bearer owner-token-1234', USER='Bearer user-token-12345';
const now=Date.parse('2026-12-22T00:00:00Z');
const release={draft:false,prerelease:false,tag_name:'v1.0.0',assets:[{name:INSTALLER,state:'uploaded',size:123,
  browser_download_url:'https://github.com/'+REPO+'/releases/download/v1.0.0/'+INSTALLER,digest:'sha256:'+'a'.repeat(64)}]};
function fakeDb() {
  const tokens=[], devices=[];
  return {
    tokens,devices,
    async login(){return OWNER.slice(7);},
    async user(t){return ['owner-token-1234','user-token-12345'].includes(t)?{id:t,email_confirmed_at:'yes'}:null;},
    async role(u){return u===OWNER.slice(7)?'owner':'user';},
    async licensed(){return true;},
    async issue(row){tokens.push({...row});},
    async consume(uid,hash,time){const row=tokens.find(x=>x.user_id===uid&&x.token_hash===hash&&!x.consumed_at&&x.expires_at>time);if(!row)return null;row.consumed_at=time;return row;},
    async register(row){devices.push(row);}
  };
}
test('owner settings write-only, normal user denied',async()=>{
  const c=makeControl({db:fakeDb(),origin:ORIGIN});
  await assert.rejects(c.handle('GET','/settings',USER),{status:403});
  await assert.rejects(c.handle('POST','/settings',USER,{geminiKey:'test-key-123'}),{status:403});
  const saved=await c.handle('POST','/settings',OWNER,{geminiKey:'test-key-123',model:'gemini-test'});
  assert.equal(saved.geminiConfigured,true);assert.equal(saved.providerCallsEnabled,false);
  assert.ok(!JSON.stringify(saved).includes('test-key-123'));
  await assert.rejects(c.handle('POST','/settings',OWNER,{role:'owner'}),{status:400});
});
test('missing or unverified auth denied',async()=>{
  const db=fakeDb(),c=makeControl({db,origin:ORIGIN});
  await assert.rejects(c.handle('GET','/me',''),{status:401});
  db.user=async()=>({id:'id'});
  await assert.rejects(c.handle('GET','/me',OWNER),{status:401});
});
test('pair token encrypted by hashing, owner scoped, one-time and no permissions',async()=>{
  const db=fakeDb(),c=makeControl({db,origin:ORIGIN,now:()=>now});
  const result=await c.handle('POST','/pair/start',OWNER,{deviceLabel:'Laptop'});
  const token=new URL(result.url).hash.slice(6);
  assert.equal(db.tokens[0].token_hash,createHash('sha256').update(token).digest('hex'));
  assert.ok(!JSON.stringify(db.tokens).includes(token));
  const payload={token,deviceLabel:'Phone',confirm:true};
  await assert.rejects(c.handle('POST','/pair/confirm',USER,payload),{status:409});
  await assert.rejects(c.handle('POST','/pair/confirm',OWNER,{...payload,confirm:false}),{status:400});
  const outcomes=await Promise.allSettled([c.handle('POST','/pair/confirm',OWNER,payload),c.handle('POST','/pair/confirm',OWNER,payload)]);
  assert.equal(outcomes.filter(x=>x.status==='fulfilled').length,1);
  assert.equal(db.devices.length,1);assert.equal(db.devices[0].camera_permission,false);assert.equal(db.devices[0].microphone_permission,false);
});
test('expired and unlicensed pairing blocked',async()=>{
  let time=now;const db=fakeDb(),c=makeControl({db,origin:ORIGIN,now:()=>time});
  const result=await c.handle('POST','/pair/start',OWNER,{deviceLabel:'Laptop'});
  time+=300001;
  await assert.rejects(c.handle('POST','/pair/confirm',OWNER,{token:new URL(result.url).hash.slice(6),deviceLabel:'Phone',confirm:true}),{status:409});
  db.licensed=async()=>false;
  await assert.rejects(c.handle('POST','/pair/start',OWNER,{deviceLabel:'Laptop'}),{status:403});
});
test('release exact repo/asset/digest, no alternate exe or draft',()=>{
  assert.equal(selectRelease(release).sha256,'a'.repeat(64));
  for(const data of [{...release,draft:true},{...release,prerelease:true},{...release,assets:[{...release.assets[0],name:'random.exe'}]},
    {...release,assets:[{...release.assets[0],browser_download_url:'https://github.com/other/repo/releases/download/v1.0.0/'+INSTALLER}]},
    {...release,assets:[{...release.assets[0],digest:null}]}]) assert.equal(selectRelease(data),null);
});
test('Supabase consume uses user scope, expiry and atomic unconsumed filter',async()=>{
  let seen;const db=supabaseAdapter({url:'https://test.supabase.co',publicKey:'test-pub',serviceKey:'test-secret',fetcher:async(url,opts)=>{
    seen={url:new URL(url),opts};return Response.json([{device_label:'Laptop'}]);
  }});
  await db.consume('user-1','hashed','2026-12-22T00:00:00.000Z');
  assert.equal(seen.opts.method,'PATCH');assert.equal(seen.url.searchParams.get('user_id'),'eq.user-1');
  assert.equal(seen.url.searchParams.get('consumed_at'),'is.null');assert.equal(seen.url.searchParams.get('expires_at'),'gt.2026-12-22T00:00:00.000Z');
});
test('live local HTTP UI, login, real QR PNG, same-user pairing, release and origin guard',async t=>{
  const db=fakeDb(), server=createServer({db,origin:ORIGIN,clock:()=>now,fetcher:async()=>Response.json(release)});
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  t.after(()=>new Promise(resolve=>server.close(resolve)));
  const base='http://127.0.0.1:'+server.address().port;
  const req=(path,body,auth=OWNER,origin=ORIGIN)=>new Promise((resolve,reject)=>{
    const data=body===undefined?undefined:JSON.stringify(body);
    const r=http.request(base+path,{method:body===undefined?'GET':'POST',
      headers:{Host:'127.0.0.1:8787',Authorization:auth,Origin:origin,'Content-Type':'application/json',
        ...(data?{'Content-Length':Buffer.byteLength(data)}:{})}}, res=>{
      const chunks=[];res.on('data',c=>chunks.push(c));res.on('end',()=>resolve(new Response(Buffer.concat(chunks),{status:res.statusCode})));
    });
    r.on('error',reject);r.end(data);
  });
  assert.match(await (await req('/')).text(),/ZAVI AI/);
  assert.equal((await req('/api/login',{email:'a@example.com',password:'password'})).status,200);
  assert.equal((await req('/api/settings',{},OWNER,'https://other.example')).status,403);
  const result=await (await req('/api/pair/start',{deviceLabel:'Laptop'})).json();
  assert.match(result.qr,/^data:image\/png;base64,iVBOR/);
  const confirmed=await req('/api/pair/confirm',{token:new URL(result.url).hash.slice(6),deviceLabel:'Phone',confirm:true});
  assert.equal(confirmed.status,200);
  assert.equal((await (await req('/api/release')).json()).release.file,INSTALLER);
});
