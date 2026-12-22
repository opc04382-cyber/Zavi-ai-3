import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const read = path => fs.readFileSync(new URL('../' + path, import.meta.url), 'utf8');
test('preview uses distinct user-data directory without changing installed identity', () => {
 const main=read('electron/main.cjs');
 const pkg=JSON.parse(read('package.json'));
 assert.match(pkg.scripts['electron:preview'],/--zavi-preview/);
 assert.match(main,/IS_PREVIEW \? "ZAVI AI Preview" : "Faizan Service"/);
 assert.match(main,/IS_PREVIEW \? `\$\{APP_NAME\} — Preview`/);
 assert.ok(main.indexOf('app.setPath("userData"') < main.indexOf('app.requestSingleInstanceLock()'));
});
test('welcome exposes admin route without removing owner verification', () => {
 const w=read('src/components/FaizanWorkspace.tsx');
 const admin=read('src/components/admin/SuperAdminPanel.tsx');
 assert.match(w,/onClick=\{onOpenAdmin\}>Owner Admin Panel/);
 assert.match(admin,/if \(!user\)/);
 assert.match(admin,/if \(!isVerified \|\| !isAdminUser\)/);
 assert.match(admin,/openAuthModal\("signin"\)/);
});
