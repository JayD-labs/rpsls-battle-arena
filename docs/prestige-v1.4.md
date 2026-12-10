# Prestige Evolution – configuration and balancing

Coin ×(1 + 0.50 × P), XP ×(1 + 0.25 × P). Arena round reward including streak, reactor and auto-training scale; arena upgrades multiply the arena basis; training retains its own base amounts. Daily/weekly missions, achievements, level-up payouts, per-run rival defeat bonuses and championship completion bonuses remain fixed, avoiding double scaling. Prestige milestone achievements have no coin reward. Championships retain fixed RP. Training never counts towards arena wins or missions.

Requirements for next prestige (current P): level 25 + min(25,floor(P/5)); coins 10000 + 2000P; run wins 200 − min(100,floor(15 log₂(P+1))); NOVA defeated (15 wins in this run). Limit P=10,000 keeps currency and storage bounded. The original increasing win gate produced mean 554.9 rounds at P0 and 607.7 at P100 across 72 seeded runs (CI 48609311749). A logarithmic win discount now gives a floor of 100 wins; level and coin thresholds still increase. Optional late rivals may require continuing beyond prestige eligibility. Multipliers remain unchanged. The revised configuration passed all 72 re-simulations and the 25% minimum speedup regression assertion.

Prestige rivals: PHANTOM 1 / level 8 / 20 wins; VOID 3 / 12 / 40; NEXUS 5 / 16 / 75; CHAOS 10 / 20 / 110; INFINITY 25 / 25 / 160. Shadow Circuit (P1), Nexus Trials (P5), Infinity Gauntlet (P25) integrate those rivals; all stages must be unlocked. AI predicts using previous moves only; no current move input.

Eight milestones: 1 Wiedergeboren, 3 Veteran, 5 Ascendant, 10 Unsterblich, 15 Overlord, 25 Transzendent, 50 Eternal, 100 Infinity. Each includes original vector emblem/avatar, title, frame, card theme, battle effect and achievement.

Run `npm run simulate` for seeded active/reactor/championship strategies at P0/1/3/5/10/25/50/100. Output contains active minutes, wall time including offline periods, XP/level, coins, NOVA, production, training and cups. Actual results below; human playtests are separate.

## Measured balance results

Source: [PR CI 48610282015](https://github.com/JayD-labs/rpsls-battle-arena/actions/runs/48610282015), commit `6261a10`, 72 successful runs, 9 per stage (3 strategies × seeds 13/73/137). One manual round every four simulated seconds; reactor strategy adds two offline hours every 150 rounds. Durations are simulated, not human measurements. Random player choices and actual opponent AI are used; each run verifies eligibility and reset. Raw per-run observations: [prestige-simulation-results.json](prestige-simulation-results.json).

| P | Mean rounds | Range | Active min | Wall hours | Mean final coins | Mean final level | Mean round of NOVA defeat |
|---:|---:|---:|---:|---:|---:|---:|---:|
| 0 | 554.9 | 472–607 | 37.0 | 2.8 | 17650 | 25.0 | 160.2 |
| 1 | 470.7 | 442–506 | 31.4 | 2.5 | 31399 | 27.4 | 121.8 |
| 3 | 401.8 | 364–459 | 26.8 | 1.8 | 50490 | 30.9 | 94.0 |
| 5 | 408.1 | 390–434 | 27.2 | 1.8 | 69335 | 34.6 | 90.2 |
| 10 | 375.1 | 338–399 | 25.0 | 1.8 | 106906 | 40.8 | 95.4 |
| 25 | 311.0 | 280–337 | 20.7 | 1.7 | 221486 | 54.6 | 91.4 |
| 50 | 281.3 | 265–302 | 18.8 | 1.0 | 358702 | 71.9 | 88.8 |
| 100 | 239.0 | 220–255 | 15.9 | 0.9 | 603183 | 92.2 | 88.4 |

| P | Mean upgrade spend | Mean peak production (coins/min) | Mean offline coins | Mean training rounds | Mean cup wins | Mean final RP |
|---:|---:|---:|---:|---:|---:|---:|
| 0 | 10836 | 27.7 | 4000 | 69.3 | 0.1 | 12.2 |
| 1 | 10836 | 41.5 | 6000 | 59.8 | 0.1 | 17.2 |
| 3 | 10836 | 69.2 | 7000 | 49.8 | 0.2 | 41.1 |
| 5 | 10836 | 96.8 | 9800 | 52.3 | 0.1 | 22.2 |
| 10 | 10836 | 166.0 | 16800 | 49.2 | 0.2 | 41.1 |
| 25 | 10836 | 373.5 | 37800 | 41.1 | 0.2 | 39.4 |
| 50 | 10836 | 719.3 | 36400 | 37.9 | 0.0 | 0.0 |
| 100 | 10836 | 1411.0 | 71400 | 31.6 | 0.0 | 0.0 |

| P | Active mean rounds | Reactor mean rounds | Championship mean rounds |
|---:|---:|---:|---:|
| 0 | 518.0 | 588.7 | 558.0 |
| 1 | 468.0 | 474.0 | 470.0 |
| 3 | 433.7 | 377.0 | 394.7 |
| 5 | 407.0 | 406.7 | 410.7 |
| 10 | 389.0 | 366.3 | 370.0 |
| 25 | 303.0 | 316.7 | 313.3 |
| 50 | 283.0 | 286.0 | 275.0 |
| 100 | 239.0 | 243.0 | 235.0 |

P100 requires 56.9% fewer rounds than P0; P5 is slightly slower than P3 in this small seeded sample. The trend is substantially faster, not a guarantee of monotonic results for every seed/player. Coin and XP requirements cease to be bottlenecks in late runs; the 100-win floor and NOVA prevent instant loops. Upgrade spend is computed as lifetime credited coins minus final balance (fresh state, no other spending, well below cap); the simulation logger now sums exact purchase totals. The higher level/coin requirements and unchanged upgrade costs leave substantial late-stage surplus by design. Offline/auto-training never substitute arena wins. Championship strategy plays Classic; new cup finals, ranked payouts and reset retention are covered by separate deterministic unit tests. Cup wins are sparse in these random-player simulations, so competitive cup balance remains a human playtest topic. No claims are made about P>100 or long-term player enjoyment from these samples.
