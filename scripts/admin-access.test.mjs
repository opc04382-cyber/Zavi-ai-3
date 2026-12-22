import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
test('auth readiness independent from profile hydration; old roles cleared',()=>{
 const src=read('src/contexts/FirebaseContext.tsx');
 const listener=src.slice(src.indexOf('const unsubscribe = onAuthStateChanged'),src.indexOf('return unsubscribe;'));
 assert.match(listener,/setIsAdminUser\(false\)[\s\S]*setUser\(nextUser\)[\s\S]*setAuthReady\(true\)[\s\S]*void hydrateUserRecords\(nextUser\)/);
 assert.match(src,/if \(!stillCurrent\(\)\) return;\s*setIsAdminUser\(adminFlag && firebaseUser.emailVerified\)/);
 assert.doesNotMatch(src,/await hydrateUserRecords\(result.user\)/);
});
test('verified administrator gate preserved, with actionable account verification',()=>{
 const src=read('src/components/admin/SuperAdminPanel.tsx');
 assert.match(src,/if \(!isVerified \|\| !isAdminUser\)/);
 assert.match(src,/openAuthModal\("signup"\)/);
 assert.match(src,/resendVerificationEmail\(\)/);
 assert.match(src,/refreshUserState\(\)/);
 assert.match(read('src/App.tsx'),/hash === "#super-admin"/);
});
