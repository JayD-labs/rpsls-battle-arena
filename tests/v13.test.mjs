import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh,restore,startMatch,buy,purchasePlan,cost,UPGRADES,FIGURES,outcome} from '../public/engine.js';
test('all 25 matchups remain symmetric and balanced',()=>{
  for(let i=0;i<5;i++){
    const results=FIGURES.map((_,j)=>outcome(i,j));
    assert.equal(results.filter(x=>x===1).length,2);
    assert.equal(results.filter(x=>x===-1).length,2);
    assert.equal(results[i],0);
    for(let j=0;j<5;j++)assert.equal(outcome(i,j)+outcome(j,i),0);
  }
});
test('bulk purchases charge exact cumulative price and cap the level',()=>{
  const s=fresh();s.coins=100000;
  const u=UPGRADES.find(x=>x.id==='coin');
  const expected=Array.from({length:5},(_,i)=>cost(u,i)).reduce((a,b)=>a+b,0);
  assert.deepEqual(purchasePlan(s,'coin',5),{count:5,total:expected});
  assert.equal(buy(s,'coin',5).count,5);
  // Milestones may add coins; the reported purchase price stays exact.
  assert.equal(s.up.coin,5);
  assert.equal(buy(s,'coin',100).count,5);
  assert.equal(s.up.coin,10);
  assert.equal(buy(s,'coin',1),false);
  assert.equal(buy(s,'boost',100),false);
});
test('best-of-five uses chosen unlocked rival and restores old-format match',()=>{
  const s=fresh();s.wins=30;s.xp=4000;
  for(let i=0;i<4;i++){assert.equal(startMatch(s,'casual',i),true);assert.equal(s.rival,i);assert.equal(restore(JSON.parse(JSON.stringify(s))).rival,i);assert.ok(restore(s).match);}
  assert.equal(startMatch(fresh(),'casual',0),false);
});
