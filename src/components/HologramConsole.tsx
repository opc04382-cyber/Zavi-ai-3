import { useState, type ReactNode } from "react";
import "./hologram-console.css";
import "./dashboard-skins.css";
import { DashboardWires, dashboardSkinStyle } from "./DashboardWires";
import { resolveDashboardSkin, type DashboardSkinId } from "./dashboard-skins";
import { FEMALE_STYLES, MALE_STYLES, type Style, resolveHologramSelection, hologramPreferenceKey } from "./hologram-model";

const femaleSprite = new URL("../assets/female-holograms.webp", import.meta.url).href;
const maleSprite = new URL("../assets/male-holograms.webp", import.meta.url).href;

type NavigationItem = { id: string; label: string; icon: ReactNode; active: boolean; onClick: () => void };

function getPreference(key: string) {
  try { return localStorage.getItem(key); } catch { return null; }
}

export function HologramConsole({
  accountId, gender, name, navigation = [], enabledSkills = [], accountDetails, listening = false, appearanceOpen = false, dashboardSkin,
}: {
  accountId: string; gender: "female" | "male"; name: string;
  navigation?: NavigationItem[]; enabledSkills?: string[]; accountDetails?: ReactNode; listening?: boolean; appearanceOpen?: boolean; dashboardSkin?: DashboardSkinId;
}) {
  const skin = resolveDashboardSkin(dashboardSkin);
  const styles = gender === "female" ? FEMALE_STYLES : MALE_STYLES;
  const sprite = gender === "female" ? femaleSprite : maleSprite;
  // Maintain compatibility with existing female selections.
  const key = hologramPreferenceKey(accountId, gender);
  const [selected, setSelected] = useState(() => {
    const value = getPreference(key);
    return resolveHologramSelection(gender, value);
  });
  const [motion, setMotion] = useState(() => getPreference(key + ".motion") !== "off");
  const [status, setStatus] = useState("");
  const [showStyles, setShowStyles] = useState(!navigation.length);
  const active = styles.find((item) => item.id === selected) ?? styles[0];

  function savePreference(next: string, nextMotion: boolean) {
    setSelected(next);
    setMotion(nextMotion);
    try {
      localStorage.setItem(key, next);
      localStorage.setItem(key + ".motion", nextMotion ? "on" : "off");
      setStatus("Saved on this device.");
    } catch {
      setStatus("Selected for this session; device storage is unavailable.");
    }
  }

  function portrait(style: Style, animated = false) {
    return <div className="zavi-console-frame" aria-hidden="true">
      <div className={`zavi-console-portrait ${gender === "male" ? "zavi-console-male" : ""} ${animated ? "zavi-console-moving" : ""}`}
        style={{ backgroundImage: `url("${sprite}")`, backgroundPosition: `${style.x} ${style.y}` }} />
    </div>;
  }

  function orb(animated = false) {
    return <div className="zavi-console-frame zavi-orb-frame" aria-hidden="true">
      <div className={`zavi-orb ${animated ? "zavi-orb-moving" : ""}`}>
        <i /><i /><i /><i /><i />
      </div>
    </div>;
  }

  return (
    <section className="zavi-console" aria-label="AI hologram and controls" data-listening={listening} data-dashboard-skin={skin.id} data-dashboard-frame={skin.frame} style={dashboardSkinStyle(skin)}>
      <div className={navigation.length ? "zavi-console-network" : "zavi-console-onboarding"}>
        {navigation.length > 0 && <>
          <div className="zavi-console-nav">
            <nav aria-label="Workspace controls" style={{ gridTemplateRows: `repeat(${navigation.length}, minmax(44px, 1fr))` }}>
              {navigation.map(item => (
                <button type="button" key={item.id} onClick={item.onClick} aria-current={item.active ? "page" : undefined}>
                  {item.icon}<span>{item.label}</span>
                </button>
              ))}
            </nav>
            {enabledSkills.length > 0 && <div className="zavi-console-skills">
              <span>Enabled skills</span>
              <ul>{enabledSkills.slice(0, 5).map((skill, i) => <li key={i}>{skill}</li>)}</ul>
              {enabledSkills.length > 5 && <span>+{enabledSkills.length - 5} more</span>}
            </div>}
            {accountDetails}
          </div>
          <DashboardWires skin={skin} items={navigation} motion={motion} />
        </>}
        <div className="zavi-console-display">
          <div className="zavi-console-visual">
            {selected === "orb" ? orb(motion) : portrait(active, motion)}
          </div>
          <div className="zavi-console-caption">
            <strong>{name || "ZAVI AI"}</strong>
            <span>{selected === "orb" ? "Energy Orb" : active.name}</span>
            {listening && <span className="zavi-console-listening">Listening</span>}
          </div>
        </div>
      </div>
      <div className="zavi-console-toolbar">
        {!appearanceOpen && <button type="button" onClick={() => setShowStyles(v => !v)} aria-expanded={showStyles}>Choose hologram style {showStyles ? "−" : "+"}</button>}
        <label><input type="checkbox" checked={motion} onChange={e => savePreference(selected, e.target.checked)} /> Gentle motion</label>
      </div>
      {(showStyles || appearanceOpen) && <div className="zavi-console-options" role="group" aria-label={`Choose ${gender} hologram style`}>
        {styles.map(style => (
          <button key={style.id} type="button" aria-pressed={selected === style.id} onClick={() => savePreference(style.id, motion)}>
            {portrait(style)}<span>{style.name}</span>
          </button>
        ))}
        <button type="button" aria-pressed={selected === "orb"} onClick={() => savePreference("orb", motion)}>{orb()}<span>Energy Orb</span></button>
      </div>}
      {status && <p className="zavi-console-status" role="status">{status}</p>}
    </section>
  );
}
