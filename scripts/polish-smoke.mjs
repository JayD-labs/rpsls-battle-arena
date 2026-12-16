import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {chromium,webkit} from 'playwright';
import {fresh} from '../public/engine.js';
import {KEY,BACKUP_KEY,RECOVERY_KEY} from '../public/game/storage.js';

const upstream='http://127.0.0.1:5192/';
const server=spawn(process.execPath,['scripts/dev.mjs','--port','5192'],{stdio:'inherit'});
let unavailable=false;
const proxy=createServer(async(req,res)=>{
  if(unavailable){
    res.writeHead(503,{'Content-Type':'text/plain'}).end('Maintenance');
    return;
  }
  try{
    const response=await fetch(new URL(req.url,upstream));
    res.writeHead(response.status,{'Content-Type':response.headers.get('content-type')??'text/plain'});
    res.end(Buffer.from(await response.arrayBuffer()));
  }catch{res.writeHead(502).end();}
});
let browser;
try{
  for(let i=0;i<60;i++){try{if((await fetch(upstream)).ok)break;}catch{}await new Promise(r=>setTimeout(r,100));}
  await new Promise(resolve=>proxy.listen(0,'127.0.0.1',resolve));
  const url='http://127.0.0.1:'+proxy.address().port+'/';
  const engine=process.env.ARENA_BROWSER==='webkit'?webkit:chromium;
  browser=await engine.launch({executablePath:process.env.ARENA_BROWSER_PATH});
  const checks=[
    ['Profilentwurf beim Zurückkehren',async()=>{
      const context=await browser.newContext({serviceWorkers:'block'});
      try{
        const page=await context.newPage();
        await page.goto(url+'#profil');
        const field=page.locator('#profile-name');
        await field.fill('Noch nicht gespeichert');
        await field.evaluate(el=>el.setSelectionRange(2,7));
        await page.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));
        assert.deepEqual(await field.evaluate(el=>[el.value,el.selectionStart,el.selectionEnd,document.activeElement===el]),['Noch nicht gespeichert',2,7,true]);
        await page.locator('[data-action="profile-name"]').click();
        assert.equal(await page.locator('.profile-card h2').textContent(),'Noch nicht gespeichert');
        await page.reload();
        assert.equal(await field.inputValue(),'Noch nicht gespeichert');
      }finally{await context.close();}
    }],
    ['Beschädigten Originalstand sichern und Backup wiederherstellen',async()=>{
      const context=await browser.newContext({serviceWorkers:'block',acceptDownloads:true});
      const broken='{"version":2,"coins":321,';
      try{
        await context.addInitScript(({key,backup,broken,valid})=>{
          if(localStorage.getItem(key)===null){localStorage.setItem(key,broken);localStorage.setItem(backup,valid);}
        },{key:KEY,backup:BACKUP_KEY,broken,valid:JSON.stringify({...fresh(),coins:42})});
        const page=await context.newPage();
        await page.goto(url+'#einstellungen');
        const btn=page.getByRole('button',{name:'Beschädigten Originalstand herunterladen'});
        assert.equal(await btn.count(),1);
        const [download]=await Promise.all([page.waitForEvent('download'),btn.click()]);
        assert.equal(await readFile(await download.path(),'utf8'),broken);
        assert.equal(await page.evaluate(key=>localStorage.getItem(key),KEY),broken);
        await page.locator('[data-action="restore-backup"]').click();
        await page.locator('#modal button[value="confirm"]').click();
        await page.getByText('Sicherung wiederhergestellt.',{exact:true}).waitFor();
        assert.equal(await page.evaluate(key=>JSON.parse(localStorage.getItem(key)).coins,KEY),42);
        assert.equal(await page.evaluate(key=>localStorage.getItem(key),RECOVERY_KEY),broken);
        assert.equal(await btn.count(),0);
      }finally{await context.close();}
    }],
    ['Installierte PWA spielt bei HTTP 503 aus dem Cache',async()=>{
      const context=await browser.newContext({reducedMotion:'reduce'});
      try{
        const page=await context.newPage();
        await page.goto(url);
        await page.locator('#choices button').first().waitFor();
        await page.evaluate(()=>navigator.serviceWorker.ready);
        await page.waitForFunction(()=>navigator.serviceWorker.controller!==null);
        unavailable=true;
        const response=await page.reload();
        assert.equal(response.status(),200);
        await page.locator('[data-move="0"]').click();
        await page.locator('.duel.revealed').waitFor();
        assert.equal((await page.request.get(url)).status(),503);
      }finally{unavailable=false;await context.close();}
    }]
  ];
  let failures=0;
  for(const [name,run] of checks){try{await run();console.log('PASS',name);}catch(error){failures++;console.error('FAIL',name,error.message);}}
  if(failures)process.exitCode=1;
}finally{await browser?.close();proxy.close();server.kill();}
