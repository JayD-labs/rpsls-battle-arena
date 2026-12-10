# Changelog

## 1.3.0-dev.1 (unreleased)

- Extract game rules, rival AI, economy configuration, UI helpers, sound and view modules.
- Preserve save key/schema; add automatic previous-save backup, explicit recovery, persistent warnings, optimistic stale-write guard and Web Locks single-writer mode.
- Add compact HUD with XP and colored ranks, duel progression and streak, categorized upgrade shop with progress and bulk purchases, active opponent indication, personal records naming.
- Enable Best-of-5 against selected unlocked rivals after existing mode unlock.
- Add regression tests for 25 outcomes, saves, bulk upgrades and rival matches; extend Chromium smoke for concurrent tabs.
- Remaining work and verification: docs/v1.3-backlog.md. No live release.
