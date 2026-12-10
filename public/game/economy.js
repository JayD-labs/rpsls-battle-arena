import {coinMultiplier} from './prestige-config.js';
const multiple = (base, step, n) => new Intl.NumberFormat('de-DE',{maximumFractionDigits:2}).format(Math.round((base + n*step)*100)/100);
export const UPGRADES = [
  {id:'coin',name:'Coin-Multiplikator',icon:'coin',base:45,growth:1.58,max:10,effect:n=>'×'+multiple(1,.2,n)+' Arena-Coins'},
  {id:'xp',name:'XP-Multiplikator',icon:'bolt',base:65,growth:1.58,max:10,effect:n=>'×'+multiple(1,.18,n)+' Arena-XP'},
  {id:'streak',name:'Serienbonus',icon:'flame',base:85,growth:1.65,max:8,effect:n=>'+'+n*2+' Coins je Serienstufe (ab 2)'},
  {id:'idle',name:'Coin-Reaktor',icon:'reactor',base:110,growth:1.72,max:8,effect:n=>n*2+' Coins / Min.'},
  {id:'boost',name:'Reaktor-Verstärker',icon:'bolt',base:180,growth:1.75,max:6,requires:'idle',effect:n=>'×'+multiple(1,.5,n)+' Reaktorleistung'},
  {id:'training',name:'Auto-Training',icon:'target',base:150,growth:1.65,max:6,effect:n=>n ? 'Simulation alle '+(45-6*(n-1))+' Sek.' : 'Inaktiv'},
  {id:'cards',name:'Karten-Designs',icon:'stack',base:100,growth:1.9,max:3,effect:n=>['Standard','Kobalt','Solar','Holografisch'][n]},
  {id:'fx',name:'Kampfeffekte',icon:'spark',base:120,growth:1.9,max:3,effect:n=>['Impuls','Schockwelle','Nova','Aurora'][n]}
];
UPGRADES.push({id:'offline',name:'Offline-Speicher',icon:'clock',base:250,growth:1.7,max:4,requires:'idle',effect:n=>(4+2*n)+' Std. Offline-Ertrag'});
export const THEMES = Array.from({length:4},(_,n)=>UPGRADES[6].effect(n));
export const EFFECTS = Array.from({length:4},(_,n)=>UPGRADES[7].effect(n));
export const OFFLINE_LIMIT = 4*60*60;

export const offlineLimit=s=>OFFLINE_LIMIT+(s.up.offline??0)*2*3600;
export const prestigeMultiplier=s=>coinMultiplier(s.progress.prestige??0);
export const upgradeGain=(s,u)=>{const n=s.up[u.id];if(n>=u.max)return '';const pct=(a,b)=>a?('+'+Math.round((b/a-1)*100)+' %'): 'Aktiviert';switch(u.id){case 'coin':return pct(1+.2*n,1+.2*(n+1))+' Arena-Coins';case 'xp':return pct(1+.18*n,1+.18*(n+1))+' Arena-XP';case 'idle':return '+'+(2*(1+s.up.boost*.5)*prestigeMultiplier(s)).toLocaleString('de-DE',{maximumFractionDigits:2})+' Coins/Min.';case 'boost':return '+'+(s.up.idle*prestigeMultiplier(s)).toLocaleString('de-DE',{maximumFractionDigits:2})+' Coins/Min.';case 'offline':return '+2 Std. Offline-Ertrag';case 'streak':return '+2 Coins je Serienstufe';case 'training':return n?'+6 Sek. schneller':'Auto-Training aktivieren';default:return '';}};
