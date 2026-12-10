import {RIVALS,unlocked} from '../engine.js';
import {heading,art,icon,progress,button,attr} from '../game/ui.js';
export function renderRivals(s){
  return heading('Gegner','Arena- und Prestige-Gegner mit individuellen Strategien.')
  +'<div class="grid opponents">'+RIVALS.map((r,i)=>{
    const open=unlocked(s,i), selected=s.rival===i,wins=s.run.rivalWins[i];
    return '<article class="glass opponent" data-active="'+selected+'" style="--rival:'+r.color+'"><div class="opponent-show">'+art('rival-'+i)+'<span class="tag">'+r.tier+'</span></div><div class="item"><h2>'+r.name+'</h2><p class="quote">„'+r.line+'“</p><p>'+r.style+'</p><p class="support">'+(12+i*5+Math.max(0,i-3)*3)+' Basis-Coins pro Sieg</p><div class="progress-label"><span>'+ (wins>=r.goal?'Bezwungen':'Siege')+'</span><strong data-rival-counter>'+Math.min(wins,r.goal)+' / '+r.goal+'</strong></div>'+progress(wins,r.goal,'Siege gegen '+r.name)
    +(open?button(selected?'Aktiv · Zur Arena':'Herausfordern','select-rival',{class:'accent full',data:attr('data-id',i)}):'<div class="lock-copy">'+icon('lock')+' Level '+r.level+' und '+r.wins+' Arena-Siege'+(r.prestige?' · Prestige '+r.prestige:'')+'</div>')+'</div></article>';
  }).join('')+'</div>';
}
