import {levelInfo,RIVALS,canPrestige} from '../engine.js';
import {prestigeChecklist,prestigeMultipliers} from '../game/prestige.js';
import {PRESTIGE_REWARDS} from '../game/prestige-rewards.js';
import {MAX_PRESTIGE} from '../game/prestige-config.js';
import {heading,num,progress,button,art,attr} from '../game/ui.js';
const exact=n=>n.toLocaleString('de-DE',{minimumFractionDigits:2,maximumFractionDigits:2});
const time=seconds=>seconds===null?'Unbekannt (Altspielstand)':Math.floor(seconds/3600)+' Std. '+Math.floor(seconds%3600/60)+' Min. '+Math.floor(seconds%60)+' Sek.';
const requirements=s=>prestigeChecklist(s,levelInfo(s.xp).level,RIVALS);
const ready=(s,blocked)=>!blocked&&canPrestige(s);
const card=(label,now,next)=>'<div class="glass item prestige-multiplier"><span>'+label+'</span><strong>×'+exact(now)+'</strong><small>Danach: ×'+exact(next)+'</small></div>';
const equip=(s,r,key,label,blocked)=>button(s.settings[key]===r.id?label+' · Aktiv':label,'prestige-cosmetic',{class:'subtle',data:attr('data-id',key+':'+r.id)+' '+attr('aria-pressed',String(s.settings[key]===r.id)),disabled:blocked||s.progress.prestige<r.stage});
export function renderPrestige(s,blocked=false){
  const stage=s.progress.prestige,m=prestigeMultipliers(stage),next=prestigeMultipliers(Math.min(MAX_PRESTIGE,stage+1));
  const history=s.prestigeData.history;
  const upcoming=PRESTIGE_REWARDS.find(r=>r.stage>stage);
  return heading('Prestige','Evolution · Jeder Neuanfang macht dich stärker.')
    +'<section class="glass item prestige-hero"><div>'+art('prestige-'+(PRESTIGE_REWARDS.filter(r=>r.stage<=stage).at(-1)?.stage??1))+'<div><span class="tag">Evolution</span><h2>Prestige '+num(stage)+'</h2><p>'+(upcoming?'Nächster Meilenstein: '+upcoming.title+' · Prestige '+upcoming.stage:'Alle Meilensteine erreicht')+'</p></div></div></section>'
    +'<div class="grid two">'+card('Coin-Multiplikator',m.coins,next.coins)+card('XP-Multiplikator',m.xp,next.xp)+'</div>'
    +'<section class="glass item"><h2>Voraussetzungen für Prestige '+num(stage+1)+'</h2><div class="prestige-requirements">'+requirements(s).map(r=>'<div data-prestige-req="'+r.id+'"><div class="progress-label"><span>'+r.label+'</span><strong>'+num(Math.min(r.value,r.target))+' / '+num(r.target)+'</strong></div>'+progress(r.value,r.target,r.label)+'</div>').join('')+'</div><p id="prestige-status">'+(stage>=MAX_PRESTIGE?'Maximale Prestige-Stufe erreicht.':ready(s,blocked)?'Bereit für einen neuen Durchlauf.':'Alle Voraussetzungen erfüllen und einen beschreibbaren Spielstand verwenden.')+'</p>'+button('Prestige starten','prestige',{class:'accent full',disabled:!ready(s,blocked)})+'</section>'
    +'<div class="grid two"><section class="glass item"><h2>Wird zurückgesetzt</h2><ul><li>Coins, Level, XP, Siegesserie und Rangpunkte</li><li>Funktionale Upgrades, Reaktor, Training und Offline-Speicher</li><li>Gegnerfreischaltungen und Durchlaufstatistik</li><li>Laufende Matches, KI-Historie und nicht ausgezahlte Guthaben</li></ul></section><section class="glass item"><h2>Bleibt erhalten</h2><ul><li>Prestige, permanente Boni und Rekorde</li><li>Lebenszeitstatistik, Erfolge und höchster Rang</li><li>Kosmetik, Profil und Einstellungen</li><li>Tages- und Wochenmissionen</li></ul></section></div>'
    +'<section class="glass item"><h2>Exklusive Meilensteine</h2><p>Jeder Meilenstein enthält Abzeichen, Avatar, Titel, Rahmen, Kartendesign, Kampfeffekt und Erfolg. Avatar, Titel und Rahmen werden im Profil ausgewählt.</p><div class="prestige-reward-grid">'+PRESTIGE_REWARDS.map(r=>'<article class="prestige-reward" style="--prestige-color:'+r.color+'">'+art(r.id)+'<div><h3>'+r.title+'</h3><p>Prestige '+r.stage+' · '+(stage>=r.stage?'Freigeschaltet':'Gesperrt')+'</p><div class="button-row">'+equip(s,r,'prestigeTheme','Karten',blocked)+equip(s,r,'prestigeFx','Effekt',blocked)+'</div></div></article>').join('')+'</div>'+button('Prestige-Kosmetik deaktivieren','prestige-cosmetic-clear',{class:'subtle',disabled:blocked||(!s.settings.prestigeTheme&&!s.settings.prestigeFx)})+'</section>'
    +'<section class="glass item"><h2>Prestige-Historie</h2><p>Schnellster vollständiger Durchlauf: '+(s.prestigeData.fastestSeconds===null?'Noch kein gemessener Durchlauf':time(s.prestigeData.fastestSeconds))+'</p><p>Erstes erfasstes Prestige: '+(s.prestigeData.firstAt===null?'–':new Date(s.prestigeData.firstAt).toLocaleDateString('de-DE'))+' · Letztes: '+(s.prestigeData.lastAt===null?'–':new Date(s.prestigeData.lastAt).toLocaleDateString('de-DE'))+'</p>'+(history.length?'<div class="prestige-history">'+history.slice(-30).reverse().map(r=>'<div class="record-row"><strong>Prestige '+r.stage+'</strong><span>'+num(r.wins)+' Siege · Level '+r.level+' · '+time(r.seconds)+'</span><small>'+new Date(r.at).toLocaleDateString('de-DE')+'</small></div>').join('')+'</div>':'<p>Keine aufgezeichneten Durchläufe. Alte Prestige-Historien werden nicht erfunden.</p>')+'<p>Vor jedem Prestige wird eine gesonderte lokale Sicherung gespeichert.</p>'+button('Letzte Prestige-Sicherung wiederherstellen','restore-prestige-backup',{class:'subtle',disabled:blocked})+'</section>';
}
export function updatePrestige(s,blocked,root=document){
  for(const r of requirements(s)){
    const row=root.querySelector('[data-prestige-req="'+r.id+'"]');if(!row)continue;
    row.querySelector('progress').value=Math.min(r.value,r.target);
    const label=row.querySelector('strong'),value=num(Math.min(r.value,r.target))+' / '+num(r.target);
    if(label.textContent!==value)label.textContent=value;
  }
  const action=root.querySelector('[data-action="prestige"]');if(action)action.disabled=!ready(s,blocked);
  const status=root.querySelector('#prestige-status');if(status)status.textContent=s.progress.prestige>=MAX_PRESTIGE?'Maximale Prestige-Stufe erreicht.':ready(s,blocked)?'Bereit für einen neuen Durchlauf.':'Alle Voraussetzungen erfüllen und einen beschreibbaren Spielstand verwenden.';
}
