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
  {name:'NOVA', tier:'Meister', color:'#c095ff', level:10, wins:25, goal:15, line:'Dein Muster ist mein Ausgangspunkt.', style:'Kombiniert Wahrscheinlichkeiten, prüft Prognosen und variiert die Strategie.'},
  {name:'SHIFT',tier:'Spezialist',color:'#f4d36c',level:14,wins:60,goal:20,line:'Gewohnheiten ändern sich.',style:'Reagiert auf deine jüngsten Entscheidungen und bevorzugt flexible Konter.'},
  {name:'MIRAGE',tier:'Veteran',color:'#f48cce',level:18,wins:110,goal:30,line:'Nicht jedes Muster ist echt.',style:'Vergleicht zeitversetzte Wiederholungen und mischt Zufall bei.'},
  {name:'TITAN',tier:'Elite',color:'#75e5a5',level:22,wins:180,goal:40,line:'Jede Schwäche zählt.',style:'Gewichtet häufige Züge und Übergänge mit besonders kurzer Reaktionszeit.'},
  {name:'OMEGA',tier:'Legende',color:'#ff9b72',level:28,wins:300,goal:60,line:'Ich lerne aus jedem Zug.',style:'Kombiniert mehrere Prognosen und wählt probabilistisch den besten Konter.'}
,
  {"name":"PHANTOM","tier":"Prestige · Schatten","color":"#c1a8ff","level":8,"wins":20,"goal":18,"prestige":1,"line":"Ich bin das Echo deiner Fehler.","style":"Kontert kurze Wiederholungen und wechselt zwischen Erinnerung und Zufall."},
  {"name":"VOID","tier":"Prestige · Leere","color":"#83baff","level":12,"wins":40,"goal":24,"prestige":3,"line":"Deine Gewissheit verschwindet.","style":"Gewichtet lange und kurze Zugmuster gegeneinander."},
  {"name":"NEXUS","tier":"Prestige · Netzwerk","color":"#72f0cb","level":16,"wins":75,"goal":30,"prestige":5,"line":"Alle Wege führen zu mir.","style":"Verknüpft Übergänge mit adaptiven Vorhersagen."},
  {"name":"CHAOS","tier":"Prestige · Anomalie","color":"#ff8fa8","level":20,"wins":110,"goal":38,"prestige":10,"line":"Ordnung ist nur eine Illusion.","style":"Wechselt probabilistisch zwischen Kontern und unerwarteten Zügen."},
  {"name":"INFINITY","tier":"Prestige · Singularität","color":"#f3d587","level":25,"wins":160,"goal":50,"prestige":25,"line":"Jeder Anfang ist ein Ende.","style":"Mischt mehrere kausale Prognosen und lässt stets eine Zufallskomponente zu."}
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
