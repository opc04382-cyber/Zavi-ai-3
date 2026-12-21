const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const { isAllowedExternalUrl, getLocalDevUrl, createNavigationPolicy, isTrustedSender } = require("../electron/navigation-policy.cjs");

const index = path.resolve("dist/index.html");
const indexUrl = pathToFileURL(index).href;
const production = createNavigationPolicy(index, null);
const dev = createNavigationPolicy(index, getLocalDevUrl("http://localhost:3000", false));

test("production permits the app and hash routes only", () => {
  for (const route of ["", "#app", "#home", "#download", "#super-admin"]) assert.equal(production(indexUrl + route), true);
  for (const url of [pathToFileURL(path.resolve("other.html")).href, indexUrl + ".bak", "file://remote/share/index.html", "https://example.com", "about:blank", null]) assert.equal(production(url), false);
});

test("development uses exact origin, not URL prefix", () => {
  for (const url of ["http://localhost:3000/", "http://localhost:3000/#app"]) assert.equal(dev(url), true);
  for (const url of ["http://localhost:30000", "http://localhost:3000.evil.test", "http://localhost:3000@evil.test", "https://localhost:3000", indexUrl, "blob:http://localhost:3000/id"]) assert.equal(dev(url), false);
});

test("development configuration cannot enable remote or packaged renderer", () => {
  for (const url of ["https://example.com", "file:///tmp/index.html", "http://user@localhost:3000", "invalid"]) assert.equal(getLocalDevUrl(url, false), null);
  assert.equal(getLocalDevUrl("http://localhost:3000", true), null);
  assert.ok(getLocalDevUrl("http://127.0.0.1:3000", false));
  assert.ok(getLocalDevUrl("http://[::1]:3000", false));
});

test("only existing external protocols without credentials are allowed", () => {
  for (const url of ["https://example.com", "http://localhost:3000", "mailto:user@example.com"]) assert.equal(isAllowedExternalUrl(url), true);
  for (const url of ["file:///secret", "javascript:alert(1)", "data:text/html,hello", "custom:run", "https://user:pass@example.com", {}, null]) assert.equal(isAllowedExternalUrl(url), false);
});

test("IPC accepts only the trusted main frame of this window", () => {
  const mainFrame = { url: indexUrl + "#app" };
  const owner = { mainFrame };
  assert.equal(isTrustedSender({ sender: owner, senderFrame: mainFrame }, owner, production), true);
  assert.equal(isTrustedSender({ sender: owner, senderFrame: { url: indexUrl } }, owner, production), false);
  assert.equal(isTrustedSender({ sender: {}, senderFrame: mainFrame }, owner, production), false);
  assert.equal(isTrustedSender({ sender: owner, senderFrame: null }, owner, production), false);
  mainFrame.url = "https://example.com";
  assert.equal(isTrustedSender({ sender: owner, senderFrame: mainFrame }, owner, production), false);
});
