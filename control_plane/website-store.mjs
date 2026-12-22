import { mkdir, readFile, writeFile, rename, appendFile, unlink, open, stat } from 'node:fs/promises';
import { createWriteStream, createReadStream } from 'node:fs';
import { createHash, randomUUID } from 'node:crypto';
import { pipeline } from 'node:stream/promises';
import { Transform } from 'node:stream';
import path from 'node:path';

export const MAX_INSTALLER_BYTES = 200 * 1024 * 1024;
export const INSTALLER_FILE = 'ZAVI-AI-Setup.exe';
export const DEFAULT_CONTENT = Object.freeze({ productName:'ZAVI AI', companyName:'Faizan Service', founderName:'Faizan Razak',
  assistantName:'ZAVI', heroTitle:'Your personal desktop assistant', heroDescription:'A Windows assistant in development. Local actions require permission.',
  videoUrl:'', screenshots:[] });
const bad = message => { const err=new Error(message); err.status=400; throw err; };
function field(value,max,required=true) {
  if(typeof value!=='string'||value.trim().length>max||(required&&!value.trim())) bad('Invalid website content field');
  return value.trim();
}
function media(value, extensions) {
  value=field(value,500,false); if(!value)return '';
  let u; try{u=new URL(value)}catch{bad('Invalid media URL')}
  if(u.protocol!=='https:'||u.username||u.password||u.hash||!extensions.test(u.pathname))bad('Use a direct HTTPS media URL with a supported file extension');
  return u.href;
}
export function validateContent(input) {
  if(!input||typeof input!=='object'||Array.isArray(input))bad('Invalid content');
  const keys=Object.keys(DEFAULT_CONTENT);
  if(Object.keys(input).some(k=>!keys.includes(k)))bad('Unknown website field');
  if(!Array.isArray(input.screenshots)||input.screenshots.length>6)bad('Up to six screenshots');
  return {productName:field(input.productName,80),companyName:field(input.companyName,80),
    founderName:field(input.founderName,80),assistantName:field(input.assistantName,80),
    heroTitle:field(input.heroTitle,140),heroDescription:field(input.heroDescription,500),videoUrl:media(input.videoUrl,/\.(mp4|webm)$/i),
    screenshots:input.screenshots.map(item=>{
      if(!item||typeof item!=='object'||Array.isArray(item)||Object.keys(item).some(k=>!['url','title','description'].includes(k)))bad('Invalid screenshot');
      const url=media(item.url,/\.(png|jpe?g|webp|avif)$/i);if(!url)bad('Screenshot URL required');
      return {url,title:field(item.title,80),description:field(item.description,300)};
    })};
}
export function memoryWebsiteStore() {
  let content=structuredClone(DEFAULT_CONTENT);
  return {async content(){return structuredClone(content)},async save(value){content=validateContent(value);return structuredClone(content)}};
}
export function localWebsiteStore(directory, clock=Date.now) {
  const root=path.resolve(directory), contentPath=path.join(root,'content.json'), draftPath=path.join(root,'draft.json');
  let uploading=false;
  const prepare=()=>mkdir(root,{recursive:true,mode:0o700});
  async function readJson(file,fallback){try{return JSON.parse(await readFile(file,'utf8'))}catch(e){if(e.code==='ENOENT')return fallback;throw e}}
  async function atomic(file,value){const tmp=path.join(root,randomUUID()+'.tmp');try{await writeFile(tmp,JSON.stringify(value),{flag:'wx',mode:0o600});await rename(tmp,file)}finally{await unlink(tmp).catch(()=>{})}}
  async function audit(actor,action,metadata={}){await appendFile(path.join(root,'audit.jsonl'),JSON.stringify({at:new Date(clock()).toISOString(),actor,action,...metadata})+'\n',{mode:0o600})}
  async function draft(){const data=await readJson(draftPath,null);if(!data)return null;if(!/^[0-9a-f-]{36}\.exe$/.test(data.storedName))throw Error('Invalid draft metadata');const file=path.join(root,data.storedName);if((await stat(file)).size!==data.size)throw Error('Draft size mismatch');return {...data,file}}
  const publicMeta=d=>d?{fileName:INSTALLER_FILE,size:d.size,sha256:d.sha256,uploadedAt:d.uploadedAt,status:'private-draft'}:null;
  return {
    async content(){return validateContent(await readJson(contentPath,DEFAULT_CONTENT))},
    async save(value,actor){const content=validateContent(value);await prepare();await audit(actor,'website.content.update');await atomic(contentPath,content);return content},
    async metadata(){return publicMeta(await draft())},
    async download(){const d=await draft();return d?{meta:publicMeta(d),stream:createReadStream(d.file)}:null},
    async upload(stream,declaredSize,actor){
      if(!Number.isSafeInteger(declaredSize)||declaredSize<68||declaredSize>MAX_INSTALLER_BYTES)bad('Installer size must be within the 200 MiB staging limit');
      if(uploading){const e=Error('Another upload is running');e.status=409;throw e}
      uploading=true;const name=randomUUID()+'.exe',file=path.join(root,name);let committed=false;
      try{
        await prepare();const previous=await draft();let size=0;const hash=createHash('sha256');
        const meter=new Transform({transform(chunk,_encoding,callback){size+=chunk.length;if(size>MAX_INSTALLER_BYTES||size>declaredSize)return callback(Error('Size limit exceeded'));hash.update(chunk);callback(null,chunk)}});
        await pipeline(stream,meter,createWriteStream(file,{flags:'wx',mode:0o600}));
        if(size!==declaredSize)bad('Incomplete upload');
        const handle=await open(file,'r');
        try{const head=Buffer.alloc(Math.min(size,65536));const {bytesRead}=await handle.read(head,0,head.length,0);
          if(bytesRead<68||head.toString('ascii',0,2)!=='MZ')bad('Not a Windows executable');
          const pe=head.readUInt32LE(60);if(pe<64||pe+4>bytesRead||head.readUInt32LE(pe)!==0x4550)bad('Missing PE header');
        }finally{await handle.close()}
        const data={storedName:name,size,sha256:hash.digest('hex'),uploadedAt:new Date(clock()).toISOString()};
        await audit(actor,'installer.private.upload',{size,sha256:data.sha256});
        await atomic(draftPath,data);committed=true;
        if(previous)await unlink(previous.file).catch(()=>{});
        return publicMeta(data);
      }finally{if(!committed)await unlink(file).catch(()=>{});uploading=false}
    }
  };
}
