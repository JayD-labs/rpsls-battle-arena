// Central progression policy. Requirements are evaluated against the current run.
export const MAX_PRESTIGE=10000;
export const PRESTIGE_CONFIG=Object.freeze({baseLevel:25,baseCoins:10000,baseWins:200,coinStep:0.50,xpStep:0.25,coinRequirementStep:2000,levelsEvery:5,maximumExtraLevels:25,winDiscountPerDoubling:15,maximumWinDiscount:100,novaIndex:3});
export const coinMultiplier=p=>1+PRESTIGE_CONFIG.coinStep*p;
export const xpMultiplier=p=>1+PRESTIGE_CONFIG.xpStep*p;
export function prestigeRequirements(p){
  const c=PRESTIGE_CONFIG;
  return {level:c.baseLevel+Math.min(c.maximumExtraLevels,Math.floor(p/c.levelsEvery)),coins:c.baseCoins+c.coinRequirementStep*p,wins:c.baseWins-Math.min(c.maximumWinDiscount,Math.floor(c.winDiscountPerDoubling*Math.log2(p+1))),rival:c.novaIndex};
}
