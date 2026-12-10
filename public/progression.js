// Local progression, no backend.
import {RIVALS} from './game/rules.js';
import {MAX_PRESTIGE} from './game/prestige-config.js';
import {PRESTIGE_REWARDS,hasPrestigeReward} from './game/prestige-rewards.js';
const MAX=1e10;
const int=(x,max=MAX)=>Number.isFinite(x)?Math.max(0,Math.min(max,Math.floor(x))):0;
export const RANKS=[['Bronze',0,'#cd9468'],['Silber',100,'#c0cbd9'],['Gold',250,'#f5ca62'],['Platin',500,'#81d7cb'],['Diamant',900,'#8bbdff'],['Legende',1500,'#ce9afc']];
export const STAGE_RP=[25,30,35,40];
export const CUP_BONUS_RP=70;
export const CUP_RP=STAGE_RP.reduce((sum,n)=>sum+n,0)+CUP_BONUS_RP;
export const CUP_LOSS_RP=15;
export const CUPS={
  classic:{name:'Classic',rivals:[0,1,2,3],stage:[25,30,35,40],bonus:70,points:200,loss:15,coins:500,xp:250,unlock:3},
  sprint:{name:'Sprint',rivals:[0,1],stage:[15,20],bonus:15,points:50,loss:0,coins:150,xp:100,unlock:1},
  elite:{name:'Elite',rivals:[4,5,6,7],stage:[55,65,75,85],bonus:120,points:400,loss:10,coins:1800,xp:900,unlock:7},
  phantom:{name:'Shadow Circuit',rivals:[1,3,8],stage:[35,45,60],bonus:60,points:200,loss:15,coins:900,xp:450,unlock:8},
  nexus:{name:'Nexus Trials',rivals:[3,8,9,10],stage:[40,50,65,75],bonus:70,points:300,loss:15,coins:1600,xp:800,unlock:10},
  infinity:{name:'Infinity Gauntlet',rivals:[8,9,10,11,12],stage:[55,65,75,85,100],bonus:120,points:500,loss:15,coins:2800,xp:1400,unlock:12}
};
export const cupFor=m=>CUPS[m?.cup]??CUPS.classic;
export const cupFinal=(m,rival)=>cupFor(m).rivals.at(-1)===rival;
export const weekKey=(now=Date.now())=>{const d=new Date(now);d.setDate(d.getDate()-(d.getDay()+6)%7);return localDay(d.getTime());};
export const WEEKLY_TASKS=[{kind:'round',goal:150,coins:500,xp:300},{kind:'win',goal:75,coins:750,xp:400},{kind:'variety',goal:5,coins:400,xp:250}];
const newWeekly=week=>({week,counts:[0,0,0],figures:[]});
export const rankInfo=points=>RANKS.findLast(r=>points>=r[1])||RANKS[0];
export const localDay=(now=Date.now())=>{const d=new Date(now);return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');};
const dayIndex=day=>Math.floor(Date.parse(day+'T00:00:00Z')/86400000);
export function dailyTasks(day){
  const n=dayIndex(day),mod=(x,m)=>((x%m)+m)%m;
  return [{kind:'round',goal:12+mod(n,3)*3,coins:40,xp:25},{kind:'win',goal:6+mod(n,4),coins:60,xp:35},{kind:'figure',figure:mod(n,5),goal:3,coins:50,xp:30}];
}
const newDaily=day=>({day,counts:[0,0,0]});
const stat=()=>({rounds:0,wins:0,losses:0,draws:0});
export function freshProgress(now){
  return {daily:newDaily(localDay(now)),dailyCompleted:0,weekly:newWeekly(weekKey(now)),weeklyCompleted:0,prestige:0,points:0,peak:0,rankWins:0,rankLosses:0,cups:0,rivalStats:Array.from({length:RIVALS.length},stat),figureStats:Array.from({length:5},stat),matchHistory:[],profile:{name:'Herausforderer',avatar:'crest',title:'rookie',frame:'standard'}};
}
export function syncDaily(p,now){
  const today=localDay(now);
  let changed=false;
  if(today>p.daily.day){p.daily=newDaily(today);changed=true;}
  const week=weekKey(now);if(week>p.weekly.week){p.weekly=newWeekly(week);changed=true;}
  return changed;
}
export function recordRound(p,rival,figure,result,now){
  syncDaily(p,now);
  for(const row of [p.rivalStats[rival],p.figureStats[figure]]){row.rounds++;row[result===1?'wins':result===-1?'losses':'draws']++;}
  const done=[];
  dailyTasks(p.daily.day).forEach((task,i)=>{
    const hit=task.kind==='round'||(result===1&&(task.kind==='win'||task.figure===figure));
    if(hit&&p.daily.counts[i]<task.goal){p.daily.counts[i]++;if(p.daily.counts[i]===task.goal){done.push(task);p.dailyCompleted++;}}
  });
  const w=p.weekly;
  if(result===1&&!w.figures.includes(figure))w.figures.push(figure);
  WEEKLY_TASKS.forEach((task,i)=>{
    const hit=task.kind==='round'||result===1;
    if(hit&&w.counts[i]<task.goal){w.counts[i]=task.kind==='variety'?Math.min(task.goal,w.figures.length):w.counts[i]+1;if(w.counts[i]===task.goal){done.push(task);p.weeklyCompleted++;}}
  });
  return done;
}
export function recordMatch(p,m,rival,won,now,forfeit=false){
  const mode=m.mode||'casual';let delta=0;
  // Stage wins are provisional. Only the final stage credits RP.
  const cup=cupFor(m),final=cupFinal(m,rival);
  if(mode==='tournament'&&(!won||final)){
    const before=p.points;p.points=int(before+(won?cup.points:-cup.loss));delta=p.points-before;p.peak=Math.max(p.peak,p.points);
    if(won)p.rankWins++;else p.rankLosses++;
  }
  p.matchHistory.unshift({mode,rival,won,player:m.player,bot:m.bot,draws:m.draws,at:now,delta,forfeit,...(m.cup?{cup:m.cup}:{})});
  p.matchHistory=p.matchHistory.slice(0,40);
  if(mode==='tournament'&&final&&won)p.cups++;
  return delta;
}
export const COSMETICS={
  avatar:[['crest','Arena-Wappen',()=>true,'Standard'],['scissors','Schere',s=>s.wins>=5,'5 Siege'],['rock','Stein',s=>s.wins>=5,'5 Siege'],['paper','Papier',s=>s.wins>=5,'5 Siege'],['lizard','Echse',s=>s.wins>=10,'10 Siege'],['spock','Spock',s=>s.wins>=10,'10 Siege'],['rival-3','NOVA',s=>s.progress.cups>=1,'1 Turniersieg'],...RIVALS.slice(4).map((r,i)=>['rival-'+(i+4),r.name,s=>s.rivalWins[i+4]>=r.goal,r.goal+' Siege gegen '+r.name])],
  title:[['rookie','Herausforderer',()=>true,'Standard'],['veteran','Arena-Veteran',s=>s.wins>=100,'100 Siege'],['daily','Missionsjäger',s=>s.progress.dailyCompleted>=15,'15 Missionen'],['gold','Goldkämpfer',s=>s.progress.peak>=250,'Gold-Rang erreicht'],['champion','Champion',s=>s.progress.cups>=1,'1 Turniersieg'],['ascended','Aufgestiegen',s=>s.progress.prestige>=1,'1 Prestige'],['weekly','Wochenheld',s=>s.progress.weeklyCompleted>=10,'10 Wochenmissionen']],
  frame:[['standard','Standard',()=>true,'Standard'],['emerald','Smaragd',s=>s.wins>=10,'10 Siege'],['gold','Gold',s=>s.progress.peak>=250,'Gold-Rang erreicht'],['nova','Nova',s=>s.progress.cups>=1,'1 Turniersieg'],['titan','Titan',s=>s.rivalWins[6]>=40,'TITAN bezwingen'],['omega','Omega',s=>s.rivalWins[7]>=60,'OMEGA bezwingen']]
};
for(const r of PRESTIGE_REWARDS){
  for(const key of ['avatar','title','frame'])COSMETICS[key].push([r.id,r.title,s=>hasPrestigeReward(s,r.id),'Prestige '+r.stage]);
}
export function setProfile(s,key,value){
  if(key==='name'){s.progress.profile.name=String(value).trim().replace(/[\u0000-\u001f\u007f]/g,'').slice(0,24)||'Herausforderer';return true;}
  if(!Object.hasOwn(COSMETICS,key)||!COSMETICS[key].some(([id,,check])=>id===value&&check(s)))return false;
  s.progress.profile[key]=value;return true;
}
export function restoreProgress(s,raw,now){
  const p=freshProgress(now);s.progress=p;
  if(!raw||typeof raw!=='object'||Array.isArray(raw))return;
  for(const k of ['dailyCompleted','weeklyCompleted','prestige','points','peak','rankWins','rankLosses','cups'])p[k]=int(raw[k]);
  p.peak=Math.max(p.peak,p.points);p.prestige=Math.min(MAX_PRESTIGE,p.prestige);
  if(raw.weekly?.week===weekKey(now)){const w=raw.weekly;p.weekly={week:w.week,counts:WEEKLY_TASKS.map((t,i)=>int(w.counts?.[i],t.goal)),figures:Array.isArray(w.figures)?[...new Set(w.figures.filter(i=>Number.isInteger(i)&&i>=0&&i<5))]:[]};p.weekly.counts[2]=p.weekly.figures.length;}
  const day=raw.daily?.day;
  if(typeof day==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(day)&&Number.isFinite(dayIndex(day))&&day>=p.daily.day&&day<=localDay(now)){
    p.daily={day,counts:dailyTasks(day).map((task,i)=>int(raw.daily.counts?.[i],task.goal))};
  }
  for(const [key,len] of [['rivalStats',RIVALS.length],['figureStats',5]]){
    const left={wins:s.wins,losses:s.losses,draws:s.draws};
    p[key]=Array.from({length:len},(_,i)=>{
      const r=raw[key]?.[i];const values={};for(const field of ['wins','losses','draws']){values[field]=int(r?.[field],left[field]);left[field]-=values[field];}
      return {rounds:values.wins+values.losses+values.draws,...values};
    });
  }
  if(Array.isArray(raw.matchHistory))p.matchHistory=raw.matchHistory.filter(m=>m&&['casual','tournament'].includes(m.mode)&&Number.isInteger(m.rival)&&m.rival>=0&&m.rival<RIVALS.length&&typeof m.won==='boolean'&&Number.isFinite(m.at)).slice(0,40).map(m=>({mode:m.mode,rival:m.rival,won:m.won,player:int(m.player,3),bot:int(m.bot,3),draws:int(m.draws),at:m.at,delta:Number.isFinite(m.delta)?Math.max(-15,Math.min(500,Math.trunc(m.delta))):0,forfeit:m.forfeit===true,...(Object.hasOwn(CUPS,m.cup)?{cup:m.cup}:{})}));
  for(const k of ['name','avatar','title','frame'])if(typeof raw.profile?.[k]==='string')setProfile(s,k,raw.profile[k]);
}
