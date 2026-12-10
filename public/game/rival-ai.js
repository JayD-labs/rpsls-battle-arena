import {FIGURES,outcome} from './rules.js';
export const uniform=rng=>Math.floor(rng()*5);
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
  if(tier===0 || history.length<3 || rng()<([1,.25,.16,.12,.20,.14,.10,.08,.19,.16,.13,.22,.11][tier]??1)) return uniform(rng);
  const recent=h=>frequency(h,6);
  const lag=h=>{const weights=frequency(h,15);for(let n=2;n<=5;n++){const sample=transitions(h,n);sample.forEach((v,i)=>weights[i]+=v*2);}return weights;};
  const hybrid=h=>{const a=normalize(recent(h)),b=normalize(pattern(h));return a.map((v,i)=>v*.55+b[i]*.45);};
  const ensemble=h=>{const a=adaptive(h),b=normalize(lag(h));return a.map((v,i)=>v*.7+b[i]*.3);};
  const blend=(a,b,w)=>{const x=normalize(a),y=normalize(b);return x.map((v,i)=>w*v+(1-w)*y[i]);};
  const phantom=h=>blend(recent(h),pattern(h),.65);
  const voidModel=h=>blend(frequency(h,75),frequency(h,8),.6);
  const nexus=h=>blend(adaptive(h),lag(h),.55);
  const chaos=h=>blend(pattern(h),frequency(h,4),.35);
  const infinity=h=>blend(ensemble(h),hybrid(h),.8);
  const model=[null,frequency,pattern,adaptive,recent,lag,hybrid,ensemble,phantom,voidModel,nexus,chaos,infinity][tier];
  if(!model)return uniform(rng);
  const predicted=model(history.slice(-80));
  const utility=FIGURES.map((_,i)=>predicted.reduce((sum,p,j)=>sum+p*outcome(i,j),0));
  const best=Math.max(...utility);
  const options=utility.flatMap((score,i)=>Math.abs(score-best)<1e-10?[i]:[]);
  if((![3,7,11,12].includes(tier)) || rng()<.7) return options[Math.floor(rng()*options.length)];
  const weights=normalize(normalize(predicted).map((_,i)=>Math.exp(utility[i]*4)));
  let draw=rng();
  return weights.findIndex((weight,i)=>(draw-=weight)<0||i===4);
}
