export const DASHBOARD_SKINS = [
  { id:"cyan-future", name:"01 · Cyan Future", color:"#40e7fa", bg:"#020a11", panel:"#082b39", border:"#2e93ac", frame:"angular", wire:"curve", level:"Standard" },
  { id:"emerald", name:"02 · Emerald", color:"#6ef2b5", bg:"#03100c", panel:"#0d2c22", border:"#34795b", frame:"soft", wire:"curve", level:"Standard" },
  { id:"neon-galaxy", name:"03 · Neon Galaxy", color:"#cb96ff", bg:"#0a051c", panel:"#22103d", border:"#8252bb", frame:"pill", wire:"wave", level:"Advanced" },
  { id:"silver-blue", name:"04 · Silver Blue", color:"#bde7ff", bg:"#070f20", panel:"#1b304d", border:"#82a5c5", frame:"chamfer", wire:"curve", level:"Advanced" },
  { id:"minimal-glass", name:"05 · Minimal Glass", color:"#9cf4f5", bg:"#09151b", panel:"#20333b", border:"#7398a4", frame:"glass", wire:"curve", level:"Standard" },
  { id:"royal-gold", name:"06 · Royal Gold", color:"#ffd37c", bg:"#120d06", panel:"#3e2b12", border:"#b48338", frame:"circuit", wire:"angular", level:"Advanced" },
  { id:"crystal", name:"07 · Crystal Hologram", color:"#cde5ff", bg:"#0b1127", panel:"#273d65", border:"#9ab3f7", frame:"crystal", wire:"curve", level:"Advanced" },
  { id:"red-cyber", name:"08 · Red Cyber", color:"#ff6f79", bg:"#13090c", panel:"#34151b", border:"#a53b47", frame:"circuit", wire:"angular", level:"Advanced" },
  { id:"neon-flow", name:"09 · Neon Flow", color:"#c7a0ff", bg:"#071331", panel:"#182951", border:"#668aff", frame:"flow", wire:"wave", level:"Advanced" },
  { id:"cosmic-orb", name:"10 · Cosmic Energy", color:"#b1c5ff", bg:"#080c20", panel:"#161e42", border:"#6170af", frame:"cosmic", wire:"curve", level:"Advanced" },
] as const;
export type DashboardSkinId = typeof DASHBOARD_SKINS[number]["id"];
export type DashboardSkin = typeof DASHBOARD_SKINS[number];
export const DEFAULT_DASHBOARD_SKIN: DashboardSkinId = "cyan-future";

export function isDashboardSkinId(value: unknown): value is DashboardSkinId {
  return typeof value === "string" && DASHBOARD_SKINS.some(skin => skin.id === value);
}
export function resolveDashboardSkin(value: unknown): DashboardSkin {
  return DASHBOARD_SKINS.find(skin => skin.id === value) ?? DASHBOARD_SKINS[0];
}
export function dashboardWirePath(mode: DashboardSkin["wire"], index: number, count: number): string {
  if (count < 1 || index < 0 || index >= count) return "";
  const y = (index + .5) * 240 / count;
  if (mode === "angular") return `M0 ${y} H105 L245 120 L300 120`;
  if (mode === "wave") return `M0 ${y} C76 ${y + (120-y)*.2},95 ${y - (120-y)*.22},160 ${(y+120)/2} S240 120,300 120`;
  return `M0 ${y} C145 ${y},150 120,300 120`;
}
