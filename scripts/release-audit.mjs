import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {chromium,webkit,devices} from 'playwright';
const server=spawn(process.execPath,['scripts/dev.mjs','--port','5191'],{stdio:'inherit'});
const url='http://127.0.0.1:5191/';
let browser;
try{
  for(let i=0;i<60;i++){try{if((await fetch(url)).ok)break;}catch{}await new Promise(r=>setTimeout(r,100));}
  const engine=process.env.ARENA_BROWSER==='webkit'?webkit:chromium;
  browser=await engine.launch({headless:true});
  // Real browser engines, simulated iPhone viewport/touch only.
  const context=await browser.newContext({...devices['iPhone 13'],reducedMotion:'reduce',serviceWorkers:'block'});
  const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(url);await page.locator('#choices button').first().waitFor();
  for(const width of [320,375,390,430]){
    await page.setViewportSize({width,height:844});
    const result=await page.evaluate(async()=>{
      const {fresh}=await import('./engine.js');const {createArenaView}=await import('./views/arena.js');
      const s=fresh();s.progress.profile.name='ABCDEFGHIJKLMNOPQRSTUVWX';
      const last={player:0,bot:3,result:1,xpTotal:9999999999,rewards:{round:100,rival:100,missions:100,tournament:100,level:100,achievements:100,total:9999999999}};
      const node=document.querySelector('#duel'),rewards=document.querySelector('#reward-breakdown'),original=node.innerHTML,originalRewards=rewards.innerHTML;
      const heights=[],positions=[];
      for(const stage of ['ready','rolling','revealed']){
        const view=createArenaView({s,last,stage,locked:false,showTutorial:false});
        node.innerHTML=view.duel();rewards.innerHTML=view.rewardBreakdown();
        heights.push(node.getBoundingClientRect().height);
        positions.push(document.querySelector('#choices').getBoundingClientRect().top);
      }
      const details=rewards.querySelector('details');details.open=true;
      const expanded=document.querySelector('#choices').getBoundingClientRect().top;
      const bonusCount=details.querySelectorAll('dt').length;
      node.innerHTML=original;rewards.innerHTML=originalRewards;
      return {heights,positions,expanded,bonusCount};
    });
    assert.ok(Math.max(...result.heights)-Math.min(...result.heights)<=1,JSON.stringify({width,...result}));
    assert.ok(Math.max(...result.positions,result.expanded)-Math.min(...result.positions,result.expanded)<=1,JSON.stringify({width,...result}));
    assert.equal(result.bonusCount,6);
    assert.ok(await page.locator('#nav').evaluate(n=>Math.abs(n.getBoundingClientRect().bottom-innerHeight)<=2));
    await page.locator('footer').scrollIntoViewIfNeeded();
    assert.ok(await page.locator('footer').evaluate(f=>f.getBoundingClientRect().bottom<=document.querySelector('#nav').getBoundingClientRect().top+1));
  }
  await page.setViewportSize({width:390,height:844});
  await page.addScriptTag({path:'node_modules/axe-core/axe.min.js'});
  for(const route of ['arena','upgrades','gegner','prestige','challenges','profil','statistik','erfolge','regeln','einstellungen','mehr']){
    await page.goto(url+'#'+route);await page.locator('#content h1').waitFor();
    const audit=await page.evaluate(async()=>window.axe.run({runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}}));
    // Report all violations, gate critical/serious structural accessibility findings.
    const failures=audit.violations.map(v=>({id:v.id,impact:v.impact,nodes:v.nodes.map(n=>n.target)}));
    console.log('axe',route,JSON.stringify(failures));
    const blocking=failures.filter(v=>['critical','serious'].includes(v.impact));
    assert.deepEqual(blocking,[],'Accessibility '+route);
  }
  assert.deepEqual(errors,[]);
  await context.close();
  // A browser lacking Web Locks must not mutate local data, even when opened twice.
  const legacy=await browser.newContext({serviceWorkers:'block'});
  await legacy.addInitScript(()=>Object.defineProperty(navigator,'locks',{value:undefined}));
  const p=await legacy.newPage();await p.goto(url);await p.locator('#save-warning').waitFor({state:'visible'});
  assert.match(await p.locator('#save-warning').textContent(),/keine sichere Spielstand-Sperre/);
  const old=await p.evaluate(()=>localStorage.getItem('rpsls-arena-v1'));
  await p.locator('[data-move="0"]').click();
  const second=await legacy.newPage();await second.goto(url);await second.locator('#save-warning').waitFor({state:'visible'});
  await second.locator('[data-move="1"]').click();
  assert.equal(await second.evaluate(()=>localStorage.getItem('rpsls-arena-v1')),old);
  console.log('Release audit passed:',process.env.ARENA_BROWSER||'chromium');
}finally{await browser?.close();server.kill();}
