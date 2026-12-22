import type { CSSProperties } from "react";
import { dashboardWirePath, type DashboardSkin } from "./dashboard-skins";

export function dashboardSkinStyle(skin: DashboardSkin): CSSProperties {
  return { "--dashboard-accent":skin.color, "--dashboard-bg":skin.bg, "--dashboard-panel":skin.panel, "--dashboard-border":skin.border } as CSSProperties;
}

export function DashboardWires({ skin, items, motion }: { skin: DashboardSkin; items: { id: string; active: boolean }[]; motion: boolean }) {
  return <div className={`zavi-console-wires ${motion ? "zavi-wires-moving" : ""}`} aria-hidden="true">
    <svg viewBox="0 0 300 240" preserveAspectRatio="none" width="100%" height="100%">
      {items.map((item, index) => <path key={item.id} data-active={item.active} d={dashboardWirePath(skin.wire, index, items.length)} vectorEffect="non-scaling-stroke" />)}
    </svg>
  </div>;
}
