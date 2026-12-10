# Changelog

## 1.4.0 (unreleased)

- Full prestige run reset with permanent coin and XP multipliers, history and separate lifetime counters.
- Five prestige rivals, three prestige championships and eight cosmetic milestones.
- Standalone Prestige dashboard, safe migration and reset snapshots, offline assets and expanded tests.
- Draft release: final CI and JD approval required.

## 1.3.1 (unreleased)

- Fixed ×5 to require exactly five available and affordable levels. Maximum still buys as many as possible.
- Show total price and missing coins for the selected quantity; retain single cosmetic purchases.

## 1.3.0 (unreleased)

- Extract game rules, rival AI, economy configuration, UI helpers, sound and view modules.
- Preserve save key/schema; add automatic previous-save backup, explicit recovery, persistent warnings, optimistic stale-write guard and Web Locks single-writer mode.
- Add compact HUD with XP and colored ranks, duel progression and streak, categorized upgrade shop with progress and bulk purchases, active opponent indication, personal records naming.
- Enable Best-of-5 against selected unlocked rivals after existing mode unlock.
- Add regression tests for 25 outcomes, saves, bulk upgrades and rival matches; extend Chromium smoke for concurrent tabs.
- Add SHIFT, MIRAGE, TITAN and OMEGA with original vector portraits and adaptive strategies.
- Rebalance upgrades and rewards, preserve streaks on draws, add upgradeable offline storage, faster training and permanent prestige.
- Add weekly missions and Sprint/Classic/Elite championship tiers with compatible saves.
- Extend round history and winrate charts, rival and figure stats, grouped achievements, cosmetics, navigation and responsive layout.
- Split all major views, optimize live statistic DOM updates, add bounded import validation and PWA offline asset generation.
- Add Chromium/WebKit, keyboard/focus, deterministic rival, save migration and offline gameplay tests.
- Stabilize duel height and move expanded rewards below controls; consolidate CSS overrides and safe-area clearance.
- Fail closed on browsers without Web Locks; suspend inactive audio and skip reduced-motion waiting.
- Add 10,500 simulated gameplay rounds, mobile result geometry and WCAG automated checks in Chromium and WebKit.
- Remaining work and verification: docs/v1.3-backlog.md. No live release.
