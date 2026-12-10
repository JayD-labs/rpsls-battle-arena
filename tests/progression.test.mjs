import {test} from 'node:test';
import assert from 'node:assert/strict';
import {fresh,play,restore,startMatch,exitMatch,nextTournament,matchFinished,advance} from '../public/engine.js';
import {dailyTasks,localDay,rankInfo,setProfile} from '../public/progression.js';
const now=new Date(2026,11,10,12).getTime();
const ready=()=>{const s=fresh(now);s.wins=30;s.run.wins=30;s.xp=4000;return s;};
const win=(s,at=now)=>play(s,0,2,at);
test('daily missions pay once, reset at local midnight and do not count auto-training',()=>{
  const s=fresh(now),tasks=dailyTasks(localDay(now));let bonus=0;
  const fig=tasks[2].figure,loser=[2,0,1,2,0][fig];
  for(let i=0;i<30;i++){const before=s.coins;const r=play(s,fig,loser,now);bonus+=r.rewards.missions;assert.equal(r.rewards.total,s.coins-before);}
  assert.equal(bonus,150);assert.equal(s.progress.dailyCompleted,3);
  assert.deepEqual(s.progress.daily.counts,tasks.map(t=>t.goal));
  assert.equal(play(s,fig,loser,now).rewards.missions,0);
  const tomorrow=new Date(2026,11,11,12).getTime();
  advance(s,tomorrow);assert.deepEqual(s.progress.daily.counts,[0,0,0]);assert.equal(s.progress.dailyCompleted,3);
  assert.equal(s.progress.daily.day,localDay(tomorrow));
  s.up.training=1;for(let i=0;i<4;i++)advance(s,s.lastAt+15000,true);
  assert.deepEqual(s.progress.daily.counts,[0,0,0]);
});
test('RP only from full championship; failed or abandoned runs lose at most 15',()=>{
  let s=ready();assert.equal(startMatch(s,'ranked',3,now),false);
  for(let i=0;i<20;i++)win(s);
  assert.equal(s.progress.points,0);
  assert.ok(startMatch(s));for(let i=0;i<3;i++)win(s);assert.equal(s.progress.points,0);
  s.progress.points=30;s.progress.peak=30;
  startMatch(s,'tournament');for(let i=0;i<3;i++)win(s);
  assert.equal(s.progress.points,30);
  s=restore(JSON.parse(JSON.stringify(s)),now);
  exitMatch(s,now);assert.equal(s.progress.points,15);assert.equal(s.progress.matchHistory[0].forfeit,true);
  exitMatch(s,now);assert.equal(s.progress.points,15);
  startMatch(s,'tournament');for(let i=0;i<3;i++)play(s,0,1,now);
  assert.equal(s.progress.points,0);assert.equal(s.progress.rankLosses,2);
  exitMatch(s,now);assert.equal(s.progress.rankLosses,2);
  startMatch(s,'tournament');exitMatch(s,now);assert.equal(s.progress.points,0);
  assert.equal(s.progress.rankLosses,3);assert.equal(s.progress.peak,30);assert.equal(rankInfo(250)[0],'Gold');
});
test('championship progression, save roundtrip and one final bonus',()=>{
  assert.equal(startMatch(fresh(now),'tournament'),false);
  let s=ready();assert.ok(startMatch(s,'tournament'));
  assert.equal(nextTournament(s),false);
  for(let rival=0;rival<4;rival++){
    assert.equal(s.rival,rival);let r;
    for(let i=0;i<3;i++)r=win(s);
    assert.ok(matchFinished(s.match));assert.equal(r.tournamentBonus,rival===3?500:0);
    assert.equal(r.rewards.tournament,rival===3?500:0);
    assert.equal(r.rankDelta,rival===3?200:0);assert.equal(s.progress.points,rival===3?200:0);
    s=restore(JSON.parse(JSON.stringify(s)),now);
    assert.equal(nextTournament(s),rival<3);
  }
  assert.equal(s.progress.cups,1);assert.equal(s.progress.matchHistory.length,4);assert.throws(()=>win(s));
  assert.equal(s.progress.points,200);assert.equal(s.progress.rankWins,1);assert.equal(s.progress.matchHistory[0].delta,200);
  exitMatch(s);assert.equal(s.progress.points,200);
  startMatch(s,'tournament');for(let i=0;i<3;i++)play(s,0,1,now);
  assert.equal(nextTournament(s),false);assert.equal(s.progress.cups,1);assert.equal(s.progress.points,185);
});
test('profile unlocks, advanced statistics, legacy saves and JSON compatibility',()=>{
  const s=fresh(now);assert.equal(setProfile(s,'frame','nova'),false);
  setProfile(s,'name','  JD  ');assert.equal(s.progress.profile.name,'JD');
  for(let i=0;i<10;i++)win(s);
  assert.ok(setProfile(s,'frame','emerald'));assert.ok(setProfile(s,'avatar','spock'));
  play(s,0,0,now);play(s,1,2,now);
  assert.deepEqual(s.progress.rivalStats[0],{rounds:12,wins:10,losses:1,draws:1});
  assert.equal(s.progress.figureStats[0].rounds,11);
  assert.deepEqual(restore(JSON.parse(JSON.stringify(s)),now),s);
  const old={...s};delete old.progress;assert.equal(restore(old,now).wins,10);assert.equal(restore(old,now).progress.rivalStats[0].rounds,0);
  const raw=JSON.parse(JSON.stringify(s));raw.progress.profile.frame='nova';raw.progress.profile.avatar='../../bad';
  const clean=restore(raw,now);assert.equal(clean.progress.profile.frame,'standard');assert.equal(clean.progress.profile.avatar,'crest');
});
