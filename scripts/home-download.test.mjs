import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const read = p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");
test("homepage buttons request one-click installer download",()=>{
 const home=read("src/components/OriginalHome.tsx");
 assert.match(home,/triggerWindowsDownload\("homepage-nav"\)/);
 assert.match(home,/triggerWindowsDownload\("homepage-hero"\)/);
 const download=read("src/lib/download.ts");
 assert.match(download,/result.status === "verified"/);
 assert.match(download,/AUTO_DOWNLOAD_FLAG_KEY, "1"/);
 const page=read("src/components/DownloadPage.tsx");
 assert.match(page,/result.status === "verified"[\s\S]*consumeAutoDownloadFlag\(\)/);
});
