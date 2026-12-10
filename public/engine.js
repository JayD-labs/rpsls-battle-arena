import {freshProgress,restoreProgress,recordRound,recordMatch,syncDaily} from './progression.js';
export const FIGURES = [
  {name:'Schere', id:'scissors', color:'#ff8596', beats:{2:'schneidet Papier',3:'köpft die Echse'}},
  {name:'Stein', id:'rock', color:'#f6bf7d', beats:{0:'schleift die Schere',3:'zerquetscht die Echse'}},
  {name:'Papier', id:'paper', color:'#84baff', beats:{1:'bedeckt den Stein',4:'widerlegt Spock'}},
  {name:'Echse', id:'lizard', color:'#8ef0ae', beats:{2:'frisst Papier',4:'vergiftet Spock'}},
  {name:'Spock', id:'spock', color:'#bd9eff', beats:{0:'zertrümmert die Schere',1:'verdampft den Stein'}}
];
export const RIVALS = [
  {name:'PULSE', tier:'Anfänger', color:'#ff8a84', level:1, wins:0, goal:5, line:'Jede Runde ist ein Neustart.', style:'Wählt jede Figur mit derselben Wahrscheinlichkeit.'},
  {name:'VEX', tier:'Fortgeschritten', color:'#ffbe75', level:3, wins:5, goal:8, line:'Du hast einen Favoriten. Ich finde ihn.', style:'Zählt deine bisherigen Entscheidungen und kontert häufige Figuren.'},
  {name:'ECHO', tier:'Experte', color:'#7dc5ff', level:6, wins:13, goal:12, line:'Alles wiederholt sich irgendwann.', style:'Sucht Folgen und Übergänge in deinen letzten Zügen.'},
  {name:'NOVA', tier:'Meister', color:'#c095ff', level:10, wins:25, goal:15, line:'Dein Muster ist mein Ausgangspunkt.', style:'Kombiniert Wahrscheinlichkeiten, prüft Prognosen und variiert die Strategie.'}
];
const multiple = (base, step, n) => Math.round((base + n*step)*100)/100;
export const UPGRADES = [
  {id:'coin',name:'Coin-Multiplikator',icon:'coin',base:45,growth:1.75,max:10,effect:n=>'×'+multiple(1,.2,n)+' Arena-Coins'},
  {id:'xp',name:'XP-Multiplikator',icon:'bolt',base:65,growth:1.75,max:10,effect:n=>'×'+multiple(1,.18,n)+' Arena-XP'},
  {id:'streak',name:'Serienbonus',icon:'flame',base:85,growth:1.8,max:8,effect:n=>'+'+n*2+' Coins je Serienstufe (ab 2)'},
  {id:'idle',name:'Coin-Reaktor',icon:'reactor',base:110,growth:1.95,max:8,effect:n=>n*2+' Coins / Min.'},
  {id:'boost',name:'Reaktor-Verstärker',icon:'bolt',base:180,growth:2,max:6,requires:'idle',effect:n=>'×'+multiple(1,.5,n)+' Reaktorleistung'},
  {id:'training',name:'Auto-Training',icon:'target',base:150,growth:1.95,max:6,effect:n=>n ? 'Simulation alle '+(60-5*(n-1))+' Sek.' : 'Inaktiv'},
  {id:'cards',name:'Karten-Designs',icon:'stack',base:100,growth:1.9,max:3,effect:n=>['Standard','Kobalt','Solar','Holografisch'][n]},
  {id:'fx',name:'Kampfeffekte',icon:'spark',base:120,growth:1.9,max:3,effect:n=>['Impuls','Schockwelle','Nova','Aurora'][n]}
];
export const THEMES = Array.from({length:4},(_,n)=>UPGRADES[6].effect(n));
export const EFFECTS = Array.from({length:4},(_,n)=>UPGRADES[7].effect(n));
export const OFFLINE_LIMIT = 4*60*60;
const win = (id,name,n,reward)=>[id,name,n+' Siege',reward,s=>s.wins>=n,'trophy'];
export const ACHIEVEMENTS = [
  win('first','Erster Kontakt',1,12),win('w10','Auf Kurs',10,35),win('w100','Arena-Veteran',100,180),win('w1000','Tausendsassa',1000,1200),
  ['round25','Warmgespielt','25 Runden spielen',20,s=>rounds(s)>=25,'target'],
  ['round250','Dauereinsatz','250 Runden spielen',125,s=>rounds(s)>=250,'target'],
  ['st3','Dreierpack','3 Siege in Folge',25,s=>s.bestStreak>=3,'flame'],
  ['st5','Unaufhaltsam','5 Siege in Folge',65,s=>s.bestStreak>=5,'flame'],
  ['st8','Feuerlinie','8 Siege in Folge',170,s=>s.bestStreak>=8,'flame'],
  ...RIVALS.map((r,i)=>['r'+i,r.name+' bezwungen',r.goal+' Siege gegen '+r.name,35+i*30,s=>s.rivalWins[i]>=r.goal,'shield']),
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
  ['idle','Selbstläufer','500 Coins durch den Reaktor einsammeln',80,s=>s.passiveEarned>=500,'reactor']
];

export function outcome(player, rival) {
  return player===rival ? 0 : Object.hasOwn(FIGURES[player].beats,rival) ? 1 : -1;
}
export function reason(player,rival) {
  const result=outcome(player,rival);
  if (!result) return 'Beide wählen '+FIGURES[player].name+'.';
  const [winner,loser]=result===1 ? [player,rival] : [rival,player];
  return FIGURES[winner].name+' '+FIGURES[winner].beats[loser]+'.';
}
const uniform=rng=>Math.floor(rng()*5);
function frequency(history,limit=35) {
  const weights=Array(5).fill(.65);
  history.slice(-limit).forEach(choice=>weights[choice]++);
  return weights;
}
function transitions(history, size) {
  const weights=Array(5).fill(0);
  const suffix=history.slice(-size);
  for(let i=0;i+size<history.length;i++){
    if(suffix.length===size && suffix.every((move,j)=>move===history[i+j])) weights[history[i+size]]++;
  }
  return weights;
}
function pattern(history) {
  for(const size of [4,3,2,1]){
    const sample=transitions(history,size);
    if(sample.reduce((a,b)=>a+b,0)>=2) return sample.map(n=>n+.3);
  }
  return frequency(history);
}
const normalize=weights=>{const sum=weights.reduce((a,b)=>a+b,0);return weights.map(n=>n/sum);};
const likelihood=(weights,actual)=>Math.log(normalize(weights)[actual]);
function adaptive(history) {
  const models=[h=>frequency(h,9),h=>frequency(h,50),pattern,h=>Array.from({length:5},(_,i)=>i===h.at(-1)?4:1)];
  const start=Math.max(2,history.length-16);
  const score=models.map(model=>{
    let total=0;
    for(let i=start;i<history.length;i++) total+=likelihood(model(history.slice(0,i)),history[i]);
    return Math.exp(total/4/(Math.max(1,history.length-start)/8));
  });
  const shares=normalize(score);
  const forecasts=models.map(model=>normalize(model(history)));
  return Array.from({length:5},(_,i)=>forecasts.reduce((sum,p,j)=>sum+p[i]*shares[j],0));
}
export function chooseRival(tier, history, rng=Math.random) {
  if(tier===0 || history.length<3 || rng()<([1,.25,.16,.12][tier])) return uniform(rng);
  const predicted=[null,frequency,pattern,adaptive][tier](history.slice(-80));
  const utility=FIGURES.map((_,i)=>predicted.reduce((sum,p,j)=>sum+p*outcome(i,j),0));
  const best=Math.max(...utility);
  const options=utility.flatMap((score,i)=>Math.abs(score-best)<1e-10?[i]:[]);
  if(tier!==3 || rng()<.7) return options[Math.floor(rng()*options.length)];
  const weights=normalize(normalize(predicted).map((_,i)=>Math.exp(utility[i]*4)));
  let draw=rng();
  return weights.findIndex((weight,i)=>(draw-=weight)<0||i===4);
}
export function fresh(now=Date.now()) {
  return {version:1,coins:0,earned:0,xp:0,wins:0,losses:0,draws:0,streak:0,bestStreak:0,
    playtime:0,lastAt:now,reactorBuffer:0,trainingClock:0,trainingRounds:0,passiveEarned:0,rival:0,
    progress:freshProgress(now),match:null,rivalWins:[0,0,0,0],figureWins:[0,0,0,0,0], history:[], recent:[], achievements:[],
    up:Object.fromEntries(UPGRADES.map(u=>[u.id,0])),settings:{sound:false,motion:true,tutorial:false,theme:0,fx:0}};
}
export const rounds=s=>s.wins+s.losses+s.draws;
export const rate=s=>rounds(s) ? Math.round(s.wins/rounds(s)*1000)/10 : 0;
export const unlocked=(s,i)=>s.wins>=RIVALS[i].wins && levelInfo(s.xp).level>=RIVALS[i].level;
export const upgradeCount=s=>Object.values(s.up).reduce((a,b)=>a+b,0);
export const production=s=>s.up.idle*2*(1+s.up.boost*.5);
export const cost=(u,n)=>Math.ceil(u.base*u.growth**n);
export const trainingSeconds=s=>60-5*(s.up.training-1);
export function levelInfo(xp) {
  const total=n=>25*n*n+35*n;
  const n=Math.max(0,Math.floor((-35+Math.sqrt(1225+100*xp))/50));
  return {level:n+1, current:xp-total(n), need:total(n+1)-total(n)};
}
const LIMIT=1e10;
function credit(s,amount) {s.coins=Math.min(LIMIT,s.coins+amount);s.earned=Math.min(LIMIT,s.earned+amount);}
function reward(s,coins,xp) {
  credit(s,coins);
  const before=levelInfo(s.xp).level;
  s.xp=Math.min(LIMIT,s.xp+xp);
  const after=levelInfo(s.xp).level;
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
export const tournamentActive=s=>s.match?.mode==='tournament'&&(!matchFinished(s.match)||(s.match.player===3&&s.rival<3));
export function exitMatch(s,now=Date.now()) {
  if(tournamentActive(s))recordMatch(s.progress,s.match,s.rival,false,now,true);
  s.match=null;
}
export function startMatch(s,mode='casual',rival=1,now=Date.now()) {
  if(!['casual','tournament'].includes(mode))return false;
  if(mode==='casual')rival=1;
  if(mode==='tournament'){if(!unlocked(s,3))return false;rival=0;}
  if(!Number.isInteger(rival)||rival<0||rival>=RIVALS.length||!unlocked(s,rival))return false;
  exitMatch(s,now);s.rival=rival;
  s.match={player:0,bot:0,draws:0,...(mode==='casual'?{}:{mode})};return true;
}
export function nextTournament(s){
  if(s.match?.mode!=='tournament'||s.match.player!==3||s.rival>=3)return false;
  s.rival++;s.match={player:0,bot:0,draws:0,mode:'tournament'};return true;
}
export function play(s,player,bot,now=Date.now()) {
  if(matchFinished(s.match)) throw new Error('Das Match ist beendet. Starte ein neues Match oder wechsle ins freie Spiel.');
  const beforeCoins=s.coins, beforeXP=s.xp;
  const result=outcome(player,bot);
  const rival=RIVALS[s.rival];
  const unlockedBefore=RIVALS.map((_,i)=>unlocked(s,i));
  let defeated=false;
  if(result===1){
    s.wins++; s.streak++; s.bestStreak=Math.max(s.streak,s.bestStreak); s.figureWins[player]++;
    defeated=++s.rivalWins[s.rival]===rival.goal;
  }else{
    if(result===0) s.draws++; else s.losses++;
    s.streak=0;
  }
  s.history=[...s.history.slice(-79),player];
  s.recent=[{player,bot,result,rival:s.rival,at:now},...s.recent.slice(0,19)];
  const coins=Math.floor((result===1 ? 12+s.rival*3 : result===0 ? 4 : 2)*(1+.2*s.up.coin))
    +(result===1 && s.streak>=2 ? Math.min(s.streak,8)*(1+2*s.up.streak) : 0);
  const xp=Math.floor((result===1 ? 15+s.rival*3 : result===0 ? 8 : 5)*(1+.18*s.up.xp));
  const rivalBonus=defeated?30+s.rival*20:0;
  const completedTasks=recordRound(s.progress,s.rival,player,result,now);
  let rankDelta=0,tournamentBonus=0;
  if(s.match){
    if(result===1)s.match.player++;
    else if(result===-1)s.match.bot++;
    else s.match.draws=Math.min(LIMIT,s.match.draws+1);
    if(matchFinished(s.match)){
      rankDelta=recordMatch(s.progress,s.match,s.rival,s.match.player===3,now);
      if(s.match.mode==='tournament'&&s.rival===3&&s.match.player===3)tournamentBonus=500;
    }
  }
  const missionBonus=completedTasks.reduce((sum,t)=>sum+t.coins,0);
  const levels=reward(s,coins+rivalBonus+missionBonus+tournamentBonus,xp+(defeated?25+s.rival*15:0)+completedTasks.reduce((sum,t)=>sum+t.xp,0)+(tournamentBonus?250:0));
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
export function buy(s,id) {
  const u=UPGRADES.find(u=>u.id===id);
  if(!u) return false;
  const n=s.up[id];
  if(n>=u.max || s.coins<cost(u,n) || (u.requires && !s.up[u.requires])) return false;
  s.coins-=cost(u,n); s.up[id]++;
  if(id==='cards') s.settings.theme=s.up.cards;
  if(id==='fx') s.settings.fx=s.up.fx;
  return {achievements:milestones(s)};
}
export function advance(s,now,active=false,rng=Math.random) {
  syncDaily(s.progress,now);
  const elapsed=Math.max(0,Math.min(OFFLINE_LIMIT,(now-s.lastAt)/1000));
  s.lastAt=now;
  const foreground=active && elapsed<=20;
  const buffer=s.reactorBuffer+elapsed*production(s)/60;
  const passive=Math.floor(buffer);
  s.reactorBuffer=buffer-passive;
  s.passiveEarned+=passive; credit(s,passive);
  let trained=0;
  if(foreground){
    s.playtime+=elapsed;
    if(s.up.training){
      const seconds=trainingSeconds(s);
      s.trainingClock+=elapsed;
      while(s.trainingClock>=seconds){
        s.trainingClock-=seconds;
        const result=outcome(uniform(rng),uniform(rng));
        s.trainingRounds++; trained++;
        reward(s,result===1?4:result===0?2:1,result===1?3:1);
      }
    }
  }
  return {passive,trained,achievements:milestones(s)};
}
const integer=(value,max=LIMIT)=>Number.isFinite(value)?Math.min(max,Math.max(0,Math.floor(value))):0;
export function restore(raw,now=Date.now()) {
  if(!raw || raw.version!==1 || !raw.up || typeof raw.up!=='object' || Array.isArray(raw.up) || !raw.settings || typeof raw.settings!=='object') throw new Error('Das Dateiformat passt nicht zu diesem Spiel.');
  const s=fresh(now);
  for(const field of ['coins','earned','xp','wins','losses','draws','streak','bestStreak','trainingRounds','passiveEarned']) s[field]=integer(raw[field]);
  s.earned=Math.max(s.earned,s.coins);
  s.bestStreak=Math.min(s.wins,Math.max(s.streak,s.bestStreak));
  s.streak=Math.min(s.bestStreak,s.streak);
  s.playtime=Math.min(LIMIT,Math.max(0,Number.isFinite(raw.playtime)?raw.playtime:0));
  s.lastAt=Number.isFinite(raw.lastAt)?Math.min(now,Math.max(0,raw.lastAt)):now;
  s.reactorBuffer=Math.max(0,Math.min(.999999,Number(raw.reactorBuffer)||0));
  s.trainingClock=Math.max(0,Math.min(59.99,Number(raw.trainingClock)||0));
  const validMove=i=>Number.isInteger(i)&&i>=0&&i<5;
  s.history=Array.isArray(raw.history)?raw.history.filter(validMove).slice(-80):[];
  s.recent=Array.isArray(raw.recent)?raw.recent.filter(x=>x&&validMove(x.player)&&validMove(x.bot)&&Number.isInteger(x.rival)&&x.rival>=0&&x.rival<4&&Number.isFinite(x.at)).slice(0,20).map(x=>({player:x.player,bot:x.bot,rival:x.rival,at:x.at,result:outcome(x.player,x.bot)})):[];
  s.achievements=Array.isArray(raw.achievements)?[...new Set(raw.achievements.filter(id=>ACHIEVEMENTS.some(a=>a[0]===id)))]:[];
  s.rivalWins=s.rivalWins.map((_,i)=>integer(raw.rivalWins?.[i],s.wins));
  s.figureWins=s.figureWins.map((_,i)=>integer(raw.figureWins?.[i],s.wins));
  for(const u of UPGRADES) s.up[u.id]=integer(raw.up[u.id],u.max);
  if(!s.up.idle) s.up.boost=0;
  s.rival=integer(raw.rival,3);
  if(!unlocked(s,s.rival)) s.rival=0;
  const m=raw.match;
  if(m && unlocked(s,s.rival) && ((m.mode==='tournament'&&unlocked(s,3))||(!m.mode&&s.rival===1)) && Number.isInteger(m.player) && Number.isInteger(m.bot) &&
    m.player>=0 && m.player<=3 && m.bot>=0 && m.bot<=3 && !(m.player===3 && m.bot===3)){
    s.match={player:m.player,bot:m.bot,draws:integer(m.draws),...(m.mode==='tournament'?{mode:m.mode}:{})};
  }
  restoreProgress(s,raw.progress,now);
  s.settings={sound:raw.settings.sound===true,motion:raw.settings.motion!==false,tutorial:raw.settings.tutorial===true,theme:integer(raw.settings.theme,s.up.cards),fx:integer(raw.settings.fx,s.up.fx)};
  return s;
}
