import {freshProgress,restoreProgress,recordRound,recordMatch,syncDaily,CUPS,cupFor,cupFinal} from './progression.js';
import {FIGURES,RIVALS,outcome} from './game/rules.js';
import {UPGRADES,offlineLimit,prestigeMultiplier} from './game/economy.js';
import {uniform} from './game/rival-ai.js';
import {freshRun,freshPrestige,restoreStatistics,recordRunRound} from './game/statistics.js';
import {SAVE_VERSION,supportedSave} from './game/migrations.js';
import {xpMultiplier} from './game/prestige-config.js';
import {eligible,resetRun} from './game/prestige.js';
import {prestigeAchievements,hasPrestigeReward} from './game/prestige-rewards.js';
export {FIGURES,RIVALS,outcome,reason} from './game/rules.js';
export {UPGRADES,THEMES,EFFECTS,OFFLINE_LIMIT,offlineLimit,prestigeMultiplier,upgradeGain} from './game/economy.js';
export {chooseRival} from './game/rival-ai.js';
const win = (id,name,n,reward)=>[id,name,n+' Siege',reward,s=>s.wins>=n,'trophy'];
export const ACHIEVEMENTS = [
  win('first','Erster Kontakt',1,12),win('w10','Auf Kurs',10,35),win('w100','Arena-Veteran',100,180),win('w1000','Tausendsassa',1000,1200),
  ['round25','Warmgespielt','25 Runden spielen',20,s=>rounds(s)>=25,'target'],
  ['round250','Dauereinsatz','250 Runden spielen',125,s=>rounds(s)>=250,'target'],
  ['st3','Dreierpack','3 Siege in Folge',25,s=>s.bestStreak>=3,'flame'],
  ['st5','Unaufhaltsam','5 Siege in Folge',65,s=>s.bestStreak>=5,'flame'],
  ['st8','Feuerlinie','8 Siege in Folge',170,s=>s.bestStreak>=8,'flame'],
  ...RIVALS.map((r,i)=>['r'+i,r.name+' bezwungen',r.goal+' Siege gegen '+r.name,35+i*30,s=>i<8?s.rivalWins[i]>=r.goal:s.run.rivalWins[i]>=r.goal,'shield']),
  ...prestigeAchievements.map(a=>[...a.slice(0,5),'trophy']),
  ['fig','Fünfkampf','Mit jeder Figur einmal gewinnen',60,s=>s.figureWins.every(Boolean),'spark'],
  ['up1','Aufgerüstet','Erstes Upgrade kaufen',18,s=>upgradeCount(s)>=1,'bolt'],
  ['up10','Werkstatt','10 Upgrade-Stufen kaufen',95,s=>upgradeCount(s)>=10,'reactor'],
  ['c1000','Volle Kasse','1.000 Battle Coins verdienen',60,s=>s.earned>=1000,'coin'],
  ['c10000','Coin-Magnet','10.000 Battle Coins verdienen',300,s=>s.earned>=10000,'coin'],
  ['lv5','Aufsteiger','Level 5 erreichen',50,s=>levelInfo(s.xp).level>=5,'bolt'],
  ['lv25','Arena-Legende','Level 25 erreichen',400,s=>levelInfo(s.xp).level>=25,'bolt'],
  ['draw','Gleichstand','10 Unentschieden spielen',35,s=>s.draws>=10,'stack'],
  ['training','Trainingslager','25 automatische Trainingsrunden',75,s=>s.trainingRounds>=25,'target'],
  ['collection','Sammlerstück','Alle Karten-Designs freischalten',90,s=>s.up.cards===3,'stack'],
  ['weekly10','Wochenheld','10 Wochenmissionen',500,s=>s.progress.weeklyCompleted>=10,'target'],
  ['prestige1','Neuanfang','1 Prestige',0,s=>s.progress.prestige>=1,'bolt'],
  win('w5000','Unsterblich',5000,3500),
  ['idle','Selbstläufer','500 Coins durch den Reaktor einsammeln',80,s=>s.passiveEarned>=500,'reactor']
];

export function fresh(now=Date.now()) {
  return {version:SAVE_VERSION,run:freshRun(RIVALS.length),lifetime:{highestLevel:1},prestigeData:freshPrestige(),coins:0,earned:0,xp:0,wins:0,losses:0,draws:0,streak:0,bestStreak:0,
    playtime:0,lastAt:now,reactorBuffer:0,trainingClock:0,trainingRounds:0,passiveEarned:0,rival:0,
    progress:freshProgress(now),match:null,rivalWins:RIVALS.map(()=>0),figureWins:[0,0,0,0,0], history:[], recent:[], achievements:[],
    up:Object.fromEntries(UPGRADES.map(u=>[u.id,0])),settings:{sound:false,motion:true,tutorial:false,theme:0,fx:0,prestigeTheme:null,prestigeFx:null}};
}
export const rounds=s=>s.wins+s.losses+s.draws;
export const rate=s=>rounds(s) ? Math.round(s.wins/rounds(s)*1000)/10 : 0;
export const unlocked=(s,i)=>Boolean(RIVALS[i]&&s.run.wins>=RIVALS[i].wins && levelInfo(s.xp).level>=RIVALS[i].level && s.progress.prestige>=(RIVALS[i].prestige??0));
export const upgradeCount=s=>Object.values(s.up).reduce((a,b)=>a+b,0);
export const production=s=>s.up.idle*2*(1+s.up.boost*.5)*prestigeMultiplier(s);
export const cost=(u,n)=>Math.ceil(u.base*u.growth**n);
export const trainingSeconds=s=>45-6*(s.up.training-1);
export function levelInfo(xp) {
  const total=n=>25*n*n+35*n-5*Math.max(0,n-24)**2;
  let lo=0,hi=Math.max(1,Math.ceil(Math.sqrt(Math.max(0,xp)/20))+2);
  while(lo<hi){const mid=Math.ceil((lo+hi)/2);if(total(mid)<=xp)lo=mid;else hi=mid-1;}
  const n=lo;
  return {level:n+1, current:xp-total(n), need:total(n+1)-total(n)};
}
const LIMIT=1e10;
function credit(s,amount) {const paid=Math.max(0,Math.min(LIMIT-s.coins,amount));s.coins+=paid;s.earned=Math.min(LIMIT,s.earned+paid);return paid;}
function reward(s,coins,xp) {
  credit(s,coins);
  const before=levelInfo(s.xp).level;
  s.xp=Math.min(LIMIT,s.xp+xp);
  const after=levelInfo(s.xp).level;
  s.lifetime.highestLevel=Math.max(s.lifetime.highestLevel,after);
  if(after>before) credit(s,(after-before)*(18+4*(after+before+1)/2));
  return after-before;
}
export function milestones(s) {
  const received=[];
  let changed;
  do{
    changed=false;
    for(const [id,name,,amount,check] of ACHIEVEMENTS){
      if(!s.achievements.includes(id) && check(s)){
        s.achievements.push(id); received.push(name); credit(s,amount); changed=true;
      }
    }
  }while(changed);
  return received;
}
export const matchFinished=m=>Boolean(m && (m.player>=3 || m.bot>=3));
export const tournamentActive=s=>s.match?.mode==='tournament'&&(!matchFinished(s.match)||(s.match.player===3&&!cupFinal(s.match,s.rival)));
export function exitMatch(s,now=Date.now()) {
  if(tournamentActive(s))recordMatch(s.progress,s.match,s.rival,false,now,true);
  s.match=null;
}
export function startMatch(s,mode='casual',rival=1,now=Date.now(),cupId='classic') {
  if(!['casual','tournament'].includes(mode))return false;
  if(mode==='casual'&&!unlocked(s,1))return false;
  if(mode==='tournament'){const cup=Object.hasOwn(CUPS,cupId)?CUPS[cupId]:null;if(!cup||!cup.rivals.every(i=>unlocked(s,i)))return false;rival=cup.rivals[0];}
  if(!Number.isInteger(rival)||rival<0||rival>=RIVALS.length||!unlocked(s,rival))return false;
  exitMatch(s,now);s.rival=rival;
  s.match={player:0,bot:0,draws:0,...(mode==='casual'?{}:{mode,...(cupId==='classic'?{}:{cup:cupId})})};return true;
}
export function nextTournament(s){
  if(s.match?.mode!=='tournament'||s.match.player!==3||cupFinal(s.match,s.rival))return false;
  const m=s.match,cup=cupFor(m),index=cup.rivals.indexOf(s.rival);if(index<0)return false;
  s.rival=cup.rivals[index+1];s.match={player:0,bot:0,draws:0,mode:'tournament',...(m.cup?{cup:m.cup}:{})};return true;
}
export function play(s,player,bot,now=Date.now()) {
  if(!unlocked(s,s.rival))throw new Error('Gegner ist in diesem Durchlauf noch gesperrt.');
  if(matchFinished(s.match)) throw new Error('Das Match ist beendet. Starte ein neues Match oder wechsle ins freie Spiel.');
  const beforeCoins=s.coins, beforeXP=s.xp;
  const result=outcome(player,bot);
  const rival=RIVALS[s.rival];
  const unlockedBefore=RIVALS.map((_,i)=>unlocked(s,i));
  let defeated=false;
  recordRunRound(s,result);
  if(result===1){
    s.wins++; s.streak++; s.bestStreak=Math.max(s.streak,s.bestStreak); s.figureWins[player]++;
    s.rivalWins[s.rival]++;
    defeated=s.run.rivalWins[s.rival]===rival.goal;
  }else{
    if(result===0) s.draws++; else {s.losses++;s.streak=0;}
  }
  s.history=[...s.history.slice(-79),player];
  s.recent=[{player,bot,result,rival:s.rival,at:now},...s.recent.slice(0,199)];
  const coins=Math.floor(((result===1 ? 12+s.rival*5+Math.max(0,s.rival-3)*3 : result===0 ? 4 : 2)*(1+.2*s.up.coin)
    +(result===1 && s.streak>=2 ? Math.min(s.streak,8)*(1+2*s.up.streak) : 0))*prestigeMultiplier(s));
  const xp=Math.floor((result===1 ? 15+s.rival*4 : result===0 ? 8 : 5)*(1+.18*s.up.xp)*xpMultiplier(s.progress.prestige));
  const rivalBonus=defeated?30+s.rival*35:0;
  const completedTasks=recordRound(s.progress,s.rival,player,result,now);
  let rankDelta=0,tournamentBonus=0;
  if(s.match){
    if(result===1)s.match.player++;
    else if(result===-1)s.match.bot++;
    else s.match.draws=Math.min(LIMIT,s.match.draws+1);
    if(matchFinished(s.match)){
      rankDelta=recordMatch(s.progress,s.match,s.rival,s.match.player===3,now);
      if(s.match.mode==='tournament'&&cupFinal(s.match,s.rival)&&s.match.player===3){tournamentBonus=cupFor(s.match).coins;s.run.cups++;}
    }
  }
  const missionBonus=completedTasks.reduce((sum,t)=>sum+t.coins,0);
  const levels=reward(s,coins+rivalBonus+missionBonus+tournamentBonus,xp+(defeated?25+s.rival*15:0)+completedTasks.reduce((sum,t)=>sum+t.xp,0)+(tournamentBonus?cupFor(s.match).xp:0));
  const roundCoins=Math.min(coins,LIMIT-beforeCoins);
  const rivalCoins=Math.min(rivalBonus,LIMIT-beforeCoins-roundCoins);
  const missionCoins=Math.min(missionBonus,LIMIT-beforeCoins-roundCoins-rivalCoins);
  const tournamentCoins=Math.min(tournamentBonus,LIMIT-beforeCoins-roundCoins-rivalCoins-missionCoins);
  const levelCoins=s.coins-beforeCoins-roundCoins-rivalCoins-missionCoins-tournamentCoins;
  const beforeAchievements=s.coins;
  const achievements=milestones(s);
  const rewards={round:roundCoins,rival:rivalCoins,missions:missionCoins,tournament:tournamentCoins,level:levelCoins,achievements:s.coins-beforeAchievements,total:s.coins-beforeCoins};
  return {result,coins,xp,xpTotal:s.xp-beforeXP,rewards,levels,defeated,achievements,completedTasks,rankDelta,tournamentBonus,newRivals:RIVALS.filter((_,i)=>!unlockedBefore[i]&&unlocked(s,i))};
}
// Fixed quantities are all-or-nothing. Only Maximum buys a partial quantity.
export function purchaseQuote(s,id,quantity=1){
  const u=UPGRADES.find(u=>u.id===id);
  if(!u||!Number.isInteger(quantity)||quantity<1)return {count:0,total:0,shortfall:0,reason:'invalid'};
  const level=s.up[id], remaining=u.max-level;
  if(remaining<=0)return {count:0,total:0,shortfall:0,reason:'complete'};
  if(u.requires&&!s.up[u.requires])return {count:0,total:0,shortfall:0,reason:'locked'};
  if(['cards','fx'].includes(id))quantity=1;
  if(quantity!==100){
    if(quantity>remaining)return {count:0,total:0,shortfall:0,reason:'limit',remaining};
    const total=Array.from({length:quantity},(_,i)=>cost(u,level+i)).reduce((a,b)=>a+b,0);
    return {count:quantity,total,shortfall:Math.max(0,total-s.coins),reason:total>s.coins?'funds':'ready'};
  }
  let count=0,total=0;
  for(let n=level;n<u.max;n++){
    const price=cost(u,n);if(total+price>s.coins)break;
    total+=price;count++;
  }
  if(!count)return {count:0,total:0,shortfall:Math.max(0,cost(u,level)-s.coins),reason:'funds'};
  return {count,total,shortfall:0,reason:'ready'};
}
export function purchasePlan(s,id,quantity=1){
  const quote=purchaseQuote(s,id,quantity);
  return quote.reason==='ready'?{count:quote.count,total:quote.total}:{count:0,total:0};
}
export function buy(s,id,quantity=1) {
  const u=UPGRADES.find(u=>u.id===id);
  if(!u) return false;
  const plan=purchasePlan(s,id,quantity);
  if(!plan.count)return false;
  s.coins-=plan.total; s.up[id]+=plan.count;
  if(id==='cards'){s.settings.theme=s.up.cards;s.settings.prestigeTheme=null;}
  if(id==='fx'){s.settings.fx=s.up.fx;s.settings.prestigeFx=null;}
  return {achievements:milestones(s),count:plan.count,total:plan.total};
}
export function advance(s,now,active=false,rng=Math.random) {
  syncDaily(s.progress,now);
  now=Math.max(now,s.lastAt);
  const elapsed=Math.max(0,Math.min(offlineLimit(s),(now-s.lastAt)/1000));
  s.lastAt=now;
  const foreground=active && elapsed<=20;
  const buffer=s.reactorBuffer+elapsed*production(s)/60;
  const available=Math.floor(buffer);
  s.reactorBuffer=buffer-available;
  const passive=credit(s,available);s.passiveEarned=Math.min(LIMIT,s.passiveEarned+passive);
  let trained=0;
  if(foreground){
    s.playtime+=elapsed;s.run.playtime+=elapsed;
    if(s.up.training){
      const seconds=trainingSeconds(s);
      s.trainingClock+=elapsed;
      while(s.trainingClock>=seconds){
        s.trainingClock-=seconds;
        const result=outcome(uniform(rng),uniform(rng));
        s.trainingRounds++; trained++;
        reward(s,Math.floor((result===1?6:result===0?3:2)*prestigeMultiplier(s)),Math.floor((result===1?4:2)*xpMultiplier(s.progress.prestige)));
      }
    }
  }
  return {passive,trained,achievements:milestones(s)};
}
const integer=(value,max=LIMIT)=>Number.isFinite(value)?Math.min(max,Math.max(0,Math.floor(value))):0;
export function restore(raw,now=Date.now()) {
  if(!raw || Array.isArray(raw) || !supportedSave(raw) || !raw.up || typeof raw.up!=='object' || Array.isArray(raw.up) || !raw.settings || typeof raw.settings!=='object' || Array.isArray(raw.settings)) throw new Error('Das Dateiformat passt nicht zu diesem Spiel.');
  if(raw.version===SAVE_VERSION&&['run','lifetime','prestigeData'].some(key=>!raw[key]||typeof raw[key]!=='object'||Array.isArray(raw[key])))throw new Error('Der V2-Spielstand ist unvollständig.');
  const s=fresh(now);
  for(const field of ['coins','earned','xp','wins','losses','draws','streak','bestStreak','trainingRounds','passiveEarned']) s[field]=integer(raw[field]);
  s.earned=Math.max(s.earned,s.coins);
  s.passiveEarned=Math.min(s.earned,s.passiveEarned);
  s.bestStreak=Math.min(s.wins,Math.max(s.streak,s.bestStreak));
  s.streak=Math.min(s.bestStreak,s.streak);
  s.playtime=Math.min(LIMIT,Math.max(0,Number.isFinite(raw.playtime)?raw.playtime:0));
  s.lastAt=Number.isFinite(raw.lastAt)?Math.min(now,Math.max(0,raw.lastAt)):now;
  s.reactorBuffer=Math.max(0,Math.min(.999999,Number(raw.reactorBuffer)||0));
  s.trainingClock=Math.max(0,Math.min(59.99,Number(raw.trainingClock)||0));
  const validMove=i=>Number.isInteger(i)&&i>=0&&i<5;
  s.history=Array.isArray(raw.history)?raw.history.filter(validMove).slice(-80):[];
  s.recent=Array.isArray(raw.recent)?raw.recent.filter(x=>x&&validMove(x.player)&&validMove(x.bot)&&Number.isInteger(x.rival)&&x.rival>=0&&x.rival<RIVALS.length&&Number.isFinite(x.at)).slice(0,200).map(x=>({player:x.player,bot:x.bot,rival:x.rival,at:x.at,result:outcome(x.player,x.bot)})):[];
  s.achievements=Array.isArray(raw.achievements)?[...new Set(raw.achievements.filter(id=>ACHIEVEMENTS.some(a=>a[0]===id)))]:[];
  const boundedWins=values=>{let left=s.wins;return values.map(value=>{const n=integer(value,left);left-=n;return n;});};
  s.rivalWins=boundedWins(s.rivalWins.map((_,i)=>raw.rivalWins?.[i]));
  s.figureWins=boundedWins(s.figureWins.map((_,i)=>raw.figureWins?.[i]));
  for(const u of UPGRADES) s.up[u.id]=integer(raw.up[u.id],u.max);
  if(!s.up.idle){s.up.boost=0;s.up.offline=0;}
  restoreStatistics(s,raw,levelInfo(s.xp).level);
  restoreProgress(s,raw.progress,now);
  s.run.cups=Math.min(s.run.cups,s.progress.cups);
  s.prestigeData.history=s.prestigeData.history.filter(row=>row.stage<=s.progress.prestige);
  s.rival=Number.isInteger(raw.rival)&&raw.rival>=0&&raw.rival<RIVALS.length?raw.rival:0;
  if(!unlocked(s,s.rival)) s.rival=0;
  const m=raw.match;
  if(m && unlocked(s,s.rival) && ((m.mode==='tournament'&&(!m.cup||Object.hasOwn(CUPS,m.cup))&&cupFor(m).rivals.every(i=>unlocked(s,i))&&cupFor(m).rivals.includes(s.rival))||(!m.mode&&unlocked(s,1))) && Number.isInteger(m.player) && Number.isInteger(m.bot) &&
    m.player>=0 && m.player<=3 && m.bot>=0 && m.bot<=3 && !(m.player===3 && m.bot===3)){
    s.match={player:m.player,bot:m.bot,draws:integer(m.draws),...(m.mode==='tournament'?{mode:m.mode,...(m.cup?{cup:m.cup}:{})}:{})};
  }
  s.settings={sound:raw.settings.sound===true,motion:raw.settings.motion!==false,tutorial:raw.settings.tutorial===true,theme:integer(raw.settings.theme,s.up.cards),fx:integer(raw.settings.fx,s.up.fx),prestigeTheme:hasPrestigeReward(s,raw.settings.prestigeTheme)?raw.settings.prestigeTheme:null,prestigeFx:hasPrestigeReward(s,raw.settings.prestigeFx)?raw.settings.prestigeFx:null};
  return s;
}

export const canPrestige=s=>eligible(s,levelInfo(s.xp).level,RIVALS);
export function prestige(s,now=Date.now()){
  if(!resetRun(s,now,levelInfo(s.xp).level,RIVALS,UPGRADES))return false;
  for(const [id,,,,check] of ACHIEVEMENTS)if((id==='prestige1'||id.startsWith('prestige-stage-'))&&check(s)&&!s.achievements.includes(id))s.achievements.push(id);
  return true;
}
