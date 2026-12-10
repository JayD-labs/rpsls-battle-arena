import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh,restore,startMatch,buy,purchasePlan,purchaseQuote,cost,UPGRADES,FIGURES,outcome} from '../public/engine.js';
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
  const s=fresh();s.wins=30;s.run.wins=30;s.xp=4000;
  for(let i=0;i<4;i++){assert.equal(startMatch(s,'casual',i),true);assert.equal(s.rival,i);assert.equal(restore(JSON.parse(JSON.stringify(s))).rival,i);assert.ok(restore(s).match);}
  assert.equal(startMatch(fresh(),'casual',0),false);
});

test('fixed five never falls back to maximum affordable or exceeds the level cap',()=>{
  const s=fresh();s.up.coin=3;s.coins=2282;
  const u=UPGRADES.find(x=>x.id==='coin');
  const total=Array.from({length:5},(_,i)=>cost(u,3+i)).reduce((a,b)=>a+b,0);
  const quote=purchaseQuote(s,'coin',5);
  assert.deepEqual(quote,{count:5,total,shortfall:total-2282,reason:'funds'});
  assert.equal(purchasePlan(s,'coin',100).count,4);
  assert.equal(buy(s,'coin',5),false);assert.equal(s.up.coin,3);assert.equal(s.coins,2282);
  s.coins=total;assert.equal(buy(s,'coin',5).count,5);assert.equal(s.up.coin,8);
  s.coins=100000;assert.equal(purchaseQuote(s,'coin',5).reason,'limit');
  assert.equal(buy(s,'coin',5),false);assert.equal(buy(s,'coin',100).count,2);
});
test('single and cosmetic purchases stay single; maximum can be unaffordable',()=>{
  const s=fresh();assert.equal(purchaseQuote(s,'coin',100).reason,'funds');
  assert.equal(purchaseQuote(s,'coin',100).shortfall,45);
  s.coins=1000;assert.equal(buy(s,'cards',5).count,1);assert.equal(s.up.cards,1);
  assert.equal(buy(s,'coin',1).count,1);
});
