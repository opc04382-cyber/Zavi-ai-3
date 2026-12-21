const test = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const fs = require("node:fs");
const path = require("node:path");
const { pathToFileURL } = require("node:url");

test("main process blocks untrusted navigation, redirects and IPC", async () => {
  const source = fs.readFileSync(path.join(__dirname, "../electron/main.cjs"), "utf8");
  const opened = [];
  const events = new Map();
  const handlers = new Map();
  let contents;
  let ready;
  let rejectShell = false;
  class BrowserWindow {
    constructor() {
      contents = {
        mainFrame: { url: pathToFileURL(path.join(__dirname, "../dist/index.html")).href + "#app" },
        on: (name, callback) => events.set(name, callback),
        setWindowOpenHandler: (callback) => events.set("window-open", callback),
      };
      this.webContents = contents;
    }
    once() {}
    on() {}
    isDestroyed() { return false; }
    loadFile() { return Promise.resolve(); }
  }
  const app = {
    isPackaged: true, setName() {}, setAppUserModelId() {},
    requestSingleInstanceLock: () => true, getVersion: () => "1.0.0",
    on() {}, whenReady: () => ({ then: (callback) => { ready = callback; } })
  };
  const electron = {
    app, BrowserWindow,
    Menu: { setApplicationMenu() {}, buildFromTemplate: () => ({}) },
    ipcMain: { handle: (name, cb) => handlers.set(name, cb) },
    shell: { openExternal: async (url) => {
      if (rejectShell) throw new Error("failed");
      opened.push(url);
    } }
  };
  vm.runInNewContext(source, {
    require: (name) => name === "electron" ? electron : name === "./navigation-policy.cjs"
      ? require("../electron/navigation-policy.cjs") : require(name),
    __dirname: path.join(__dirname, "../electron"),
    process: { platform: process.platform, env: {} }, console
  });
  ready();
  function navigate(name, url) {
    let prevented = false;
    events.get(name)({ preventDefault: () => { prevented = true; } }, url);
    return prevented;
  }
  assert.equal(navigate("will-navigate", contents.mainFrame.url), false);
  assert.equal(navigate("will-navigate", "file:///untrusted.html"), true);
  assert.equal(navigate("will-redirect", "https://example.com"), true);
  assert.equal(opened.length, 0);
  assert.equal(navigate("will-navigate", "https://example.com"), true);
  assert.deepEqual(opened, ["https://example.com"]);
  const ipc = handlers.get("faizan:open-external");
  assert.equal(await ipc({ sender: {}, senderFrame: contents.mainFrame }, "https://example.com"), false);
  assert.equal(await ipc({ sender: contents, senderFrame: { url: contents.mainFrame.url } }, "https://example.com"), false);
  assert.equal(await ipc({ sender: contents, senderFrame: contents.mainFrame }, "file:///untrusted.html"), false);
  assert.equal(await ipc({ sender: contents, senderFrame: contents.mainFrame }, "https://example.org"), true);
  rejectShell = true;
  assert.equal(await ipc({ sender: contents, senderFrame: contents.mainFrame }, "https://example.net"), false);
  assert.deepEqual(opened, ["https://example.com", "https://example.org"]);
});
