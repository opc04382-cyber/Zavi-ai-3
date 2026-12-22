import { doc, getDoc, setDoc } from "firebase/firestore";
import { db } from "./firebase";
export interface SiteContact { whatsapp:string; instagram:string; social:string; socialLabel:string }
export const EMPTY_CONTACT:SiteContact={whatsapp:"",instagram:"",social:"",socialLabel:""};
function safeUrl(raw:string){if(!raw.trim())return "";const u=new URL(raw.trim());if(u.protocol!=="https:"||u.username||u.password||u.href.length>500)throw new Error("Enter a valid HTTPS link.");return u.href;}
export function validateContact(draft:SiteContact):SiteContact {const whatsapp=draft.whatsapp.replace(/[+\s()-]/g,"");if(whatsapp&&!/^\d{7,15}$/.test(whatsapp))throw new Error("Use international WhatsApp number including country code.");return {whatsapp,instagram:safeUrl(draft.instagram),social:safeUrl(draft.social),socialLabel:draft.socialLabel.trim().slice(0,80)};}
export async function readContact():Promise<SiteContact>{const snap=await getDoc(doc(db,"websiteContent","contact"));if(!snap.exists())return EMPTY_CONTACT;const d=snap.data();return validateContact({whatsapp:typeof d.whatsapp==="string"?d.whatsapp:"",instagram:typeof d.instagram==="string"?d.instagram:"",social:typeof d.social==="string"?d.social:"",socialLabel:typeof d.socialLabel==="string"?d.socialLabel:""});}
export async function saveContact(draft:SiteContact){await setDoc(doc(db,"websiteContent","contact"),validateContact(draft));}
