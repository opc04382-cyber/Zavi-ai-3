import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { canUsePopupAuth, describeAuthError } from '../src/lib/authUiPolicy.ts';
test('packaged file app does not attempt browser OAuth popup', () => {
 assert.equal(canUsePopupAuth('file:'),false);
 assert.equal(canUsePopupAuth('https:'),true);
 assert.equal(canUsePopupAuth('http:'),true);
});
test('auth errors are actionable and never expose arbitrary exception text', () => {
 assert.match(describeAuthError({code:'auth/network-request-failed'}),/internet/);
 assert.match(describeAuthError({code:'auth/operation-not-allowed'}),/administrator/);
 assert.match(describeAuthError({code:'auth/invalid-credential'}),/Incorrect/);
 assert.ok(!describeAuthError(new Error('private detail')).includes('private detail'));
});
test('account dialog uses native modal and scoped CSS', () => {
 const ui=fs.readFileSync(new URL('../src/components/AuthModal.tsx',import.meta.url),'utf8');
 const css=fs.readFileSync(new URL('../src/components/auth-modal.css',import.meta.url),'utf8');
 assert.match(ui,/<dialog/);
 assert.match(ui,/dialog\.showModal\(\)/);
 assert.match(ui,/onCancel=/);
 assert.match(ui,/disabled=\{busy \|\| !popupSupported\}/);
 assert.match(css,/\.zavi-auth-dialog::backdrop/);
});
