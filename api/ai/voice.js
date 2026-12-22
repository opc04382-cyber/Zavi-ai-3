import config from '../../firebase-applet-config.json' with {type:'json'};
import {readVaultKey} from '../admin/provider-keys.js';
export const VOICES={female:{name:'Sweety – Relatable & Conversational',id:'f3poh3XQGygThbdVuySb'},male:{name:'Amogh M - Calm Podcast & Vlog Host',id:'PaU2CH1nrMpWqSLgPGXA'}};
export function createVoiceHandler({env=process.env,request=fetch,firebaseKey=config.apiKey}={}){return async(req,res)=>{
 res.setHeader('Cache-Control','no-store');const send=(s,b)=>{res.statusCode=s;res.setHeader('Content-Type','application/json');return res.end(JSON.stringify(b));};
 if(req.method!=='POST')return send(405,{error:'POST required'});
 if(env.ZAVI_ELEVENLABS_ENABLED!=='true'||!env.ZAVI_VAULT_OWNER_UID||!firebaseKey)return send(503,{error:'Owner voice preview disabled'});
 const token=/^Bearer ([A-Za-z0-9._-]{20,8192})$/.exec(req.headers.authorization??'')?.[1];if(!token)return send(401,{error:'Sign in first'});
 const {text,gender,consent}=req.body??{};if(consent!==true||typeof text!=='string'||!text.trim()||text.length>300||!Object.hasOwn(VOICES,gender))return send(400,{error:'Explicit credit consent, voice and 1–300 characters required'});
 try{
 const check=await request('https://identitytoolkit.googleapis.com/v1/accounts:lookup?key='+encodeURIComponent(firebaseKey),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({idToken:token}),redirect:'error',signal:AbortSignal.timeout(8000)});
 if(!check.ok)return send(401,{error:'Invalid session'});const user=(await check.json()).users?.[0];
 if(!user||user.localId!==env.ZAVI_VAULT_OWNER_UID||user.email!=='opc04382@gmail.com'||user.emailVerified!==true||user.disabled===true)return send(403,{error:'Owner only'});
 const key=await readVaultKey('elevenlabs',token,env,request);if(!key)return send(503,{error:'Save ElevenLabs key in owner admin first'});
 const voice=await request('https://api.elevenlabs.io/v1/text-to-speech/'+VOICES[gender].id+'?output_format=mp3_44100_128',{method:'POST',headers:{'xi-api-key':key,'Content-Type':'application/json','Accept':'audio/mpeg'},body:JSON.stringify({text:text.trim(),model_id:'eleven_multilingual_v2'}),signal:AbortSignal.timeout(20000),redirect:'error'});
 if(!voice.ok)return send(voice.status===429?429:502,{error:'Voice provider rejected request. Check voice access, key and quota.'});
 const audio=Buffer.from(await voice.arrayBuffer());if(!audio.length||audio.length>2_000_000)return send(502,{error:'Unexpected voice response'});
 res.statusCode=200;res.setHeader('Content-Type','audio/mpeg');return res.end(audio);
 }catch{return send(502,{error:'Voice preview unavailable'});}
};}
export default createVoiceHandler();
