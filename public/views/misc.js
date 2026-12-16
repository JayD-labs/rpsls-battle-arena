import {dailyTasks,rankInfo,RANKS,COSMETICS,CUPS,cupFor,cupFinal,WEEKLY_TASKS} from '../progression.js';
import {FIGURES,RIVALS,ACHIEVEMENTS,THEMES,EFFECTS,rounds,rate,unlocked,levelInfo,matchFinished,tournamentActive} from '../engine.js';
import {num,escapeHTML,icon,art,smallArt,attr,progress,button,resultName,resultClass,heading} from '../game/ui.js';
import {table} from './stats.js';
export function renderAchievements(s){
  const sections=[['Arena',new Set(['trophy','flame','shield','stack'])],['Wirtschaft & Fortschritt',new Set(['coin','bolt','reactor'])],['Missionen & Sammlung',new Set(['target','spark'])]];
  const cards=(entries)=>'<div class="grid cards">'+entries.map(([id,name,condition,reward,,glyph])=>{
    const got=s.achievements.includes(id);
    return '<article class="glass item achievement '+(got?'earned':'')+'"><div class="item-top"><span class="badge-glyph hue-'+glyph+' achievement-badge">'+icon(glyph)+'</span><span class="tag">'+icon(got?'check':'lock')+(got?' Erreicht':' Offen')+'</span></div><h3>'+name+'</h3><p>'+condition+'</p><div class="coin-copy">'+icon('coin')+' '+num(reward)+' Coins</div></article>';
  }).join('')+'</div>';
  return heading('Erfolge',s.achievements.length+' von '+ACHIEVEMENTS.length+' Abzeichen freigeschaltet.')
    +'<section class="glass achievement-progress">'+icon('medal')+progress(s.achievements.length,ACHIEVEMENTS.length,'Freigeschaltete Erfolge')+'<strong>'+s.achievements.length+' / '+ACHIEVEMENTS.length+'</strong></section>'
    +sections.map(([label,icons])=>{const entries=ACHIEVEMENTS.filter(a=>icons.has(a[5])).sort((a,b)=>Number(s.achievements.includes(b[0]))-Number(s.achievements.includes(a[0])));const done=entries.filter(a=>s.achievements.includes(a[0])).length;return '<section class="shop-group"><h2>'+label+' · '+done+'/'+entries.length+'</h2>'+progress(done,entries.length,label)+cards(entries)+'</section>';}).join('');
}
export function renderRules(){
  const rules=FIGURES.flatMap((f,i)=>Object.entries(f.beats).map(([loser,rule])=>'<div class="glass rule" style="--fig:'+f.color+'">'+smallArt(i)+'<span><strong>'+f.name+'</strong> '+rule+'.</span>'+smallArt(Number(loser))+'</div>'));
  const matrix=table(['Deine Figur',...FIGURES.map((f,i)=>smallArt(i)+'<span>'+f.name+'</span>')],FIGURES.map((f,i)=>[smallArt(i)+'<span>'+f.name+'</span>',...FIGURES.map((_,j)=>i===j?'<span class="matrix draw" aria-label="Unentschieden">=</span>':Object.hasOwn(f.beats,j)?'<span class="matrix win" aria-label="Sieg">+</span>':'<span class="matrix loss" aria-label="Niederlage">−</span>')]));
  return heading('Spielregeln','Jede Figur gewinnt gegen zwei andere. Wählen beide dieselbe Figur, endet die Runde unentschieden.')
    +'<section class="glass item rule-matrix"><h2>Welche Figur gewinnt?</h2><p>Links steht deine Figur, oben die des Gegners.</p>'+matrix+'<div class="legend"><span class="win">+ Sieg</span><span class="draw">= Unentschieden</span><span class="loss">− Niederlage</span></div></section>'
    +'<section><h2 class="section-title">Alle zehn Duellregeln</h2><div class="grid two">'+rules.join('')+'</div></section>';
}
const personalRows=s=>[['Längste Siegesserie',num(s.bestStreak)+' Siege'],['Höchstes Level','Level '+s.lifetime.highestLevel],['Siege insgesamt',num(s.wins)],['Verdiente Battle Coins',num(s.earned)],...RIVALS.map((r,i)=>[r.name,num(s.rivalWins[i])+' Siege'])];
export function renderRanks(s){
  return heading('Rekorde','Deine persönlichen Arena-Rekorde.')
    +'<section class="glass item"><h2>'+icon('trophy')+' Persönliche Rekorde</h2>'+table(['Rekord','Wert'],personalRows(s))+'</section>';
}
function select(label,action,names,value,max){
  return '<label class="setting-row"><span>'+label+'</span><select data-option="'+action+'">'+names.slice(0,max+1).map((name,i)=>'<option value="'+i+'" '+(i===value?'selected':'')+'>'+name+'</option>').join('')+'</select></label>';
}
export function renderSettings(s,storageOK,storageWarning,hasDamagedRaw=false){
  return heading('Einstellungen','Passe die Arena an und verwalte deinen Spielstand.')
    +'<div class="grid two"><section class="glass item"><h2>Darstellung und Ton</h2><label class="setting-row"><span>Soundeffekte</span><input type="checkbox" class="toggle" data-option="sound" '+(s.settings.sound?'checked':'')+'></label>'
    +'<label class="setting-row"><span>Animationen</span><input type="checkbox" class="toggle" data-option="motion" '+(s.settings.motion?'checked':'')+'></label>'
    +select('Karten-Design','theme',THEMES,s.settings.theme,s.up.cards)+select('Kampfeffekt','fx',EFFECTS,s.settings.fx,s.up.fx)
    +button('Kurzanleitung öffnen','tutorial-show',{class:'subtle'})+'</section>'

    +'<section class="glass item"><h2>Spielstand</h2><p>'+(storageOK?'Dein Spielstand wird automatisch in diesem Browser gespeichert.':escapeHTML(storageWarning||'Lokales Speichern ist nicht verfügbar.'))+'</p><p>Lade eine JSON-Datei als Sicherung herunter. Du kannst sie auf einem anderen Gerät oder unter einer anderen Adresse wieder importieren.</p><div class="button-row">'
    +button('Spielstand herunterladen','export',{class:'accent'})+button('Spielstand importieren','import',{class:'subtle'})+button('Lokale Sicherung wiederherstellen','restore-backup',{class:'subtle'})+'</div>'
    +(hasDamagedRaw?'<p>Die Originaldatei ist nicht direkt importierbar. Sichere sie separat, bevor du den Stand ersetzt.</p>'+button('Beschädigten Originalstand herunterladen','export-corrupt',{class:'subtle'}):'')
    +button('Sicherung vor V1.4 wiederherstellen','restore-migration-backup',{class:'subtle'})+button('Lokalen Spielstand zurücksetzen','reset',{class:'danger'})+'</section></div>';
}
