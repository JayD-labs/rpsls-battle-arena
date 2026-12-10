import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh,restore,play,advance,chooseRival,RIVALS,unlocked,levelInfo,buy,canPrestige,prestige,rounds} from '../public/engine.js';
import {acquireSessionLock} from '../public/game/session-lock.js';
test('unavailable or rejected Web Locks fail closed',async()=>{
  assert.equal(await acquireSessionLock(undefined),'unsupported');
  assert.equal(await acquireSessionLock({request:()=>Promise.reject(Error('denied'))}),'unsupported');
  assert.equal(await acquireSessionLock({request:()=>{throw Error('denied')}}),'unsupported');
  assert.equal(await acquireSessionLock({request:(name,opts,fn)=>Promise.resolve(fn(null))}),'read-only');
});
test('three seeded long playthroughs reach endgame and prestige without economy deadlocks',()=>{
  for(let seed of [13,73,137]){
    let now=Date.UTC(2026,0,1),s=fresh(now),unlocks=[],prestiged=false;
    const rng=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2**32;};
    for(let i=0;i<3500;i++){
      now+=4000;advance(s,now,true,rng);
      // Select the earliest unlocked rival not yet defeated, then the strongest unlocked one.
      const open=RIVALS.map((r,j)=>unlocked(s,j)?j:-1).filter(j=>j>=0);
      s.rival=open.find(j=>s.run.rivalWins[j]<RIVALS[j].goal)??open.at(-1);
      const bot=chooseRival(s.rival,s.history,rng),player=Math.floor(rng()*5);
      const before=s.coins;const r=play(s,player,bot,now);assert.equal(r.rewards.total,s.coins-before);
      for(const id of ['coin','xp','idle','boost','training','streak','offline'])if(s.up[id]<(prestiged?10:4))buy(s,id);
      for(const j of open)if(unlocks[j]===undefined)unlocks[j]=i+1;
      if(!prestiged&&canPrestige(s)){const wins=s.wins;assert.ok(prestige(s,now));assert.equal(s.wins,wins);assert.equal(s.xp,0);assert.equal(s.run.wins,0);prestiged=true;}
      if(i%100===0)s=restore(JSON.parse(JSON.stringify(s)),now);
      assert.ok(Number.isFinite(s.coins)&&s.coins>=0);
      const lv=levelInfo(s.xp);assert.ok(lv.current>=0&&lv.current<lv.need);
    }
    assert.equal(rounds(s),3500);assert.ok(unlocks.slice(0,8).every(Number.isFinite));
    assert.ok(unlocks[1]<150&&unlocks[7]<2500,'unlock progression '+unlocks.join(','));
    assert.ok(prestiged);assert.ok(s.rivalWins[7]>=RIVALS[7].goal);
    assert.ok(s.up.coin>0&&s.up.idle>0&&s.up.training>0);
    console.log('Balancing checkpoints:',unlocks.join(', '),'rounds; level',levelInfo(s.xp).level,'prestige',s.progress.prestige);
  }
});
