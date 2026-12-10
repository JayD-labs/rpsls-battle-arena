import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {chromium} from 'playwright';
import {fresh} from '../public/engine.js';
const server=spawn(process.execPath,['scripts/dev.mjs','--port','5189'],{stdio:'inherit'});
let browser;
try{
  const url='http://127.0.0.1:5189/';
  for(let i=0;i<50;i++){try{if((await fetch(url)).ok)break;}catch{}await new Promise(r=>setTimeout(r,100));}
  browser=await chromium.launch({headless:true});
  const page=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const save=fresh();save.wins=30;save.xp=4000;save.settings.tutorial=true;
  await page.addInitScript(s=>{Math.random=()=>.4;if(!localStorage.getItem('rpsls-arena-v1'))localStorage.setItem('rpsls-arena-v1',JSON.stringify(s));},save);
  await page.goto(url);await page.locator('#choices button').first().waitFor();
  assert.equal(await page.locator('#nav a:visible').count(),4);
  assert.equal(await page.locator('#choices button').count(),5);
  await page.locator('#nav a[href="#mehr"]').click();
  await page.locator('#content a[href="#profil"]').click();
  await page.locator('#profile-name').fill('JD <Arena>');
  await page.locator('[data-action="profile-name"]').click();
  await page.locator('[data-id="avatar:spock"]').click();
  assert.equal(await page.locator('.profile-card h2').textContent(),'JD <Arena>');
  await page.goto(url+'#challenges');await page.locator('[data-action="rank-start"]').first().waitFor();
  assert.equal(await page.locator('.mission').count(),3);
  await page.locator('[data-action="rank-start"][data-id="0"]').click();
  await page.locator('.match-score').waitFor();
  for(let i=0;i<3;i++){await page.locator('[data-move="0"]').click();await page.locator('.duel.revealed').waitFor();}
  assert.match(await page.locator('.match-score').textContent(),/Match gewonnen/);
  assert.match(await page.locator('.payout').textContent(),/Coins/);
  await page.reload();await page.locator('.match-score').waitFor();assert.match(await page.locator('.match-score').textContent(),/Match gewonnen/);
  await page.goto(url+'#challenges');await page.locator('[data-action="cup-start"]').click();
  await page.locator('.match-score').waitFor();assert.match(await page.locator('.duel-top').textContent(),/TURNIER/);
  for(let i=0;i<3;i++){await page.locator('[data-move="0"]').click();await page.locator('.duel.revealed').waitFor();}
  await page.locator('[data-action="tournament-next"]').click();
  assert.match(await page.locator('.match-score').textContent(),/VEX/);
  await page.goto(url+'#statistik');await page.getByText('Gegneranalyse · seit v1.2').waitFor();
  assert.match(await page.locator('#content').textContent(),/Matchhistorie/);
  for(const hash of ['arena','challenges','profil','statistik','mehr']){
    await page.goto(url+'#'+hash);await page.locator('#content h1').waitFor();
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Horizontal overflow: '+hash);
  }
  await page.setViewportSize({width:1280,height:900});assert.equal(await page.locator('#nav a:visible').count(),6);
  assert.deepEqual(errors,[]);console.log('Browser smoke: mobile + desktop, profile, ranked, tournament, stats, persistence passed');
}finally{await browser?.close();server.kill();}
