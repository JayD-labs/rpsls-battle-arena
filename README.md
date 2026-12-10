# RPSLS – Battle Arena · V1.4.0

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

## v1.2 – Progression & Challenges

- Drei Tagesmissionen (Runden, Siege, wechselnde Figur), lokaler Tageswechsel, automatische Auszahlung von Coins und XP. Training zählt nicht.
- Rangpunkte ausschließlich im Championship: 25/30/35/40 RP pro gewonnener Etappe werden vorgemerkt, 70 RP Finalbonus. Auszahlung der gesamten 200 RP erst beim vollständigen Turniersieg. Niederlage oder Abbruch verwirft vorgemerkte RP und kostet bis zu 15 RP (Untergrenze 0). Freies Spiel, Best-of-5 und Missionen geben keine RP. Bronze bis Legende; kein Online-Ranking.
- Arena Championship: nach NOVA-Freischaltung vier Best-of-5 in Folge; ein verlorenes Match beendet den Lauf. 500 Coins + 250 XP je Turniersieg.
- Spielername, kosmetische Avatare, Titel und Rahmen; Freischaltung über Siege, Missionen, Rang oder Turnier.
- Gegner- und Figurenstatistiken ab v1.2, Matchhistorie der letzten 40. Alte Gesamtstatistiken bleiben unverändert.
- Lokaler Speicher und JSON bleiben kompatibel (Schema-Version 1 mit optionalem progress-Feld). Ein alter Spielstand beginnt die neuen Statistiken bei null. Alle Daten und die Uhr sind lokal, daher kein Manipulationsschutz oder kompetitives Online-Ranking.


## v1.2.1 – Mobile Arena Refinement

- Kompakter HUD mit Coins, Level und Rang; fixe Mobile-Navigation (Arena, Upgrades, Gegner, Mehr) mit Safe-Area-Abständen.
- Duell vor Figurenauswahl; drei Spielmodi direkt in der Arena, mit Freischaltungsbedingungen und bestehender Abbruchbestätigung.
- Tagesmissionen und Profil als Quick Actions; Gegnerfortschritt und Live-Scoreboard einklappbar (Desktop initial offen).
- Kompaktere Karten, klarere Konterhinweise und größere Touch-Ziele; bestehende Grafiken, Themes und Effekte bleiben erhalten.
- Keine Änderung an Engine, Progression, Belohnungen, Speicher-Key oder JSON-Schema. Weiterhin statisch ohne Backend.
- Qualitätssicherung: `npm test`, `npm run build` und `node scripts/smoke.mjs` (Playwright/Chromium wie in Arena CI). Der Browser-Smoke prüft 320–1280 px, Spielmodi, Turnierfortschritt/Abbruch, Profil, Export/Import und Navigation.
- Merge nach erfolgreicher CI und ausdrücklicher Freigabe.

## V1.3 – Entwicklungsstand (noch nicht veröffentlicht)

- Vollständige Roadmap: [72 Arbeitspunkte](docs/v1.3-backlog.md).
- `public/game/`: Regeln, Gegner-KI, Upgrade-Konfiguration, DOM-Helfer, Sound, Spielstand und Tab-Sperre. `public/views/`: Arena, Shop, Gegner, Statistik, Profil/Missionen und weitere Ansichten. `engine.js` bleibt die kompatible öffentliche Spiel-API.
- CSS-Einstieg `arena.css` lädt Basis, Progression, Mobile und V1.3-Erweiterungen in unveränderter Reihenfolge.
- Der lokale Key und das JSON-Schema bleiben unverändert. Eine vorherige gültige Momentaufnahme wird unter `rpsls-arena-v1-backup` gespeichert. Bei beschädigtem Hauptspielstand wird automatisches Speichern pausiert; über Einstellungen kann eine Sicherung wiederhergestellt werden. Beim expliziten Ersetzen wird der beschädigte Rohstand separat aufbewahrt. Backup und Export sind lokal, kein Cloud-Schutz.
- Importe und Wiederherstellungen starten Offline-Ertrag ab dem Importzeitpunkt; rückwirkende Erträge werden nicht mehrfach gutgeschrieben. Moderne Browser verwenden Web Locks für einen aktiven Schreiber pro Origin. Browser ohne Web Locks oder mit abgelehntem Sperrzugriff sind absichtlich schreibgeschützt (Export möglich). So wird kein nicht-atomarer Schreibzugriff riskiert.
- Mehrfachkäufe (×1, ×5, maximal bezahlbar) und Best-of-5 gegen ausgewählte freigeschaltete Gegner. Kosmetik bleibt Einzelkauf. Best-of-5 wird weiterhin bei Level 3 und 5 Arena-Siegen freigeschaltet.
- Keine Veröffentlichung aus diesem Entwicklungsbranch; erst nach vollständiger Abnahme und ausdrücklicher Freigabe.

### Arena Evolution: V1.3.0 (Release-Kandidat, noch nicht live)

- Acht Gegner: PULSE, VEX, ECHO, NOVA sowie SHIFT, MIRAGE, TITAN und OMEGA. Die vier neuen Gegner sind ab Level 14/18/22/28 und 60/110/180/300 Siegen erreichbar.
- Championship: Sprint (2 Matches, 50 RP, kein RP-Verlust), Classic (4 Matches, 200 RP, bis zu 15 RP Verlust) und Elite (4 neue Gegner, 400 RP, bis zu 10 RP Verlust). Nur der vollständige Turniersieg zahlt RP aus. Classic-Regeln und bestehende Rangpunkte bleiben erhalten.
- Prestige ab Level 25 und 10.000 Coins beim ersten Neustart: Coins und funktionale Upgrades werden nach Bestätigung zurückgesetzt, Level, Gegner, Rang, Rekorde und Kosmetik bleiben. Jedes Prestige erhöht Arena- und Reaktor-Coin-Ertrag dauerhaft um 12 Prozentpunkte.
- Wochenmissionen ab Montag (lokale Gerätezeit), automatische Auszahlung, größere Rundehistorie (200 gespeichert, 50 sichtbar), zusätzliche Gegner-/Figurenstatistik, Winrate-Blöcke und Erfolge.
- Reaktor-Upgrade Offline-Speicher erhöht das Limit von 4 auf bis zu 12 Stunden. Auto-Training 45 bis 15 Sekunden. Remis beenden eine Siegesserie nicht mehr; Niederlagen weiterhin schon.
- App-Manifest und versionierter, beim Build erzeugter Service Worker ermöglichen nach erfolgreichem Erstaufruf Offline-Spiel auf unterstützten Browsern. Kein Cloud-Save; Installation optional. Der Build ist erforderlich, um den vollständigen Asset-Cache zu erzeugen.
- Tests: `npm test`, `npm run build`, `node scripts/smoke.mjs`, `ARENA_BROWSER=webkit node scripts/smoke.mjs`, `node scripts/pwa-smoke.mjs` (Playwright wie in CI). WebKit ist kein Ersatz für die manuelle iPhone-Prüfung.
- Vor der Live-Freigabe: vollständiger grüner CI-Lauf für den finalen Commit. JSON-Export des bestehenden Spielstands empfohlen. Freigabe durch JD liegt vor, sofern alle automatisierten Tests grün sind. Eine echte iPhone-Sichtprüfung und menschliches Langzeit-Feedback bleiben ergänzende manuelle Prüfungen.

### Release-Qualitätssicherung

- `npm test`: zusätzlich drei deterministische Langzeit-Simulationen mit je 3.500 Runden, Save-Roundtrips, Gegnerfreischaltung und Prestige. Das ist eine technische Balanceprüfung, kein menschlicher Langzeit-Playtest.
- `node scripts/release-audit.mjs` und `ARENA_BROWSER=webkit node scripts/release-audit.mjs`: simulierte iPhone-Touch-/Viewport-Tests, Geometrie bei sechs Bonusarten, Sticky-Navigation, Footer, axe-Core (WCAG 2.0/2.1 A/AA; kritische und schwerwiegende Befunde blockieren CI), Schreibschutz ohne Web Locks.
- Lokale Wiedergabe: Web Audio wird bei verborgenem Dokument suspendiert; reduzierte Bewegung überspringt die Duellwartezeit. Bonusdetails stehen unterhalb der Figurenkarten.
- Die Prüfung in Chromium und WebKit ersetzt weder echte iPhone-Hardware noch eine vollständige manuelle WCAG-Konformitätsprüfung.

## V1.4 – Prestige Evolution
Über **Mehr → Prestige** erreichst du die neue Übersicht. Prestige setzt den aktuellen Durchlauf zurück, behält aber Lebenszeitrekorde, Kosmetik, Missionen und Profil. +50 % Coin- und +25 % XP-Basisbonus je Stufe. Dreizehn Gegner, sechs Championships und acht Prestige-Meilensteine.
- [Prestige und Balancing](docs/prestige-v1.4.md)
- [Architektur und Spielstand](docs/save-v2.md)
- [Backlog](docs/V1.4-BACKLOG.md) und [QA-Nachweise](docs/TESTING-V1.4.md)
- [72 gemessene Simulationen (JSON)](docs/prestige-simulation-results.json)
- Simulation: `npm run simulate`
