import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { mkdtemp, rm, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { localWebsiteStore, DEFAULT_CONTENT, validateContent } from './website-store.mjs';
import { createServer } from './server.mjs';
const ORIGIN='http://127.0.0.1:8787',OWNER='Bearer owner-token-1234',USER='Bearer user-token-12345';
test('content validation blocks script URLs and unrecognized fields',()=>{
 assert.equal(validateContent(DEFAULT_CONTENT).founderName,'Faizan Razak');
 assert.throws(()=>validateContent({...DEFAULT_CONTENT,videoUrl:'javascript:alert(1)'}));
 assert.throws(()=>validateContent({...DEFAULT_CONTENT,screenshots:[{url:'https://example.com/one.svg',title:'x',description:'x'}]}));
 assert.throws(()=>validateContent({...DEFAULT_CONTENT,role:'owner'}));
});
test('website admin uploads privately, persists edited content and denies unauthorised requests',async t=>{
 const dir=await mkdtemp(path.join(tmpdir(),'zavi-website-'));
 const db={async login(){return OWNER.slice(7)},async user(t){return [OWNER.slice(7),USER.slice(7)].includes(t)?{id:t,email_confirmed_at:'yes'}:null},async role(uid){return uid===OWNER.slice(7)?'owner':'user'}};
 const server=createServer({db,origin:ORIGIN,websiteStore:localWebsiteStore(dir),fetcher:async()=>new Response(null,{status:404})});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 t.after(async()=>{await new Promise(r=>server.close(r));await rm(dir,{recursive:true,force:true})});
 const base='http://127.0.0.1:'+server.address().port;
 const req=(route,body,auth='',origin=ORIGIN,binary=false)=>new Promise((resolve,reject)=>{
  const data=body===undefined?undefined:binary?body:JSON.stringify(body);
  const r=http.request(base+route,{method:body===undefined?'GET':'POST',headers:{Host:'127.0.0.1:8787',Authorization:auth,Origin:origin,'Content-Type':binary?'application/octet-stream':'application/json',...(data?{'Content-Length':Buffer.byteLength(data)}:{})}},res=>{
   const chunks=[];res.on('data',c=>chunks.push(c));res.on('end',()=>resolve(new Response(Buffer.concat(chunks),{status:res.statusCode})));
  });r.on('error',reject);r.end(data);
 });
 assert.match(await (await req('/admin')).text(),/Website Admin/);
 assert.match(await (await req('/website')).text(),/Faizan Razak/);
 const edited={...DEFAULT_CONTENT,heroTitle:'My own title',screenshots:[{url:'https://example.com/test.png',title:'Local tools',description:'Permission required'}]};
 assert.equal((await req('/api/website-content',edited,USER)).status,403);
 assert.equal((await req('/api/website-content',edited,OWNER,'https://evil.example')).status,403);
 assert.equal((await req('/api/website-content',edited,OWNER)).status,200);
 assert.equal((await (await req('/api/website-content')).json()).content.heroTitle,'My own title');
 assert.equal((await localWebsiteStore(dir).content()).screenshots[0].title,'Local tools');
 const exe=Buffer.alloc(128);exe.write('MZ');exe.writeUInt32LE(64,60);exe.writeUInt32LE(0x4550,64);
 assert.equal((await req('/api/installer-draft',exe,USER,ORIGIN,true)).status,403);
 assert.equal((await req('/api/installer-draft',Buffer.alloc(128),OWNER,ORIGIN,true)).status,400);
 const uploaded=await req('/api/installer-draft',exe,OWNER,ORIGIN,true);assert.equal(uploaded.status,200);
 const draft=(await uploaded.json()).draft;assert.equal(draft.status,'private-draft');assert.equal(draft.sha256,createHash('sha256').update(exe).digest('hex'));
 assert.equal((await req('/api/installer-draft')).status,401);
 assert.equal((await req('/api/installer-draft/download',undefined,USER)).status,403);
 assert.deepEqual(Buffer.from(await (await req('/api/installer-draft/download',undefined,OWNER)).arrayBuffer()),exe);
 assert.equal((await (await req('/api/release')).json()).release,null);
 const events=(await readFile(path.join(dir,'audit.jsonl'),'utf8')).trim().split('\n').map(JSON.parse);
 assert.deepEqual(events.map(e=>e.action),['website.content.update','installer.private.upload']);
});

test('streams a 123 MB synthetic file without loading it into memory',async t=>{
 const {Readable}=await import('node:stream');
 const dir=await mkdtemp(path.join(tmpdir(),'zavi-large-'));t.after(()=>rm(dir,{recursive:true,force:true}));
 const size=123223568;const first=Buffer.alloc(65536);first.write('MZ');first.writeUInt32LE(64,60);first.writeUInt32LE(0x4550,64);
 const chunk=Buffer.alloc(1024*1024);
 async function* chunks(){yield first;for(let left=size-first.length;left>0;left-=chunk.length)yield chunk.subarray(0,Math.min(left,chunk.length))}
 const result=await localWebsiteStore(dir).upload(Readable.from(chunks()),size,'test-owner');
 assert.equal(result.size,size);assert.equal(result.status,'private-draft');
});
