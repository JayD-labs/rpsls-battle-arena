import {dailyTasks,rankInfo,RANKS,COSMETICS,CUPS,cupFor,cupFinal,WEEKLY_TASKS} from '../progression.js';
import {FIGURES,RIVALS,ACHIEVEMENTS,THEMES,EFFECTS,rounds,rate,unlocked,levelInfo,matchFinished,tournamentActive} from '../engine.js';
import {num,escapeHTML,icon,art,smallArt,attr,progress,button,resultName,resultClass,heading} from '../game/ui.js';
export function rankCard(s){
  const p=s.progress,r=rankInfo(p.points),next=RANKS.find(x=>x[1]>p.points);
  return '<section class="glass item rank-card" style="--rank:'+r[2]+'"><div class="rank-emblem">'+icon('medal')+'</div><div><h2>'+r[0]+'</h2><p>'+num(p.points)+' RP · ' +p.rankWins+' Turniersiege / '+p.rankLosses+' gescheiterte Läufe</p>'+ (next?progress(p.points-r[1],next[1]-r[1],'Fortschritt zu '+next[0])+'<small>'+num(next[1]-p.points)+' RP bis '+next[0]+'</small>':'<small>Höchster Rang erreicht</small>')+'</div></section>';
}
export function renderChallenges(s,locked){
  const p=s.progress,tasks=dailyTasks(p.daily.day),m=s.match;
  const missionName=t=>t.kind==='round'?'Spiele '+t.goal+' Runden':t.kind==='win'?'Gewinne '+t.goal+' Runden':t.kind==='variety'?'Gewinne mit allen fünf Figuren':'Gewinne '+t.goal+'-mal mit '+FIGURES[t.figure].name;
  const missions=(list,counts,cls)=>'<div class="mission-grid">'+list.map((t,i)=>'<div class="'+cls+'"><div class="progress-label"><strong>'+missionName(t)+'</strong><span>'+counts[i]+' / '+t.goal+'</span></div>'+progress(counts[i],t.goal,missionName(t))+'<small>'+(counts[i]===t.goal?'✓ Abgeschlossen · ':'')+'+'+t.coins+' Coins · +'+t.xp+' XP</small></div>').join('')+'</div>';
  const cups=Object.entries(CUPS).map(([id,c])=>{
    const active=m?.mode==='tournament'&&(m.cup||'classic')===id;
    const ongoing=active&&tournamentActive(s);
    return '<section class="glass item cup-card"><h2>'+icon('trophy')+' Arena Championship · '+c.name+'</h2><p>'+c.rivals.length+' Best-of-5-Matches ohne Niederlage · '+c.coins+' Coins · '+c.xp+' XP · '+c.points+' RP bei Gesamtsieg. Abzug bei Niederlage/Abbruch: '+c.loss+' RP.</p><div class="cup-track">'+c.rivals.map((ri,i)=>{const r=RIVALS[ri];return '<div class="cup-step" style="--rival:'+r.color+'">'+art('rival-'+ri)+'<strong>'+r.name+'</strong><small>'+(active?(i<c.rivals.indexOf(s.rival)||ri===s.rival&&m.player===3?'✓ Gewonnen':ri===s.rival?m.bot===3?'Verloren':'Aktuell':'Offen'):'Etappe '+(i+1))+' · '+c.stage[i]+' RP</small></div>';}).join('')+'</div><p>Finalbonus: '+c.bonus+' RP · Freischaltung: '+RIVALS[c.unlock].name+'</p>'+(ongoing?'<a class="button accent full" href="#arena">Turnier fortsetzen</a>':button('Turnier starten','cup-start',{class:'accent full',data:attr('data-id',id),disabled:!c.rivals.every(i=>unlocked(s,i))||locked}))+'</section>';
  }).join('');
  return heading('Missionen','Tages- und Wochenmissionen · Rangpunkte nur im Turnier.')
    +'<section class="glass item"><h2>'+icon('target')+' Tagesmissionen</h2><p>Wechsel um Mitternacht · automatische Auszahlung · '+p.daily.day+'</p>'+missions(tasks,p.daily.counts,'mission')+'</section>'
    +'<section class="glass item"><h2>Wochenmissionen</h2><p>Neue Aufgaben jeden Montag · Woche ab '+p.weekly.week+'</p>'+missions(WEEKLY_TASKS,p.weekly.counts,'weekly-mission')+'</section>'+rankCard(s)+cups;
}
export function renderProfile(s){
  const p=s.progress,profile=p.profile,rank=rankInfo(p.points);
  const title=COSMETICS.title.find(([id])=>id===profile.title)[1];
  const options=(key,label)=>'<section class="glass item"><h2>'+label+'</h2><div class="cosmetic-grid">'+COSMETICS[key].map(([id,name,check,condition])=>'<button type="button" class="cosmetic '+(profile[key]===id?'selected':'')+'" data-action="cosmetic" '+attr('data-id',key+':'+id)+' aria-pressed="'+(profile[key]===id)+'" '+(!check(s)?'disabled':'')+'>'+(key==='avatar'?art(id):key==='frame'?'<span class="avatar-frame frame-'+id+'">'+art('crest')+'</span>':icon('medal'))+'<strong>'+name+'</strong><small>'+(!check(s)?'🔒 '+condition:profile[key]===id?'Ausgewählt':'Freigeschaltet')+'</small></button>').join('')+'</div></section>';
  return heading('Spielerprofil','Dein persönlicher Look. Alle Freischaltungen bleiben lokal.')
    +'<section class="glass item profile-card"><div class="avatar-frame frame-'+profile.frame+'">'+art(profile.avatar)+'</div><div><h2>'+escapeHTML(profile.name)+'</h2><p>'+title+' · <span style="color:'+rank[2]+'">'+rank[0]+'</span> · Level '+levelInfo(s.xp).level+' · Prestige '+p.prestige+'</p><label for="profile-name">Spielername</label><div class="button-row"><input id="profile-name" type="text" maxlength="24" '+attr('value',profile.name)+'>'+button('Speichern','profile-name',{class:'accent'})+'</div></div></section>'+rankCard(s)+options('avatar','Avatare')+options('title','Titel')+options('frame','Profilrahmen');
}
