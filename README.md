# RPSLS – Battle Arena

Browsergame von JD × Axiom. Die Arena läuft mit HTML, CSS und JavaScript auf einem statischen Webhost.

## Lokal starten

Mit Node.js 20 oder neuer:

```sh
npm run dev
npm test
```

Die Vorschau öffnet sich unter `http://127.0.0.1:5173/`. Mit `npm run dev -- --base /rpsls-battle-arena` lässt sich auch die Bereitstellung in einem Unterordner prüfen.

## Veröffentlichen

```sh
npm run build
```

Der Befehl erzeugt `dist/`. Lade dessen Inhalt inklusive `.nojekyll` in das gewünschte Webverzeichnis hoch oder verwende den Ordner als Deployment-Artefakt. Die Dateien unterstützen auch eine Projekt-URL mit Unterpfad.

## Spielstand

Unter **Einstellungen → Spielstand herunterladen** speicherst du Fortschritt, Upgrades, Rekorde und Einstellungen als JSON-Datei. Mit **Spielstand importieren** kannst du diese Datei in einem anderen Browser oder nach einem Wechsel der Website-Adresse wiederherstellen. Der automatische Spielstand und die persönliche Bestenliste liegen im Browser.

## v1.1

- Mobil: vier Navigationspunkte (Arena, Upgrades, Gegner, Mehr); Figurenauswahl zuerst und direkte Konterhinweise auf jeder Karte.
- Rundenabrechnung: tatsächliche Coins inklusive Gegner-, Level- und Erfolgsbonus, sowie gesamte XP.
- Best-of-5 gegen VEX nach der normalen Freischaltung (Level 3, 5 Siege): drei Siege entscheiden, Remis zählen nicht. Normale Rundenbelohnungen und Statistiken bleiben erhalten. Matchfortschritt wird lokal und im JSON gespeichert; alte Spielstände bleiben kompatibel. Ein Gegnerwechsel oder „Freies Spiel“ beendet das Match.
