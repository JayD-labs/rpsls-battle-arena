import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {chromium} from 'playwright';
const server=spawn(process.execPath,['scripts/dev.mjs','--port','5190'],{stdio:'inherit'});
let browser;
try{
  const url='http://127.0.0.1:5190/';
  for(let i=0;i<50;i++){try{if((await fetch(url)).ok)break;}catch{}await new Promise(r=>setTimeout(r,100));}
  browser=await chromium.launch({headless:true});
  const context=await browser.newContext();
  const page=await context.newPage();
  await page.goto(url);await page.locator('#choices button').first().waitFor();
  await page.evaluate(()=>navigator.serviceWorker.ready);
  await page.reload();await page.locator('#choices button').first().waitFor();
  await page.waitForFunction(()=>navigator.serviceWorker.controller!==null);
  const manifest=await page.evaluate(async()=>{const r=await fetch('./manifest.webmanifest');return r.json();});assert.equal(manifest.display,'standalone');
  await context.setOffline(true);
  await page.reload();await page.locator('#choices button').first().waitFor();
  await page.locator('[data-move="0"]').click();await page.locator('.duel.revealed').waitFor();
  await page.goto(url+'#gegner');await page.locator('.opponent').first().waitFor();assert.equal(await page.locator('.opponent').count(),13);
  await page.waitForFunction(()=>{const img=[...document.querySelectorAll('.opponent img')].at(-1);return img?.complete&&img.naturalWidth>0;});
  await page.goto(url+'#prestige');await page.locator('[data-action="prestige"]').waitFor();assert.equal(await page.locator('.prestige-reward:not(.prestige-rival)').count(),8);assert.equal(await page.locator('.prestige-rival').count(),5);
  console.log('Offline app shell, assets, arena and rival navigation passed');
}finally{await browser?.close();server.kill();}
