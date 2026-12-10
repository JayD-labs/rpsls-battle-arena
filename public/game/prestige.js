import {MAX_PRESTIGE,prestigeRequirements,coinMultiplier,xpMultiplier} from './prestige-config.js';
import {freshRun} from './statistics.js';
export const prestigeMultipliers=p=>({coins:coinMultiplier(p),xp:xpMultiplier(p)});
export function prestigeChecklist(s,level,rivals){
  const req=prestigeRequirements(s.progress.prestige);
  return [
    {id:'level',label:'Level',value:level,target:req.level},
    {id:'coins',label:'Battle Coins',value:s.coins,target:req.coins},
    {id:'wins',label:'Arena-Siege im Durchlauf',value:s.run.wins,target:req.wins},
    {id:'nova',label:'NOVA bezwingen',value:s.run.rivalWins[req.rival],target:rivals[req.rival].goal}
  ];
}
export const eligible=(s,level,rivals)=>s.progress.prestige<MAX_PRESTIGE&&prestigeChecklist(s,level,rivals).every(r=>r.value>=r.target);
export function resetRun(s,now,level,rivals,upgrades){
  if(!eligible(s,level,rivals))return false;
  const stage=s.progress.prestige+1,data=s.prestigeData;
  data.history.push({stage,at:now,seconds:s.run.legacyBaseline?null:s.run.playtime,wins:s.run.wins,level,coins:s.coins});
  data.firstAt??=now;data.lastAt=now;if(!s.run.legacyBaseline)data.fastestSeconds=data.fastestSeconds===null?s.run.playtime:Math.min(data.fastestSeconds,s.run.playtime);
  s.lifetime.highestLevel=Math.max(s.lifetime.highestLevel,level);
  s.progress.peak=Math.max(s.progress.peak,s.progress.points);
  s.progress.prestige=stage;s.progress.points=0;
  s.coins=0;s.xp=0;s.streak=0;s.rival=0;s.match=null;s.history=[];
  s.run=freshRun(rivals.length);
  for(const u of upgrades)if(!['cards','fx'].includes(u.id))s.up[u.id]=0;
  s.reactorBuffer=0;s.trainingClock=0;s.lastAt=now;
  return true;
}
