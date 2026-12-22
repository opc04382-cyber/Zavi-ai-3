import type { CSSProperties } from "react";
import type { Style } from "./hologram-model";
import "./hologram-portrait.css";
const femaleSprite = new URL("../assets/female-holograms.webp", import.meta.url).href;
const maleSprite = new URL("../assets/male-holograms.webp", import.meta.url).href;
export function HologramPortrait({style,gender,motion=false,faceRight=false,label}:{style:Style;gender:"female"|"male";motion?:boolean;faceRight?:boolean;label?:string}){
 const properties = {"--zavi-sprite":`url("${gender==="female"?femaleSprite:maleSprite}")`,"--zavi-position":`${style.x} ${style.y}`} as CSSProperties;
 return <div role={label?"img":undefined} aria-label={label} aria-hidden={label?undefined:true} className="zavi-portrait-stage" data-style={style.id} data-gender={gender} data-motion={motion} data-facing={faceRight?"right":"original"} style={properties}>
  <div className="zavi-portrait-tile"><div className="zavi-portrait-base"/>{motion&&<><div className="zavi-portrait-hair zavi-hair-a"/><div className="zavi-portrait-hair zavi-hair-b"/></>}</div>
 </div>;
}
