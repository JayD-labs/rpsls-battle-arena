import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {readFile} from 'node:fs/promises';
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
  assert.equal(await page.locator('.hud-rank strong').textContent(),'Bronze');
  assert.equal(await page.locator('#nav').evaluate(el=>getComputedStyle(el).position),'fixed');
  assert.equal(await page.locator('.mode-option').count(),3);
  assert.equal(await page.locator('[data-action="match-exit"]').getAttribute('aria-pressed'),'true');
  await page.locator('[data-action="match-start"]').click();
  await page.locator('.match-score').waitFor();
  assert.match(await page.locator('.duel-top').textContent(),/BEST-OF-5/);
  await page.locator('[data-action="match-exit"]').click();
  await page.locator('.match-score').waitFor({state:'detached'});
  assert.equal(await page.locator('#small-score').evaluate(el=>el.open),false);
  await page.locator('#small-score summary').click();
  assert.equal(await page.locator('#small-score').evaluate(el=>el.open),true);
  await page.locator('#nav a[href="#mehr"]').click();
  await page.locator('#content a[href="#profil"]').click();
  await page.locator('#profile-name').fill('JD <Arena>');
  await page.locator('[data-action="profile-name"]').click();
  await page.locator('[data-id="avatar:spock"]').click();
  assert.equal(await page.locator('.profile-card h2').textContent(),'JD <Arena>');
  await page.goto(url+'#challenges');await page.locator('[data-action="cup-start"]').waitFor();
  assert.equal(await page.locator('.mission').count(),3);
  assert.equal(await page.locator('[data-action="rank-start"]').count(),0);
  await page.goto(url+'#arena');
  await page.locator('[data-action="cup-start"]').click();
  await page.locator('.match-score').waitFor();assert.match(await page.locator('.duel-top').textContent(),/TURNIER/);
  for(let i=0;i<3;i++){await page.locator('[data-move="0"]').click();await page.locator('.duel.revealed').waitFor();}
  assert.match(await page.locator('.match-score').textContent(),/Match gewonnen/);
  assert.match(await page.locator('#match-controls').textContent(),/25 RP vorgemerkt/);
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('rpsls-arena-v1')).progress.points),0);
  await page.reload();await page.locator('[data-action="tournament-next"]').waitFor();
  assert.match(await page.locator('#match-controls').textContent(),/25 RP vorgemerkt/);
  await page.locator('[data-action="tournament-next"]').click();
  assert.match(await page.locator('.match-score').textContent(),/VEX/);
  await page.locator('[data-action="match-exit"]').click();
  await page.locator('#modal button[value="cancel"]').click();
  assert.equal(await page.locator('.match-score').count(),1);
  await page.locator('[data-action="match-exit"]').click();
  await page.locator('#modal button[value="confirm"]').click();
  await page.locator('.match-score').waitFor({state:'detached'});
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('rpsls-arena-v1')).progress.rankLosses),1);
  await page.goto(url+'#statistik');await page.getByText('Gegneranalyse · seit v1.2').waitFor();
  assert.match(await page.locator('#content').textContent(),/Matchhistorie/);
  await page.goto(url+'#einstellungen');
  const download=page.waitForEvent('download');
  await page.locator('[data-action="export"]').click();
  const saved=JSON.parse(await readFile(await (await download).path(),'utf8'));
  assert.equal(saved.progress.profile.name,'JD <Arena>');
  await page.locator('#import-file').setInputFiles({name:'save.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(saved))});
  await page.locator('#modal button[value="confirm"]').click();
  await page.getByText('Spielstand importiert.',{exact:true}).waitFor();
  for(const width of [320,375,390,430,700,768,1280]){
    await page.setViewportSize({width,height:844});
    for(const hash of ['arena','upgrades','gegner','challenges','profil','statistik','mehr','einstellungen']){
      await page.goto(url+'#'+hash);await page.locator('#content h1').waitFor();
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Horizontal overflow: '+width+' '+hash);
    }
    assert.equal(await page.locator('#nav a:visible').count(),width<=700?4:6);
    if(width<=700)assert.ok(await page.locator('#nav a:visible').first().evaluate(el=>el.getBoundingClientRect().height>=44));
  }
  await page.setViewportSize({width:1280,height:900});assert.equal(await page.locator('#nav a:visible').count(),6);
  assert.deepEqual(errors,[]);console.log('Browser smoke: mobile + desktop, profile, tournament-only rank, stats, persistence passed');
}finally{await browser?.close();server.kill();}
