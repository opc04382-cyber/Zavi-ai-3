import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const source = readFileSync(new URL("../src/components/FemaleHologramPicker.tsx", import.meta.url), "utf8");
const css = readFileSync(new URL("../src/components/female-hologram.css", import.meta.url), "utf8");
const workspace = readFileSync(new URL("../src/components/FaizanWorkspace.tsx", import.meta.url), "utf8");
const asset = readFileSync(new URL("../src/assets/female-holograms.webp", import.meta.url));

test("six distinct styles cover the whole 3-by-2 sprite", () => {
  const styles = [...source.matchAll(/id: "([^"]+)", name: "([^"]+)", x: "(\d+%)", y: "(\d+%)"/g)];
  assert.equal(styles.length, 6);
  assert.equal(new Set(styles.map(s => s[1])).size, 6);
  assert.deepEqual(new Set(styles.map(s => s[3]+","+s[4])), new Set(["0%,0%","50%,0%","100%,0%","0%,100%","50%,100%","100%,100%"]));
  assert.equal(asset.toString("ascii", 0, 4), "RIFF");
  assert.equal(asset.toString("ascii", 8, 12), "WEBP");
  assert.match(css, /background-size: 300% 200%/);
});
test("onboarding and companion both include the account-keyed female selector", () => {
  assert.equal((workspace.match(/<FemaleHologramPicker key=\{user.uid\} accountId=\{user.uid\}/g) || []).length, 2);
  assert.match(source, /localStorage\.setItem\(key, next\)/);
  assert.match(source, /aria-pressed=/);
  assert.match(source, /type="button"/);
});
test("motion is opt-out and reduced-motion styling disables animation", () => {
  assert.match(source,/checked=\{motion\}/);
  assert.match(css, /@keyframes zavi-holo-breeze/);
  assert.match(css, /prefers-reduced-motion: reduce[^}]+\{[^}]+animation: none/);
});
