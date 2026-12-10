# Save schema V2 / architecture

The existing localStorage key stays `rpsls-arena-v1`; schema version is now 2. Canonical existing fields are retained instead of duplicating mutable values. `game/statistics.js` exposes logical projections.

- Lifetime: top-level wins/losses/draws/earned/playtime/bestStreak/rivalWins/figureWins/recent/achievements/trainingRounds/passiveEarned; progress.peak/rivalStats/figureStats/cups/rankWins/rankLosses/matchHistory; lifetime.highestLevel.
- Run: coins/xp/up (except cards/fx), streak, rival/match/history, reactorBuffer/trainingClock/lastAt; progress.points; run.wins/losses/draws/playtime/rivalWins/cups. Level is derived from XP and access from run wins, level and prestige.
- Prestige: progress.prestige (canonical), prestigeData.history/firstAt/lastAt/fastestSeconds. Multipliers and reward eligibility are derived from stage; no mutable multiplier or duplicate unlock list.
- Permanent: profile, settings, purchased cards/fx, prestige cosmetics, missions; daily/weekly reward counters never reset by prestige.

V1.3/1.3.1 shared schema 1. Existing progression becomes the initial V1.4 run baseline, since old prestige never reset arena progression. Historical timestamps and durations cannot be reconstructed; pre-V1.4 prestige runs are not fabricated. For legacy saves with prestige >0, run time is measured only from migration and the first V1.4 history duration is marked unknown. V2 restore is idempotent and bounds counters. Malformed primary save is blocked by storage layer. 

Before first V2 write the exact V1 JSON is preserved under `rpsls-arena-v1-pre-v2`. Before prestige, a separate `-pre-prestige` snapshot is written before the primary save, guarded by expected raw value and Web Locks. Quota failure prevents reset. Ordinary autosaves cannot replace either backup. Recovery buttons explicitly replace current progress; local files remain editable by design, so anti-cheat guarantees cannot extend to malicious save editing.

Modules: game/prestige-config.js (thresholds and multipliers), prestige.js (eligibility/reset), prestige-rewards.js (milestones), statistics.js (counters/projections), migrations.js (version checks), storage.js (persistence), views/prestige.js (render/live UI), styles/prestige.css (visuals). Existing static build hashes shipped assets and precaches them.
