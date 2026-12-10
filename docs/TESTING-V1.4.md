# V1.4 QA evidence

CI run [48608921355](https://github.com/JayD-labs/rpsls-battle-arena/actions/runs/48608921355), commit `324834d`: 36 tests passed, zero failures; production build passed. Chromium and WebKit smoke passed, including cancel/confirm prestige, backup restoration, cosmetic equip, local JSON export/import, cross-tab lock, viewport widths 320/375/390/430/700/768/1280 and keyboard focus. Offline app shell/arena/opponents/prestige passed. axe found zero violations on each of eleven audited routes in both engines. CI release audit also passed layout stability and unsupported-Web-Locks read-only fallback. 

Latest tests add all-module syntax checks, explicit post-prestige mission reward duplication guard, final reward behavior for all three new championships and browser V1 save migration. The 72 seeded simulations run in npm test. Final CI evidence still pending.

Not performed: physical iPhone/iPad/Android testing, human long-duration playtesting, production deployment. GitHub Actions emits a non-blocking Node20 action runtime deprecation warning for checkout/setup-node v4; runtime Node22 remains in use.
