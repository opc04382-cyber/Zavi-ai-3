import test from "node:test";
import assert from "node:assert/strict";
import { readPublicConfig } from "../src/lib/supabasePublicConfig.ts";
const env = { SUPABASE_PUBLISHABLE_KEY: "sb_publishable_fixture" };
test("read-only fixed origin, explicit fields and redacted response", async () => {
 const result = await readPublicConfig(env, async (url, options) => {
  assert.equal(url.origin, "https://jqfftncirnnbcwadoawu.supabase.co");
  assert.equal(url.pathname, "/rest/v1/app_public_config");
  assert.equal(url.searchParams.get("id"), "eq.1");
  assert.equal(options.method, "GET");
  assert.equal(options.redirect, "error");
  assert.equal(options.headers.apikey, env.SUPABASE_PUBLISHABLE_KEY);
  return Response.json([{brand_name:"Zavi AI",app_version:"1.0.0",cloud_ai_enabled:true,other:"excluded"}]);
 });
 assert.deepEqual(result,{brand_name:"Zavi AI",app_version:"1.0.0",cloud_ai_enabled:true});
});
test("reject secret keys and wrong origins before accessing network", async () => {
 const noRequest = async () => { assert.fail("unexpected request"); };
 for (const invalid of [{}, {SUPABASE_PUBLISHABLE_KEY:"sb_secret_fixture"}, {...env,SUPABASE_URL:"https://example.org"}, {...env,SUPABASE_URL:"https://user@jqfftncirnnbcwadoawu.supabase.co"}]) {
  await assert.rejects(readPublicConfig(invalid,noRequest));
 }
});
test("fail closed on upstream errors or invalid responses", async () => {
 await assert.rejects(readPublicConfig(env,async()=>new Response("failure",{status:503})));
 await assert.rejects(readPublicConfig(env,async()=>Response.json([])));
 await assert.rejects(readPublicConfig(env,async()=>Response.json([{brand_name:"Zavi",cloud_ai_enabled:"true"}])));
});
