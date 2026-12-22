import { useState } from "react";
import "./female-hologram.css";

const sprite = new URL("../assets/female-holograms.webp", import.meta.url).href;

const STYLES = [
  { id: "cyan-straight", name: "Cyan Silk", x: "0%", y: "0%" },
  { id: "violet-waves", name: "Violet Waves", x: "50%", y: "0%" },
  { id: "teal-sweep", name: "Teal Flow", x: "100%", y: "0%" },
  { id: "silver-curls", name: "Silver Curls", x: "0%", y: "100%" },
  { id: "emerald-pony", name: "Emerald Ponytail", x: "50%", y: "100%" },
  { id: "indigo-layers", name: "Indigo Layers", x: "100%", y: "100%" },
] as const;
type StyleId = typeof STYLES[number]["id"];

function readStyle(key: string): StyleId {
  try {
    const value = localStorage.getItem(key);
    return STYLES.find((item) => item.id === value)?.id ?? STYLES[0].id;
  } catch {
    return STYLES[0].id;
  }
}

export function FemaleHologramPicker({ accountId }: { accountId: string }) {
  const key = "zavi.femaleHologram.v1." + accountId;
  const [selected, setSelected] = useState<StyleId>(() => readStyle(key));
  const [motion, setMotion] = useState(() => {
    try { return localStorage.getItem(key + ".motion") !== "off"; }
    catch { return true; }
  });
  const [status, setStatus] = useState("");
  const active = STYLES.find((item) => item.id === selected) ?? STYLES[0];

  function savePreference(next: StyleId, nextMotion: boolean) {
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

  function portrait(style: typeof STYLES[number], animated = false) {
    return (
      <div className="zavi-holo-frame" aria-hidden="true">
        <div className={animated ? "zavi-holo-portrait zavi-holo-moving" : "zavi-holo-portrait"}
          style={{ backgroundImage: `url("${sprite}")`, backgroundPosition: `${style.x} ${style.y}` }} />
      </div>
    );
  }

  return (
    <section className="zavi-holo-picker" aria-label="Female AI appearance">
      <div className="zavi-holo-preview">
        {portrait(active, motion)}
        <div>
          <h3>Female hologram</h3>
          <p>{active.name}</p>
          <label className="zavi-holo-toggle">
            <input type="checkbox" checked={motion} onChange={(event) => savePreference(selected, event.target.checked)} />
            Gentle motion
          </label>
        </div>
      </div>
      <div className="zavi-holo-options" role="group" aria-label="Choose a hologram style">
        {STYLES.map((style) => (
          <button key={style.id} type="button" aria-pressed={selected === style.id}
            className="zavi-holo-option" onClick={() => savePreference(style.id, motion)}>
            {portrait(style)}
            <span>{style.name}</span>
          </button>
        ))}
      </div>
      <p className="zavi-holo-status" role="status">{status}</p>
    </section>
  );
}
