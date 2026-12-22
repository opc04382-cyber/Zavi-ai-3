import assert from "node:assert/strict";
import {mkdir} from "node:fs/promises";
import {spawn} from "node:child_process";
import {chromium} from "playwright";
const server=spawn(process.execPath,["node_modules/vite/bin/vite.js","preview","--host","127.0.0.1","--port","4173"],{stdio:"inherit"});
const base="http://127.0.0.1:4173";
let browser;
try{
 for(let i=0;i<50;i++){try{if((await fetch(base)).ok)break}catch{}await new Promise(r=>setTimeout(r,300));}
 browser=await chromium.launch({headless:true});await mkdir("test-screenshots",{recursive:true});
 for(const width of [360,390,768,1440]){
  const page=await browser.newPage({viewport:{width,height:900}});
  await page.goto(base);
  await page.getByRole("heading",{name:"About ZAVI AI"}).waitFor();await page.getByLabel("Loading ZAVI AI").waitFor({state:"hidden"});
  assert.equal(await page.locator(".zavi-about-options a").count(),4);
  const size=await page.evaluate(()=>({view:innerWidth,doc:document.documentElement.scrollWidth}));
  assert(size.doc<=size.view+1,"Horizontal overflow: "+JSON.stringify(size));
  const styles=await page.locator(".zavi-home-portrait").evaluate(el=>{const b=el.querySelector(".zavi-portrait-base"),h=el.querySelector(".zavi-portrait-hair"),tile=el.querySelector(".zavi-portrait-tile"),stage=el.querySelector(".zavi-portrait-stage");return {baseAnimation:getComputedStyle(b).animationName,baseTransform:getComputedStyle(b).transform,hairAnimation:getComputedStyle(h).animationName,mask:getComputedStyle(tile).maskImage,stageWidth:stage.getBoundingClientRect().width,stageHeight:stage.getBoundingClientRect().height};});
  assert.equal(styles.baseAnimation,"none");assert.equal(styles.baseTransform,"none");assert.equal(styles.hairAnimation,"zavi-hair-breeze");assert.notEqual(styles.mask,"none");assert(Math.abs(styles.stageWidth-styles.stageHeight)<1);
  if(width===390||width===1440)await page.screenshot({path:"test-screenshots/home-"+width+".png",fullPage:true});
  if(width===1440){await page.getByRole("link",{name:"About",exact:true}).click();await page.locator(".zavi-about-standalone").waitFor();await page.screenshot({path:"test-screenshots/about-desktop.png",fullPage:true});}
  console.log("PASS viewport",width,styles);
  await page.close();
 }
 const reduced=await browser.newPage({viewport:{width:390,height:844},reducedMotion:"reduce"});await reduced.goto(base);await reduced.locator(".zavi-home-portrait .zavi-portrait-hair.zavi-hair-b").waitFor();assert.equal(await reduced.locator(".zavi-home-portrait .zavi-portrait-hair.zavi-hair-b").evaluate(el=>getComputedStyle(el).animationName),"none");await reduced.close();console.log("PASS reduced motion");
} finally {if(browser)await browser.close();server.kill();}
