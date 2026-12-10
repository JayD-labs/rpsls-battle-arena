import {UPGRADES,offlineLimit,production,trainingSeconds,cost,purchasePlan,upgradeGain,canPrestige,prestigeMultiplier} from '../engine.js';
import {heading,num,icon,progress,button,attr,art} from '../game/ui.js';
export function renderShop(s,buyQuantity){
  const groups=[['Arena',['coin','xp','streak']],['Reaktor',['idle','boost','offline']],['Training',['training']],['Kosmetik',['cards','fx']]];
  const card=u=>{
    const level=s.up[u.id], complete=level===u.max, blocked=u.requires&&!s.up[u.requires], price=cost(u,level);
    const cosmetic=['cards','fx'].includes(u.id), plan=purchasePlan(s,u.id,cosmetic?1:buyQuantity);
    const note=u.id==='training'?'Training zählt separat und läuft bei sichtbarem Spiel.':u.id==='streak'?'Wirkung bis zur achten Runde einer Serie.':cosmetic?'Kauf rüstet die Variante direkt aus.':'';
    return '<article class="glass item" data-upgrade="'+u.id+'"><div class="item-top"><span class="badge-glyph hue-'+u.icon+'">'+icon(u.icon)+'</span><span class="tag">Stufe '+level+' / '+u.max+'</span></div><h3>'+u.name+'</h3>'+progress(level,u.max,u.name+' Stufe')+'<p>Aktuell <strong>'+u.effect(level)+'</strong></p><p>'+(complete?'Maximalstufe erreicht':'Nächste Stufe <strong>'+u.effect(level+1)+'</strong>')+'</p>'+(!complete&&!cosmetic?'<p class="upgrade-gain">'+upgradeGain(s,u)+'</p>':'')+(cosmetic?'<div class="cosmetic-preview '+u.id+'" data-preview="'+Math.min(u.max,level+1)+'">'+art('scissors')+art('spock')+'<span>'+u.effect(Math.min(u.max,level+1))+'</span></div>':'')+(note?'<p class="support">'+note+'</p>':'')
      +button(complete?'Ausgebaut':blocked?icon('lock')+' Reaktor benötigt':icon('coin')+' '+num(plan.total||price)+(cosmetic?' · Kaufen':' · +'+(plan.count||1)+' Stufe(n)'),'buy',{class:'accent full',data:attr('data-id',u.id),disabled:complete||Boolean(blocked)||!plan.count})
      +'<small data-shortfall>'+(!complete&&!blocked&&price>s.coins?'Es fehlen '+num(price-s.coins)+' Coins.':'')+'</small></article>';
  };
  return heading('Upgrades','Setze deine Battle Coins für dauerhaften Fortschritt ein.')
    +'<section class="glass economy"><div><span>'+icon('coin')+' Reaktorleistung</span><strong>'+num(production(s))+' <small>Coins / Min.</small></strong></div><div><span>'+icon('target')+' Auto-Training</span><strong>'+(s.up.training?trainingSeconds(s)+' Sek.':'Inaktiv')+'</strong></div><div><span>'+icon('clock')+' Offline-Guthaben</span><strong>Bis zu '+offlineLimit(s)/3600+' Std.</strong></div></section>'
    +'<div class="buy-quantity" role="group" aria-label="Kaufmenge">'+[1,5,100].map(n=>button(n===100?'Maximum':'×'+n,'buy-quantity',{class:buyQuantity===n?'accent':'subtle',data:attr('data-id',n)+' '+attr('aria-pressed',String(buyQuantity===n))})).join('')+'</div>'
    +'<section class="glass item prestige-card"><h2>Prestige '+s.progress.prestige+'</h2><p>Dauerhafter Coin-Bonus: ×'+num(prestigeMultiplier(s))+' · Level 25 und '+num(10000*(s.progress.prestige+1))+' Coins benötigt. XP, Gegner, Ränge, Statistiken und Kosmetik bleiben.</p>'+button('Wirtschaft neu starten','prestige',{class:'accent',disabled:!canPrestige(s)})+'</section>'
    +groups.map(([name,ids])=>'<section class="shop-group"><h2>'+name+'</h2><div class="grid cards shop-grid">'+ids.map(id=>card(UPGRADES.find(u=>u.id===id))).join('')+'</div></section>').join('');
}
