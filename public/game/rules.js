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
export function outcome(player, rival) {
  return player===rival ? 0 : Object.hasOwn(FIGURES[player].beats,rival) ? 1 : -1;
}
export function reason(player,rival) {
  const result=outcome(player,rival);
  if (!result) return 'Beide wählen '+FIGURES[player].name+'.';
  const [winner,loser]=result===1 ? [player,rival] : [rival,player];
  return FIGURES[winner].name+' '+FIGURES[winner].beats[loser]+'.';
}
