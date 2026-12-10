import {MAX_PRESTIGE} from './prestige-config.js';
// Canonical lifetime counters retain their v1 field names for compatibility.
export const freshRun=(count)=>({wins:0,losses:0,draws:0,playtime:0,rivalWins:Array(count).fill(0),cups:0,legacyBaseline:false});
export const freshPrestige=()=>({history:[],fastestSeconds:null,firstAt:null,lastAt:null});
const finite=(v,max=1e10)=>Number.isFinite(v)?Math.max(0,Math.min(max,v)):0;
const int=(v,max=1e10)=>Math.floor(finite(v,max));
export function restoreStatistics(s,raw,level){
  const legacy=raw.version===1, source=legacy?raw:raw.run??{};
  s.run=freshRun(s.rivalWins.length);
  for(const key of ['wins','losses','draws'])s.run[key]=int(source[key],s[key]);
  s.run.legacyBaseline=legacy?Boolean(raw.progress?.prestige>0):source.legacyBaseline===true;
  s.run.playtime=legacy&&s.run.legacyBaseline?0:finite(source.playtime,s.playtime);
  let left=s.run.wins;
  s.run.rivalWins=s.rivalWins.map((total,i)=>{const n=int(source.rivalWins?.[i],Math.min(total,left));left-=n;return n;});
  s.run.cups=int(legacy?raw.progress?.cups:source.cups);
  s.lifetime={highestLevel:Math.max(level,int(raw.lifetime?.highestLevel))};
  const data=raw.prestigeData;
  s.prestigeData=freshPrestige();
  if(!legacy&&data&&typeof data==='object'){
    const seen=new Set();
    s.prestigeData.history=(Array.isArray(data.history)?data.history:[]).filter(row=>row&&Number.isInteger(row.stage)&&row.stage>0&&row.stage<=MAX_PRESTIGE&&Number.isFinite(row.at)&&row.at>=0&&!seen.has(row.stage)&&(seen.add(row.stage),true)).sort((a,b)=>a.stage-b.stage).slice(-MAX_PRESTIGE).map(row=>({stage:row.stage,at:row.at,seconds:row.seconds===null?null:finite(row.seconds),wins:int(row.wins),level:int(row.level),coins:int(row.coins)}));
    for(const key of ['firstAt','lastAt','fastestSeconds'])if(Number.isFinite(data[key])&&data[key]>=0)s.prestigeData[key]=data[key];
  }
}
export function recordRunRound(s,result){
  const key=result===1?'wins':result===-1?'losses':'draws';
  s.run[key]++;
  if(result===1)s.run.rivalWins[s.rival]++;
}

/** Read-only projections of canonical fields; do not persist a duplicate copy. */
export const currentRun=s=>({coins:s.coins,xp:s.xp,upgrades:Object.fromEntries(Object.entries(s.up).filter(([id])=>!['cards','fx'].includes(id))),points:s.progress.points,streak:s.streak,rival:s.rival,match:s.match?{...s.match}:null,...s.run,rivalWins:[...s.run.rivalWins]});
export const lifetimeStatistics=s=>({wins:s.wins,losses:s.losses,draws:s.draws,earned:s.earned,playtime:s.playtime,bestStreak:s.bestStreak,highestLevel:s.lifetime.highestLevel,highestRankPoints:s.progress.peak,rivalWins:[...s.rivalWins],cups:s.progress.cups,rivalStats:s.progress.rivalStats.map(row=>({...row})),figureStats:s.progress.figureStats.map(row=>({...row})),rankWins:s.progress.rankWins,rankLosses:s.progress.rankLosses,achievements:[...s.achievements]});
