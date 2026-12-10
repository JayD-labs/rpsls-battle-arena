import {dailyTasks,rankInfo,RANKS,COSMETICS,CUPS,cupFor,cupFinal,WEEKLY_TASKS} from '../progression.js';
import {FIGURES,RIVALS,ACHIEVEMENTS,THEMES,EFFECTS,rounds,rate,unlocked,levelInfo,matchFinished,tournamentActive} from '../engine.js';
import {num,escapeHTML,icon,art,smallArt,attr,progress,button,resultName,resultClass,heading} from '../game/ui.js';
import {rankCard} from './progress.js';
function timeLabel(seconds) {
  const h=Math.floor(seconds/3600), m=Math.floor(seconds/60)%60;
  return h ? h+' Std. '+m+' Min.' : m ? m+' Min. '+Math.floor(seconds%60)+' Sek.' : Math.floor(seconds)+' Sek.';
}
export const metrics=s=>[
  ['Runden',rounds(s),'arena'],['Siege',s.wins,'trophy'],['Niederlagen',s.losses,'shield'],['Unentschieden',s.draws,'stack'],['Winrate',num(rate(s))+' %','target'],
  ['Serie',s.streak,'flame'],['Längste Serie',s.bestStreak,'flame'],['Level',levelInfo(s.xp).level,'bolt'],['Höchstes Level',s.lifetime.highestLevel,'bolt'],['Siege · Durchlauf',s.run.wins,'trophy'],['Niederlagen · Durchlauf',s.run.losses,'shield'],['Unentschieden · Durchlauf',s.run.draws,'stack'],['Spielzeit · Durchlauf',timeLabel(s.run.playtime),'clock'],['Championships · Durchlauf',s.run.cups,'medal'],
  ['Verdiente Battle Coins',s.earned,'coin'],['Gesamtspielzeit',timeLabel(s.playtime),'clock']
];
export const metricValue=value=>typeof value==='number'?num(value):value;
export const summaryMetrics=s=>metrics(s).filter(([label])=>['Runden','Siege','Winrate','Serie','Längste Serie','Gesamtspielzeit'].includes(label));
export function table(headers,rows){
  return '<div class="table-wrap"><table><thead><tr>'+headers.map(label=>'<th scope="col">'+label+'</th>').join('')+'</tr></thead><tbody>'
    +rows.map(row=>'<tr>'+row.map((cell,i)=>i===0?'<th scope="row">'+cell+'</th>':'<td>'+cell+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
}
const matchLabel={casual:'Best-of-5',tournament:'Turnier'};
const percent=row=>row.rounds?num(row.wins/row.rounds*100)+' %':'–';
export function renderStats(s){
  return heading('Statistiken','Lebenszeitstatistik und aktueller Durchlauf.')
    +'<div id="stats-live">'+statsBody(s)+'</div>'+extendedStats(s);
}
export function statsBody(s) {
  return '<div class="grid stat-grid">'+metrics(s).map(([label,value,glyph])=>'<div class="glass stat-tile"><span>'+icon(glyph)+' '+label+'</span><strong data-live-metric>'+metricValue(value)+'</strong></div>').join('')+'</div>'
    +'<div class="grid two"><section class="glass item"><h2>Siege pro Figur</h2>'+FIGURES.map((f,i)=>'<div class="record-row">'+smallArt(i)+'<span>'+f.name+'</span><strong>'+num(s.figureWins[i])+'</strong></div>').join('')+'<div class="record-row">'+icon('target')+'<span>Automatische Trainingsrunden</span><strong data-training-rounds>'+num(s.trainingRounds)+'</strong></div></section>'
    +'<section class="glass item"><h2>Letzte 50 Runden</h2>'+(s.recent.length?s.recent.slice(0,50).map(row=>'<div class="record-row"><span class="result-chip '+resultClass[row.result]+'">'+resultName[row.result]+'</span><span>'+FIGURES[row.player].name+' · '+FIGURES[row.bot].name+'</span><small>'+RIVALS[row.rival].name+'</small></div>').join(''):'<p>Deine Ergebnisse erscheinen nach der ersten Runde.</p>')+'</section></div>';
}
function extendedStats(s){
  const p=s.progress;
  const stats=(rows,names)=>table(['Name','Runden','Siege','N / U','Winrate'],rows.map((row,i)=>[names[i],num(row.rounds),num(row.wins),num(row.losses)+' / '+num(row.draws),percent(row)]));
  const ranked=p.matchHistory.filter(m=>m.mode==='tournament'&&(!m.won||cupFinal(m,m.rival))).slice(0,10);
  const trend=ranked.length?'<p>Letzte '+ranked.length+' Turnierläufe: '+num(ranked.filter(m=>m.won).length/ranked.length*100)+' % Siege · '+(ranked.reduce((n,m)=>n+m.delta,0)>0?'+':'')+num(ranked.reduce((n,m)=>n+m.delta,0))+' RP netto · Bestwert '+num(p.peak)+' RP</p>':'<p>Spiele Turniere, um deinen Leistungstrend zu sehen.</p>';
  const history=p.matchHistory.length?table(['Modus / Gegner','Ergebnis','Stand','RP','Datum'],p.matchHistory.map(m=>[matchLabel[m.mode]+' / '+RIVALS[m.rival].name,m.won?'Sieg':m.forfeit?'Abbruch':'Niederlage',m.player+' : '+m.bot,m.delta>0?'+'+m.delta:String(m.delta),new Date(m.at).toLocaleDateString('de-DE')])):'<p>Noch keine Matches seit v1.2.</p>';
  const buckets=Array.from({length:Math.ceil(s.recent.length/20)},(_,i)=>s.recent.slice(i*20,i*20+20)).reverse();
  const trendChart='<section class="glass item"><h2>Winrate · letzte '+s.recent.length+' Runden</h2>'+buckets.map((b,i)=>'<div class="trend-row"><span>Block '+(i+1)+'</span>'+progress(b.filter(r=>r.result===1).length,b.length,'Siege')+'<strong>'+num(100*b.filter(r=>r.result===1).length/b.length)+' %</strong></div>').join('')+(buckets.length?'':'<p>Noch keine Runden.</p>')+'</section>';
  const preferred=p.figureStats.reduce((best,row,i)=>row.rounds>p.figureStats[best].rounds?i:best,0);
  const best=p.figureStats.reduce((best,row,i)=>row.rounds&&(!p.figureStats[best].rounds||row.wins/row.rounds>p.figureStats[best].wins/p.figureStats[best].rounds)?i:best,0);
  return trendChart+'<section class="glass item"><h2>Gegneranalyse · seit v1.2</h2>'+stats(p.rivalStats,RIVALS.map(r=>r.name))+'</section><section class="glass item"><h2>Figurenanalyse · seit v1.2</h2><p>Häufigste Figur: '+(p.figureStats[preferred].rounds?FIGURES[preferred].name:'–')+' · Beste Winrate: '+(p.figureStats[best].rounds?FIGURES[best].name+' ('+percent(p.figureStats[best])+')':'–')+'</p>'+stats(p.figureStats,FIGURES.map(f=>f.name))+'</section>'+rankCard(s)+'<section class="glass item"><h2>Matchhistorie (letzte 40)</h2>'+trend+history+'</section>';
}
