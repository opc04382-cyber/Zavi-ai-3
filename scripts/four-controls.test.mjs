import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { CONTROL_TABS, THEMES, resolveTheme, preferenceKey, readPreference, savePreference, microphonePermitted } from "../src/components/workspace-preferences.ts";
const source = path => readFileSync(new URL("../" + path, import.meta.url), "utf8");
const workspace = source("src/components/FaizanWorkspace.tsx");
const consoleSource = source("src/components/HologramConsole.tsx");
const data = source("src/lib/dataService.ts");
test("exactly four linked controls, in the requested order", () => {
  assert.deepEqual(CONTROL_TABS, ["memories","skills","character","settings"]);
  assert.match(workspace, /navigation=\{CONTROL_TABS.map/);
  assert.match(consoleSource, /<DashboardWires skin=\{skin\} items=\{navigation\}/);
  for (const tab of CONTROL_TABS) assert.match(workspace, new RegExp('activeTab === "' + tab + '"'));
});
test("theme validation and four real workspace palettes", () => {
  assert.equal(resolveTheme(null), "ocean");
  assert.equal(resolveTheme("invalid"), "ocean");
  for (const theme of THEMES) assert.equal(resolveTheme(theme), theme);
  const css = source("src/components/workspace-theme.css");
  assert.match(css, /--zavi-bg:#02090e/);
  for (const theme of THEMES.slice(1)) assert.match(css, new RegExp('data-zavi-theme="' + theme + '"'));
  assert.match(workspace, /data-zavi-theme=\{theme\}/);
});
test("per-account device preferences, default-deny microphone and safe unavailable storage", () => {
  const storage = new Map();
  const orig = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  Object.defineProperty(globalThis, "localStorage", { configurable:true, value:{ getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v) }});
  try {
    assert.equal(microphonePermitted(null),false);
    assert.equal(microphonePermitted("deny"),false);
    assert.equal(microphonePermitted("allow"),true);
    assert.equal(savePreference("a","microphone","allow"),true);
    assert.equal(readPreference("a","microphone"),"allow");
    assert.equal(readPreference("b","microphone"),null);
    assert.notEqual(preferenceKey("a","theme"),preferenceKey("a","microphone"));
    Object.defineProperty(globalThis,"localStorage",{configurable:true,get(){throw Error("blocked")}});
    assert.equal(readPreference("a","theme"),null);
    assert.equal(savePreference("a","theme","ocean"),false);
  } finally { if(orig) Object.defineProperty(globalThis,"localStorage",orig); else delete globalThis.localStorage; }
});
test("saved history reads newest first with bounded pages and cursor; companion uses chronological recent context", () => {
  assert.match(data,/orderBy\("createdAt", "desc"\), orderBy\(documentId\(\), "desc"\)/);
  assert.match(data,/startAfter\(cursor\)/);
  assert.match(data,/limit\(41\)/);
  assert.match(data,/limit\(51\)/);
  assert.match(data,/listConversationHistoryPage\(uid\)\)\.items\.reverse\(\)/);
  assert.match(workspace,/appendConversationMessage\(user.uid/);
  assert.match(workspace,/<ConversationArchive key=\{user.uid\}/);
});
test("device access does not follow from enabling skills, and voice revocation clears callbacks", () => {
  assert.match(workspace,/if \(!microphoneAllowed\)/);
  assert.match(workspace,/if \(!skill.enabled\) return/);
  assert.match(workspace,/recognition.onresult = null/);
  assert.match(workspace,/if \(recognitionRef.current !== rec\) return/);
  assert.match(source("src/components/SkillPermissions.tsx"),/This workspace cannot grant them/);
  assert.match(workspace,/key=\{user\?\.uid \?\? "anonymous"\}/);
});
