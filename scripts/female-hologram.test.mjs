import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { FEMALE_STYLES, MALE_STYLES, resolveHologramSelection, hologramPreferenceKey } from "../src/components/hologram-model.ts";
const source = readFileSync(new URL("../src/components/HologramConsole.tsx", import.meta.url), "utf8");
const css = readFileSync(new URL("../src/components/hologram-console.css", import.meta.url), "utf8");
const workspace = readFileSync(new URL("../src/components/FaizanWorkspace.tsx", import.meta.url), "utf8");

for (const [gender, styles] of [["female", FEMALE_STYLES], ["male", MALE_STYLES]]) {
  test(gender + " has six selectable avatars and a seventh orb choice", () => {
    assert.equal(styles.length, 6);
    assert.equal(new Set(styles.map(s => s.id)).size, 6);
    assert.deepEqual(new Set(styles.map(s => s.x + "," + s.y)), new Set(["0%,0%","50%,0%","100%,0%","0%,100%","50%,100%","100%,100%"]));
    for (const style of styles) assert.equal(resolveHologramSelection(gender, style.id), style.id);
    assert.equal(resolveHologramSelection(gender, "orb"), "orb");
    assert.equal(resolveHologramSelection(gender, "unknown"), styles[0].id);
    assert.equal(resolveHologramSelection(gender, null), styles[0].id);
    const asset = readFileSync(new URL("../src/assets/" + gender + "-holograms.webp", import.meta.url));
    assert.equal(asset.toString("ascii", 0, 4), "RIFF");
    assert.equal(asset.toString("ascii", 8, 12), "WEBP");
  });
}
test("female preference keys remain compatible and gender/account keys are distinct", () => {
  assert.equal(hologramPreferenceKey("a", "female"), "zavi.femaleHologram.v1.a");
  assert.notEqual(hologramPreferenceKey("a", "female"), hologramPreferenceKey("a", "male"));
  assert.notEqual(hologramPreferenceKey("a", "male"), hologramPreferenceKey("b", "male"));
  assert.equal(resolveHologramSelection("male", FEMALE_STYLES[0].id), MALE_STYLES[0].id);
});
test("both onboarding and the workspace use account/gender key and preserve navigation actions", () => {
  assert.equal((workspace.match(/<HologramConsole\b/g)||[]).length, 2);
  assert.equal((workspace.match(/key=\{user.uid \+ ":" \+ selectedVoiceGender\}/g)||[]).length, 2);
  assert.match(workspace, /onClick: \(\) => setActiveTab\(id\)/);
  assert.match(workspace, /navigation=\{CONTROL_TABS.map/);
  assert.match(workspace, /setActiveTab\("companion"\)/);
  assert.match(workspace, /setActiveTab\("support"\)/);
  assert.match(source, /onClick=\{item.onClick\}/);
  assert.match(source, /localStorage\.setItem\(key, next\)/);
});
test("wire paths are associated with each navigation item; motion can be disabled", () => {
  assert.match(source, /<DashboardWires skin=\{skin\} items=\{navigation\}/);
  assert.match(source, /data-dashboard-skin=\{skin.id\}/);
  assert.match(source, /checked=\{motion\}/);
  assert.match(css, /@media\(prefers-reduced-motion:reduce\)[^]*animation:none/);
  assert.match(css, /@media\(max-width:420px\)/);
});
