import {dailyTasks,rankInfo,RANKS,COSMETICS,setProfile,STAGE_RP,CUP_RP,CUP_BONUS_RP,CUP_LOSS_RP} from './progression.js';
import {FIGURES,RIVALS,UPGRADES,ACHIEVEMENTS,THEMES,EFFECTS,OFFLINE_LIMIT,fresh,restore,rounds,rate,unlocked,levelInfo,production,cost,purchasePlan,trainingSeconds,chooseRival,reason,play,buy,advance,startMatch,matchFinished,exitMatch,nextTournament,tournamentActive} from './engine.js';

import {$,num,escapeHTML,icon,art,smallArt,attr,progress,button,resultName,resultClass} from './game/ui.js';
import {playSound,unlockSound} from './game/sound.js';
import {KEY,readSave,writeSave,readBackup} from './game/storage.js';
const pages={
  arena:['Arena','arena'],upgrades:['Upgrades','bolt'],gegner:['Gegner','shield'],statistik:['Statistiken','chart'],
  bestenliste:['Rekorde','trophy'],erfolge:['Erfolge','medal'],regeln:['Spielregeln','book'],einstellungen:['Einstellungen','settings'],challenges:['Missionen','target'],profil:['Profil','target'],mehr:['Mehr','stack']
};
let initial;
try{initial=readSave(localStorage);}catch{initial={state:fresh(),raw:'',blocked:true,warning:'Lokaler Speicher ist nicht verfügbar.'};}
let s=initial.state, stored=initial.raw, storageBlocked=initial.blocked, storageWarning=initial.warning, storageOK=!initial.blocked;
let page='', locked=false, buyQuantity=1;
let last=null, stage='ready', pending=chooseRival(s.rival,s.history), showTutorial=!s.settings.tutorial;
let toastTimer, lastPersist=0, focusOnRoute=false;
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
function saveWarning(message,block=false){
  storageOK=false;storageWarning=message;
  if(block)storageBlocked=true;
  const warning=$('#save-warning');
  if(warning){warning.textContent=message;warning.hidden=false;}
}
function persist(replace=false) {
  lastPersist=Date.now();
  if(storageBlocked&&!replace)return false;
  try{
    const result=writeSave(localStorage,s,stored,{replace});
    if(!result.ok){
      saveWarning(result.conflict?'Ein anderer Tab hat den Spielstand geändert. Speichern pausiert. Exportiere deinen Fortschritt vor einem Neuladen.':'Spielstand beschädigt. Bitte Sicherung wiederherstellen oder importieren.',true);
      return false;
    }
    stored=result.raw;storageOK=true;storageBlocked=false;storageWarning='';
    const warning=$('#save-warning');if(warning)warning.hidden=true;
    return true;
  }catch{saveWarning('Lokales Speichern fehlgeschlagen. Bitte exportiere deinen Spielstand.');return false;}
}
function updateFromStorage(){
  if(storageBlocked||locked)return;
  try{
    const raw=localStorage.getItem(KEY)??'';
    if(stored!==raw){
      if(!raw){saveWarning('Spielstand wurde in einem anderen Tab entfernt. Speichern pausiert.',true);return;}
      const imported=restore(JSON.parse(raw));
      const newHistory=imported.history.join()!==s.history.join()||imported.rival!==s.rival||JSON.stringify(imported.match)!==JSON.stringify(s.match);
      s=imported;stored=raw;
      if(newHistory){pending=chooseRival(s.rival,s.history);last=null;stage='ready';}
      showTutorial=!s.settings.tutorial;
    }
  }catch{saveWarning('Spielstand konnte nicht synchronisiert werden. Speichern pausiert.',true);}
}
function timeLabel(seconds) {
  const h=Math.floor(seconds/3600), m=Math.floor(seconds/60)%60;
  return h ? h+' Std. '+m+' Min.' : m ? m+' Min. '+Math.floor(seconds%60)+' Sek.' : Math.floor(seconds)+' Sek.';
}
function header() {
  const lv=levelInfo(s.xp);
  if(!$('#hud').children.length) $('#hud').innerHTML='<div class="hud-coins">'+icon('coin')+'<span><strong></strong><small>Battle Coins</small></span></div><div class="hud-lvl">'+icon('bolt')+'<span><strong></strong>'+progress(0,lv.need,'Level-Fortschritt')+'<small class="xp-copy"></small></span></div><div class="hud-rank">'+icon('medal')+'<span><strong></strong><small>Rang</small></span></div>';
  for(const [selector,value] of [['.hud-coins strong',num(s.coins)],['.hud-lvl strong','Level '+lv.level],['.hud-rank strong',rankInfo(s.progress.points)[0]]]){
    const node=$(selector);if(node.textContent!==value) node.textContent=value;node.title=value;
  }
  const bar=$('.hud-lvl progress');
  bar.max=lv.need;bar.value=lv.current;$('.xp-copy').textContent=num(lv.current)+' / '+num(lv.need)+' XP';$('.hud-rank strong').style.color=rankInfo(s.progress.points)[2];bar.setAttribute('aria-label','Fortschritt zu Level '+(lv.level+1));
  const sound=$('#sound');
  if(sound.dataset.enabled!==String(s.settings.sound)){sound.innerHTML=icon(s.settings.sound?'sound':'mute');sound.dataset.enabled=String(s.settings.sound);}
  sound.setAttribute('aria-pressed',String(s.settings.sound));
  sound.setAttribute('aria-label',s.settings.sound?'Sound stummschalten':'Sound einschalten');
  sound.title=s.settings.sound?'Sound stummschalten':'Sound einschalten';
  document.body.dataset.motion=motion()?'on':'off';
}
const heading=(title,desc,actions='')=>'<div class="heading"><div><h1>'+title+'</h1><p>'+desc+'</p></div>'+actions+'</div>';
function sideRival() {
  const i=s.rival, r=RIVALS[i], wins=s.rivalWins[i];
  return '<details class="glass rival-side arena-detail" id="rival-side"'+(matchMedia('(min-width: 901px)').matches?' open':'')+'><summary><i class="live-dot"></i> Aktiver Gegner · '+r.name+'</summary>'
    +'<div class="rival-profile" style="--rival:'+r.color+'">'+art('rival-'+i)+'<div><strong>'+r.name+'</strong><small>'+r.tier+'</small></div></div>'
    +'<p class="quote">„'+r.line+'“</p><div class="side-divider"></div>'
    +'<div class="progress-label"><span>Gegnerfortschritt</span><strong data-rival-counter>'+Math.min(wins,r.goal)+' / '+r.goal+'</strong></div>'+progress(wins,r.goal,'Siege gegen '+r.name)+'<small data-rival-completion>'+(wins>=r.goal?'Gegner bezwungen':'Siege bis zum Bezwingen')+'</small>'
    +'<a class="button subtle full" href="#gegner">Gegner wechseln</a></details>';
}
const metrics=()=>[
  ['Runden',rounds(s),'arena'],['Siege',s.wins,'trophy'],['Niederlagen',s.losses,'shield'],['Unentschieden',s.draws,'stack'],['Winrate',num(rate(s))+' %','target'],
  ['Serie',s.streak,'flame'],['Längste Serie',s.bestStreak,'flame'],['Level',levelInfo(s.xp).level,'bolt'],
  ['Verdiente Battle Coins',s.earned,'coin'],['Gesamtspielzeit',timeLabel(s.playtime),'clock']
];
const metricValue=value=>typeof value==='number'?num(value):value;
function smallScore() {
  return '<dl class="small-score">'+metrics().map(([label,value])=>'<div><dt>'+label+'</dt><dd>'+metricValue(value)+'</dd></div>').join('')+'</dl><a class="side-link" href="#statistik">Alle Statistiken</a>';
}
function duel() {
  const i=s.rival, r=RIVALS[i];
  const visible=last && stage==='revealed';
  const player=visible?FIGURES[last.player]:null, bot=visible?FIGURES[last.bot]:null;
  const effect=visible?resultClass[last.result]:'';
  const stateLabel=stage==='rolling'?'Gegnerzug wird aufgedeckt':visible?resultName[last.result]:'Bereit zum Duell';
  const commentary=visible?reason(last.player,last.bot):stage==='rolling'?'Die Züge stehen fest.':'Wähle unten eine der fünf Figuren.';
  const rewards=last?.rewards;
  const parts=visible?[['Runde',rewards.round],['Gegnerbonus',rewards.rival],['Missionen',rewards.missions],['Turnierbonus',rewards.tournament],['Levelbonus',rewards.level],['Erfolge',rewards.achievements]].filter(([,n],i)=>i===0||n>0):[];
  const payout=visible?'<div class="payout">'+icon('coin')+' +'+num(rewards.total)+' Coins &nbsp; '+icon('bolt')+' +'+num(last.xpTotal)+' XP'+(parts.length>1?'<div class="reward-details">'+parts.map(([label,n])=>'<span>'+label+' +'+num(n)+'</span>').join(' · ')+'</div>':'')+'</div>':'';
  const match=s.match;
  const matchScore=match?'<div class="match-score"><span>Du '+match.player+' : '+match.bot+' '+r.name+'</span><span>'+(matchFinished(match)?(match.player===3?'Match gewonnen!':'Match verloren'):'Zuerst 3 Siege · Remis: '+num(match.draws))+'</span></div>':'';
  return '<div class="duel '+stage+' '+effect+'" data-fx="'+s.settings.fx+'" data-theme="'+s.settings.theme+'" style="--op:'+r.color+'">'
    +'<div class="duel-top"><span><i class="live-dot"></i> '+(match?match.mode==='tournament'?'TURNIER · '+(i+1)+'/4':'BEST-OF-5':'FREIES SPIEL')+'</span><span>'+(match?r.name:'RUNDE '+num(rounds(s)+(last&&stage!=='ready'?0:1)))+'</span></div>'+matchScore
    +'<div class="fighters"><div class="fighter player"><div class="fighter-label">DU</div><div class="plinth" style="--fighter:'+(player?.color??'#79f0c6')+'">'+art(player?.id??s.progress.profile.avatar)+'</div><strong>'+(player?.name??escapeHTML(s.progress.profile.name))+'</strong></div>'
    +'<div class="versus" aria-hidden="true"><span>VS</span></div><div class="fighter enemy"><div class="fighter-label">'+r.name+'</div><div class="plinth" style="--fighter:'+(bot?.color??r.color)+'">'+art(bot?.id??('rival-'+i))+'</div><strong>'+(bot?.name??r.tier)+'</strong></div></div>'
    +'<div class="battle-message" role="status" aria-live="polite"><strong>'+stateLabel+'</strong><p>'+commentary+'</p>'+payout+'</div><div class="duel-progress"><div class="progress-label"><span>'+r.name+' · '+Math.min(s.rivalWins[i],r.goal)+' / '+r.goal+' Siege</span><strong>Serie: '+num(s.streak)+'</strong></div>'+progress(s.rivalWins[i],r.goal,'Gegnerfortschritt')+'</div></div>';
}
function choiceGrid(){
  return '<div class="choice-title"><h2>Wähle deine Figur</h2><span class="keyboard-hint">Tasten <kbd>1</kbd>–<kbd>5</kbd></span></div>'
    +'<div class="choices" data-theme="'+s.settings.theme+'">'+FIGURES.map((f,i)=>'<button type="button" class="choice" data-action="move" data-move="'+i+'" style="--fig:'+f.color+'" aria-keyshortcuts="'+(i+1)+'" aria-disabled="'+String(locked||matchFinished(s.match))+'"><kbd>'+(i+1)+'</kbd>'+art(f.id)+'<strong>'+f.name+'</strong><small class="choice-rule"><span>Schlägt</span>'+Object.keys(f.beats).map(j=>FIGURES[j].name).join(' · ')+'</small></button>').join('')+'</div>';
}
function matchControls(){
  const m=s.match, mode=m?(m.mode||'casual'):'free', available=unlocked(s,1), cupAvailable=unlocked(s,3);
  const modes=[['free','Freies Spiel','match-exit',true],['casual','Best-of-5','match-start',available],['tournament','Championship','cup-start',cupAvailable]];
  const selector='<div class="mode-switch" role="group" aria-label="Spielmodus">'+modes.map(([id,label,action,open])=>button(label,action,{class:'mode-option'+(mode===id?' selected':''),data:attr('aria-pressed',String(mode===id)),disabled:locked||!open||mode===id})).join('')+'</div>';
  const locks=[!available?'Best-of-5: Level 3 · 5 Siege':'',!cupAvailable?'Championship: Level 10 · 25 Siege':''].filter(Boolean);
  let status=mode==='free'?'Wähle einen Gegner und spiele einzelne Runden.':mode==='casual'?RIVALS[s.rival].name+' · Drei Siege entscheiden. Remis zählen nicht.':m.bot===3?'Turnier verloren · vorgemerkte RP verfallen':m.player===3&&s.rival===3?'Championship gewonnen! · +'+CUP_RP+' RP':STAGE_RP.slice(0,s.rival+(m.player===3?1:0)).reduce((sum,n)=>sum+n,0)+' RP vorgemerkt · Auszahlung erst nach Gesamtsieg';
  let actions='';
  if(m&&matchFinished(m)){
    if(mode==='tournament'&&m.player===3&&s.rival<3)actions=button('Nächster Gegner','tournament-next',{class:'accent',disabled:locked});
    else actions=button('Neues Match','match-replay',{class:'accent',disabled:locked});
  }
  return '<section class="match-controls" aria-label="Spielmodus und Matchfortschritt">'+selector+'<div class="mode-status"><small>'+status+'</small>'+(actions?'<div class="button-row">'+actions+'</div>':'')+'</div>'+(locks.length?'<small class="mode-locks">'+icon('lock')+' '+locks.join(' | ')+'</small>':'')+'</section>';
}
function tutorial(){
  if(!showTutorial) return '';
  return '<section class="tutorial glass"><div class="tutorial-icon">'+icon('help')+'</div><div><h2>Dein erstes Duell</h2><p>Tippe auf eine Figur. Jede schlägt zwei andere und verliert gegen zwei. Gleiche Figuren ergeben ein Unentschieden.</p><div class="button-row"><a class="button subtle" href="#regeln">Regeln ansehen</a>'+button('Überspringen','tutorial-done',{class:'text'})+'</div></div></section>';
}
function arena(){
  return heading('Battle Arena','Schere, Stein, Papier, Echse, Spock.', '<button type="button" class="button subtle how" data-action="tutorial-show" aria-label="Kurzanleitung">'+icon('help')+' Kurzanleitung</button>')
    +'<div class="arena-layout"><div class="arena-main"><section class="arena-board glass" aria-label="Duell"><div id="match-controls">'+matchControls()+'</div><div id="duel">'+duel()+'</div><div id="choices">'+choiceGrid()+'</div>'
    +'</section><section class="quick-progression" aria-label="Schnellzugriff"><a href="#challenges">'+icon('target')+ ' Tagesmissionen · '+dailyTasks(s.progress.daily.day).filter((t,i)=>s.progress.daily.counts[i]>=t.goal).length+'/3</a><a href="#profil">'+icon('medal')+' Mein Profil</a></section>'+tutorial()+'</div>'+sideRival()+'<details class="glass score-side arena-detail" id="small-score"'+(matchMedia('(min-width: 901px)').matches?' open':'')+'><summary>'+icon('chart')+' Live-Scoreboard</summary>'+smallScore()+'</details></div>';
}
function renderShop(){
  const groups=[['Arena',['coin','xp','streak']],['Reaktor',['idle','boost']],['Training',['training']],['Kosmetik',['cards','fx']]];
  const card=u=>{
    const level=s.up[u.id], complete=level===u.max, blocked=u.requires&&!s.up[u.requires], price=cost(u,level);
    const cosmetic=['cards','fx'].includes(u.id), plan=purchasePlan(s,u.id,cosmetic?1:buyQuantity);
    const note=u.id==='training'?'Training zählt separat und läuft bei sichtbarem Spiel.':u.id==='streak'?'Wirkung bis zur achten Runde einer Serie.':cosmetic?'Kauf rüstet die Variante direkt aus.':'';
    return '<article class="glass item" data-upgrade="'+u.id+'"><div class="item-top"><span class="badge-glyph hue-'+u.icon+'">'+icon(u.icon)+'</span><span class="tag">Stufe '+level+' / '+u.max+'</span></div><h3>'+u.name+'</h3>'+progress(level,u.max,u.name+' Stufe')+'<p>Aktuell <strong>'+u.effect(level)+'</strong></p><p>'+(complete?'Maximalstufe erreicht':'Nächste Stufe <strong>'+u.effect(level+1)+'</strong>')+'</p>'+(note?'<p class="support">'+note+'</p>':'')
      +button(complete?'Ausgebaut':blocked?icon('lock')+' Reaktor benötigt':icon('coin')+' '+num(plan.total||price)+(cosmetic?' · Kaufen':' · +'+(plan.count||1)+' Stufe(n)'),'buy',{class:'accent full',data:attr('data-id',u.id),disabled:complete||Boolean(blocked)||!plan.count})
      +'<small data-shortfall>'+(!complete&&!blocked&&price>s.coins?'Es fehlen '+num(price-s.coins)+' Coins.':'')+'</small></article>';
  };
  return heading('Upgrades','Setze deine Battle Coins für dauerhaften Fortschritt ein.')
    +'<section class="glass economy"><div><span>'+icon('coin')+' Reaktorleistung</span><strong>'+num(production(s))+' <small>Coins / Min.</small></strong></div><div><span>'+icon('target')+' Auto-Training</span><strong>'+(s.up.training?trainingSeconds(s)+' Sek.':'Inaktiv')+'</strong></div><div><span>'+icon('clock')+' Offline-Guthaben</span><strong>Bis zu '+OFFLINE_LIMIT/3600+' Std.</strong></div></section>'
    +'<div class="buy-quantity" role="group" aria-label="Kaufmenge">'+[1,5,100].map(n=>button(n===100?'Maximum':'×'+n,'buy-quantity',{class:buyQuantity===n?'accent':'subtle',data:attr('data-id',n)+' '+attr('aria-pressed',String(buyQuantity===n))})).join('')+'</div>'
    +groups.map(([name,ids])=>'<section class="shop-group"><h2>'+name+'</h2><div class="grid cards shop-grid">'+ids.map(id=>card(UPGRADES.find(u=>u.id===id))).join('')+'</div></section>').join('');
}
function updateShopAffordability(){
  for(const u of UPGRADES){
    const card=$('[data-upgrade="'+u.id+'"]');if(!card)continue;
    const level=s.up[u.id], price=cost(u,level), complete=level===u.max, blocked=u.requires&&!s.up[u.requires];
    const control=$('[data-action="buy"]',card), shortfall=$('[data-shortfall]',card);
    const cosmetic=['cards','fx'].includes(u.id),plan=purchasePlan(s,u.id,cosmetic?1:buyQuantity);
    control.disabled=complete||Boolean(blocked)||!plan.count;
    const label=complete?'Ausgebaut':blocked?icon('lock')+' Reaktor benötigt':icon('coin')+' '+num(plan.total||price)+(cosmetic?' · Kaufen':' · +'+(plan.count||1)+' Stufe(n)');
    if(control.innerHTML!==label)control.innerHTML=label;
    const value=!complete&&!blocked&&price>s.coins?'Es fehlen '+num(price-s.coins)+' Coins.':'';
    if(shortfall.textContent!==value)shortfall.textContent=value;
  }
}
function renderRivals(){
  return heading('Gegner','Vier Gegner, vier unterschiedliche Strategien.')
  +'<div class="grid opponents">'+RIVALS.map((r,i)=>{
    const open=unlocked(s,i), selected=s.rival===i,wins=s.rivalWins[i];
    return '<article class="glass opponent" data-active="'+selected+'" style="--rival:'+r.color+'"><div class="opponent-show">'+art('rival-'+i)+'<span class="tag">'+r.tier+'</span></div><div class="item"><h2>'+r.name+'</h2><p class="quote">„'+r.line+'“</p><p>'+r.style+'</p><div class="progress-label"><span>'+ (wins>=r.goal?'Bezwungen':'Siege')+'</span><strong data-rival-counter>'+Math.min(wins,r.goal)+' / '+r.goal+'</strong></div>'+progress(wins,r.goal,'Siege gegen '+r.name)
    +(open?button(selected?'Aktiv · Zur Arena':'Herausfordern','select-rival',{class:'accent full',data:attr('data-id',i)}):'<div class="lock-copy">'+icon('lock')+' Level '+r.level+' und '+r.wins+' Arena-Siege</div>')+'</div></article>';
  }).join('')+'</div>';
}
function renderStats(){
  return heading('Statistiken','Deine Runden, Serien und dein Fortschritt in der Arena.')
    +'<div id="stats-live">'+statsBody()+'</div>'+extendedStats();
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
  return heading('Rekorde','Deine persönlichen Arena-Rekorde.')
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

    +'<section class="glass item"><h2>Spielstand</h2><p>'+(storageOK?'Dein Spielstand wird automatisch in diesem Browser gespeichert.':escapeHTML(storageWarning||'Lokales Speichern ist nicht verfügbar.'))+'</p><p>Lade eine JSON-Datei als Sicherung herunter. Du kannst sie auf einem anderen Gerät oder unter einer anderen Adresse wieder importieren.</p><div class="button-row">'
    +button('Spielstand herunterladen','export',{class:'accent'})+button('Spielstand importieren','import',{class:'subtle'})+button('Lokale Sicherung wiederherstellen','restore-backup',{class:'subtle'})+'</div>'+button('Lokalen Spielstand zurücksetzen','reset',{class:'danger'})+'</section></div>';
}
const primaryPages=['arena','upgrades','gegner'];
const desktopPages=['challenges','profil'];
const morePages=['challenges','profil','statistik','bestenliste','erfolge','regeln','einstellungen'];
const matchLabel={casual:'Best-of-5',tournament:'Turnier'};
const percent=row=>row.rounds?num(row.wins/row.rounds*100)+' %':'–';
function rankCard(){
  const p=s.progress,r=rankInfo(p.points),next=RANKS.find(x=>x[1]>p.points);
  return '<section class="glass item rank-card" style="--rank:'+r[2]+'"><div class="rank-emblem">'+icon('medal')+'</div><div><h2>'+r[0]+'</h2><p>'+num(p.points)+' RP · ' +p.rankWins+' Turniersiege / '+p.rankLosses+' gescheiterte Läufe</p>'+ (next?progress(p.points-r[1],next[1]-r[1],'Fortschritt zu '+next[0])+'<small>'+num(next[1]-p.points)+' RP bis '+next[0]+'</small>':'<small>Höchster Rang erreicht</small>')+'</div></section>';
}
function renderChallenges(){
  const p=s.progress, tasks=dailyTasks(p.daily.day), m=s.match;
  const missionName=t=>t.kind==='round'?'Spiele '+t.goal+' Runden':t.kind==='win'?'Gewinne '+t.goal+' Runden':'Gewinne '+t.goal+'-mal mit '+FIGURES[t.figure].name;
  return heading('Missionen','Tagesmissionen und Arena Championship · Rangpunkte nur im Turnier.')
    +'<section class="glass item"><h2>'+icon('target')+' Tagesmissionen</h2><p>Wechsel um Mitternacht (Gerätezeit) · Belohnungen automatisch · '+p.daily.day+'</p><div class="mission-grid">'+tasks.map((t,i)=>'<div class="mission"><div class="progress-label"><strong>'+missionName(t)+'</strong><span>'+p.daily.counts[i]+' / '+t.goal+'</span></div>'+progress(p.daily.counts[i],t.goal,missionName(t))+'<small>'+(p.daily.counts[i]===t.goal?'✓ Abgeschlossen · ':'')+'+'+t.coins+' Coins · +'+t.xp+' XP</small></div>').join('')+'</div></section>'
    +rankCard()
    +'<section class="glass item"><h2>'+icon('trophy')+' Arena Championship</h2><p>Vier Best-of-5-Matches ohne Niederlage. Belohnung: 500 Coins, 250 XP und '+CUP_RP+' RP je vollständigem Turniersieg. Etappenpunkte werden nur vorgemerkt; bei Niederlage oder Abbruch verfallen sie und bis zu '+CUP_LOSS_RP+' RP werden abgezogen (Minimum 0). Freischaltung: NOVA (Level 10 und 25 Siege).</p><div class="cup-track">'+RIVALS.map((r,i)=>'<div class="cup-step" style="--rival:'+r.color+'">'+art('rival-'+i)+'<strong>'+r.name+'</strong><small>'+(m?.mode==='tournament'?(i<s.rival||i===s.rival&&m.player===3?'✓ Gewonnen':i===s.rival?m.bot===3?'Verloren':'Aktuell':'Offen'):'Etappe '+(i+1))+' · '+STAGE_RP[i]+' RP</small></div>').join('')+'</div><p>Finalbonus: '+CUP_BONUS_RP+' RP · Turniersiege: '+num(p.cups)+'</p>'
    +(m?.mode==='tournament'&&(!matchFinished(m)||m.player===3&&s.rival<3)?'<a class="button accent full" href="#arena">Turnier fortsetzen</a>':button('Turnier starten','cup-start',{class:'accent full',disabled:!unlocked(s,3)||locked}))+'</section>';
}
function renderProfile(){
  const p=s.progress,profile=p.profile,rank=rankInfo(p.points);
  const title=COSMETICS.title.find(([id])=>id===profile.title)[1];
  const options=(key,label)=>'<section class="glass item"><h2>'+label+'</h2><div class="cosmetic-grid">'+COSMETICS[key].map(([id,name,check,condition])=>'<button type="button" class="cosmetic '+(profile[key]===id?'selected':'')+'" data-action="cosmetic" '+attr('data-id',key+':'+id)+' aria-pressed="'+(profile[key]===id)+'" '+(!check(s)?'disabled':'')+'>'+(key==='avatar'?art(id):key==='frame'?'<span class="avatar-frame frame-'+id+'">'+art('crest')+'</span>':icon('medal'))+'<strong>'+name+'</strong><small>'+(!check(s)?'🔒 '+condition:profile[key]===id?'Ausgewählt':'Freigeschaltet')+'</small></button>').join('')+'</div></section>';
  return heading('Spielerprofil','Dein persönlicher Look. Alle Freischaltungen bleiben lokal.')
    +'<section class="glass item profile-card"><div class="avatar-frame frame-'+profile.frame+'">'+art(profile.avatar)+'</div><div><h2>'+escapeHTML(profile.name)+'</h2><p>'+title+' · <span style="color:'+rank[2]+'">'+rank[0]+'</span> · Level '+levelInfo(s.xp).level+'</p><label for="profile-name">Spielername</label><div class="button-row"><input id="profile-name" type="text" maxlength="24" '+attr('value',profile.name)+'>'+button('Speichern','profile-name',{class:'accent'})+'</div></div></section>'+rankCard()+options('avatar','Avatare')+options('title','Titel')+options('frame','Profilrahmen');
}
function extendedStats(){
  const p=s.progress;
  const stats=(rows,names)=>table(['Name','Runden','Siege','Winrate'],rows.map((row,i)=>[names[i],num(row.rounds),num(row.wins),percent(row)]));
  const ranked=p.matchHistory.filter(m=>m.mode==='tournament'&&(!m.won||m.rival===3)).slice(0,10);
  const trend=ranked.length?'<p>Letzte '+ranked.length+' Turnierläufe: '+num(ranked.filter(m=>m.won).length/ranked.length*100)+' % Siege · '+(ranked.reduce((n,m)=>n+m.delta,0)>0?'+':'')+num(ranked.reduce((n,m)=>n+m.delta,0))+' RP netto · Bestwert '+num(p.peak)+' RP</p>':'<p>Spiele Turniere, um deinen Leistungstrend zu sehen.</p>';
  const history=p.matchHistory.length?table(['Modus / Gegner','Ergebnis','Stand','RP','Datum'],p.matchHistory.map(m=>[matchLabel[m.mode]+' / '+RIVALS[m.rival].name,m.won?'Sieg':m.forfeit?'Abbruch':'Niederlage',m.player+' : '+m.bot,m.delta>0?'+'+m.delta:String(m.delta),new Date(m.at).toLocaleDateString('de-DE')])):'<p>Noch keine Matches seit v1.2.</p>';
  const preferred=p.figureStats.reduce((best,row,i)=>row.rounds>p.figureStats[best].rounds?i:best,0);
  const best=p.figureStats.reduce((best,row,i)=>row.rounds&&(!p.figureStats[best].rounds||row.wins/row.rounds>p.figureStats[best].wins/p.figureStats[best].rounds)?i:best,0);
  return '<section class="glass item"><h2>Gegneranalyse · seit v1.2</h2>'+stats(p.rivalStats,RIVALS.map(r=>r.name))+'</section><section class="glass item"><h2>Figurenanalyse · seit v1.2</h2><p>Häufigste Figur: '+(p.figureStats[preferred].rounds?FIGURES[preferred].name:'–')+' · Beste Winrate: '+(p.figureStats[best].rounds?FIGURES[best].name+' ('+percent(p.figureStats[best])+')':'–')+'</p>'+stats(p.figureStats,FIGURES.map(f=>f.name))+'</section>'+rankCard()+'<section class="glass item"><h2>Matchhistorie (letzte 40)</h2>'+trend+history+'</section>';
}
function renderMore(){
  return heading('Mehr','Alle weiteren Spielbereiche.')+'<div class="grid two">'+morePages.map(id=>'<a class="glass item more-link" href="#'+id+'">'+icon(pages[id][1])+' '+pages[id][0]+'</a>').join('')+'</div>';
}
const views={arena,upgrades:renderShop,gegner:renderRivals,statistik:renderStats,bestenliste:renderRanks,erfolge:renderAchievements,regeln:renderRules,einstellungen:renderSettings,mehr:renderMore,challenges:renderChallenges,profil:renderProfile};
function renderView(preserve=true) {
  const active=document.activeElement;
  const action=preserve?active?.dataset.action:undefined, id=active?.dataset.id, move=active?.dataset.move;
  const detailStates=preserve?Object.fromEntries([...$('#content').querySelectorAll('details[id]')].map(e=>[e.id,e.open])):{};
  $('#content').innerHTML=views[page]();
  for(const [key,open] of Object.entries(detailStates)){const detail=document.getElementById(key);if(detail)detail.open=open;}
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
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function move(i) {
  if(locked||page!=='arena') return;
  updateFromStorage();
  if(matchFinished(s.match)){refreshArena();return;}
  const bot=pending;
  advance(s,Date.now(),!document.hidden);
  locked=true;stage='rolling';refreshArena();
  if(s.settings.sound) unlockSound();
  const pause=delay(motion()?480:45);
  const banner=[];
  try {
    const data=play(s,i,bot);
    last={player:i,bot,...data};
    pending=chooseRival(s.rival,s.history);
    if(data.levels) banner.push('Level '+levelInfo(s.xp).level+' erreicht');
    if(data.defeated) banner.push(RIVALS[s.rival].name+' bezwungen');
    if(matchFinished(s.match)) banner.push(s.match.player===3?'Match gewonnen!':RIVALS[s.rival].name+' gewinnt das Match');
    if(data.completedTasks.length)banner.push(data.completedTasks.length+' Tagesmission(en) abgeschlossen');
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
function loadSave(next) {
  next.lastAt=Date.now();
  s=next;last=null;stage='ready';pending=chooseRival(s.rival,s.history);showTutorial=!s.settings.tutorial;try{stored=localStorage.getItem(KEY)??'';}catch{}const ok=persist(true);renderView();return ok;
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
  if(['match-start','match-exit','match-replay','cup-start','tournament-next','select-rival'].includes(name)){
    const run=()=>{
      updateFromStorage();
      const pointsBefore=s.progress.points;
      if(name==='match-start'&&!startMatch(s,'casual',s.rival))return announce('VEX ist noch nicht freigeschaltet.');
      if(name==='cup-start'&&!startMatch(s,'tournament'))return announce('NOVA ist noch nicht freigeschaltet.');
      if(name==='tournament-next'&&!nextTournament(s))return;
      if(name==='match-replay'&&!startMatch(s,s.match?.mode||'casual',s.rival))return;
      if(name==='match-exit')exitMatch(s);
      if(name==='select-rival'){
        const i=Number(control.dataset.id);if(!unlocked(s,i))return;
        if(i!==s.rival){exitMatch(s);s.rival=i;}
      }
      last=null;stage='ready';pending=chooseRival(s.rival,s.history);persist();go('arena');
      if(s.progress.points<pointsBefore)announce((s.progress.points-pointsBefore)+' RP · Turnier abgebrochen');
    };
    if(tournamentActive(s)&&name!=='tournament-next'&&!(name==='select-rival'&&Number(control.dataset.id)===s.rival)){
      return confirm('Turnier verlassen?','Vorgemerkte RP verfallen und bis zu 15 RP werden abgezogen. Bereits verdiente Coins und XP bleiben erhalten.','Turnier verlassen',run);
    }
    return run();
  }
  if(name==='profile-name'){
    const value=$('#profile-name').value;updateFromStorage();setProfile(s,'name',value);persist();renderView();announce('Profil gespeichert');return;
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
  s.settings.sound=!s.settings.sound;persist();header();
  if(s.settings.sound) playSound(0,s.settings.sound);
  if(page==='einstellungen') $('[data-option="sound"]').checked=s.settings.sound;
});
document.addEventListener('change',e=>{
  const option=e.target.dataset.option;
  if(!option) return;
  if(option==='theme'||option==='fx') s.settings[option]=Number(e.target.value);
  else s.settings[option]=e.target.checked;
  persist();header();
  if(option==='sound'&&s.settings.sound) playSound(0,s.settings.sound);
});
$('#import-file').addEventListener('change',async e=>{
  const file=e.target.files[0];e.target.value='';
  if(!file) return;
  try{
    if(file.size>100000) throw new Error('Die Spielstanddatei ist zu groß.');
    const restored=restore(JSON.parse(await file.text()));
    confirm('Spielstand importieren?','Der importierte Spielstand ersetzt deinen aktuellen lokalen Fortschritt.','Importieren',()=>{if(loadSave(restored))announce('Spielstand importiert.');});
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
  const day=s.progress.daily.day;
  const result=advance(s,Date.now(),true);
  header();
  if(page==='challenges'&&day!==s.progress.daily.day){persist();renderView();}
  if(page==='arena'){
    updateArenaScore();
    const controls=$('#match-controls');
    const next=matchControls();
    // Only update when availability changes; retain keyboard focus on stable controls.
    const best=controls.querySelector('[data-action="match-start"]'), cup=controls.querySelector('[data-action="cup-start"]');
    if((best&&best.disabled!==(locked||!unlocked(s,1)||best.getAttribute('aria-pressed')==='true'))||(cup&&cup.disabled!==(locked||!unlocked(s,3)||cup.getAttribute('aria-pressed')==='true'))) controls.innerHTML=next;
  }
  if(page==='statistik'){const node=$('#stats-live'),next=statsBody();if(node.innerHTML!==next)node.innerHTML=next;}
  if(page==='upgrades'&&(result.passive||result.trained)) updateShopAffordability();
  if(result.achievements.length){announce(result.achievements.join(' · ')); if(page==='erfolge') renderView();}
  if(Date.now()-lastPersist>=5000) persist();
},1000);
persist();
route();
if(storageWarning)saveWarning(storageWarning,storageBlocked);
if(startBonus&&!storageWarning) announce('Offline-Guthaben · +'+num(startBonus)+' Coins');
