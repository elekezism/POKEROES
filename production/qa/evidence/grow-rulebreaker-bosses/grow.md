# Grow record: rulebreaker-bosses

Design: docs/designs/rulebreaker-phone-overhaul.md (round 0). Grown from commit 3b3dbb4 (tag one-shot/rulebreaker-bosses at da21b56, the first build).

| Step | Result |
| :--- | :--- |
| 1 Reference | exact yes (two same-seed runs of the one-shot matched); reference.png |
| 2 Copy | match yes (still JavaScript; art scripts now imported as modules) |
| 3 TypeScript | match yes; typescript.png looked at beside reference.png: same map after the first kill, Flush Lv2, 58/70 HP, $8 |
| 4 Rules under test | Vitest 7 passed (evaluate, hand values, card points; watched the Ace-points test fail with the rule broken); Playwright 2 passed (@boot, scripted throw repeats exactly) |
| 5 Record | engine Web 8.3.4 written; npm run build ok; test-run.sh web: rule web:pass (9 tests); npm run smoke: 1 passed |

NOT ASSESSED: nothing.

Still Loose: src/main.ts carries `// @ts-nocheck`. The run state, monsters, map nodes, shop, rooms, scenes and drawing are untyped until round 1 moves the rules into src/game/ behind step(state, action). Typed so far: src/game/hands.ts, src/game/types.ts, src/config.ts.
