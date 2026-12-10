import {FIGURES,RIVALS,UPGRADES,ACHIEVEMENTS,THEMES,EFFECTS,OFFLINE_LIMIT,fresh,restore,rounds,rate,unlocked,levelInfo,production,cost,trainingSeconds,chooseRival,reason,play,buy,advance,startMatch,matchFinished} from './engine.js';

const $=(selector,root=document)=>root.querySelector(selector);
const fmt=new Intl.NumberFormat('de-DE',{maximumFractionDigits:1});
const num=n=>fmt.format(n);
const escapeHTML=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const icon=name=>'<span class="icon" aria-hidden="true" style="--symbol:url(./art/i-'+name+'.png)"></span>';
const art=(id,cls='')=>'<img class="'+cls+'" src="./art/'+id+'.png" alt="" width="112" height="112" draggable="false">';
const smallArt=i=>art(FIGURES[i].id,'mini-art');
const attr=(key,value)=>key+'="'+escapeHTML(value)+'"';
const progress=(value,max,label,extra='')=>'<progress '+attr('aria-label',label)+' value="'+Math.min(max,value)+'" max="'+max+'" class="'+extra+'"></progress>';
const button=(label,action,options={})=>'<button type="button" class="button '+(options.class??'')+'" data-action="'+action+'" '+(options.data??'')+(options.disabled?' disabled':'')+'>'+label+'</button>';
const resultName={1:'Sieg',0:'Unentschieden','-1':'Niederlage'};
const resultClass={1:'win',0:'draw','-1':'loss'};
const KEY='rpsls-arena-v1';
const pages={
  arena:['Arena','arena'],upgrades:['Upgrades','bolt'],gegner:['Gegner','shield'],statistik:['Statistiken','chart'],
  bestenliste:['Bestenliste','trophy'],erfolge:['Erfolge','medal'],regeln:['Spielregeln','book'],einstellungen:['Einstellungen','settings'],mehr:['Mehr','stack']
};
let storageOK=true, stored='';
let s=fresh();
try {
  stored=localStorage.getItem(KEY)??'';
  if(stored) s=restore(JSON.parse(stored));
}catch{}
let page='', locked=false;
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
function persist() {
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
      if(newHistory){pending=chooseRival(s.rival,s.history);last=null;stage='ready';}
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
function sideRival() {
  const i=s.rival, r=RIVALS[i], wins=s.rivalWins[i];
  return '<aside class="glass rival-side" id="rival-side"><h2><i class="live-dot"></i> Aktiver Gegner</h2>'
    +'<div class="rival-profile" style="--rival:'+r.color+'">'+art('rival-'+i)+'<div><strong>'+r.name+'</strong><small>'+r.tier+'</small></div></div>'
    +'<p class="quote">„'+r.line+'“</p><div class="side-divider"></div>'
    +'<div class="progress-label"><span>Gegnerfortschritt</span><strong data-rival-counter>'+Math.min(wins,r.goal)+' / '+r.goal+'</strong></div>'+progress(wins,r.goal,'Siege gegen '+r.name)+'<small data-rival-completion>'+(wins>=r.goal?'Gegner bezwungen':'Siege bis zum Bezwingen')+'</small>'
    +'<a class="button subtle full" href="#gegner">Gegner wechseln</a></aside>';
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
  const i=s.rival, r=RIVALS[i];
  const visible=last && stage==='revealed';
  const player=visible?FIGURES[last.player]:null, bot=visible?FIGURES[last.bot]:null;
  const effect=visible?resultClass[last.result]:'';
  const stateLabel=stage==='rolling'?'Gegnerzug wird aufgedeckt':visible?resultName[last.result]:'Bereit zum Duell';
  const commentary=visible?reason(last.player,last.bot):stage==='rolling'?'Die Züge stehen fest.':'Wähle unten eine der fünf Figuren.';
  const rewards=last?.rewards;
  const parts=visible?[['Runde',rewards.round],['Gegnerbonus',rewards.rival],['Levelbonus',rewards.level],['Erfolge',rewards.achievements]].filter(([,n],i)=>i===0||n>0):[];
  const payout=visible?'<div class="payout">'+icon('coin')+' +'+num(rewards.total)+' Coins &nbsp; '+icon('bolt')+' +'+num(last.xpTotal)+' XP<div class="reward-details">'+parts.map(([label,n])=>'<span>'+label+' +'+num(n)+'</span>').join(' · ')+'</div></div>':'';
  const match=s.match;
  const matchScore=match?'<div class="match-score"><span>Du '+match.player+' : '+match.bot+' VEX</span><span>'+(matchFinished(match)?(match.player===3?'Match gewonnen!':'Match verloren'):'Zuerst 3 Siege · Remis: '+num(match.draws))+'</span></div>':'';
  return '<div class="duel '+stage+' '+effect+'" data-fx="'+s.settings.fx+'" data-theme="'+s.settings.theme+'" style="--op:'+r.color+'">'
    +'<div class="duel-top"><span><i class="live-dot"></i> '+(match?'BEST-OF-5':'FREIES SPIEL')+'</span><span>'+(match?'VEX':'RUNDE '+num(rounds(s)+(last&&stage!=='ready'?0:1)))+'</span></div>'+matchScore
    +'<div class="fighters"><div class="fighter player"><div class="fighter-label">DU</div><div class="plinth" style="--fighter:'+(player?.color??'#79f0c6')+'">'+art(player?.id??'crest')+'</div><strong>'+(player?.name??'Herausforderer')+'</strong></div>'
    +'<div class="versus" aria-hidden="true"><span>VS</span></div><div class="fighter enemy"><div class="fighter-label">'+r.name+'</div><div class="plinth" style="--fighter:'+(bot?.color??r.color)+'">'+art(bot?.id??('rival-'+i))+'</div><strong>'+(bot?.name??r.tier)+'</strong></div></div>'
    +'<div class="battle-message" role="status" aria-live="polite"><strong>'+stateLabel+'</strong><p>'+commentary+'</p>'+payout+'</div></div>';
}
function choiceGrid(){
  return '<div class="choice-title"><h2>Wähle deine Figur</h2><span class="keyboard-hint">Tasten <kbd>1</kbd>–<kbd>5</kbd></span></div>'
    +'<div class="choices" data-theme="'+s.settings.theme+'">'+FIGURES.map((f,i)=>'<button type="button" class="choice" data-action="move" data-move="'+i+'" style="--fig:'+f.color+'" aria-keyshortcuts="'+(i+1)+'" aria-disabled="'+String(locked||matchFinished(s.match))+'"><kbd>'+(i+1)+'</kbd>'+art(f.id)+'<strong>'+f.name+'</strong><small class="choice-rule">Schlägt '+Object.keys(f.beats).map(j=>FIGURES[j].name).join(' &amp; ')+'</small></button>').join('')+'</div>';
}
function matchControls(){
  const m=s.match, available=unlocked(s,1);
  return '<div class="match-controls"><div><strong>Best-of-5 gegen VEX</strong><small>'+(available?'Drei Siege entscheiden. Unentschieden zählen nicht.':'Freischaltung: Level 3 und 5 Arena-Siege.')+'</small></div><div class="button-row">'
    +(m?button('Freies Spiel','match-exit',{class:'subtle',disabled:locked})+ (matchFinished(m)?button('Revanche','match-start',{class:'accent',disabled:locked}):''):button('Match starten','match-start',{class:'accent',disabled:locked||!available}))+'</div></div>';
}
function tutorial(){
  if(!showTutorial) return '';
  return '<section class="tutorial glass"><div class="tutorial-icon">'+icon('help')+'</div><div><h2>Dein erstes Duell</h2><p>Tippe auf eine Figur. Jede schlägt zwei andere und verliert gegen zwei. Gleiche Figuren ergeben ein Unentschieden.</p><div class="button-row"><a class="button subtle" href="#regeln">Regeln ansehen</a>'+button('Überspringen','tutorial-done',{class:'text'})+'</div></div></section>';
}
function arena(){
  return heading('Battle Arena','Schere, Stein, Papier, Echse, Spock.', '<button type="button" class="button subtle how" data-action="tutorial-show">'+icon('help')+' Kurzanleitung</button>')
    +'<div class="arena-layout"><div class="arena-main"><section class="arena-board glass" aria-label="Duell"><div id="duel">'+duel()+'</div><div id="choices">'+choiceGrid()+'</div><div id="match-controls">'+matchControls()+'</div>'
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
  return heading('Statistiken','Deine Runden, Serien und dein Fortschritt in der Arena.')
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
  return heading('Bestenliste','Deine persönlichen Arena-Rekorde.')
    +'<section class="glass item"><h2>'+icon('trophy')+' Persönliche Rekorde</h2>'+table(['Rekord','Wert'],personalRows())+'</section>';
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

    +'<section class="glass item"><h2>Spielstand</h2><p>'+(storageOK?'Dein Spielstand wird automatisch in diesem Browser gespeichert.':'Der Browser erlaubt momentan keine lokale Speicherung.')+'</p><p>Lade eine JSON-Datei als Sicherung herunter. Du kannst sie auf einem anderen Gerät oder unter einer anderen Adresse wieder importieren.</p><div class="button-row">'
    +button('Spielstand herunterladen','export',{class:'accent'})+button('Spielstand importieren','import',{class:'subtle'})+'</div>'+button('Lokalen Spielstand zurücksetzen','reset',{class:'danger'})+'</section></div>';
}
const primaryPages=['arena','upgrades','gegner'];
const morePages=['statistik','bestenliste','erfolge','regeln','einstellungen'];
function renderMore(){
  return heading('Mehr','Alle weiteren Spielbereiche.')+'<div class="grid two">'+morePages.map(id=>'<a class="glass item more-link" href="#'+id+'">'+icon(pages[id][1])+' '+pages[id][0]+'</a>').join('')+'</div>';
}
const views={arena,upgrades:renderShop,gegner:renderRivals,statistik:renderStats,bestenliste:renderRanks,erfolge:renderAchievements,regeln:renderRules,einstellungen:renderSettings,mehr:renderMore};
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
  $('#nav').innerHTML=Object.entries(pages).map(([id,[label,glyph]])=>'<a class="'+(primaryPages.includes(id)?'nav-primary':id==='mehr'?'nav-more':'nav-secondary')+'" href="#'+id+'" '+(id===page?'aria-current="page"':id==='mehr'&&morePages.includes(page)?'aria-current="true"':'')+'>'+icon(glyph)+' '+label+'</a>').join('');
  renderView(false);
  if(focusOnRoute){window.scrollTo(0,0);$('#content').focus({preventScroll:true});}
  focusOnRoute=true;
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
  for(const control of $('#choices').querySelectorAll('button')) control.setAttribute('aria-disabled',String(locked||matchFinished(s.match)));
  const controls=$('#match-controls');
  const next=matchControls();
  if(controls.innerHTML!==next) controls.innerHTML=next;
  updateArenaScore();
  const active=$('#rival-side');
  const current=s.rivalWins[s.rival];
  const goal=RIVALS[s.rival].goal;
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
  if(locked||page!=='arena') return;
  updateFromStorage();
  if(matchFinished(s.match)){refreshArena();return;}
  const bot=pending;
  advance(s,Date.now(),!document.hidden);
  locked=true;stage='rolling';refreshArena();
  if(s.settings.sound) try{audio??=new AudioContext();audio.resume().catch(()=>{});}catch{}
  const pause=delay(motion()?480:45);
  const banner=[];
  try {
    const data=play(s,i,bot);
    last={player:i,bot,...data};
    pending=chooseRival(s.rival,s.history);
    if(data.levels) banner.push('Level '+levelInfo(s.xp).level+' erreicht');
    if(data.defeated) banner.push(RIVALS[s.rival].name+' bezwungen');
    if(matchFinished(s.match)) banner.push(s.match.player===3?'Match gewonnen!':'VEX gewinnt das Match');
    banner.push(...data.newRivals.map(r=>r.name+' freigeschaltet'),...data.achievements);
    if(showTutorial){showTutorial=false;s.settings.tutorial=true;$('.tutorial')?.remove();}
    persist();
    await pause;
    stage='revealed';
    playSound(last.result);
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
function loadSave(next) {
  next.lastAt=Date.now();
  s=next;last=null;stage='ready';pending=chooseRival(s.rival,s.history);showTutorial=!s.settings.tutorial;persist();renderView();
}
function exportSave(){
  updateFromStorage();
  advance(s,Date.now(),!document.hidden);persist();
  const url=URL.createObjectURL(new Blob([JSON.stringify(s,null,2)],{type:'application/json'}));
  const link=document.createElement('a');
  link.href=url;
  link.download='rpsls-spielstand-'+new Date().toISOString().slice(0,10)+'.json';
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
}
async function action(name,control) {
  if(name==='move') return move(Number(control.dataset.move));
  if(locked) return;
  if(name==='match-start'||name==='match-exit'){
    updateFromStorage();
    if(name==='match-start' && !startMatch(s)) return announce('VEX ist noch nicht freigeschaltet.');
    if(name==='match-exit') s.match=null;
    last=null;stage='ready';pending=chooseRival(s.rival,s.history);persist();renderView();return;
  }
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
    s.rival=i;s.match=null;pending=chooseRival(i,s.history);last=null;stage='ready';persist();go('arena');return;
  }
  if(name==='export') return exportSave();
  if(name==='import') return $('#import-file').click();
  if(name==='reset'){
    return confirm('Lokalen Spielstand zurücksetzen?','Coins, Upgrades und persönliche Rekorde in diesem Browser werden gelöscht.','Spielstand löschen',()=>{
      loadSave(fresh());go('arena');announce('Neuer Spielstand erstellt.');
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
  if(page==='arena'){
    updateArenaScore();
    const controls=$('#match-controls');
    const next=matchControls();
    // Only update when availability changes; retain keyboard focus on stable controls.
    const start=controls.querySelector('[data-action="match-start"]');
    if(start && start.disabled!==(locked||!unlocked(s,1))) controls.innerHTML=next;
  }
  if(page==='statistik') $('#stats-live').innerHTML=statsBody();
  if(page==='upgrades'&&(result.passive||result.trained)) renderView();
  if(result.achievements.length){announce(result.achievements.join(' · ')); if(page==='erfolge') renderView();}
  if(Date.now()-lastPersist>=5000) persist();
},1000);
persist();
route();
if(startBonus) announce('Offline-Guthaben · +'+num(startBonus)+' Coins');
