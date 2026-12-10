import {dailyTasks,cupFor,cupFinal} from '../progression.js';
import {FIGURES,RIVALS,rounds,unlocked,matchFinished,reason} from '../engine.js';
import {num,escapeHTML,icon,art,smallArt,attr,progress,button,resultName,resultClass,heading} from '../game/ui.js';
import {summaryMetrics,metricValue} from './stats.js';
export function createArenaView({s,last,stage,locked,showTutorial}){
function sideRival() {
  const i=s.rival, r=RIVALS[i], wins=s.run.rivalWins[i];
  return '<details class="glass rival-side arena-detail" id="rival-side"'+(matchMedia('(min-width: 901px)').matches?' open':'')+'><summary><i class="live-dot"></i> Aktiver Gegner · '+r.name+'</summary>'
    +'<div class="rival-profile" style="--rival:'+r.color+'">'+art('rival-'+i)+'<div><strong>'+r.name+'</strong><small>'+r.tier+'</small></div></div>'
    +'<p class="quote">„'+r.line+'“</p><div class="side-divider"></div>'
    +'<div class="progress-label"><span>Gegnerfortschritt</span><strong data-rival-counter>'+Math.min(wins,r.goal)+' / '+r.goal+'</strong></div>'+progress(wins,r.goal,'Siege gegen '+r.name)+'<small data-rival-completion>'+(wins>=r.goal?'Gegner bezwungen':'Siege bis zum Bezwingen')+'</small>'
    +'<a class="button subtle full" href="#gegner">Gegner wechseln</a></details>';
}
function smallScore() {
  return '<dl class="small-score">'+summaryMetrics(s).map(([label,value])=>'<div><dt>'+label+'</dt><dd>'+metricValue(value)+'</dd></div>').join('')+'</dl><a class="side-link" href="#statistik">Alle Statistiken</a>';
}
function duel() {
  const i=s.rival, r=RIVALS[i];
  const visible=last && stage==='revealed';
  const player=visible?FIGURES[last.player]:null, bot=visible?FIGURES[last.bot]:null;
  const effect=visible?resultClass[last.result]:'';
  const stateLabel=stage==='rolling'?'Gegnerzug wird aufgedeckt':visible?resultName[last.result]:'Bereit zum Duell';
  const commentary=visible?reason(last.player,last.bot):stage==='rolling'?'Die Züge stehen fest.':'Wähle unten eine der fünf Figuren.';
  const rewards=last?.rewards;
  const payout=visible?'<div class="payout">'+icon('coin')+' +'+num(rewards.total)+' Coins &nbsp; '+icon('bolt')+' +'+num(last.xpTotal)+' XP</div>':'<div class="payout payout-placeholder" aria-hidden="true">&nbsp;</div>';
  const match=s.match;
  const matchScore=match?'<div class="match-score"><span>Du '+match.player+' : '+match.bot+' '+r.name+'</span><span>'+(matchFinished(match)?(match.player===3?'Match gewonnen!':'Match verloren'):'Zuerst 3 Siege · Remis: '+num(match.draws))+'</span></div>':'';
  return '<div class="duel '+stage+' '+effect+'" data-fx="'+(s.settings.prestigeFx??s.settings.fx)+'" data-theme="'+(s.settings.prestigeTheme??s.settings.theme)+'" style="--op:'+r.color+'">'
    +'<div class="duel-top"><span><i class="live-dot"></i> '+(match?match.mode==='tournament'?'TURNIER · '+(cupFor(match).rivals.indexOf(i)+1)+'/'+cupFor(match).rivals.length:'BEST-OF-5':'FREIES SPIEL')+'</span><span>'+(match?r.name:'RUNDE '+num(rounds(s)+(last&&stage!=='ready'?0:1)))+'</span></div>'+matchScore
    +'<div class="fighters"><div class="fighter player"><div class="fighter-label">DU</div><div class="plinth" style="--fighter:'+(player?.color??'#79f0c6')+'">'+art(player?.id??s.progress.profile.avatar)+'</div><strong>'+(player?.name??escapeHTML(s.progress.profile.name))+'</strong></div>'
    +'<div class="versus" aria-hidden="true"><span>VS</span></div><div class="fighter enemy"><div class="fighter-label">'+r.name+'</div><div class="plinth" style="--fighter:'+(bot?.color??r.color)+'">'+art(bot?.id??('rival-'+i))+'</div><strong>'+(bot?.name??r.tier)+'</strong></div></div>'
    +'<div class="battle-message" role="status" aria-live="polite"><strong>'+stateLabel+'</strong><p>'+commentary+'</p>'+payout+'</div><div class="duel-progress"><div class="progress-label"><span>'+r.name+' · '+Math.min(s.run.rivalWins[i],r.goal)+' / '+r.goal+' Siege</span><strong>Serie: '+num(s.streak)+'</strong></div>'+progress(s.run.rivalWins[i],r.goal,'Gegnerfortschritt')+'</div></div>';
}
function rewardBreakdown(){
  if(!last||stage!=='revealed')return '';
  const r=last.rewards,parts=[['Runde',r.round],['Gegnerbonus',r.rival],['Missionen',r.missions],['Turnierbonus',r.tournament],['Levelbonus',r.level],['Erfolge',r.achievements]].filter(([,n],i)=>i===0||n>0);
  return parts.length>1?'<details class="glass reward-breakdown"><summary>Belohnungen im Detail</summary><dl>'+parts.map(([label,n])=>'<div><dt>'+label+'</dt><dd>+'+num(n)+' Coins</dd></div>').join('')+'</dl></details>':'';
}
function choiceGrid(){
  return '<div class="choice-title"><h2>Wähle deine Figur</h2><span class="keyboard-hint">Tasten <kbd>1</kbd>–<kbd>5</kbd></span></div>'
    +'<div class="choices" data-theme="'+(s.settings.prestigeTheme??s.settings.theme)+'">'+FIGURES.map((f,i)=>'<button type="button" class="choice" data-action="move" data-move="'+i+'" style="--fig:'+f.color+'" aria-keyshortcuts="'+(i+1)+'" aria-disabled="'+String(locked||matchFinished(s.match))+'"><kbd>'+(i+1)+'</kbd>'+art(f.id)+'<strong>'+f.name+'</strong><small class="choice-rule"><span>Schlägt</span>'+Object.keys(f.beats).map(j=>'<span class="counter-name">'+FIGURES[j].name+'</span>').join('')+'</small></button>').join('')+'</div>';
}
function matchControls(){
  const m=s.match, mode=m?(m.mode||'casual'):'free', available=unlocked(s,1), cupAvailable=unlocked(s,1);
  const modes=[['free','Freies Spiel','match-exit',true],['casual','Best-of-5','match-start',available],['tournament','Championship','cup-start',cupAvailable]];
  const selector='<div class="mode-switch" role="group" aria-label="Spielmodus">'+modes.map(([id,label,action,open])=>button(label,action,{class:'mode-option'+(mode===id?' selected':''),data:attr('aria-pressed',String(mode===id)),disabled:locked||!open||mode===id})).join('')+'</div>';
  const locks=[!available?'Best-of-5: Level 3 · 5 Siege':'',!cupAvailable?'Sprint: Level 3 · 5 Siege':!unlocked(s,3)?'Classic: Level 10 · 25 Siege':''].filter(Boolean);
  let status=mode==='free'?'Wähle einen Gegner und spiele einzelne Runden.':mode==='casual'?RIVALS[s.rival].name+' · Drei Siege entscheiden. Remis zählen nicht.':m.bot===3?'Turnier verloren · vorgemerkte RP verfallen':m.player===3&&cupFinal(m,s.rival)?'Championship gewonnen! · +'+cupFor(m).points+' RP':cupFor(m).stage.slice(0,cupFor(m).rivals.indexOf(s.rival)+(m.player===3?1:0)).reduce((sum,n)=>sum+n,0)+' RP vorgemerkt · Auszahlung erst nach Gesamtsieg';
  let actions='';
  if(m&&matchFinished(m)){
    if(mode==='tournament'&&m.player===3&&!cupFinal(m,s.rival))actions=button('Nächster Gegner','tournament-next',{class:'accent',disabled:locked});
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
    +'<div id="reward-breakdown">'+rewardBreakdown()+'</div></section><section class="quick-progression" aria-label="Schnellzugriff"><a href="#challenges">'+icon('target')+ ' Tagesmissionen · <span data-daily-progress>'+dailyTasks(s.progress.daily.day).filter((t,i)=>s.progress.daily.counts[i]>=t.goal).length+'/3</span></a><a href="#profil">'+icon('medal')+' Mein Profil</a></section>'+tutorial()+'</div>'+sideRival()+'<details class="glass score-side arena-detail" id="small-score"'+(matchMedia('(min-width: 901px)').matches?' open':'')+'><summary>'+icon('chart')+' Live-Scoreboard</summary>'+smallScore()+'</details></div>';
}

return {arena,duel,matchControls,choiceGrid,rewardBreakdown};
}
