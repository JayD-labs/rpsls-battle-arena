# Prestige Evolution – configuration and balancing

Coin ×(1 + 0.50 × P), XP ×(1 + 0.25 × P). Arena round reward including streak, reactor and auto-training scale; arena upgrades multiply the arena basis; training retains its own base amounts. Daily/weekly missions, achievements, level-up payouts, per-run rival defeat bonuses and championship completion bonuses remain fixed, avoiding double scaling. Prestige milestone achievements have no coin reward. Championships retain fixed RP. Training never counts towards arena wins or missions.

Requirements for next prestige (current P): level 25 + min(25,floor(P/5)); coins 10000 + 2000P; run wins 200 − min(100,floor(15 log₂(P+1))); NOVA defeated (15 wins in this run). Limit P=10,000 keeps currency and storage bounded. The original increasing win gate produced mean 554.9 rounds at P0 and 607.7 at P100 across 72 seeded runs (CI 48609311749). A logarithmic win discount now gives a floor of 100 wins; level and coin thresholds still increase. Optional late rivals may require continuing beyond prestige eligibility. Multipliers remain unchanged. Final re-simulation is required.

Prestige rivals: PHANTOM 1 / level 8 / 20 wins; VOID 3 / 12 / 40; NEXUS 5 / 16 / 75; CHAOS 10 / 20 / 110; INFINITY 25 / 25 / 160. Shadow Circuit (P1), Nexus Trials (P5), Infinity Gauntlet (P25) integrate those rivals; all stages must be unlocked. AI predicts using previous moves only; no current move input.

Eight milestones: 1 Wiedergeboren, 3 Veteran, 5 Ascendant, 10 Unsterblich, 15 Overlord, 25 Transzendent, 50 Eternal, 100 Infinity. Each includes original vector emblem/avatar, title, frame, card theme, battle effect and achievement.

Run `npm run simulate` for seeded active/reactor/championship strategies at P0/1/3/5/10/25/50/100. Output contains active minutes, wall time including offline periods, XP/level, coins, NOVA, production, training and cups. Simulation outcomes pending CI execution; human playtests are separate.
