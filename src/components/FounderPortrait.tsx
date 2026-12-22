import {useEffect,useState} from "react";
import {deleteDoc,doc,getDoc,setDoc} from "firebase/firestore";
import {db} from "../lib/firebase";
import {OFFICIAL_FOUNDER_NAME,OFFICIAL_COMPANY_NAME} from "../config/brand";
import {useFirebase} from "../contexts/FirebaseContext";
const reference=()=>doc(db,"websiteContent","founder");
const valid=(v:unknown):v is string=>typeof v==="string"&&v.length<=300000&&/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(v);
function usePortrait(){
 const [photo,setPhoto]=useState("");
 useEffect(()=>{let live=true;void getDoc(reference()).then(s=>{const v=s.data()?.photoData;if(live&&valid(v))setPhoto(v)}).catch(()=>{});return()=>{live=false}},[]);
 return {photo,setPhoto};
}
export function FounderPortrait(){
 const {photo}=usePortrait();
 return <div className="zavi-founder-profile" style={{display:"flex",alignItems:"center",gap:12,margin:"12px 0"}}>{photo?<img src={photo} alt={OFFICIAL_FOUNDER_NAME} style={{width:84,height:84,objectFit:"cover",borderRadius:16}}/>:<span aria-hidden="true" style={{display:"grid",placeItems:"center",width:68,height:68,border:"1px solid #577e89",borderRadius:16,fontSize:24}}>FR</span>}<span><strong>{OFFICIAL_FOUNDER_NAME}</strong><br/><small>Founder · {OFFICIAL_COMPANY_NAME}</small></span></div>
}
export function FounderPhotoAdmin(){
 const {isBootstrappedOwner}=useFirebase(),{photo,setPhoto}=usePortrait();
 const [draft,setDraft]=useState(""),[status,setStatus]=useState(""),[busy,setBusy]=useState(false);
 async function select(file?:File){
  setDraft("");setStatus("");if(!file)return;
  if(!["image/jpeg","image/png","image/webp"].includes(file.type)||file.size>210000){setStatus("Choose a JPEG, PNG or WebP photo under 210 KB.");return}
  try{const bitmap=await createImageBitmap(file);bitmap.close();const data=await new Promise<string>((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result));reader.onerror=reject;reader.readAsDataURL(file)});if(!valid(data))throw new Error();setDraft(data)}catch{setStatus("This image could not be decoded.")}
 }
 async function publish(remove=false){
  if(!isBootstrappedOwner||busy||(!remove&&!valid(draft)))return;
  setBusy(true);try{if(remove){await deleteDoc(reference());setPhoto("");setStatus("Portrait removed.")}else{await setDoc(reference(),{photoData:draft});setPhoto(draft);setDraft("");setStatus("Founder portrait published.")}}catch{setStatus("Could not save. Verify owner login and Firestore rules.")}finally{setBusy(false)}
 }
 if(!isBootstrappedOwner)return null;
 return <article className="rounded-2xl border border-white/10 p-4 space-y-3"><h3 className="font-semibold">Founder portrait</h3><p>Choose your own photo. Publishing makes it visible on the public website and workspace.</p>{(draft||photo)&&<img src={draft||photo} alt="Founder portrait preview" className="size-28 object-cover rounded-xl"/>}<input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={e=>void select(e.target.files?.[0])}/><div className="flex flex-wrap gap-2"><button className="rounded-xl border px-4 py-2 disabled:opacity-50" disabled={busy||!draft} onClick={()=>void publish()}>Publish photo</button><button className="rounded-xl border px-4 py-2 disabled:opacity-50" disabled={busy||!photo} onClick={()=>void publish(true)}>Remove public photo</button></div><p role="status">{status}</p></article>
}
