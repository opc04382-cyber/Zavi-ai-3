import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const read = path => fs.readFileSync(new URL('../' + path, import.meta.url), 'utf8');
test('ZAVI AI installer naming is consistent across desktop, download policy and staging build', () => {
 const pkg = JSON.parse(read('package.json'));
 assert.equal(pkg.productName, 'ZAVI AI');
 assert.equal(pkg.devDependencies.vite, '6.4.6');
 assert.match(pkg.scripts['dist:win'], /--publish never/);
 for (const path of ['electron-builder.yml','src/config/brand.ts','src/lib/installerPolicy.ts','control_plane/core.mjs','scripts/build-zavi-windows-test.ps1','.github/workflows/build-windows.yml']) {
   const source = read(path);
   assert.ok(source.includes('ZAVI-AI-Setup.exe'), path);
   assert.ok(!source.includes('Faizan-Service-Setup.exe'), path);
 }
 assert.match(read('electron-builder.yml'), /appId: com\.faizanservice\.desktop/);
 assert.match(read('.github/workflows/build-windows.yml'), /default: false/);
 assert.match(read('.github/workflows/build-windows.yml'), /Get-AuthenticodeSignature/);
 assert.ok(fs.existsSync(new URL('../public/zavi-mark.png',import.meta.url)));
});
