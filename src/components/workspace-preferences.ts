export const CONTROL_TABS = ["memories", "skills", "character", "settings"] as const;
export const THEMES = ["ocean", "emerald", "violet", "graphite"] as const;
export type WorkspaceTheme = typeof THEMES[number];
export function resolveTheme(value: string | null): WorkspaceTheme {
  return THEMES.find(theme => theme === value) ?? "ocean";
}
export function preferenceKey(accountId: string, name: "theme" | "microphone"): string {
  return "zavi.workspace.v1." + accountId + "." + name;
}
export function readPreference(accountId: string, name: "theme" | "microphone"): string | null {
  try { return localStorage.getItem(preferenceKey(accountId, name)); } catch { return null; }
}
export function savePreference(accountId: string, name: "theme" | "microphone", value: string): boolean {
  try { localStorage.setItem(preferenceKey(accountId, name), value); return true; } catch { return false; }
}
export function microphonePermitted(value: string | null): boolean {
  return value === "allow";
}
