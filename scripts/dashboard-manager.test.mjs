import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DASHBOARD_SKINS, DEFAULT_DASHBOARD_SKIN, isDashboardSkinId, resolveDashboardSkin, dashboardWirePath } from "../src/components/dashboard-skins.ts";
import { MALE_STYLES, FEMALE_STYLES, resolveHologramSelection, hologramPreferenceKey } from "../src/components/hologram-model.ts";
const read = path => readFileSync(new URL("../" + path, import.meta.url), "utf8");

test("ten allowlisted dashboard templates have distinct IDs and supported geometry", () => {
  assert.equal(DASHBOARD_SKINS.length, 10);
  assert.equal(new Set(DASHBOARD_SKINS.map(s => s.id)).size, 10);
  for (const skin of DASHBOARD_SKINS) {
    assert.equal(isDashboardSkinId(skin.id), true);
    assert.equal(resolveDashboardSkin(skin.id).id, skin.id);
    const paths = Array.from({length:4},(_,i)=>dashboardWirePath(skin.wire,i,4));
    assert.equal(new Set(paths).size,4);
    assert.ok(paths.every(p=>p.endsWith("300 120")));
  }
  assert.equal(isDashboardSkinId("malicious-css"),false);
  assert.equal(resolveDashboardSkin(null).id,DEFAULT_DASHBOARD_SKIN);
});
test("global template selection does not alter the existing avatar preferences", () => {
  for (const skin of DASHBOARD_SKINS) {
    resolveDashboardSkin(skin.id);
    assert.equal(resolveHologramSelection("female", FEMALE_STYLES[3].id), FEMALE_STYLES[3].id);
    assert.equal(resolveHologramSelection("male", MALE_STYLES[5].id), MALE_STYLES[5].id);
    assert.equal(resolveHologramSelection("male", "orb"), "orb");
    assert.equal(hologramPreferenceKey("u","male"),"zavi.maleHologram.v1.u");
  }
  const workspace = read("src/components/FaizanWorkspace.tsx");
  const console = read("src/components/HologramConsole.tsx");
  assert.match(workspace,/dashboardSkin=\{dashboard.active\}/);
  assert.match(workspace,/key=\{user.uid \+ ":" \+ selectedVoiceGender\}/);
  assert.match(console,/const key = hologramPreferenceKey\(accountId, gender\)/);
  assert.match(console,/selected === "orb" \? orb\(motion\) : portrait\(active, motion\)/);
});
test("configuration stores only the global ID and updater; database rules require administrator", () => {
  const config = read("src/lib/dashboardConfig.ts");
  const rules = read("firestore.rules").split("match /dashboardConfig/{configId}")[1].split("match /appConfig")[0];
  assert.match(config,/onSnapshot\(dashboardRef\(\)/);
  assert.match(config,/snapshot.metadata.hasPendingWrites/);
  assert.match(config,/setDoc\(dashboardRef\(\), \{ skinId, updatedBy: uid, updatedAt: serverTimestamp\(\) \}\)/);
  assert.match(rules,/allow create, update: if configId == 'active' && isAdmin\(\)/);
  assert.match(rules,/hasOnly\(\['skinId', 'updatedBy', 'updatedAt'\]\)/);
  assert.match(rules,/updatedBy == request.auth.uid/);
  for (const skin of DASHBOARD_SKINS) assert.ok(rules.includes("'" + skin.id + "'"));
  assert.match(rules,/allow list, delete: if false/);
});
test("admin preview never publishes by choosing an avatar or picking a design", () => {
  const admin = read("src/components/admin/DashboardDesignAdmin.tsx");
  assert.match(admin,/setDraft\(skin.id\); setConfirm\(false\)/);
  assert.match(admin,/if \(!confirm \|\| busy \|\| config.status !== "ready"/);
  assert.match(admin,/publishDashboardSkin\(preview.id, uid\)/);
  assert.match(admin,/onChange=\{e => setAvatar/);
  assert.match(read("src/components/admin/SuperAdminPanel.tsx"),/activeTab === "dashboard" \? <DashboardDesignAdmin/);
});
