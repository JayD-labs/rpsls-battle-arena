import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh,restore,play,advance,chooseRival,outcome,RIVALS,offlineLimit,canPrestige,prestige,startMatch,nextTournament,exitMatch,production,levelInfo} from '../public/engine.js';
import {WEEKLY_TASKS,weekKey,CUPS} from '../public/progression.js';
const now=new Date(2026,11,7,12).getTime();
const win=(s,p=0)=>play(s,p,[2,0,1,2,0][p],now);
test('all thirteen rivals have valid, causal choices; seeded random baseline',()=>{
  let seed=123456;const rng=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2**32;};
  for(let tier=0;tier<RIVALS.length;tier++){
    const history=[];let wins=0;
    for(let i=0;i<2000;i++){
      const bot=chooseRival(tier,history,rng);assert.ok(Number.isInteger(bot)&&bot>=0&&bot<5);
      const player=Math.floor(rng()*5);if([2,0,1,2,0][player]===bot||[3,3,4,4,1][player]===bot)wins++;
      history.push(player);if(history.length>80)history.shift();
    }
    assert.ok(wins>650&&wins<950,'random opponent baseline '+tier+': '+wins);
  }
});
test('weekly rewards once, reset on Monday, draws preserve streak',()=>{
  const s=fresh(now);
  win(s);play(s,0,0,now);assert.equal(s.streak,1);
  for(let i=0;i<150;i++)win(s,i%5);
  assert.deepEqual(s.progress.weekly.counts,WEEKLY_TASKS.map(t=>t.goal));
  assert.equal(s.progress.weeklyCompleted,3);
  assert.equal(restore(JSON.parse(JSON.stringify(s)),now).progress.weeklyCompleted,3);
  advance(s,now+7*86400000);assert.equal(s.progress.weekly.week,weekKey(now+7*86400000));assert.deepEqual(s.progress.weekly.counts,[0,0,0]);
});
test('prestige preserves long term records, resets run and grants reactor bonus',()=>{
  const s=fresh(now);s.xp=25000;s.wins=300;s.run.wins=300;s.rivalWins[3]=15;s.run.rivalWins[3]=15;s.coins=12000;s.earned=12000;s.up.idle=2;s.up.cards=2;s.settings.theme=2;s.up.offline=4;s.progress.points=500;
  assert.equal(offlineLimit(s),12*3600);assert.ok(canPrestige(s));assert.ok(prestige(s,now));
  assert.equal(s.coins,0);assert.equal(s.up.idle,0);assert.equal(s.up.cards,2);assert.equal(s.settings.theme,2);assert.equal(s.wins,300);assert.equal(s.xp,0);assert.equal(s.progress.points,0);assert.equal(s.progress.peak,500);assert.equal(s.run.wins,0);
  s.up.idle=1;assert.equal(production(s),3);assert.equal(restore(s,now).progress.prestige,1);
});
test('sprint and elite persist across stages and credit only final',()=>{
  for(const id of ['sprint','elite']){
    let s=fresh(now);s.xp=50000;s.wins=350;s.run.wins=350;
    const c=CUPS[id];assert.ok(startMatch(s,'tournament',0,now,id));
    for(let i=0;i<c.rivals.length;i++){
      assert.equal(s.rival,c.rivals[i]);for(let k=0;k<3;k++)win(s);
      assert.equal(s.progress.points,i===c.rivals.length-1?c.points:0);
      s=restore(JSON.parse(JSON.stringify(s)),now);
      assert.equal(nextTournament(s),i<c.rivals.length-1);
    }
    assert.equal(s.progress.cups,1);exitMatch(s,now);assert.equal(s.progress.points,c.points);
  }
});
test('legacy v1.2.1 shape restores without losing existing data',()=>{
  const raw={version:1,coins:2149,earned:2851,xp:1300,wins:39,losses:39,draws:17,streak:0,bestStreak:4,playtime:519,lastAt:now,reactorBuffer:0,trainingClock:0,trainingRounds:0,passiveEarned:5,rival:2,rivalWins:[5,8,2,0],figureWins:[10,8,7,6,8],history:[0,1,2],recent:[],achievements:['first'],up:{coin:3,xp:1,streak:1,idle:1,boost:1,training:0,cards:0,fx:0},settings:{sound:false,motion:true,tutorial:true,theme:0,fx:0}};
  const s=restore(raw,now);assert.equal(s.coins,2149);assert.equal(s.wins,39);assert.deepEqual(s.rivalWins,[5,8,2,...Array(RIVALS.length-3).fill(0)]);assert.equal(s.up.offline,0);assert.equal(s.progress.prestige,0);assert.equal(levelInfo(s.xp).level,7);
});

test('imported conflicting lifetime totals are bounded',()=>{const s=fresh(now);s.wins=4;s.rivalWins=[4,4,4,4];s.figureWins=[4,4,4,4,4];s.progress.rivalStats[0].wins=40;s.progress.rivalStats[1].wins=50;const r=restore(s,now);assert.equal(r.rivalWins.reduce((a,b)=>a+b,0),4);assert.equal(r.figureWins.reduce((a,b)=>a+b,0),4);assert.equal(r.progress.rivalStats.reduce((a,b)=>a+b.wins,0),4);assert.throws(()=>restore({...s,settings:[]},now));});

test('repeating a single move is punished by all adaptive rivals',()=>{
  let seed=9034;const rng=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2**32;};
  for(let tier=1;tier<RIVALS.length;tier++){let wins=0,losses=0;const history=[];
    for(let i=0;i<1000;i++){const bot=chooseRival(tier,history,rng);const result=outcome(0,bot);if(result===1)wins++;if(result===-1)losses++;history.push(0);if(history.length>80)history.shift();}
    assert.ok(losses>wins*2,RIVALS[tier].name+' must counter repetitive play: '+wins+' / '+losses);
  }
});
