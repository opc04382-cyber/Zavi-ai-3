export const PAIR_TTL_MS=5*60*1000;
export const PAIR_ORIGIN="https://zavi-ai-website.vercel.app";
export const validToken=(value:string)=>/^[a-f0-9]{64}$/.test(value);
export function createPairToken(){return Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,"0")).join("");}
export async function pairHash(token:string){if(!validToken(token))throw new Error("Invalid QR code");const data=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(token));return Array.from(new Uint8Array(data),b=>b.toString(16).padStart(2,"0")).join("");}
export function canConsume(state:{status:string;expiresAt:{toMillis():number}},now=Date.now()){return state.status==="pending"&&state.expiresAt.toMillis()>now;}
export function pairUrl(token:string){if(!validToken(token))throw new Error("Invalid QR code");return PAIR_ORIGIN+"/#pair="+token;}
