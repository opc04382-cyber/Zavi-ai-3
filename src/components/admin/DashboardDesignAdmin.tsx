import { useState } from "react";
import { DASHBOARD_SKINS, resolveDashboardSkin, type DashboardSkin, type DashboardSkinId } from "../dashboard-skins";
import { DashboardWires, dashboardSkinStyle } from "../DashboardWires";
import { useDashboardConfig, publishDashboardSkin } from "../../lib/dashboardConfig";
import { CONTROL_TABS } from "../workspace-preferences";
import "../hologram-console.css";
import "../dashboard-skins.css";

const femaleImage = new URL("../../assets/female-holograms.webp", import.meta.url).href;
const maleImage = new URL("../../assets/male-holograms.webp", import.meta.url).href;
const labels = ["Memory","Skill","Character","Setting"];
type PreviewAvatar = "female" | "male" | "orb";

function DashboardPreview({ skin, avatar }: { skin: DashboardSkin; avatar: PreviewAvatar }) {
  return <div className="zavi-console dashboard-mini" data-dashboard-skin={skin.id} data-dashboard-frame={skin.frame} style={dashboardSkinStyle(skin)} aria-hidden="true">
    <div className="zavi-console-network">
      <div className="zavi-console-nav"><nav>{labels.map(label => <span className="dashboard-preview-node" key={label}>{label}</span>)}</nav></div>
      <DashboardWires skin={skin} items={CONTROL_TABS.map(id => ({ id, active: false }))} motion={false} />
      <div className="zavi-console-display"><div className="zavi-console-visual">
        {avatar === "orb" ? <div className="zavi-console-frame zavi-orb-frame"><div className="zavi-orb"><i/><i/><i/><i/><i/></div></div>
          : <div className="zavi-console-frame"><div className={`zavi-console-portrait ${avatar === "male" ? "zavi-console-male" : ""}`} style={{ backgroundImage: `url("${avatar === "male" ? maleImage : femaleImage}")`, backgroundPosition: "0% 0%" }}/></div>}
      </div></div>
    </div>
  </div>;
}

export function DashboardDesignAdmin({ uid }: { uid: string }) {
  const config = useDashboardConfig();
  const [draft, setDraft] = useState<DashboardSkinId | null>(null);
  const [avatar, setAvatar] = useState<PreviewAvatar>("female");
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [notice, setNotice] = useState("");
  const preview = resolveDashboardSkin(draft ?? config.active);

  async function activate() {
    if (!confirm || busy || config.status !== "ready" || preview.id === config.active) return;
    setBusy(true);
    setNotice("");
    try {
      await publishDashboardSkin(preview.id, uid);
      setConfirm(false);
      setDraft(null);
      setNotice("Dashboard saved. Connected compatible user panels receive the change automatically.");
    } catch {
      setNotice("Dashboard was not confirmed as saved. Check administrator permissions and the deployment of database rules.");
    } finally { setBusy(false); }
  }

  return <section className="rounded-2xl border border-white/15 bg-[#070b10] p-5 space-y-5">
    <div>
      <h2 className="text-xl font-semibold">User-panel dashboard designs</h2>
      <p className="text-sm text-gray-300 mt-1">Choose the global dashboard design. Each user's existing hologram, voice and preferences stay unchanged.</p>
      <p className="mt-2 text-sm text-[#9ce9ee]">Active design: {resolveDashboardSkin(config.active).name} {config.status !== "ready" && `(server status: ${config.status})`}</p>
    </div>
    <div className="dashboard-design-grid">
      {DASHBOARD_SKINS.map(skin => <button key={skin.id} type="button" className="dashboard-design-card" aria-pressed={preview.id === skin.id}
        disabled={busy} onClick={() => { setDraft(skin.id); setConfirm(false); setNotice(""); }}>
        <DashboardPreview skin={skin} avatar={avatar} />
        <span className="block text-sm font-semibold mt-2">{skin.name}</span>
        <span className="text-xs text-gray-300">{skin.level}{config.status === "ready" && config.active === skin.id ? " · Active" : ""}</span>
      </button>)}
    </div>
    <div className="dashboard-preview-large space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="font-semibold">Preview: {preview.name}</h3>
        <label className="text-sm">Sample hologram <select className="ml-2 bg-black border border-white/20 rounded-lg p-2" value={avatar} onChange={e => setAvatar(e.target.value as PreviewAvatar)}>
          <option value="female">Female</option><option value="male">Male</option><option value="orb">Energy Orb</option>
        </select></label>
      </div>
      <DashboardPreview skin={preview} avatar={avatar} />
      <p className="text-xs text-gray-400">Preview hologram is for demonstration only and is never published.</p>
      {config.status !== "ready" && <p role="status" className="text-sm text-amber-200">Publishing is unavailable until the server confirms the current design.</p>}
      {confirm ? <div className="flex flex-wrap gap-3 items-center rounded-xl border border-amber-300/30 p-3">
        <p className="text-sm">Apply {preview.name} to all compatible user panels?</p>
        <button type="button" disabled={busy || config.status !== "ready"} className="rounded-lg px-4 py-2 bg-[#69e0e6] text-black font-semibold disabled:opacity-50" onClick={() => void activate()}>{busy ? "Saving…" : "Confirm activation"}</button>
        <button type="button" disabled={busy} className="border border-white/30 rounded-lg px-4 py-2" onClick={() => setConfirm(false)}>Cancel</button>
      </div> : <button type="button" disabled={busy || config.status !== "ready" || preview.id === config.active} className="rounded-lg px-4 py-2 bg-[#69e0e6] text-black font-semibold disabled:opacity-50" onClick={() => setConfirm(true)}>Activate for all users</button>}
      {notice && <p role="status" className="text-sm">{notice}</p>}
    </div>
  </section>;
}
