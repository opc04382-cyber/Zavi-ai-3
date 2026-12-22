import { OFFICIAL_PRODUCT_NAME, OFFICIAL_COMPANY_NAME, OFFICIAL_FOUNDER_NAME, OFFICIAL_LOGO_SRC } from "../config/brand";
import "./original-home.css";
import { triggerWindowsDownload } from "../lib/download";
import { useFirebase } from "../contexts/FirebaseContext";
export function OriginalHome() {
 const { publicConfig } = useFirebase();
 const brandName = publicConfig.brandName?.trim() || OFFICIAL_PRODUCT_NAME;
 return <main className="zavi-original-home">
  <header><div className="zavi-home-brand"><img src={OFFICIAL_LOGO_SRC} alt="" /><strong>{brandName}</strong></div><nav><a href="#app">Workspace</a><a href="#download" onClick={(event) => { event.preventDefault(); triggerWindowsDownload("homepage-nav"); }}>Download</a><a href="#super-admin">Admin</a></nav></header>
  <section className="zavi-original-hero"><div><p>{OFFICIAL_COMPANY_NAME}</p><h1>Your personal desktop assistant.</h1><p>Explore the Windows development preview. Cloud services and device permissions are tested separately.</p><div className="zavi-home-actions"><a href="#download" onClick={(event) => { event.preventDefault(); triggerWindowsDownload("homepage-hero"); }}>Windows download</a><a href="#app">Open workspace</a></div></div><img src={OFFICIAL_LOGO_SRC} alt="ZAVI AI original mark" /></section>
  <footer>Created by {OFFICIAL_FOUNDER_NAME} · {OFFICIAL_COMPANY_NAME}</footer>
 </main>
}
