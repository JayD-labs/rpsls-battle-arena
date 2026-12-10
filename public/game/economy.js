const multiple = (base, step, n) => new Intl.NumberFormat('de-DE',{maximumFractionDigits:2}).format(Math.round((base + n*step)*100)/100);
export const UPGRADES = [
  {id:'coin',name:'Coin-Multiplikator',icon:'coin',base:45,growth:1.75,max:10,effect:n=>'×'+multiple(1,.2,n)+' Arena-Coins'},
  {id:'xp',name:'XP-Multiplikator',icon:'bolt',base:65,growth:1.75,max:10,effect:n=>'×'+multiple(1,.18,n)+' Arena-XP'},
  {id:'streak',name:'Serienbonus',icon:'flame',base:85,growth:1.8,max:8,effect:n=>'+'+n*2+' Coins je Serienstufe (ab 2)'},
  {id:'idle',name:'Coin-Reaktor',icon:'reactor',base:110,growth:1.95,max:8,effect:n=>n*2+' Coins / Min.'},
  {id:'boost',name:'Reaktor-Verstärker',icon:'bolt',base:180,growth:2,max:6,requires:'idle',effect:n=>'×'+multiple(1,.5,n)+' Reaktorleistung'},
  {id:'training',name:'Auto-Training',icon:'target',base:150,growth:1.95,max:6,effect:n=>n ? 'Simulation alle '+(60-5*(n-1))+' Sek.' : 'Inaktiv'},
  {id:'cards',name:'Karten-Designs',icon:'stack',base:100,growth:1.9,max:3,effect:n=>['Standard','Kobalt','Solar','Holografisch'][n]},
  {id:'fx',name:'Kampfeffekte',icon:'spark',base:120,growth:1.9,max:3,effect:n=>['Impuls','Schockwelle','Nova','Aurora'][n]}
];
export const THEMES = Array.from({length:4},(_,n)=>UPGRADES[6].effect(n));
export const EFFECTS = Array.from({length:4},(_,n)=>UPGRADES[7].effect(n));
export const OFFLINE_LIMIT = 4*60*60;
