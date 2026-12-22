import { createCipheriv,createDecipheriv,randomBytes } from 'node:crypto';
import config from '../../firebase-applet-config.json' with {type:'json'};
const providers=new Set(['gemini','elevenlabs']);
const keyBytes=env=>/^[A-Fa-f0-9]{64}$/.test(env.ZAVI_VAULT_MASTER_KEY??'')?Buffer.from(env.ZAVI_VAULT_MASTER_KEY,'hex'):null;
export function encryptCredential(value,provider,master){const iv=randomBytes(12),cipher=createCipheriv('aes-256-gcm',master,iv);cipher.setAAD(Buffer.from('zavi-v1:'+provider));const encrypted=Buffer.concat([cipher.update(value,'utf8'),cipher.final()]);return [iv,cipher.getAuthTag(),encrypted].map(b=>b.toString('base64url')).join('.');}
export function decryptCredential(value,provider,master){const [iv,tag,body]=value.split('.').map(s=>Buffer.from(s,'base64url'));const decipher=createDecipheriv('aes-256-gcm',master,iv);decipher.setAAD(Buffer.from('zavi-v1:'+provider));decipher.setAuthTag(tag);return Buffer.concat([decipher.update(body),decipher.final()]).toString('utf8');}
const docUrl=provider=>'https://firestore.googleapis.com/v1/projects/'+encodeURIComponent(config.projectId)+'/databases/'+encodeURIComponent(config.firestoreDatabaseId||'(default)')+'/documents/providerVault/'+provider;
export async function readVaultKey(provider,token,env=process.env,request=fetch){const master=keyBytes(env);if(!master||!providers.has(provider))return null;const response=await request(docUrl(provider),{headers:{Authorization:'Bearer '+token},signal:AbortSignal.timeout(8000),redirect:'error'});if(!response.ok)return null;const value=(await response.json()).fields?.ciphertext?.stringValue;return typeof value==='string'?decryptCredential(value,provider,master):null;}
export function createProviderHandler({env=process.env,request=fetch,firebaseKey=config.apiKey}={}){return async(req,res)=>{
 res.setHeader('Cache-Control','no-store');res.setHeader('Content-Type','application/json');const send=(s,b)=>{res.statusCode=s;return res.end(JSON.stringify(b));};
 if(!['GET','POST'].includes(req.method))return send(405,{error:'Method not allowed'});
 const token=/^Bearer ([A-Za-z0-9._-]{20,8192})$/.exec(req.headers.authorization??'')?.[1];if(!token)return send(401,{error:'Sign in first'});
 const master=keyBytes(env),uid=env.ZAVI_VAULT_OWNER_UID;if(!master||!uid||!firebaseKey)return send(503,{ready:false});
 try{const auth=await request('https://identitytoolkit.googleapis.com/v1/accounts:lookup?key='+encodeURIComponent(firebaseKey),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({idToken:token}),signal:AbortSignal.timeout(8000),redirect:'error'});
 if(!auth.ok)return send(401,{error:'Invalid session'});const account=(await auth.json()).users?.[0];if(!account||account.localId!==uid||account.email!=='opc04382@gmail.com'||account.emailVerified!==true||account.disabled===true)return send(403,{error:'Owner only'});
 if(req.method==='GET'){const probe=await request(docUrl('gemini'),{headers:{Authorization:'Bearer '+token},signal:AbortSignal.timeout(8000),redirect:'error'});return send(probe.ok||probe.status===404?200:503,{ready:probe.ok||probe.status===404});}
 const {provider,key,action}=req.body??{};
 if(action==='check'){
   if(!providers.has(provider))return send(400,{error:'Invalid provider'});
   const stored=await readVaultKey(provider,token,env,request);
   if(!stored)return send(409,{error:'Save a key first'});
   const endpoint=provider==='gemini'?'https://generativelanguage.googleapis.com/v1beta/models?pageSize=1':'https://api.elevenlabs.io/v1/voices';
   const response=await request(endpoint,{headers:provider==='gemini'?{'x-goog-api-key':stored}:{'xi-api-key':stored},signal:AbortSignal.timeout(8000),redirect:'error'});
   return response.ok?send(200,{verified:true,provider}):send(422,{error:'Provider rejected the key or read permission'});
 }
 if(!providers.has(provider)||typeof key!=='string'||!/^\S{12,1024}$/.test(key))return send(400,{error:'Invalid credential'});
 const ciphertext=encryptCredential(key,provider,master);const response=await request(docUrl(provider),{method:'PATCH',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({fields:{ciphertext:{stringValue:ciphertext}}}),signal:AbortSignal.timeout(8000),redirect:'error'});
 return response.ok?send(200,{saved:true}):send(503,{error:'Vault write unavailable'});
 }catch{return send(502,{error:'Vault unavailable'});}
};}
export default createProviderHandler();
