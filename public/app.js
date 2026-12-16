import {dailyTasks,rankInfo,RANKS,COSMETICS,setProfile,STAGE_RP,CUP_RP,CUP_BONUS_RP,CUP_LOSS_RP,CUPS,cupFor,cupFinal,WEEKLY_TASKS} from './progression.js';
import {FIGURES,RIVALS,UPGRADES,ACHIEVEMENTS,THEMES,EFFECTS,OFFLINE_LIMIT,fresh,restore,rounds,rate,unlocked,levelInfo,production,cost,purchasePlan,trainingSeconds,canPrestige,prestige,chooseRival,reason,play,buy,advance,startMatch,matchFinished,exitMatch,nextTournament,tournamentActive} from './engine.js';

import {$,num,escapeHTML,icon,art,smallArt,attr,progress,button,resultName,resultClass,heading} from './game/ui.js';
import {renderShop,purchasePresentation} from './views/shop.js';
import {renderPrestige,updatePrestige} from './views/prestige.js';
import {hasPrestigeReward} from './game/prestige-rewards.js';
import {renderRivals} from './views/rivals.js';
import {createArenaView} from './views/arena.js';
import {renderStats,metrics,summaryMetrics,metricValue} from './views/stats.js';
import {renderChallenges,renderProfile} from './views/progress.js';
import {renderAchievements,renderRules,renderRanks,renderSettings} from './views/misc.js';
import {playSound,unlockSound,suspendSound} from './game/sound.js';
import {KEY,readSave,writeSave,readBackup,PRESTIGE_BACKUP_KEY,MIGRATION_BACKUP_KEY} from './game/storage.js';
import {acquireSessionLock} from './game/session-lock.js';
const sessionMode=await acquireSessionLock(navigator.locks);
const readOnlyTab=sessionMode!=='exclusive';
const tabWarning=sessionMode==='unsupported'?'Dieser Browser unterstützt keine sichere Spielstand-Sperre. Der Spielstand ist schreibgeschützt; Export bleibt möglich. Bitte öffne die Arena in einem aktuellen Browser über HTTPS.':'Das Spiel ist in einem anderen Tab geöffnet. Dieser Tab ist schreibgeschützt. Schließe den anderen Tab und lade diese Seite neu.';
const pages={
  arena:['Arena','arena'],upgrades:['Upgrades','bolt'],gegner:['Gegner','shield'],prestige:['Prestige','medal'],statistik:['Statistiken','chart'],
  bestenliste:['Rekorde','trophy'],erfolge:['Erfolge','medal'],regeln:['Spielregeln','book'],einstellungen:['Einstellungen','settings'],challenges:['Missionen','target'],profil:['Profil','target'],mehr:['Mehr','stack']
};
let initial;
try{initial=readSave(localStorage);}catch{initial={state:fresh(),raw:'',blocked:true,warning:'Lokaler Speicher ist nicht verfügbar.'};}
let s=initial.state, stored=initial.raw, storageBlocked=initial.blocked, storageWarning=initial.warning, storageOK=!initial.blocked;
let damagedRaw=initial.blocked?initial.raw:'';
let page='', locked=false, buyQuantity=1;
let last=null, stage='ready', pending=chooseRival(s.rival,s.history), showTutorial=!s.settings.tutorial;
let toastTimer, lastPersist=0, focusOnRoute=false;
const startBonus=readOnlyTab?0:advance(s,Date.now()).passive;
const motionPreference=matchMedia('(prefers-reduced-motion: reduce)');
const motion=()=>s.settings.motion&&!motionPreference.matches;
function announce(message) {
  const toast=$('#toast');
  toast.textContent=message;
  toast.classList.add('visible');
  clearTimeout(toastTimer);
  toastTimer=setTimeout(()=>toast.classList.remove('visible'),4200);
}
function report(err){announce(err instanceof Error?err.message:'Die Aktion konnte nicht abgeschlossen werden.');}
function saveWarning(message,block=false){
  storageOK=false;storageWarning=message;
  if(block)storageBlocked=true;
  const warning=$('#save-warning');
  if(warning){warning.textContent=message;warning.hidden=false;}
}
function persist(replace=false,options={}) {
  lastPersist=Date.now();
  if(readOnlyTab||storageBlocked&&!replace)return false;
  try{
    const result=writeSave(localStorage,s,stored,{replace,...options});
    if(!result.ok){
      saveWarning(result.conflict?'Ein anderer Tab hat den Spielstand geändert. Speichern pausiert. Exportiere deinen Fortschritt vor einem Neuladen.':'Spielstand beschädigt. Bitte Sicherung wiederherstellen oder importieren.',true);
      return false;
    }
    stored=result.raw;storageOK=true;storageBlocked=false;storageWarning='';damagedRaw='';
    const warning=$('#save-warning');if(warning)warning.hidden=true;
    return true;
  }catch{saveWarning('Lokales Speichern fehlgeschlagen. Bitte exportiere deinen Spielstand.');return false;}
}
function updateFromStorage(){
  if(readOnlyTab||storageBlocked||locked)return;
  try{
    const raw=localStorage.getItem(KEY)??'';
    if(stored!==raw){
      if(!raw){saveWarning('Spielstand wurde in einem anderen Tab entfernt. Speichern pausiert.',true);return;}
      let imported;
      try{imported=restore(JSON.parse(raw));}catch(error){damagedRaw=raw;throw error;}
      const newHistory=imported.history.join()!==s.history.join()||imported.rival!==s.rival||JSON.stringify(imported.match)!==JSON.stringify(s.match);
      s=imported;stored=raw;
      if(newHistory){pending=chooseRival(s.rival,s.history);last=null;stage='ready';}
      showTutorial=!s.settings.tutorial;
    }
  }catch{saveWarning('Spielstand konnte nicht synchronisiert werden. Speichern pausiert.',true);}
}
function header() {
  const lv=levelInfo(s.xp);
  if(!$('#hud').children.length) $('#hud').innerHTML='<div class="hud-coins">'+icon('coin')+'<span><strong></strong><small>Battle Coins</small></span></div><div class="hud-lvl">'+icon('bolt')+'<span><strong></strong>'+progress(0,lv.need,'Level-Fortschritt')+'<small class="xp-copy"></small></span></div><div class="hud-rank">'+icon('medal')+'<span><strong></strong><small>Rang</small></span></div>';
  for(const [selector,value] of [['.hud-coins strong',num(s.coins)],['.hud-lvl strong','Level '+lv.level+(s.progress.prestige?' · P'+s.progress.prestige:'')],['.hud-rank strong',rankInfo(s.progress.points)[0]]]){
    const node=$(selector);if(node.textContent!==value) node.textContent=value;node.title=value;
  }
  const bar=$('.hud-lvl progress');
  bar.max=lv.need;bar.value=lv.current;$('.xp-copy').textContent=num(lv.current)+' / '+num(lv.need)+' XP';$('.hud-rank strong').style.color=rankInfo(s.progress.points)[2];bar.setAttribute('aria-label','Fortschritt zu Level '+(lv.level+1));
  const sound=$('#sound');
  if(sound.dataset.enabled!==String(s.settings.sound)){sound.innerHTML=icon(s.settings.sound?'sound':'mute');sound.dataset.enabled=String(s.settings.sound);}
  sound.setAttribute('aria-pressed',String(s.settings.sound));
  sound.setAttribute('aria-label',s.settings.sound?'Sound stummschalten':'Sound einschalten');
  sound.title=s.settings.sound?'Sound stummschalten':'Sound einschalten';
  const motionState=motion()?'on':'off';if(document.body.dataset.motion!==motionState)document.body.dataset.motion=motionState;
}
function updateShopAffordability(){
  const prestigeControl=$('[data-action="prestige"]');if(prestigeControl)prestigeControl.disabled=!canPrestige(s);
  for(const u of UPGRADES){
    const card=$('[data-upgrade="'+u.id+'"]');if(!card)continue;
    const control=$('[data-action="buy"]',card), shortfall=$('[data-shortfall]',card);
    const offer=purchasePresentation(s,u,buyQuantity);
    control.disabled=offer.disabled;
    if(control.innerHTML!==offer.label)control.innerHTML=offer.label;
    if(shortfall.textContent!==offer.shortfall)shortfall.textContent=offer.shortfall;
  }
}
const primaryPages=['arena','upgrades','gegner'];
const desktopPages=['challenges','profil'];
const morePages=['prestige','challenges','profil','statistik','bestenliste','erfolge','regeln','einstellungen'];
function renderMore(){
  const groups=[['Fortschritt',['prestige','challenges','profil','erfolge']],['Analyse',['statistik','bestenliste']],['Spiel & System',['regeln','einstellungen']]];
  return heading('Mehr','Deine Arena auf einen Blick.')+groups.map(([label,ids])=>'<section class="more-section"><h2>'+label+'</h2><div class="grid two">'+ids.map(id=>'<a class="glass item more-link" href="#'+id+'">'+icon(pages[id][1])+' '+pages[id][0]+'<span aria-hidden="true">›</span></a>').join('')+'</div></section>').join('');
}
const arenaView=()=>createArenaView({s,last,stage,locked,showTutorial});
const duel=()=>arenaView().duel(),matchControls=()=>arenaView().matchControls();
const views={arena:()=>arenaView().arena(),upgrades:()=>renderShop(s,buyQuantity),prestige:()=>renderPrestige(s,readOnlyTab||storageBlocked),gegner:()=>renderRivals(s),statistik:()=>renderStats(s),bestenliste:()=>renderRanks(s),erfolge:()=>renderAchievements(s),regeln:renderRules,einstellungen:()=>renderSettings(s,storageOK,storageWarning,Boolean(damagedRaw)),mehr:renderMore,challenges:()=>renderChallenges(s,locked),profil:()=>renderProfile(s)};
function renderView(preserve=true,preserveProfileDraft=true) {
  const active=document.activeElement;
  const profileField=preserve&&preserveProfileDraft&&page==='profil'?$('#profile-name'):null;
  const draft=profileField&&profileField.value!==profileField.defaultValue?{
    value:profileField.value,focused:active===profileField,start:profileField.selectionStart,
    end:profileField.selectionEnd,direction:profileField.selectionDirection
  }:null;
  const action=preserve?active?.dataset.action:undefined, id=active?.dataset.id, move=active?.dataset.move;
  const detailStates=preserve?Object.fromEntries([...$('#content').querySelectorAll('details[id]')].map(e=>[e.id,e.open])):{};
  $('#content').innerHTML=views[page]();
  for(const [key,open] of Object.entries(detailStates)){const detail=document.getElementById(key);if(detail)detail.open=open;}
  if(draft){
    const field=$('#profile-name');
    field.value=draft.value;
    if(draft.focused){field.focus({preventScroll:true});field.setSelectionRange(draft.start,draft.end,draft.direction);}
  }
  if(action){
    const same=[...$('#content').querySelectorAll('[data-action]')].find(e=>e.dataset.action===action&&e.dataset.id===id&&e.dataset.move===move);
    if(same&&!same.disabled) same.focus({preventScroll:true});
  }
  header();
}
function route(){
  const hash=decodeURIComponentSafe(location.hash.slice(1));
  if(hash==='content'&&page) return;
  const next=Object.hasOwn(pages,hash)?hash:'arena';
  if(page===next) return;
  page=next;
  $('#nav').innerHTML=Object.entries(pages).map(([id,[label,glyph]])=>'<a class="'+(primaryPages.includes(id)?'nav-primary':id==='mehr'?'nav-more':desktopPages.includes(id)?'nav-desktop':'nav-secondary')+'" href="#'+id+'" '+(id===page?'aria-current="page"':id==='mehr'&&morePages.includes(page)?'aria-current="true"':'')+'>'+icon(glyph)+' '+label+'</a>').join('');
  renderView(false);
  if(focusOnRoute){window.scrollTo(0,0);$('#content').focus({preventScroll:true});}
  focusOnRoute=true;
}
function decodeURIComponentSafe(value){try{return decodeURIComponent(value);}catch{return '';}}
function go(target) {
  if(location.hash!=='#'+target) location.hash=target;
  if(page===target) renderView();
}
function dismissTutorial(){
  showTutorial=false;s.settings.tutorial=true;persist();renderView();
}
function refreshArena(){
  if(page!=='arena') return;
  $('#duel').innerHTML=duel();
  const rewards=$('#reward-breakdown'),nextRewards=arenaView().rewardBreakdown();if(rewards&&rewards.innerHTML!==nextRewards)rewards.innerHTML=nextRewards;
  for(const control of $('#choices').querySelectorAll('button')) control.setAttribute('aria-disabled',String(locked||matchFinished(s.match)));
  const controls=$('#match-controls');
  const next=matchControls();
  if(controls.innerHTML!==next) controls.innerHTML=next;
  updateArenaScore();
  const active=$('#rival-side');
  const current=s.run.rivalWins[s.rival];
  const goal=RIVALS[s.rival].goal;
  active.querySelector('[data-rival-counter]').textContent=Math.min(current,goal)+' / '+goal;
  active.querySelector('progress').value=Math.min(current,goal);
  const completed=active.querySelector('[data-rival-completion]');
  if(completed && current>=goal) completed.textContent='Gegner bezwungen';
}
function updateArenaScore(){
  const daily=$('[data-daily-progress]');if(daily){const value=dailyTasks(s.progress.daily.day).filter((t,i)=>s.progress.daily.counts[i]>=t.goal).length+'/3';if(daily.textContent!==value)daily.textContent=value;}
  const nodes=[...$('#small-score').querySelectorAll('dd')];
  summaryMetrics(s).forEach(([,value],i)=>{
    const text=metricValue(value);
    if(nodes[i].textContent!==text) nodes[i].textContent=text;
  });
}
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function move(i) {
  if(readOnlyTab){announce(tabWarning);return;}
  if(locked||page!=='arena') return;
  updateFromStorage();
  if(matchFinished(s.match)){refreshArena();return;}
  const bot=pending;
  advance(s,Date.now(),!document.hidden);
  locked=true;stage='rolling';refreshArena();
  if(s.settings.sound&&!document.hidden) unlockSound();
  const pause=delay(motion()&&!document.hidden?480:0);
  const banner=[];
  try {
    const data=play(s,i,bot);
    last={player:i,bot,...data};
    pending=chooseRival(s.rival,s.history);
    if(data.levels) banner.push('Level '+levelInfo(s.xp).level+' erreicht');
    if(data.defeated) banner.push(RIVALS[s.rival].name+' bezwungen');
    if(matchFinished(s.match)) banner.push(s.match.player===3?'Match gewonnen!':RIVALS[s.rival].name+' gewinnt das Match');
    if(data.completedTasks.length)banner.push(data.completedTasks.length+' Mission(en) abgeschlossen');
    if(data.rankDelta)banner.push((data.rankDelta>0?'+':'')+data.rankDelta+' RP');
    if(data.tournamentBonus)banner.push('Championship gewonnen!');
    banner.push(...data.newRivals.map(r=>r.name+' freigeschaltet'),...data.achievements);
    if(showTutorial){showTutorial=false;s.settings.tutorial=true;$('.tutorial')?.remove();}
    persist();
    await pause;
    stage='revealed';
    playSound(last.result,s.settings.sound);
  }catch(e){
    stage=last?'revealed':'ready';
    report(e);
  }finally{
    locked=false;
    refreshArena();
    header();
    if(banner.length) announce(banner.join(' · '));
  }
}
function modal(title,body,buttons,onSubmit) {
  const dialog=$('#modal');
  if(dialog.open) dialog.close();
  const form=$('#modal-body');
  form.innerHTML='<h2 id="modal-title">'+title+'</h2>'+body+'<div class="button-row">'+buttons+'</div>';
  form.onsubmit=e=>{
    if(e.submitter?.value!=='confirm') return;
    if(onSubmit){e.preventDefault();onSubmit(form);}
  };
  dialog.showModal();
}
const cancel='<button class="button subtle" value="cancel" formnovalidate>Abbrechen</button>';
function confirm(title,description,label,run,danger=false) {
  modal(title,'<p>'+description+'</p>',cancel+'<button class="button '+(danger?'danger':'accent')+'" value="confirm">'+label+'</button>',()=>{
    $('#modal').close();Promise.resolve().then(run).catch(report);
  });
}
function loadSave(next,options={}) {
  next.lastAt=Date.now();
  if(readOnlyTab)return false;
  const previous=s;
  s=next;
  if(!persist(true,options)){s=previous;renderView();return false;}
  last=null;stage='ready';pending=chooseRival(s.rival,s.history);showTutorial=!s.settings.tutorial;renderView(true,false);return true;
}
function exportSave(){
  if(!readOnlyTab){updateFromStorage();advance(s,Date.now(),!document.hidden);persist();}
  downloadSave(JSON.stringify(s,null,2),'spielstand','json','application/json');
}
function downloadSave(data,label,extension,type){
  const url=URL.createObjectURL(new Blob([data],{type}));
  const link=document.createElement('a');
  link.href=url;
  link.download='rpsls-'+label+'-'+new Date().toISOString().slice(0,10)+'.'+extension;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
}
async function action(name,control) {
  if(readOnlyTab&&!['export','export-corrupt','tutorial-show'].includes(name)){announce(tabWarning);return;}
  if(name==='move') return move(Number(control.dataset.move));
  if(locked) return;
  if(['match-start','match-exit','match-replay','cup-start','tournament-next','select-rival'].includes(name)){
    const run=()=>{
      updateFromStorage();
      const pointsBefore=s.progress.points;
      if(name==='match-start'&&!startMatch(s,'casual',s.rival))return announce('VEX ist noch nicht freigeschaltet.');
      if(name==='cup-start'&&!startMatch(s,'tournament',0,Date.now(),control.dataset.id||(unlocked(s,3)?'classic':'sprint')))return announce('Turnier noch nicht freigeschaltet.');
      if(name==='tournament-next'&&!nextTournament(s))return;
      if(name==='match-replay'&&!startMatch(s,s.match?.mode||'casual',s.rival,Date.now(),s.match?.cup||'classic'))return;
      if(name==='match-exit')exitMatch(s);
      if(name==='select-rival'){
        const i=Number(control.dataset.id);if(!unlocked(s,i))return;
        if(i!==s.rival){exitMatch(s);s.rival=i;}
      }
      last=null;stage='ready';pending=chooseRival(s.rival,s.history);persist();go('arena');
      if(s.progress.points<pointsBefore)announce((s.progress.points-pointsBefore)+' RP · Turnier abgebrochen');
    };
    if(tournamentActive(s)&&name!=='tournament-next'&&!(name==='select-rival'&&Number(control.dataset.id)===s.rival)){
      return confirm('Turnier verlassen?','Vorgemerkte RP verfallen. Abzug: bis zu '+cupFor(s.match).loss+' RP. Bereits verdiente Coins und XP bleiben erhalten.','Turnier verlassen',run);
    }
    return run();
  }
  if(name==='profile-name'){
    const value=$('#profile-name').value;updateFromStorage();setProfile(s,'name',value);persist();renderView(true,false);announce('Profil gespeichert');return;
  }
  if(name==='cosmetic'){
    updateFromStorage();const [key,value]=control.dataset.id.split(':');
    if(setProfile(s,key,value)){persist();renderView();}return;
  }
  if(name==='tutorial-done') return dismissTutorial();
  if(name==='tutorial-show'){
    showTutorial=true;go('arena');
    requestAnimationFrame(()=>$('.tutorial')?.scrollIntoView({block:'nearest'}));
    return;
  }
  if(name==='prestige'){
    if(storageBlocked||!canPrestige(s))return announce('Prestige ist noch nicht verfügbar.');
    const expectedStage=s.progress.prestige;
    return confirm('Prestige starten?','Coins, Level, XP, funktionale Upgrades, Gegnerfortschritt, aktueller Rang und laufende Matches werden zurückgesetzt. Lebenszeitstatistik, Rekorde, Profil, Kosmetik, Missionen und Prestige bleiben. Eine lokale Sicherung wird vorher gespeichert.','Prestige starten',()=>{
      updateFromStorage();
      if(readOnlyTab||storageBlocked||locked||s.progress.prestige!==expectedStage||!canPrestige(s))return announce('Voraussetzungen nicht erfüllt oder bereits ausgeführt.');
      const previous=s,next=structuredClone(s),backup=JSON.stringify(s);
      if(!prestige(next))return;
      s=next;
      if(!persist(false,{prestigeBackup:backup})){s=previous;renderView();return;}
      last=null;stage='ready';pending=chooseRival(s.rival,s.history);renderView();announce('Prestige '+s.progress.prestige+' erreicht!');
    },true);
  }
  if(name==='prestige-cosmetic'){
    updateFromStorage();
    const [key,id]=control.dataset.id.split(':');
    if(!storageBlocked&&['prestigeTheme','prestigeFx'].includes(key)&&hasPrestigeReward(s,id)){s.settings[key]=id;persist();renderView();}
    return;
  }
  if(name==='prestige-cosmetic-clear'){updateFromStorage();if(storageBlocked)return;s.settings.prestigeTheme=null;s.settings.prestigeFx=null;persist();renderView();return;}
  if(name==='restore-prestige-backup'||name==='restore-migration-backup'){
    const key=name==='restore-prestige-backup'?PRESTIGE_BACKUP_KEY:MIGRATION_BACKUP_KEY;
    return confirm('Spezielle Sicherung wiederherstellen?','Der aktuelle Fortschritt wird durch den gesicherten Stand ersetzt. Exportiere ihn vorher, falls du ihn behalten möchtest.','Wiederherstellen',()=>{if(loadSave(readBackup(localStorage,Date.now(),key)))announce('Sicherung wiederhergestellt.');},true);
  }
  if(name==='buy-quantity'){buyQuantity=Number(control.dataset.id);renderView();return;}
  if(name==='buy'){
    updateFromStorage();
    advance(s,Date.now(),!document.hidden);
    const id=control.dataset.id,paid=buy(s,id,['cards','fx'].includes(id)?1:buyQuantity);
    if(paid){persist();announce(paid.count+' Upgrade-Stufe(n) gekauft'+(paid.achievements.length?' · '+paid.achievements.join(' · '):''));}
    else announce('Dieses Upgrade ist derzeit nicht verfügbar.');
    renderView();return;
  }
  if(name==='export') return exportSave();
  if(name==='export-corrupt'&&damagedRaw) return downloadSave(damagedRaw,'original-beschaedigt','txt','text/plain');
  if(name==='import') return $('#import-file').click();
  if(name==='restore-backup') return confirm('Sicherung wiederherstellen?','Der aktuelle Spielstand wird durch die letzte lokale Sicherung ersetzt.','Wiederherstellen',()=>{if(loadSave(readBackup(localStorage)))announce('Sicherung wiederhergestellt.');});
  if(name==='reset'){
    return confirm('Lokalen Spielstand zurücksetzen?','Coins, Upgrades und persönliche Rekorde in diesem Browser werden gelöscht.','Spielstand löschen',()=>{
      if(loadSave(fresh())){go('arena');announce('Neuer Spielstand erstellt.');}
    },true);
  }
}
document.addEventListener('click',e=>{
  const control=e.target.closest('[data-action]');
  if(control) action(control.dataset.action,control).catch(report);
});
document.addEventListener('keydown',e=>{
  if(e.repeat||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||$('#modal').open||e.target.matches('input,textarea,select,[contenteditable]')) return;
  if(page==='arena'&&/^[1-5]$/.test(e.key)){e.preventDefault();move(Number(e.key)-1);}
});
$('#sound').addEventListener('click',()=>{
  if(readOnlyTab){announce(tabWarning);return;}
  s.settings.sound=!s.settings.sound;persist();header();
  if(s.settings.sound) playSound(0,s.settings.sound);
  if(page==='einstellungen') $('[data-option="sound"]').checked=s.settings.sound;
});
document.addEventListener('change',e=>{
  const option=e.target.dataset.option;
  if(!option) return;
  if(readOnlyTab){announce(tabWarning);renderView();return;}
  if(option==='theme'||option==='fx'){s.settings[option]=Number(e.target.value);s.settings[option==='theme'?'prestigeTheme':'prestigeFx']=null;}
  else s.settings[option]=e.target.checked;
  persist();header();
  if(option==='sound'&&s.settings.sound) playSound(0,s.settings.sound);
});
$('#import-file').addEventListener('change',async e=>{
  const file=e.target.files[0];e.target.value='';
  if(!file) return;
  try{
    if(file.size>2000000) throw new Error('Die Spielstanddatei ist zu groß.');
    const importedRaw=await file.text(),parsed=JSON.parse(importedRaw),restored=restore(parsed);
    confirm('Spielstand importieren?','Der importierte Spielstand ersetzt deinen aktuellen lokalen Fortschritt.','Importieren',()=>{if(loadSave(restored,{migrationBackup:parsed.version===1?importedRaw:null}))announce('Spielstand importiert.');});
  }catch(err){announce(err instanceof SyntaxError?'Die Datei enthält kein gültiges JSON.':err.message);}
});
window.addEventListener('hashchange',route);
window.addEventListener('storage',e=>{
  if(e.key!==KEY||locked)return;
  if(readOnlyTab){try{const next=readSave(localStorage);s=next.state;stored=next.raw;damagedRaw=next.blocked?next.raw:'';last=null;stage='ready';pending=chooseRival(s.rival,s.history);showTutorial=!s.settings.tutorial;renderView();}catch{}return;}
  updateFromStorage();renderView();
});
motionPreference.addEventListener('change',header);
document.addEventListener('visibilitychange',()=>{
  if(readOnlyTab)return;
  if(document.hidden){suspendSound();advance(s,Date.now(),true);persist();}
  else{
    updateFromStorage();
    const result=advance(s,Date.now());
    if(result.passive) announce('Reaktor-Guthaben · +'+num(result.passive)+' Coins');
    persist();renderView();
  }
});
setInterval(()=>{
  if(document.hidden||readOnlyTab) return;
  updateFromStorage();
  const day=s.progress.daily.day,week=s.progress.weekly.week;
  const result=advance(s,Date.now(),true);
  header();
  if(page==='challenges'&&(day!==s.progress.daily.day||week!==s.progress.weekly.week)){persist();renderView();}
  if(page==='arena'){
    updateArenaScore();
    const controls=$('#match-controls');
    const next=matchControls();
    // Only update when availability changes; retain keyboard focus on stable controls.
    const best=controls.querySelector('[data-action="match-start"]'), cup=controls.querySelector('[data-action="cup-start"]');
    if((best&&best.disabled!==(locked||!unlocked(s,1)||best.getAttribute('aria-pressed')==='true'))||(cup&&cup.disabled!==(locked||!unlocked(s,1)||cup.getAttribute('aria-pressed')==='true'))) controls.innerHTML=next;
  }
  if(page==='statistik'){
    const nodes=[...document.querySelectorAll('[data-live-metric]')];metrics(s).forEach(([,value],i)=>{if(nodes[i]){const next=metricValue(value);if(nodes[i].textContent!==next)nodes[i].textContent=next;}});
    const trained=$('[data-training-rounds]');if(trained&&trained.textContent!==num(s.trainingRounds))trained.textContent=num(s.trainingRounds);
  }
  if(page==='upgrades'&&(result.passive||result.trained)) updateShopAffordability();
  if(page==='prestige')updatePrestige(s,readOnlyTab||storageBlocked);
  if(result.achievements.length){announce(result.achievements.join(' · ')); if(page==='erfolge') renderView();}
  if(Date.now()-lastPersist>=5000) persist();
},1000);
persist();
route();
if(readOnlyTab)saveWarning(tabWarning,true);else if(storageWarning)saveWarning(storageWarning,storageBlocked);
if(startBonus&&!storageWarning) announce('Offline-Guthaben · +'+num(startBonus)+' Coins');

// Failure to install offline mode must never prevent normal play.
if('serviceWorker' in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('./sw.js').catch(()=>{});
