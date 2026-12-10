// Local progression, no backend.
const MAX=1e10;
const int=(x,max=MAX)=>Number.isFinite(x)?Math.max(0,Math.min(max,Math.floor(x))):0;
export const RANKS=[['Bronze',0,'#cd9468'],['Silber',100,'#c0cbd9'],['Gold',250,'#f5ca62'],['Platin',500,'#81d7cb'],['Diamant',900,'#8bbdff'],['Legende',1500,'#ce9afc']];
export const STAGE_RP=[25,30,35,40];
export const CUP_BONUS_RP=70;
export const CUP_RP=STAGE_RP.reduce((sum,n)=>sum+n,0)+CUP_BONUS_RP;
export const CUP_LOSS_RP=15;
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
  return {daily:newDaily(localDay(now)),dailyCompleted:0,points:0,peak:0,rankWins:0,rankLosses:0,cups:0,rivalStats:Array.from({length:4},stat),figureStats:Array.from({length:5},stat),matchHistory:[],profile:{name:'Herausforderer',avatar:'crest',title:'rookie',frame:'standard'}};
}
export function syncDaily(p,now){
  const today=localDay(now);
  if(today>p.daily.day){p.daily=newDaily(today);return true;}
  return false;
}
export function recordRound(p,rival,figure,result,now){
  syncDaily(p,now);
  for(const row of [p.rivalStats[rival],p.figureStats[figure]]){row.rounds++;row[result===1?'wins':result===-1?'losses':'draws']++;}
  const done=[];
  dailyTasks(p.daily.day).forEach((task,i)=>{
    const hit=task.kind==='round'||(result===1&&(task.kind==='win'||task.figure===figure));
    if(hit&&p.daily.counts[i]<task.goal){p.daily.counts[i]++;if(p.daily.counts[i]===task.goal){done.push(task);p.dailyCompleted++;}}
  });
  return done;
}
export function recordMatch(p,m,rival,won,now,forfeit=false){
  const mode=m.mode||'casual';let delta=0;
  // Stage wins are provisional. Only the final stage credits RP.
  if(mode==='tournament'&&(!won||rival===3)){
    const before=p.points;p.points=int(before+(won?CUP_RP:-CUP_LOSS_RP));delta=p.points-before;p.peak=Math.max(p.peak,p.points);
    if(won)p.rankWins++;else p.rankLosses++;
  }
  p.matchHistory.unshift({mode,rival,won,player:m.player,bot:m.bot,draws:m.draws,at:now,delta,forfeit});
  p.matchHistory=p.matchHistory.slice(0,40);
  if(mode==='tournament'&&rival===3&&won)p.cups++;
  return delta;
}
export const COSMETICS={
  avatar:[['crest','Arena-Wappen',()=>true,'Standard'],['scissors','Schere',s=>s.wins>=5,'5 Siege'],['rock','Stein',s=>s.wins>=5,'5 Siege'],['paper','Papier',s=>s.wins>=5,'5 Siege'],['lizard','Echse',s=>s.wins>=10,'10 Siege'],['spock','Spock',s=>s.wins>=10,'10 Siege'],['rival-3','NOVA',s=>s.progress.cups>=1,'1 Turniersieg']],
  title:[['rookie','Herausforderer',()=>true,'Standard'],['veteran','Arena-Veteran',s=>s.wins>=100,'100 Siege'],['daily','Missionsjäger',s=>s.progress.dailyCompleted>=15,'15 Missionen'],['gold','Goldkämpfer',s=>s.progress.peak>=250,'Gold-Rang erreicht'],['champion','Champion',s=>s.progress.cups>=1,'1 Turniersieg']],
  frame:[['standard','Standard',()=>true,'Standard'],['emerald','Smaragd',s=>s.wins>=10,'10 Siege'],['gold','Gold',s=>s.progress.peak>=250,'Gold-Rang erreicht'],['nova','Nova',s=>s.progress.cups>=1,'1 Turniersieg']]
};
export function setProfile(s,key,value){
  if(key==='name'){s.progress.profile.name=String(value).trim().replace(/[\u0000-\u001f\u007f]/g,'').slice(0,24)||'Herausforderer';return true;}
  if(!Object.hasOwn(COSMETICS,key)||!COSMETICS[key].some(([id,,check])=>id===value&&check(s)))return false;
  s.progress.profile[key]=value;return true;
}
export function restoreProgress(s,raw,now){
  const p=freshProgress(now);s.progress=p;
  if(!raw||typeof raw!=='object')return;
  for(const k of ['dailyCompleted','points','peak','rankWins','rankLosses','cups'])p[k]=int(raw[k]);
  p.peak=Math.max(p.peak,p.points);
  const day=raw.daily?.day;
  if(typeof day==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(day)&&Number.isFinite(dayIndex(day))&&day>=p.daily.day&&day<=localDay(now)){
    p.daily={day,counts:dailyTasks(day).map((task,i)=>int(raw.daily.counts?.[i],task.goal))};
  }
  for(const [key,len] of [['rivalStats',4],['figureStats',5]])p[key]=Array.from({length:len},(_,i)=>{
    const r=raw[key]?.[i],wins=int(r?.wins),losses=int(r?.losses),draws=int(r?.draws);return {rounds:wins+losses+draws,wins,losses,draws};
  });
  if(Array.isArray(raw.matchHistory))p.matchHistory=raw.matchHistory.filter(m=>m&&['casual','tournament'].includes(m.mode)&&Number.isInteger(m.rival)&&m.rival>=0&&m.rival<4&&typeof m.won==='boolean'&&Number.isFinite(m.at)).slice(0,40).map(m=>({mode:m.mode,rival:m.rival,won:m.won,player:int(m.player,3),bot:int(m.bot,3),draws:int(m.draws),at:m.at,delta:Number.isFinite(m.delta)?Math.max(-15,Math.min(CUP_RP,Math.trunc(m.delta))):0,forfeit:m.forfeit===true}));
  for(const k of ['name','avatar','title','frame'])if(typeof raw.profile?.[k]==='string')setProfile(s,k,raw.profile[k]);
}
