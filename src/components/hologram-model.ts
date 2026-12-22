export const FEMALE_STYLES = [
  { id: "cyan-straight", name: "Cyan Silk", x: "0%", y: "0%" },
  { id: "violet-waves", name: "Violet Waves", x: "50%", y: "0%" },
  { id: "teal-sweep", name: "Teal Flow", x: "100%", y: "0%" },
  { id: "silver-curls", name: "Silver Curls", x: "0%", y: "100%" },
  { id: "emerald-pony", name: "Emerald Ponytail", x: "50%", y: "100%" },
  { id: "indigo-layers", name: "Indigo Layers", x: "100%", y: "100%" },
] as const;
export const MALE_STYLES = [
  { id: "cyan-side-part", name: "Cyan Side Part", x: "0%", y: "0%" },
  { id: "violet-swept", name: "Violet Sweep", x: "50%", y: "0%" },
  { id: "teal-crop", name: "Teal Crop", x: "100%", y: "0%" },
  { id: "silver-waves", name: "Silver Waves", x: "0%", y: "100%" },
  { id: "emerald-comb", name: "Emerald Comb", x: "50%", y: "100%" },
  { id: "indigo-male-layers", name: "Indigo Layers", x: "100%", y: "100%" },
] as const;
export type Style = typeof FEMALE_STYLES[number] | typeof MALE_STYLES[number];

export function resolveHologramSelection(gender: "female" | "male", value: string | null): string {
  const styles = gender === "female" ? FEMALE_STYLES : MALE_STYLES;
  return value === "orb" ? "orb" : styles.find(item => item.id === value)?.id ?? styles[0].id;
}
export function hologramPreferenceKey(accountId: string, gender: "female" | "male"): string {
  return (gender === "female" ? "zavi.femaleHologram.v1." : "zavi.maleHologram.v1.") + accountId;
}
