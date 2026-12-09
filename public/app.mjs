import {FIGURES,RIVALS,UPGRADES,ACHIEVEMENTS,THEMES,EFFECTS,OFFLINE_LIMIT,fresh,restore,rounds,rate,unlocked,levelInfo,production,cost,trainingSeconds,chooseRival,reason,play,buy,advance} from './engine.mjs';

const $=(selector,root=document)=>root.querySelector(selector);
const fmt=new Intl.NumberFormat('de-DE',{maximumFractionDigits:1});
const num=n=>fmt.format(n);
const escapeHTML=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const icon=name=>'<span class="icon" aria-hidden="true" style="--symbol:url(/art/i-'+name+'.png)"></span>';
const art=(id,cls='')=>'<img class="'+cls+'" src="/art/'+id+'.png" alt="" width="112" height="112" draggable="false">';
const smallArt=i=>art(FIGURES[i].id,'mini-art');
const attr=(key,value)=>key+'="'+escapeHTML(value)+'"';
const progress=(value,max,label,extra='')=>'<progress '+attr('aria-label',label)+' value="'+Math.min(max,value)+'" max="'+max+'" class="'+extra+'"></progress>';
const button=(label,action,options={})=>'<button type="button" class="button '+(options.class??'')+'" data-action="'+action+'" '+(options.data??'')+(options.disabled?' disabled':'')+'>'+label+'</button>';
const resultName={1:'Sieg',0:'Unentschieden','-1':'Niederlage'};
const resultClass={1:'win',0:'draw','-1':'loss'};
const RANK_ROUNDS=12;
const KEY='rpsls-arena-v1', ONLINE='rpsls-arena-online-v1';
const pages={
  arena:['Arena','arena'],upgrades:['Upgrades','bolt'],gegner:['Gegner','shield'],statistik:['Statistiken','chart'],
  bestenliste:['Bestenliste','trophy'],erfolge:['Erfolge','medal'],regeln:['Spielregeln','book'],einstellungen:['Einstellungen','settings']
};
let storageOK=true, stored='';
function storedObject(key) {
  try {
    const raw=localStorage.getItem(key);
    if(key===KEY) stored=raw??'';
    return JSON.parse(raw);
  }catch{return null;}
}
let s=fresh();
try {const raw=storedObject(KEY); if(raw) s=restore(raw);}catch{}
let online={token:null,rev:0,auto:false,...storedObject(ONLINE)};
let page='', locked=false, syncing=false, cloudConflict=false, dirty=false, rank=null, ranked=false, ranking=[], rankingsStatus='idle';
let last=null, stage='ready', pending=chooseRival(s.rival,s.history), showTutorial=!s.settings.tutorial;
let audio, toastTimer, lastPersist=0, focusOnRoute=false;
const startBonus=advance(s,Date.now()).passive;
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
function saveOnline(){
  try{localStorage.setItem(ONLINE,JSON.stringify(online));}catch{storageOK=false;}
}
function persist(change=true) {
  if(change) dirty=true;
  const snapshot=JSON.stringify(s);
  try{localStorage.setItem(KEY,snapshot);stored=snapshot;storageOK=true;}catch{storageOK=false;}
  lastPersist=Date.now();
}
function updateFromStorage(){
  try{
    const raw=localStorage.getItem(KEY)??'';
    if(raw && stored!==raw && !locked){
      const imported=restore(JSON.parse(raw));
      const newHistory=imported.history.join()!==s.history.join()||imported.rival!==s.rival;
      s=imported;stored=raw;
      if(newHistory) pending=chooseRival(s.rival,s.history);
      showTutorial=!s.settings.tutorial;
    }
  }catch{}
}
function timeLabel(seconds) {
  const h=Math.floor(seconds/3600), m=Math.floor(seconds/60)%60;
  return h ? h+' Std. '+m+' Min.' : m ? m+' Min. '+Math.floor(seconds%60)+' Sek.' : Math.floor(seconds)+' Sek.';
}
function header() {
  const lv=levelInfo(s.xp);
  if(!$('#hud').children.length) $('#hud').innerHTML='<div class="hud-coins">'+icon('coin')+'<span><strong></strong><small>Battle Coins</small></span></div><div class="hud-lvl">'+icon('bolt')+'<span><strong></strong>'+progress(0,lv.need,'Level-Fortschritt')+'</span></div>';
  for(const [selector,value] of [['.hud-coins strong',num(s.coins)],['.hud-lvl strong','Level '+lv.level]]){
    const node=$(selector);if(node.textContent!==value) node.textContent=value;
  }
  const bar=$('.hud-lvl progress');
  bar.max=lv.need;bar.value=lv.current;bar.setAttribute('aria-label','Fortschritt zu Level '+(lv.level+1));
  const sound=$('#sound');
  sound.innerHTML=icon(s.settings.sound?'sound':'mute');
  sound.setAttribute('aria-pressed',String(s.settings.sound));
  sound.setAttribute('aria-label',s.settings.sound?'Sound stummschalten':'Sound einschalten');
  sound.title=s.settings.sound?'Sound stummschalten':'Sound einschalten';
  document.body.dataset.motion=motion()?'on':'off';
}
const heading=(title,desc,actions='')=>'<div class="heading"><div><h1>'+title+'</h1><p>'+desc+'</p></div>'+actions+'</div>';
const statusText=()=>ranked ? 'WERTUNGSDUELL' : 'FREIES SPIEL';
function sideRival() {
  const i=ranked?3:s.rival, r=RIVALS[i], wins=s.rivalWins[i];
  return '<aside class="glass rival-side" id="rival-side"><h2><i class="live-dot"></i> Aktiver Gegner</h2>'
    +'<div class="rival-profile" style="--rival:'+r.color+'">'+art('rival-'+i)+'<div><strong>'+r.name+'</strong><small>'+r.tier+'</small></div></div>'
    +'<p class="quote">„'+r.line+'“</p><div class="side-divider"></div>'
    +(ranked?'<div class="progress-label"><span>Gewertete Runden</span><strong data-rival-counter>'+(rank?.round??0)+' / '+RANK_ROUNDS+'</strong></div>'+progress(rank?.round??0,RANK_ROUNDS,'Runden im Wertungsduell'):
    '<div class="progress-label"><span>Gegnerfortschritt</span><strong data-rival-counter>'+Math.min(wins,r.goal)+' / '+r.goal+'</strong></div>'+progress(wins,r.goal,'Siege gegen '+r.name)+'<small data-rival-completion>'+(wins>=r.goal?'Gegner bezwungen':'Siege bis zum Bezwingen')+'</small>')
    +(ranked?button('Freies Spiel','rank-leave',{class:'subtle full'}):'<a class="button subtle full" href="#gegner">Gegner wechseln</a>')+'</aside>';
}
const metrics=()=>[
  ['Runden',rounds(s),'arena'],['Siege',s.wins,'trophy'],['Niederlagen',s.losses,'shield'],['Unentschieden',s.draws,'stack'],['Winrate',num(rate(s))+' %','target'],
  ['Serie',s.streak,'flame'],['Längste Serie',s.bestStreak,'flame'],['Level',levelInfo(s.xp).level,'bolt'],
  ['Verdiente Battle Coins',s.earned,'coin'],['Gesamtspielzeit',timeLabel(s.playtime),'clock']
];
const metricValue=value=>typeof value==='number'?num(value):value;
function smallScore() {
  return '<h2>'+icon('chart')+' Live-Scoreboard</h2><dl class="small-score">'+metrics().map(([label,value])=>'<div><dt>'+label+'</dt><dd>'+metricValue(value)+'</dd></div>').join('')+'</dl><a class="side-link" href="#statistik">Alle Statistiken</a>';
}
function duel() {
  const i=ranked?3:s.rival, r=RIVALS[i];
  const visible=last && stage==='revealed';
  const player=visible?FIGURES[last.player]:null, bot=visible?FIGURES[last.bot]:null;
  const effect=visible?resultClass[last.result]:'';
  const stateLabel=stage==='rolling'?'Gegnerzug wird aufgedeckt':visible?(last.ranked&&rank?.finished?'Duell beendet · '+rank.points+' Punkte':resultName[last.result]):'Bereit zum Duell';
  const commentary=visible?reason(last.player,last.bot):stage==='rolling'?'Die Züge stehen fest.':'Wähle unten eine der fünf Figuren.';
  const payout=visible&&!last.ranked?'<div class="payout">'+icon('coin')+' +'+num(last.coins)+' &nbsp; '+icon('bolt')+' +'+num(last.xp)+' XP</div>':visible && last.ranked?'<div class="payout">'+icon('trophy')+' '+rank.points+' Punkte · Runde '+rank.round+' / '+RANK_ROUNDS+'</div>':'';
  return '<div class="duel '+stage+' '+effect+'" data-fx="'+s.settings.fx+'" data-theme="'+s.settings.theme+'" style="--op:'+r.color+'">'
    +'<div class="duel-top"><span><i class="live-dot"></i> '+statusText()+'</span><span>'+(ranked?'RUNDE '+Math.min(RANK_ROUNDS,(rank?.round??0)+(rank?.finished?0:1))+'/'+RANK_ROUNDS:'RUNDE '+num(rounds(s)+(last&&stage!=='ready'?0:1)))+'</span></div>'
    +'<div class="fighters"><div class="fighter player"><div class="fighter-label">DU</div><div class="plinth" style="--fighter:'+(player?.color??'#79f0c6')+'">'+art(player?.id??'crest')+'</div><strong>'+(player?.name??'Herausforderer')+'</strong></div>'
    +'<div class="versus" aria-hidden="true"><span>VS</span></div><div class="fighter enemy"><div class="fighter-label">'+r.name+'</div><div class="plinth" style="--fighter:'+(bot?.color??r.color)+'">'+art(bot?.id??('rival-'+i))+'</div><strong>'+(bot?.name??r.tier)+'</strong></div></div>'
    +'<div class="battle-message" role="status" aria-live="polite"><strong>'+stateLabel+'</strong><p>'+commentary+'</p>'+payout+'</div></div>';
}
function choiceGrid(){
  return '<div class="choice-title"><h2>Wähle deine Figur</h2><span class="keyboard-hint">Tasten <kbd>1</kbd>–<kbd>5</kbd></span></div>'
    +'<div class="choices" data-theme="'+s.settings.theme+'">'+FIGURES.map((f,i)=>'<button type="button" class="choice" data-action="move" data-move="'+i+'" style="--fig:'+f.color+'" aria-keyshortcuts="'+(i+1)+'" aria-disabled="'+String(locked||Boolean(ranked&&rank?.finished))+'"><kbd>'+(i+1)+'</kbd>'+art(f.id)+'<strong>'+f.name+'</strong></button>').join('')+'</div>';
}
function tutorial(){
  if(!showTutorial) return '';
  return '<section class="tutorial glass"><div class="tutorial-icon">'+icon('help')+'</div><div><h2>Dein erstes Duell</h2><p>Tippe auf eine Figur. Jede schlägt zwei andere und verliert gegen zwei. Gleiche Figuren ergeben ein Unentschieden.</p><div class="button-row"><a class="button subtle" href="#regeln">Regeln ansehen</a>'+button('Überspringen','tutorial-done',{class:'text'})+'</div></div></section>';
}
function arena(){
  return heading('Battle Arena','Schere, Stein, Papier, Echse, Spock.', '<button type="button" class="button subtle how" data-action="tutorial-show">'+icon('help')+' Kurzanleitung</button>')
    +'<div class="arena-layout"><div class="arena-main"><section class="arena-board glass" aria-label="Duell"><div id="duel">'+duel()+'</div><div id="choices">'+choiceGrid()+'</div>'
    +(ranked&&rank?.finished?'<div class="run-end"><a href="#bestenliste" class="button accent">Online-Rekord ansehen</a>'+button('Freies Spiel','rank-leave',{class:'subtle'})+'</div>':'')
    +'</section>'+tutorial()+'</div>'+sideRival()+'<aside class="glass score-side" id="small-score">'+smallScore()+'</aside></div>';
}
function renderShop(){
  return heading('Upgrades','Setze deine Battle Coins für dauerhaften Fortschritt ein.')
    +'<section class="glass economy"><div><span>'+icon('coin')+' Reaktorleistung</span><strong>'+num(production(s))+' <small>Coins / Min.</small></strong></div><div><span>'+icon('target')+' Auto-Training</span><strong>'+(s.up.training?trainingSeconds(s)+' Sek.':'Inaktiv')+'</strong></div><div><span>'+icon('clock')+' Offline-Guthaben</span><strong>Bis zu '+OFFLINE_LIMIT/3600+' Std.</strong></div></section>'
    +'<div class="grid cards">'+UPGRADES.map(u=>{
      const level=s.up[u.id], complete=level===u.max, blocked=u.requires&&!s.up[u.requires], price=cost(u,level);
      const note=u.id==='training'?'Zwei unabhängige Zufallszüge pro Simulation. Training zählt separat und läuft bei sichtbarem Spiel.':u.id==='streak'?'Wirkung bis zur achten Runde einer Serie.':u.id==='cards'||u.id==='fx'?'Wechsle gekaufte Varianten in den Einstellungen.':'';
      return '<article class="glass item"><div class="item-top"><span class="badge-glyph hue-'+u.icon+'">'+icon(u.icon)+'</span><span class="tag">Stufe '+level+' / '+u.max+'</span></div><h2>'+u.name+'</h2><p>Aktuell <strong>'+u.effect(level)+'</strong></p><p>'+ (complete?'Maximalstufe erreicht':'Nächste Stufe <strong>'+u.effect(level+1)+'</strong>')+'</p>'+(note?'<p class="support">'+note+'</p>':'')
      +button(complete?'Ausgebaut':blocked?icon('lock')+' Reaktor benötigt':icon('coin')+' '+num(price)+' · Verbessern','buy',{class:'accent full',data:attr('data-id',u.id),disabled:complete||Boolean(blocked)||price>s.coins})
      +(!complete&&!blocked&&price>s.coins?'<small>Es fehlen '+num(price-s.coins)+' Coins.</small>':'')+'</article>';
    }).join('')+'</div>';
}
function renderRivals(){
  return heading('Gegner','Vier Gegner, vier unterschiedliche Strategien.')
  +'<div class="grid opponents">'+RIVALS.map((r,i)=>{
    const open=unlocked(s,i), selected=s.rival===i,wins=s.rivalWins[i];
    return '<article class="glass opponent" style="--rival:'+r.color+'"><div class="opponent-show">'+art('rival-'+i)+'<span class="tag">'+r.tier+'</span></div><div class="item"><h2>'+r.name+'</h2><p class="quote">„'+r.line+'“</p><p>'+r.style+'</p><div class="progress-label"><span>'+ (wins>=r.goal?'Bezwungen':'Siege')+'</span><strong data-rival-counter>'+Math.min(wins,r.goal)+' / '+r.goal+'</strong></div>'+progress(wins,r.goal,'Siege gegen '+r.name)
    +(open?button(selected?'Zur Arena':'Herausfordern','select-rival',{class:'accent full',data:attr('data-id',i)}):'<div class="lock-copy">'+icon('lock')+' Level '+r.level+' und '+r.wins+' Arena-Siege</div>')+'</div></article>';
  }).join('')+'</div>';
}
function renderStats(){
  return heading('Statistiken','Deine Runden, Serien und dein Fortschritt im freien Spiel.')
    +'<div id="stats-live">'+statsBody()+'</div>';
}
function statsBody() {
  return '<div class="grid stat-grid">'+metrics().map(([label,value,glyph])=>'<div class="glass stat-tile"><span>'+icon(glyph)+' '+label+'</span><strong>'+metricValue(value)+'</strong></div>').join('')+'</div>'
    +'<div class="grid two"><section class="glass item"><h2>Siege pro Figur</h2>'+FIGURES.map((f,i)=>'<div class="record-row">'+smallArt(i)+'<span>'+f.name+'</span><strong>'+num(s.figureWins[i])+'</strong></div>').join('')+'<div class="record-row">'+icon('target')+'<span>Automatische Trainingsrunden</span><strong>'+num(s.trainingRounds)+'</strong></div></section>'
    +'<section class="glass item"><h2>Letzte Runden</h2>'+(s.recent.length?s.recent.slice(0,10).map(row=>'<div class="record-row"><span class="result-chip '+resultClass[row.result]+'">'+resultName[row.result]+'</span><span>'+FIGURES[row.player].name+' · '+FIGURES[row.bot].name+'</span><small>'+RIVALS[row.rival].name+'</small></div>').join(''):'<p>Deine Ergebnisse erscheinen nach der ersten Runde.</p>')+'</section></div>';
}
function renderAchievements(){
  return heading('Erfolge',s.achievements.length+' von '+ACHIEVEMENTS.length+' Abzeichen freigeschaltet.')
    +'<section class="glass achievement-progress">'+icon('medal')+progress(s.achievements.length,ACHIEVEMENTS.length,'Freigeschaltete Erfolge')+'<strong>'+s.achievements.length+' / '+ACHIEVEMENTS.length+'</strong></section>'
    +'<div class="grid cards">'+ACHIEVEMENTS.map(([id,name,condition,reward,,glyph],i)=>{
      const got=s.achievements.includes(id);
      return '<article class="glass item achievement '+(got?'earned':'')+'"><div class="item-top"><span class="badge-glyph hue-'+glyph+' achievement-badge" style="--hue:'+((i*37+130)%360)+'">'+icon(glyph)+'</span><span class="tag">'+icon(got?'check':'lock')+(got?' Erreicht':' Offen')+'</span></div><h2>'+name+'</h2><p>'+condition+'</p><div class="coin-copy">'+icon('coin')+' '+num(reward)+' Coins</div></article>';
    }).join('')+'</div>';
}
function table(headers,rows){
  return '<div class="table-wrap"><table><thead><tr>'+headers.map(label=>'<th scope="col">'+label+'</th>').join('')+'</tr></thead><tbody>'
    +rows.map(row=>'<tr>'+row.map((cell,i)=>i===0?'<th scope="row">'+cell+'</th>':'<td>'+cell+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
}
function renderRules(){
  const rules=FIGURES.flatMap((f,i)=>Object.entries(f.beats).map(([loser,rule])=>'<div class="glass rule" style="--fig:'+f.color+'">'+smallArt(i)+'<span><strong>'+f.name+'</strong> '+rule+'.</span>'+smallArt(Number(loser))+'</div>'));
  const matrix=table(['Deine Figur',...FIGURES.map((f,i)=>smallArt(i)+'<span>'+f.name+'</span>')],FIGURES.map((f,i)=>[smallArt(i)+'<span>'+f.name+'</span>',...FIGURES.map((_,j)=>i===j?'<span class="matrix draw" aria-label="Unentschieden">=</span>':Object.hasOwn(f.beats,j)?'<span class="matrix win" aria-label="Sieg">+</span>':'<span class="matrix loss" aria-label="Niederlage">−</span>')]));
  return heading('Spielregeln','Jede Figur gewinnt gegen zwei andere. Wählen beide dieselbe Figur, endet die Runde unentschieden.')
    +'<section class="glass item rule-matrix"><h2>Welche Figur gewinnt?</h2><p>Links steht deine Figur, oben die des Gegners.</p>'+matrix+'<div class="legend"><span class="win">+ Sieg</span><span class="draw">= Unentschieden</span><span class="loss">− Niederlage</span></div></section>'
    +'<section><h2 class="section-title">Alle zehn Duellregeln</h2><div class="grid two">'+rules.join('')+'</div></section>';
}
const personalRows=()=>[['Längste Siegesserie',num(s.bestStreak)+' Siege'],['Höchstes Level','Level '+levelInfo(s.xp).level],['Siege insgesamt',num(s.wins)],['Verdiente Battle Coins',num(s.earned)],...RIVALS.map((r,i)=>[r.name,num(s.rivalWins[i])+' Siege'])];
function renderRanks(){
  const live=rank&&!rank.finished, status=rankingsStatus;
  return heading('Bestenliste','Persönliche Rekorde und gewertete Online-Duelle.')
    +'<div class="grid two rank-layout"><section class="glass item"><h2>'+icon('trophy')+' Persönliche Rekorde</h2>'+table(['Rekord','Wert'],personalRows())+'</section>'
    +'<section class="glass item"><h2>'+icon('globe')+' Online-Rangliste</h2><p>Spiele 12 gewertete Runden gegen NOVA. Ein Sieg bringt 2 Punkte, ein Unentschieden 1 Punkt. Pro Profil zählt das beste abgeschlossene Duell.</p>'
    +(rank?'<p class="rank-score">'+(rank.finished?'Letztes Duell':'Laufendes Duell')+' · '+rank.points+' Punkte · '+rank.round+'/'+RANK_ROUNDS+' Runden</p>':'')
    +(live?button('Duell fortsetzen','rank-resume',{class:'accent'}):button('Wertungsduell starten','rank-start',{class:'accent'}))
    +(status==='loading'?'<p role="status">Rangliste wird geladen …</p>':status==='error'?'<p>Die Online-Rangliste ist gerade nicht erreichbar.</p>'+button('Erneut laden','rank-refresh',{class:'subtle'}):ranking.length?table(['Platz','Name','Punkte','Siege'],ranking.map((x,i)=>[i+1,escapeHTML(x.label),x.points,x.wins])):'<p>Die ersten abgeschlossenen Duelle erscheinen hier.</p>')
    +'</section></div>';
}
function select(label,action,names,value,max){
  return '<label class="setting-row"><span>'+label+'</span><select data-option="'+action+'">'+names.slice(0,max+1).map((name,i)=>'<option value="'+i+'" '+(i===value?'selected':'')+'>'+name+'</option>').join('')+'</select></label>';
}
function renderSettings(){
  return heading('Einstellungen','Passe die Arena an und verwalte deinen Spielstand.')
    +'<div class="grid two"><section class="glass item"><h2>Darstellung und Ton</h2><label class="setting-row"><span>Soundeffekte</span><input type="checkbox" class="toggle" data-option="sound" '+(s.settings.sound?'checked':'')+'></label>'
    +'<label class="setting-row"><span>Animationen</span><input type="checkbox" class="toggle" data-option="motion" '+(s.settings.motion?'checked':'')+'></label>'
    +select('Karten-Design','theme',THEMES,s.settings.theme,s.up.cards)+select('Kampfeffekt','fx',EFFECTS,s.settings.fx,s.up.fx)
    +button('Kurzanleitung öffnen','tutorial-show',{class:'subtle'})+'</section>'
    +'<section class="glass item"><h2>Spielstand auf diesem Gerät</h2><p>'+(storageOK?'Dein Spielstand wird automatisch im Browser gespeichert.':'Der Browser erlaubt momentan keine lokale Speicherung. Sichere deinen Spielstand als JSON.')+'</p><div class="button-row">'
    +button('JSON exportieren','export',{class:'accent'})+button('JSON importieren','import',{class:'subtle'})+'</div>'+button('Lokalen Spielstand zurücksetzen','reset',{class:'danger'})+'</section>'
    +'<section class="glass item"><h2>Online-Sicherung</h2><p>Auf Wunsch speichert die Arena deinen Fortschritt automatisch in einem anonymen Online-Profil. Der Zugriffsschlüssel bleibt in diesem Browser.</p>'
    +(online.token?'<label class="setting-row"><span>Automatisch online sichern</span><input type="checkbox" class="toggle" data-option="cloud" '+(online.auto?'checked':'')+'></label><div class="button-row">'+button('Jetzt online sichern','cloud-push',{class:'subtle'})+button('Online-Spielstand laden','cloud-pull',{class:'subtle'})+'</div>'+button('Online-Profil löschen','cloud-delete',{class:'danger'}):button('Online-Sicherung aktivieren','cloud-enable',{class:'accent'}))
    +'</section><section class="glass item"><h2>Datenschutz</h2><p>Für das freie Spiel brauchst du kein Konto. Die Arena nutzt keine Werbetracker und keine externen KI-Dienste.</p><p>Wenn du ein Wertungsduell beginnst, werden dein gewählter Name, Duell und Rekord serverseitig gespeichert. Der Name und der beste Wert sind öffentlich sichtbar. Nutze einen Spitznamen. Ein täglich wechselnder Hash der Verbindung begrenzt die Anzahl neuer Profile.</p><p>Über „Online-Profil löschen“ kannst du deine Online-Daten einschließlich Ranglisteneintrag entfernen.</p></section></div>';
}
const views={arena,upgrades:renderShop,gegner:renderRivals,statistik:renderStats,bestenliste:renderRanks,erfolge:renderAchievements,regeln:renderRules,einstellungen:renderSettings};
function renderView(preserve=true) {
  const active=document.activeElement;
  const action=preserve?active?.dataset.action:undefined, id=active?.dataset.id, move=active?.dataset.move;
  $('#content').innerHTML=views[page]();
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
  $('#nav').innerHTML=Object.entries(pages).map(([id,[label,glyph]])=>'<a href="#'+id+'" '+(id===page?'aria-current="page"':'')+'>'+icon(glyph)+' '+label+'</a>').join('');
  renderView(false);
  if(focusOnRoute){window.scrollTo(0,0);$('#content').focus({preventScroll:true});}
  focusOnRoute=true;
  if(page==='bestenliste') loadRankings();
}
function decodeURIComponentSafe(value){try{return decodeURIComponent(value);}catch{return '';}}
function go(target) {
  if(location.hash!=='#'+target) location.hash=target;
  else if(page===target) renderView();
}
function dismissTutorial(){
  showTutorial=false;s.settings.tutorial=true;persist();renderView();
}
function refreshArena(){
  if(page!=='arena') return;
  $('#duel').innerHTML=duel();
  for(const control of $('#choices').querySelectorAll('button')) control.setAttribute('aria-disabled',String(locked||Boolean(ranked&&rank?.finished)));
  updateArenaScore();
  const active=$('#rival-side');
  const current=ranked?(rank?.round??0):s.rivalWins[s.rival];
  const goal=ranked?RANK_ROUNDS:RIVALS[s.rival].goal;
  active.querySelector('[data-rival-counter]').textContent=Math.min(current,goal)+' / '+goal;
  active.querySelector('progress').value=Math.min(current,goal);
  const completed=active.querySelector('[data-rival-completion]');
  if(completed && current>=goal) completed.textContent='Gegner bezwungen';
}
function updateArenaScore(){
  const nodes=[...$('#small-score').querySelectorAll('dd')];
  metrics().forEach(([,value],i)=>{
    const text=metricValue(value);
    if(nodes[i].textContent!==text) nodes[i].textContent=text;
  });
}
function playSound(result) {
  if(!s.settings.sound) return;
  try {
    audio??=new AudioContext();
    audio.resume().catch(()=>{});
    const notes=result===1?[392,523.25,659.25]:result===0?[330,392]:[294,220];
    notes.forEach((f,i)=>{
      const oscillator=audio.createOscillator(), gain=audio.createGain(), t=audio.currentTime+i*.088;
      oscillator.type='triangle';oscillator.frequency.value=f;
      gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(.10,t+.014);
      gain.gain.exponentialRampToValueAtTime(.0001,t+.19);
      oscillator.connect(gain);gain.connect(audio.destination);oscillator.start(t);oscillator.stop(t+.20);
    });
  }catch{}
}
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function move(i) {
  if(locked||page!=='arena'||(ranked&&(!rank||rank.finished))) return;
  updateFromStorage();
  const bot=pending;
  advance(s,Date.now(),!document.hidden);
  locked=true;stage='rolling';refreshArena();
  if(s.settings.sound) try{audio??=new AudioContext();audio.resume().catch(()=>{});}catch{}
  const pause=delay(ranked?690:motion()?480:45);
  let banner=[];
  try {
    if(ranked){
      const data=await api('/api/move','POST',{move:i,runId:rank.id,round:rank.round});
      rank=data.run;
      last={...rank.last,ranked:true};
      if(rank.finished&&data.record) banner.push('Neuer Online-Rekord');
    }else{
      const data=play(s,i,bot);
      last={player:i,bot,...data};
      pending=chooseRival(s.rival,s.history);
      if(data.levels) banner.push('Level '+levelInfo(s.xp).level+' erreicht');
      if(data.defeated) banner.push(RIVALS[s.rival].name+' bezwungen');
      banner.push(...data.newRivals.map(r=>r.name+' freigeschaltet'),...data.achievements);
      if(showTutorial){showTutorial=false;s.settings.tutorial=true;$('.tutorial')?.remove();}
      persist();
    }
    await pause;
    stage='revealed';
    playSound(last.result);
  }catch(e){
    stage=last?'revealed':'ready';
    report(e);
    try{if(ranked) rank=(await api('/api/profile')).run;}catch{}
  }finally{
    locked=false;
    if(page==='arena'&&ranked&&rank?.finished) renderView();
    else refreshArena();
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
async function api(path,method='GET',data) {
  const headers={};
  if(data!==undefined) headers['Content-Type']='application/json';
  if(online.token) headers.Authorization='Bearer '+online.token;
  let response;
  try{response=await fetch(path,{method,headers,body:data===undefined?undefined:JSON.stringify(data),signal:AbortSignal.timeout(9000)});}
  catch{throw new Error('Die Online-Dienste sind gerade nicht erreichbar.');}
  const parsed=await response.json().catch(()=>({}));
  if(!response.ok){const e=new Error(parsed.error??'Die Online-Anfrage ist fehlgeschlagen.');e.status=response.status;throw e;}
  return parsed;
}
async function identity(){
  if(online.token) return;
  const data=await api('/api/profile','POST',{});
  online.token=data.token;online.rev=0;saveOnline();
}
async function cloudPush(manual=false) {
  if(syncing||cloudConflict&&!manual||!online.token||(!manual&&!online.auto)) return;
  syncing=true;
  try{
    dirty=false;
    const {rev}=await api('/api/save','PUT',{save:s,rev:online.rev});
    online.rev=rev; saveOnline();cloudConflict=false;
    if(manual) announce('Online-Spielstand gespeichert.');
  }catch(e){
    dirty=true;
    if(e.status===409) cloudConflict=true;
    if(manual||cloudConflict) report(e);
  }finally{syncing=false;}
}
async function loadRankings(){
  rankingsStatus='loading';
  if(page==='bestenliste') renderView();
  try{
    const [board,profile]=await Promise.all([api('/api/ranks'),online.token?api('/api/profile').catch(()=>null):null]);
    ranking=board.entries; if(profile) rank=profile.run;
    rankingsStatus='ok';
  }catch{rankingsStatus='error';}
  if(page==='bestenliste') renderView();
}
function rankStart(){
  modal('Wertungsduell gegen NOVA','<p>Dein Spitzname und dein bester abgeschlossener Versuch erscheinen öffentlich in der Bestenliste. Du erhältst ein anonymes Profil.</p><label for="alias">Öffentlicher Spitzname</label><input id="alias" name="alias" type="text" minlength="2" maxlength="20" required autocomplete="off" autofocus><p class="form-error" role="alert"></p>',cancel+'<button class="button accent" value="confirm">Duell starten</button>',async form=>{
    const submit=form.querySelector('button[value="confirm"]');
    submit.disabled=true;
    try{
      const label=new FormData(form).get('alias').trim();
      if(!/^[\p{L}\p{N}][\p{L}\p{N} _.-]{1,19}$/u.test(label.normalize('NFC'))) throw new Error('Verwende 2–20 Zeichen: Buchstaben, Ziffern, Leerzeichen, Punkt, Bindestrich oder Unterstrich.');
      await identity();
      rank=(await api('/api/run','POST',{label})).run;
      $('#modal').close(); enterRank();
    }catch(e){$('.form-error',form).textContent=e.message; if(e.status===409) loadRankings();}
    finally{submit.disabled=false;}
  });
}
function enterRank(){
  if(locked||!rank) return;
  ranked=true;stage=rank.last?'revealed':'ready';last=rank.last?{...rank.last,ranked:true}:null;go('arena');
}
function leaveRank(){
  if(locked) return;
  ranked=false;stage='ready';last=null;go('arena');
}
function loadSave(raw,allowOffline=false) {
  const next=restore(raw);
  if(allowOffline) advance(next,Date.now()); else next.lastAt=Date.now();
  s=next;last=null;stage='ready';pending=chooseRival(s.rival,s.history);showTutorial=!s.settings.tutorial;persist();renderView();
}
function exportSave(){
  advance(s,Date.now(),!document.hidden);persist();
  const url=URL.createObjectURL(new Blob([JSON.stringify(s,null,2)],{type:'application/json'}));
  const link=document.createElement('a');
  link.href=url;link.download='rpsls-spielstand.json';document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);
}
async function pullSave(){
  const data=await api('/api/save');
  if(!data.save) throw new Error('Für dieses Profil liegt noch kein Online-Spielstand vor.');
  confirm('Online-Spielstand übernehmen?','Der Online-Spielstand ersetzt den lokalen Fortschritt.','Spielstand laden',()=>{
    online.rev=data.rev;saveOnline();cloudConflict=false;loadSave(data.save,true);announce('Online-Spielstand geladen.');
  });
}
async function action(name,control) {
  if(name==='move') return move(Number(control.dataset.move));
  if(name==='tutorial-done') return dismissTutorial();
  if(name==='tutorial-show'){
    showTutorial=true;go('arena');
    requestAnimationFrame(()=>$('.tutorial')?.scrollIntoView({block:'nearest'}));
    return;
  }
  if(name==='buy'){
    updateFromStorage();
    advance(s,Date.now(),!document.hidden);
    const paid=buy(s,control.dataset.id);
    if(paid){persist();announce('Upgrade gekauft'+(paid.achievements.length?' · '+paid.achievements.join(' · '):''));}
    else announce('Dieses Upgrade ist derzeit nicht verfügbar.');
    renderView();return;
  }
  if(name==='select-rival'){
    if(locked) return;
    const i=Number(control.dataset.id);
    if(!unlocked(s,i)) return;
    s.rival=i;pending=chooseRival(i,s.history);persist();leaveRank();return;
  }
  if(name==='rank-start') return rankStart();
  if(name==='rank-resume') return enterRank();
  if(name==='rank-leave') return leaveRank();
  if(name==='rank-refresh') return loadRankings();
  if(name==='export') return exportSave();
  if(name==='import') return $('#import-file').click();
  if(name==='reset'){
    return confirm('Lokalen Spielstand zurücksetzen?','Coins, Upgrades und persönliche Rekorde in diesem Browser werden gelöscht. Die automatische Online-Sicherung wird ausgeschaltet.','Spielstand löschen',()=>{
      online.auto=false;saveOnline();loadSave(fresh());leaveRank();go('arena');announce('Neuer Spielstand erstellt.');
    },true);
  }
  if(name==='cloud-enable'){
    control.disabled=true;
    try{await identity();online.auto=true;saveOnline();await cloudPush(true);renderView();}finally{control.disabled=false;}
    return;
  }
  if(name==='cloud-push') return cloudPush(true);
  if(name==='cloud-pull') return pullSave();
  if(name==='cloud-delete'){
    return confirm('Online-Profil löschen?','Online-Sicherung, Wertungsduell und Ranglisteneintrag werden gelöscht.','Online-Profil löschen',async()=>{
      await api('/api/profile','DELETE');online={token:null,rev:0,auto:false};saveOnline();rank=null;ranking=[];ranked=false;cloudConflict=false;renderView();announce('Online-Profil gelöscht.');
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
  s.settings.sound=!s.settings.sound;persist();header();
  if(s.settings.sound) playSound(0);
  if(page==='einstellungen') $('[data-option="sound"]').checked=s.settings.sound;
});
document.addEventListener('change',e=>{
  const option=e.target.dataset.option;
  if(!option) return;
  if(option==='cloud'){online.auto=e.target.checked;saveOnline();if(online.auto) cloudPush(true);return;}
  if(option==='theme'||option==='fx') s.settings[option]=Number(e.target.value);
  else s.settings[option]=e.target.checked;
  persist();header();
  if(option==='sound'&&s.settings.sound) playSound(0);
});
$('#import-file').addEventListener('change',async e=>{
  const file=e.target.files[0];e.target.value='';
  if(!file) return;
  try{
    if(file.size>50000) throw new Error('Die Spielstanddatei ist zu groß.');
    const restored=restore(JSON.parse(await file.text()));
    confirm('Spielstand importieren?','Der importierte Spielstand ersetzt deinen aktuellen lokalen Fortschritt.','Importieren',()=>{loadSave(restored);announce('Spielstand importiert.');});
  }catch(err){announce(err instanceof SyntaxError?'Die Datei enthält kein gültiges JSON.':err.message);}
});
window.addEventListener('hashchange',route);
window.addEventListener('storage',e=>{
  if(e.key===KEY && !locked){updateFromStorage();renderView();}
  if(e.key===ONLINE && !syncing) online={token:null,rev:0,auto:false,...storedObject(ONLINE)};
});
motionPreference.addEventListener('change',header);
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){advance(s,Date.now(),true);persist();}
  else{
    updateFromStorage();
    const result=advance(s,Date.now());
    if(result.passive) announce('Reaktor-Guthaben · +'+num(result.passive)+' Coins');
    persist();renderView();
  }
});
setInterval(()=>{
  if(document.hidden) return;
  updateFromStorage();
  const result=advance(s,Date.now(),true);
  header();
  if(page==='arena') updateArenaScore();
  if(page==='statistik') $('#stats-live').innerHTML=statsBody();
  if(page==='upgrades'&&(result.passive||result.trained)) renderView();
  if(result.achievements.length){announce(result.achievements.join(' · ')); if(page==='erfolge') renderView();}
  if(Date.now()-lastPersist>=5000) persist();
},1000);
setInterval(()=>{if(!document.hidden&&dirty) cloudPush();},30000);
persist();
route();
if(startBonus) announce('Offline-Guthaben · +'+num(startBonus)+' Coins');
if(online.token && online.auto) cloudPush();
