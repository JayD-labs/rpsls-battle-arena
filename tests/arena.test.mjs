import {test} from 'node:test';
import assert from 'node:assert/strict';
import {FIGURES,RIVALS,UPGRADES,ACHIEVEMENTS,fresh,outcome,reason,chooseRival,buy,cost,play,advance,restore,milestones,unlocked,levelInfo,OFFLINE_LIMIT,startMatch,matchFinished} from '../public/engine.js';

test('alle 25 Paare stimmen mit den zehn RPSLS-Regeln überein',()=>{
  const matrix=[[0,-1,1,1,-1],[1,0,-1,1,-1],[-1,1,0,-1,1],[-1,-1,1,0,1],[1,1,-1,-1,0]];
  for(let player=0;player<5;player++) for(let bot=0;bot<5;bot++){
    assert.equal(outcome(player,bot),matrix[player][bot]);
    assert.match(reason(player,bot),new RegExp(outcome(player,bot)>0?'^'+FIGURES[player].name:outcome(player,bot)<0?'^'+FIGURES[bot].name:'^Beide wählen'));
  }
});

test('alle Gegnerstrategien wählen gültige Züge und treffen sinnvolle Konter',()=>{
  assert.deepEqual(Array.from({length:5},(_,i)=>chooseRival(0,[],()=>i/5)),[0,1,2,3,4]);
  for(let tier=1;tier<RIVALS.length;tier++){
    const constant=Array(40).fill(1);
    assert.equal(outcome(chooseRival(tier,constant,()=>.6),1),1);
    const sequence=Array.from({length:79},(_,i)=>i%5);
    if(tier>=2&&tier<=3) assert.equal(outcome(chooseRival(tier,sequence,()=>.6),4),1);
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

test('alle Upgrades, steigende Kosten, Voraussetzungen und Kaufgrenzen',()=>{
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
  Object.assign(s,{wins:5000,earned:10000,xp:50000,draws:20,bestStreak:10,passiveEarned:500,trainingRounds:25,rivalWins:RIVALS.map(r=>r.goal),figureWins:[1,1,1,1,1]});
  Object.assign(s.up,{cards:3,training:6,boost:2});s.progress.weeklyCompleted=10;s.progress.prestige=100;s.run.wins=s.wins;s.run.rivalWins=RIVALS.map(r=>r.goal);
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
  for(let i=0;i<3;i++) result=advance(s,s.lastAt+15000,true,()=>++samples===1?0:.45);
  assert.equal(result.trained,1);assert.equal(samples,2);assert.equal(s.trainingRounds,1);
  assert.equal(s.wins,0);assert.equal(s.xp,4);assert.equal(s.playtime,45);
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

test('Rundenbelohnung enthält jeden tatsächlich gutgeschriebenen Coin und XP',()=>{
  const s=fresh();
  for(let i=0;i<15;i++){
    const coins=s.coins,xp=s.xp;
    const r=play(s,0,2);
    assert.equal(r.rewards.total,s.coins-coins);
    assert.equal(r.xpTotal,s.xp-xp);
    const {round,rival,level,achievements,missions,tournament,total}=r.rewards;
    assert.equal(round+rival+level+achievements+missions+tournament,total);
    if(i===4){assert.equal(round,17);assert.equal(rival,30);assert.ok(achievements>0);}
    if(i===5) assert.equal(rival,0);
  }
  for(const bot of [0,1]){
    const before=s.coins,r=play(s,0,bot);
    assert.equal(r.rewards.total,s.coins-before);
  }
  s.coins=1e10-1;
  const r=play(s,0,2);
  assert.deepEqual(r.rewards,{round:1,rival:0,missions:0,tournament:0,level:0,achievements:0,total:1});
});
test('Best-of-5 gegen VEX: Freischaltung, Remis, Sieg, Ende und JSON-Rundreise',()=>{
  const s=fresh();
  assert.equal(startMatch(s),false);
  for(let i=0;i<15;i++) play(s,0,2);
  assert.equal(startMatch(s),true);
  assert.equal(s.rival,1);
  play(s,0,0);play(s,0,2);play(s,0,1);
  assert.deepEqual(s.match,{player:1,bot:1,draws:1});
  assert.equal(matchFinished(s.match),false);
  const restored=restore(JSON.parse(JSON.stringify(s)));
  assert.deepEqual(restored.match,s.match);
  play(restored,0,2);play(restored,0,2);
  assert.equal(matchFinished(restored.match),true);
  const before=restored.coins;
  assert.throws(()=>play(restored,0,2));
  assert.equal(restored.coins,before);
  assert.equal(startMatch(restored),true);
  assert.deepEqual(restored.match,{player:0,bot:0,draws:0});
  for(let i=0;i<3;i++) play(restored,0,1);
  assert.equal(matchFinished(restored.match),true);
  assert.equal(restored.match.bot,3);
  assert.equal(restore({...restored,match:{player:3,bot:3,draws:0}}).match,null);
  const old={...restored};delete old.match;
  assert.equal(restore(old).match,null);
});
