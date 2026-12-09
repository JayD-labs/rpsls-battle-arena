import {test} from 'node:test';
import assert from 'node:assert/strict';
import {FIGURES,RIVALS,UPGRADES,ACHIEVEMENTS,fresh,outcome,reason,chooseRival,buy,cost,play,advance,restore,milestones,unlocked,levelInfo,OFFLINE_LIMIT} from '../public/engine.js';

test('alle 25 Paare stimmen mit den zehn RPSLS-Regeln überein',()=>{
  const matrix=[[0,-1,1,1,-1],[1,0,-1,1,-1],[-1,1,0,-1,1],[-1,-1,1,0,1],[1,1,-1,-1,0]];
  for(let player=0;player<5;player++) for(let bot=0;bot<5;bot++){
    assert.equal(outcome(player,bot),matrix[player][bot]);
    assert.match(reason(player,bot),new RegExp(outcome(player,bot)>0?'^'+FIGURES[player].name:outcome(player,bot)<0?'^'+FIGURES[bot].name:'^Beide wählen'));
  }
});

test('alle Gegnerstrategien wählen gültige Züge und treffen sinnvolle Konter',()=>{
  assert.deepEqual(Array.from({length:5},(_,i)=>chooseRival(0,[],()=>i/5)),[0,1,2,3,4]);
  for(let tier=1;tier<4;tier++){
    const constant=Array(40).fill(1);
    assert.equal(outcome(chooseRival(tier,constant,()=>.6),1),1);
    const sequence=Array.from({length:79},(_,i)=>i%5);
    if(tier>=2) assert.equal(outcome(chooseRival(tier,sequence,()=>.6),4),1);
    for(const history of [[],[1,2,3],sequence,constant]){
      for(const draw of [0,.08,.2,.4,.6,.87,.999]){
        const move=chooseRival(tier,history,()=>draw);
        assert.ok(Number.isInteger(move)&&move>=0&&move<5);
      }
    }
  }
});

test('Runden, Auszahlung, Level, Serien und Gegnerfreischaltung bleiben konsistent',()=>{
  const s=fresh();
  assert.equal(unlocked(s,0),true); assert.equal(unlocked(s,1),false);
  let win;
  for(let i=0;i<5;i++) win=play(s,0,2);
  assert.equal(win.defeated,true);
  assert.equal(s.wins,5);assert.equal(s.bestStreak,5);
  assert.ok(s.achievements.includes('st5')&&s.achievements.includes('r0'));
  assert.ok(levelInfo(s.xp).level>=2);
  let count=0;
  while(!unlocked(s,1)&&count++<30) play(s,0,2);
  assert.ok(unlocked(s,1));
  assert.equal(play(s,0,2).defeated,false);
  const record=s.bestStreak;
  play(s,2,2);play(s,2,0);
  assert.equal(s.draws,1);assert.equal(s.losses,1);assert.equal(s.streak,0);assert.equal(s.bestStreak,record);
});

test('alle acht Upgrades, steigende Kosten, Voraussetzungen und Kaufgrenzen',()=>{
  const s=fresh();
  assert.equal(buy(s,'coin'),false);
  s.coins=5e8;
  assert.equal(buy(s,'boost'),false);
  for(const u of UPGRADES){
    for(let i=0;i<u.max;i++){
      const before=s.coins;
      const bought=buy(s,u.id);
      assert.ok(bought);
      assert.ok(cost(u,i+1)>cost(u,i));
      assert.equal(s.coins,before-cost(u,i)+ACHIEVEMENTS.filter(a=>bought.achievements.includes(a[1])).reduce((sum,a)=>sum+a[3],0));
    }
    assert.equal(buy(s,u.id),false);
  }
  assert.equal(s.settings.theme,3);assert.equal(s.settings.fx,3);assert.ok(s.coins>=0);
});

test('alle Abzeichen lösen aus und jedes zahlt nur einmal aus',()=>{
  const s=fresh();
  Object.assign(s,{wins:1000,earned:10000,xp:50000,draws:20,bestStreak:10,passiveEarned:500,trainingRounds:25,rivalWins:[5,8,12,15],figureWins:[1,1,1,1,1]});
  Object.assign(s.up,{cards:3,training:6,boost:2});
  const result=milestones(s);
  assert.equal(result.length,ACHIEVEMENTS.length);
  assert.ok(result.length>=20);
  assert.equal(s.coins,ACHIEVEMENTS.reduce((total,row)=>total+row[3],0));
  const balance=s.coins;
  assert.deepEqual(milestones(s),[]);assert.equal(s.coins,balance);
});

test('passive Produktion, Offline-Grenze und unabhängiges Auto-Training',()=>{
  const now=1000000, s=fresh(now);
  s.up.idle=1;s.up.boost=2;s.up.training=1;
  let result=advance(s,now+(OFFLINE_LIMIT+3600)*1000);
  assert.equal(result.passive,960);assert.equal(result.trained,0);
  assert.equal(advance(s,s.lastAt).passive,0);
  assert.equal(s.playtime,0);
  let samples=0;
  for(let i=0;i<4;i++) result=advance(s,s.lastAt+15000,true,()=>++samples===1?0:.45);
  assert.equal(result.trained,1);assert.equal(samples,2);assert.equal(s.trainingRounds,1);
  assert.equal(s.wins,0);assert.equal(s.xp,3);assert.equal(s.playtime,60);
});

test('Speicherformat, ungültige Daten und JSON-Rundreise',()=>{
  const now=1e6,s=fresh(now);
  play(s,0,2,now);
  s.settings.motion=false;s.settings.sound=true;s.playtime=13.3;
  assert.deepEqual(restore(JSON.parse(JSON.stringify(s)),now),s);
  assert.throws(()=>restore({version:0}));
  const bad=restore({...s,coins:-3,rival:999,history:[2,8,'1',-1],up:{coin:999,idle:0,boost:9},settings:{theme:99},lastAt:now+1},now);
  assert.equal(bad.coins,0);assert.equal(bad.rival,0);assert.equal(bad.up.coin,10);
  assert.deepEqual(bad.history,[2]);assert.equal(bad.up.boost,0);assert.equal(bad.settings.theme,0);assert.equal(bad.lastAt,now);
});
