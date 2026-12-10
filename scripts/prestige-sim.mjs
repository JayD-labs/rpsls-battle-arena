import {fresh,restore,play,advance,buy,unlocked,RIVALS,canPrestige,prestige,chooseRival,levelInfo,production,offlineLimit,startMatch,nextTournament,matchFinished} from '../public/engine.js';
import {prestigeRequirements,coinMultiplier,xpMultiplier} from '../public/game/prestige-config.js';
import assert from 'node:assert/strict';
const stages=[0,1,3,5,10,25,50,100],strategies=['active','reactor','championship'];
const rows=[];
for(const stage of stages)for(const strategy of strategies)for(const initialSeed of [13,73,137]){
  let seed=initialSeed,now=Date.UTC(2026,0,1),s=fresh(now),round=0,offlineCoins=0,cups=0,firstNova=0,coinsAtReady=0,peakProduction=0,upgradeSpend=0;
  s.progress.prestige=stage;const rng=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2**32;};
  for(;round<6000&&!canPrestige(s);round++){
    now+=4000;advance(s,now,true,rng);
    if(strategy==='reactor'&&round>0&&round%150===0){now+=2*3600000;offlineCoins+=advance(s,now,false,rng).passive;}
    const open=RIVALS.map((_,i)=>i).filter(i=>unlocked(s,i));
    const needNova=open.includes(3)&&s.run.rivalWins[3]<RIVALS[3].goal;
    if(strategy==='championship'&&round%40===0&&!s.match&&!needNova&&unlocked(s,3))startMatch(s,'tournament',0,now,'classic');
    if(s.match&&matchFinished(s.match)){if(!nextTournament(s)){if(s.match.player===3)cups++;s.match=null;}}
    if(!s.match)s.rival=needNova?3:open.find(i=>s.run.rivalWins[i]<RIVALS[i].goal)??open.at(-1);
    const bot=chooseRival(s.rival,s.history,rng),player=Math.floor(rng()*5);
    play(s,player,bot,now);if(!firstNova&&s.run.rivalWins[3]>=RIVALS[3].goal)firstNova=round+1;
    const req=prestigeRequirements(stage);
    const order=strategy==='reactor'?['idle','boost','offline','training','coin','xp','streak']:['coin','xp','streak','idle','training','boost','offline'];
    if(s.coins<req.coins||levelInfo(s.xp).level<req.level||s.run.wins<req.wins){
      for(const id of order)if(s.up[id]<(strategy==='reactor'?5:4)&&s.coins>req.coins/10){const purchase=buy(s,id);if(purchase)upgradeSpend+=purchase.total;}
    }
    peakProduction=Math.max(peakProduction,production(s));
    if(round%100===0)s=restore(JSON.parse(JSON.stringify(s)),now);
    assert.ok(Number.isFinite(s.coins)&&s.coins>=0);
  }
  assert.ok(canPrestige(s),JSON.stringify({stage,strategy,seed:initialSeed,round,level:levelInfo(s.xp).level,wins:s.run.wins,coins:s.coins,nova:s.run.rivalWins[3]}));
  coinsAtReady=s.coins;rows.push({stage,strategy,seed:initialSeed,rounds:round,activeMinutes:+(s.run.playtime/60).toFixed(1),elapsedHours:+((now-Date.UTC(2026,0,1))/3600000).toFixed(2),wins:s.run.wins,level:levelInfo(s.xp).level,coins:coinsAtReady,earned:s.earned,upgradeSpend,upgrades:{...s.up},rankPoints:s.progress.points,firstNova,peakProduction,offlineCoins,cups:s.run.cups,training:s.trainingRounds,coinMultiplier:coinMultiplier(stage),xpMultiplier:xpMultiplier(stage)});
  assert.ok(prestige(s,now));assert.equal(s.xp,0);assert.equal(s.run.wins,0);assert.equal(s.progress.prestige,stage+1);
}
const mean=stage=>rows.filter(r=>r.stage===stage).reduce((sum,r)=>sum+r.rounds,0)/9;
assert.ok(mean(100)<mean(0)*0.75,'Late prestige must substantially accelerate runs');
console.log('PRESTIGE_SIMULATION_RESULTS '+JSON.stringify(rows));
for(const stage of stages){const group=rows.filter(r=>r.stage===stage);console.log(stage,group.map(r=>r.rounds).join(','),'rounds');}
