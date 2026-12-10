import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh,restore,play,advance,canPrestige,prestige,unlocked,RIVALS,production,startMatch,nextTournament,levelInfo,UPGRADES} from '../public/engine.js';
import {prestigeRequirements,coinMultiplier,xpMultiplier} from '../public/game/prestige-config.js';
import {PRESTIGE_REWARDS,hasPrestigeReward} from '../public/game/prestige-rewards.js';
import {setProfile,CUPS} from '../public/progression.js';
import {KEY,PRESTIGE_BACKUP_KEY,MIGRATION_BACKUP_KEY,readSave,writeSave,readBackup} from '../public/game/storage.js';
const now=Date.UTC(2026,11,10,12),memory=()=>{const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)}};
const qualify=s=>{const r=prestigeRequirements(s.progress.prestige);s.xp=Math.max(s.xp,25*r.level*r.level+35*r.level);s.coins=r.coins;s.earned=Math.max(s.earned,s.coins);s.run.wins=r.wins;s.wins=Math.max(s.wins,s.run.wins);s.run.rivalWins[3]=RIVALS[3].goal;s.rivalWins[3]=Math.max(s.rivalWins[3],RIVALS[3].goal);return s;};
test('requirements are conjunctive and require current-run NOVA, not lifetime',()=>{
  const s=qualify(fresh(now));assert.ok(canPrestige(s));
  for(const key of ['coins','xp']){const old=s[key];s[key]=0;assert.equal(canPrestige(s),false);s[key]=old;}
  s.run.rivalWins[3]=0;assert.equal(canPrestige(s),false);s.run.rivalWins[3]=15;s.run.wins=199;assert.equal(canPrestige(s),false);
  s.run.wins=200;assert.ok(canPrestige(s));
});
test('full reset keeps lifetime totals, profile, missions, records, bought cosmetics and history',()=>{
  const s=qualify(fresh(now));s.losses=7;s.draws=8;s.run.losses=7;s.run.draws=8;s.playtime=3600;s.run.playtime=3600;s.streak=3;s.bestStreak=9;s.progress.points=900;s.progress.peak=900;s.progress.cups=3;s.run.cups=2;s.progress.daily.counts=[5,3,1];s.progress.weekly.counts=[5,3,0];
  s.progress.profile.name='JD';s.up.cards=2;s.up.fx=3;s.settings.theme=2;s.settings.fx=3;s.up.idle=2;s.up.boost=1;s.up.training=2;s.up.offline=2;s.reactorBuffer=.9;s.trainingClock=20;s.history=[1,2];s.achievements=['first'];
  assert.ok(startMatch(s,'tournament',0,now,'classic'));const daily=structuredClone(s.progress.daily),weekly=structuredClone(s.progress.weekly);
  const oldLevel=levelInfo(s.xp).level;assert.ok(prestige(s,now));assert.equal(prestige(s,now),false);
  assert.equal(s.xp,0);assert.equal(s.coins,0);assert.equal(s.streak,0);assert.equal(s.run.wins+s.run.losses+s.run.draws,0);assert.equal(s.run.playtime,0);assert.equal(s.run.cups,0);assert.ok(s.run.rivalWins.every(n=>n===0));assert.equal(s.progress.points,0);assert.equal(s.match,null);assert.deepEqual(s.history,[]);assert.equal(s.reactorBuffer+s.trainingClock,0);
  for(const u of UPGRADES.filter(u=>!['cards','fx'].includes(u.id)))assert.equal(s.up[u.id],0);
  assert.equal(s.wins,200);assert.equal(s.losses,7);assert.equal(s.draws,8);assert.equal(s.bestStreak,9);assert.equal(s.playtime,3600);assert.equal(s.progress.cups,3);assert.equal(s.progress.peak,900);assert.equal(s.lifetime.highestLevel,oldLevel);assert.equal(s.progress.profile.name,'JD');assert.deepEqual(s.progress.daily,daily);assert.deepEqual(s.progress.weekly,weekly);assert.equal(s.settings.theme,2);assert.equal(s.settings.fx,3);assert.ok(s.achievements.includes('first'));assert.ok(hasPrestigeReward(s,'prestige-1'));
  assert.equal(s.prestigeData.fastestSeconds,3600);assert.equal(s.prestigeData.history[0].stage,1);assert.equal(s.prestigeData.firstAt,now);assert.equal(unlocked(s,8),false);assert.equal(unlocked(s,1),false);
  assert.deepEqual(restore(JSON.parse(JSON.stringify(s)),now),s);
  qualify(s);s.run.playtime=1800;s.playtime+=1800;assert.ok(prestige(s,now+1800000));assert.equal(s.prestigeData.fastestSeconds,1800);assert.equal(s.prestigeData.history.length,2);
});
test('multipliers compose and are applied to arena, streak, reactor and foreground training',()=>{
  for(const p of [0,1,3,5,10,25,50,100]){
    assert.equal(coinMultiplier(p),1+.5*p);assert.equal(xpMultiplier(p),1+.25*p);
    const s=fresh(now);s.progress.prestige=p;s.up.coin=2;s.up.xp=3;
    const r=play(s,0,2,now);assert.equal(r.coins,Math.floor(12*1.4*coinMultiplier(p)));assert.equal(r.xp,Math.floor(15*1.54*xpMultiplier(p)));
    const second=play(s,0,2,now);assert.equal(second.coins,Math.floor((12*1.4+2)*coinMultiplier(p)));
    s.up.idle=2;s.up.boost=1;assert.equal(production(s),6*coinMultiplier(p));
    const t=fresh(now);t.progress.prestige=p;t.up.training=1;
    for(let i=1;i<=3;i++)advance(t,now+i*15000,true,()=>0);
    assert.equal(t.trainingRounds,1);assert.equal(t.xp,Math.floor(2*xpMultiplier(p)));assert.equal(t.run.wins,0);
  }
});
test('legacy saves migrate idempotently; historical prestige duration stays unknown; snapshots survive later writes',()=>{
  const old=qualify(fresh(now));old.version=1;old.progress.prestige=3;old.playtime=900;delete old.run;delete old.lifetime;delete old.prestigeData;
  const raw=JSON.stringify(old),storage=memory();storage.setItem(KEY,raw);
  const s=readSave(storage,now).state;assert.equal(s.version,2);assert.equal(s.xp,old.xp);assert.equal(s.coins,old.coins);assert.equal(s.progress.prestige,3);assert.equal(s.run.wins,old.wins);assert.equal(s.run.rivalWins[3],15);assert.equal(s.prestigeData.history.length,0);assert.equal(s.run.legacyBaseline,true);assert.equal(s.run.playtime,0);
  assert.deepEqual(restore(JSON.parse(JSON.stringify(s)),now),s);
  const migrated=writeSave(storage,s,raw);assert.ok(migrated.ok);assert.equal(storage.getItem(MIGRATION_BACKUP_KEY),raw);
  qualify(s);const backup=JSON.stringify(s);assert.ok(prestige(s,now));assert.equal(s.prestigeData.history[0].seconds,null);assert.equal(s.prestigeData.fastestSeconds,null);
  const saved=writeSave(storage,s,migrated.raw,{prestigeBackup:backup});assert.ok(saved.ok);s.coins=7;assert.ok(writeSave(storage,s,saved.raw).ok);assert.equal(readBackup(storage,now,PRESTIGE_BACKUP_KEY).progress.prestige,3);
  assert.equal(storage.getItem(MIGRATION_BACKUP_KEY),raw);
  assert.throws(()=>restore({...s,run:null},now));
});
test('backup failure aborts primary write and stale tabs cannot overwrite',()=>{
  const store=memory(),s=qualify(fresh(now));const saved=writeSave(store,s,'');const backup=JSON.stringify(s);assert.ok(prestige(s,now));
  const fail={getItem:store.getItem,setItem:(key,value)=>{if(key===PRESTIGE_BACKUP_KEY)throw Error('quota');store.setItem(key,value)}};
  assert.throws(()=>writeSave(fail,s,saved.raw,{prestigeBackup:backup}),/quota/);assert.equal(store.getItem(KEY),saved.raw);assert.equal(writeSave(store,s,'bad',{prestigeBackup:backup}).conflict,true);
});
test('prestige reward and rival gates survive reload and re-lock only run access',()=>{
  const s=qualify(fresh(now));s.progress.prestige=25;qualify(s);s.run.wins=s.wins=160;s.xp=Math.max(s.xp,50000);assert.ok(unlocked(s,12));assert.ok(startMatch(s,'tournament',0,now,'infinity'));assert.equal(CUPS.infinity.rivals.length,5);
  for(const r of PRESTIGE_REWARDS){assert.equal(hasPrestigeReward(s,r.id),r.stage<=25);if(r.stage<=25)assert.ok(setProfile(s,'avatar',r.id));}
  s.settings.prestigeTheme='prestige-25';assert.ok(prestige(s,now));assert.equal(unlocked(s,12),false);assert.equal(s.settings.prestigeTheme,'prestige-25');assert.ok(setProfile(s,'title','prestige-25'));assert.equal(restore(s,now).settings.prestigeTheme,'prestige-25');
});

test('mission reward counters prevent a second payout after prestige',()=>{
  const s=fresh(now);
  for(let i=0;i<200;i++){const p=i%5;play(s,p,[2,0,1,2,0][p],now);}
  const daily=structuredClone(s.progress.daily),weekly=structuredClone(s.progress.weekly);
  qualify(s);assert.ok(prestige(s,now));
  for(let i=0;i<200;i++){const p=i%5;assert.equal(play(s,p,[2,0,1,2,0][p],now).rewards.missions,0);}
  assert.deepEqual(s.progress.daily,daily);assert.deepEqual(s.progress.weekly,weekly);
});
test('all prestige championships pay only once at the final, retain lifetime records after reset',()=>{
  for(const id of ['phantom','nexus','infinity']){
    const s=fresh(now);s.progress.prestige=25;qualify(s);s.run.wins=s.wins=160;s.xp=50000;
    const c=CUPS[id];assert.ok(startMatch(s,'tournament',0,now,id));
    for(let i=0;i<c.rivals.length;i++){
      assert.equal(s.rival,c.rivals[i]);let result;
      for(let j=0;j<3;j++)result=play(s,0,2,now);
      const final=i===c.rivals.length-1;assert.equal(result.tournamentBonus,final?c.coins:0);assert.equal(s.progress.points,final?c.points:0);
      if(!final){assert.ok(nextTournament(s));}else assert.throws(()=>play(s,0,2,now));
    }
    assert.equal(s.progress.cups,1);assert.equal(s.run.cups,1);assert.equal(s.progress.rankWins,1);
    qualify(s);assert.ok(prestige(s,now));assert.equal(s.run.cups,0);assert.equal(s.progress.cups,1);assert.equal(s.progress.peak,c.points);assert.equal(s.progress.points,0);
  }
});
