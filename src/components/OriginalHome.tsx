import { useEffect, useRef, useState } from "react";
import { OFFICIAL_PRODUCT_NAME, OFFICIAL_COMPANY_NAME, OFFICIAL_FOUNDER_NAME, OFFICIAL_LOGO_SRC } from "../config/brand";
import "./original-home.css";
import { useFirebase } from "../contexts/FirebaseContext";
import { readContact, type SiteContact } from "../lib/siteContact";
const portrait = new URL("../assets/female-holograms.webp", import.meta.url).href;
function HologramNetwork(){return <div className="zavi-about-network"><div className="zavi-about-options">{["Memory","Skill","Character","Setting"].map((name,i)=><a key={name} href={"#app/"+["memories","skills","character","settings"][i]}><span>{name}</span><i style={{animationDelay:(i*0.35)+"s"}}/></a>)}</div><div className="zavi-about-display"><div className="zavi-hero-hologram zavi-right-facing" role="img" aria-label="Female hologram facing slightly right" style={{backgroundImage:"url("+portrait+")"}}><span className="zavi-hair-right" style={{backgroundImage:"url("+portrait+")"}}/></div><div className="zavi-orbit-pedestal"/></div><div className="zavi-world-panel"><div className="zavi-world-globe"><div className="zavi-world-land"/></div><strong>Global interface</strong><span>Visual globe · not live tracking</span><div className="zavi-waveform" aria-hidden="true">{Array.from({length:18},(_,i)=><i key={i} style={{animationDelay:(i*0.09)+"s"}}/>)}</div></div></div>;}
export type SitePage = "home" | "about" | "features" | "contact";
function CameraPreview() {
 const video = useRef<HTMLVideoElement>(null);
 const stream = useRef<MediaStream|null>(null);
 const generation = useRef(0);
 const [active, setActive] = useState(false);
 const [message, setMessage] = useState("");
 function stop(){ generation.current++; stream.current?.getTracks().forEach(t=>t.stop()); stream.current=null; if(video.current) video.current.srcObject=null; setActive(false); }
 useEffect(()=>()=>{ generation.current++; stream.current?.getTracks().forEach(t=>t.stop()); },[]);
 async function start(){const attempt=++generation.current; setMessage(""); try{if(!navigator.mediaDevices?.getUserMedia) throw new Error();const next=await navigator.mediaDevices.getUserMedia({video:true,audio:false});if(attempt!==generation.current){next.getTracks().forEach(t=>t.stop());return;} stream.current=next;if(video.current)video.current.srcObject=next;setActive(true);}catch{if(attempt===generation.current)setMessage("Camera unavailable or permission declined.");}}
 return <div className="zavi-camera"><h3>Camera preview</h3><p>Only with your permission. Video stays on this device and is not sent to AI.</p><video ref={video} autoPlay muted playsInline hidden={!active}/><button onClick={()=>active?stop():void start()}>{active?"Stop camera":"Allow camera preview"}</button>{message&&<p role="status">{message}</p>}</div>;
}
export function OriginalHome({page="home"}:{page?:SitePage}) {
 const { publicConfig, signInWithGoogle, user, openAuthModal } = useFirebase();
 const [busy,setBusy]=useState(false), [error,setError]=useState(""), [contact,setContact]=useState<SiteContact|null>(null);
 useEffect(()=>{if(page==="contact") void readContact().then(setContact).catch(()=>setContact(null));},[page]);
 const brandName = publicConfig.brandName?.trim() || OFFICIAL_PRODUCT_NAME;
 async function google(){if(user){window.location.hash="#app";return;}setBusy(true);setError("");try{await signInWithGoogle();window.location.hash="#app";}catch{setError("Google sign-in could not finish. Try again or use email sign-in.");}finally{setBusy(false);}}
 return <main className="zavi-original-home">
  <header><a href="#home" className="zavi-home-brand"><img src={OFFICIAL_LOGO_SRC} alt="" /><strong>{brandName}</strong></a><nav><a href="#home">Home</a><a href="#about">About</a><a href="#features">Features</a><a href="#contact">Contact</a><a href="#pair">Pair Android</a><a href="#download">Download</a><a href="#super-admin">Admin</a></nav></header>
  {page==="home" ? <section className="zavi-original-hero"><div><p>{OFFICIAL_COMPANY_NAME}</p><h1>Your personal desktop assistant.</h1><p>Meet ZAVI AI, a personal assistant designed for conversation, productivity and permission-based device control.</p><div className="zavi-home-actions"><a href="#download">Windows download</a><button disabled={busy} onClick={()=>void google()}>{busy?"Connecting…":user?"Open workspace":"Continue with Google"}</button><button onClick={()=>openAuthModal("signin")}>Email sign-in</button></div>{error&&<p role="alert">{error}</p>}</div><div className="zavi-hero-hologram zavi-right-facing" role="img" aria-label="Original cyan female hologram with flowing hair" style={{backgroundImage:"url("+portrait+")"}}><span className="zavi-hair-left" style={{backgroundImage:"url("+portrait+")"}}/><span className="zavi-hair-right" style={{backgroundImage:"url("+portrait+")"}}/></div></section>:
  page==="about"?<section className="zavi-subpage"><p>{OFFICIAL_COMPANY_NAME}</p><h1>About ZAVI AI</h1><h2>Founded by {OFFICIAL_FOUNDER_NAME}</h2><p>Our founder describes six months of learning computer technology, AI and building an original personal assistant. ZAVI AI is the result of that ongoing development effort.</p><p>Powered by {OFFICIAL_COMPANY_NAME}. Our goal is a useful, customizable AI companion that respects user choice and permissions.</p><HologramNetwork/></section>:
  page==="features"?<section className="zavi-subpage"><h1>Features & future</h1><div className="zavi-feature-grid"><article><h2>Windows & laptop control</h2><p>Development preview: local actions require explicit permissions and audit logs.</p></article><article><h2>Android QR pairing</h2><p>In development: secure, short-lived pairing codes and explicit device confirmation. Real phone testing is pending.</p></article><article><h2>Personal conversations</h2><p>Gemini and ElevenLabs integration requires private provider configuration and live verification.</p></article><article><h2>Customize your assistant</h2><p>Choose a character, hologram and voice preferences in the workspace.</p></article></div><CameraPreview/></section>:
  <section className="zavi-subpage"><h1>Contact {OFFICIAL_COMPANY_NAME}</h1>{contact?.whatsapp?<p><a href={"https://wa.me/"+contact.whatsapp} target="_blank" rel="noreferrer">WhatsApp</a></p>:null}{contact?.instagram&&<p><a href={contact.instagram} target="_blank" rel="noreferrer">Instagram</a></p>}{contact?.social&&<p><a href={contact.social} target="_blank" rel="noreferrer">{contact.socialLabel||"Social media"}</a></p>}{!contact?.whatsapp&&!contact?.instagram&&!contact?.social&&<p>Contact links will appear when the site administrator publishes them.</p>}</section>}
  <footer>Created by {OFFICIAL_FOUNDER_NAME} · Powered by {OFFICIAL_COMPANY_NAME}</footer>
 </main>
}
