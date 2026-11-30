# Goldfish Review Report: Stage 9, Implementation Readiness Test

**Target:** `E:/game-studio/docs/designs/rulebreaker-phone-overhaul.md` (lines 553-997: Detailed Implementation Plan and Verification Plan)
**Mode:** REVIEW
**Standard:** `C:/Users/alaka/.claude/plugins/cache/egm/egm/0.1.0/resources/document_standards/implementation-readiness-standard.md` (used by implementation-readiness and codebase-details; style used its own persona)

## Reviewer Status

| Reviewer | Status | Raw findings (B / M / N) |
| --- | --- | --- |
| `egm-implementation-readiness` | completed | 4 / 13 / 6 |
| `egm-codebase-details` | completed | 3 / 21 / 7 |
| `egm-style` | completed | 0 / 7 / 22 |

**Overall verdict: not implementation-ready.** Two reviewers reached this verdict independently. The style reviewer found no Blockers.

**After deduplication:** 6 Blockers, 27 Major, 22 Nits.

Where several lenses raised the same issue, it appears once, under the lens that gave the strongest evidence. The lenses that also raised it are listed as "Also raised by".

"index.html" in a citation means `prototypes/rulebreaker-bosses/index.html`.

---

## Blockers

### B1. The plan bypasses the studio's grow step and conflicts with the Web scaffold
* **Reviewer lens:** `egm-codebase-details`. Also raised by: `egm-implementation-readiness`.
* **Affected scope:** items 1-11 and 36-37, and the file layout as a whole.
* **Problem:**
  * `.claude/rules/prototype-code.md` says a one-shot grows only through `/prototype`'s grow step (`.claude/skills/prototype/references/one-shot-5-grow.md`). That step does the following:
    * takes a same-seed reference replay;
    * copies the scaffold;
    * ports to TypeScript with the same `rng()` order and checks a `match` replay;
    * records `project.yaml` and `CLAUDE.md`.
  * The plan instead hand-writes `package.json`, `index.html`, `tsconfig.json`, `vite.config.ts` and the Playwright setup, then runs `/setup-engine` (item 9). Because a root `package.json` then already exists, `setup-engine/references/web.md` (W1, lines 21-24) treats this as an existing project and copies no scaffold.
  * The plan's layout clashes with the scaffold's:

    | Plan | Scaffold |
    | --- | --- |
    | `src/core/` | `src/game/` |
    | `src/core/config.ts` | `data/config.json` + `data/config-notes.md` |
    | `src/assets/`, `public/icons/` | `assets/` (`publicDir: false`) |
    | Playwright against `vite preview` | `dist-single/` opened from disk |
    | no `hook.ts` | `src/hook.ts` |

  * There is no reference replay, so nothing proves the TypeScript port kept behaviour unchanged before streams were introduced.
* **Fix:** Add an explicit item 0. Choose one:
  * (a) Run the grow step (steps 1-6) on `rulebreaker-bosses` with `match yes`. Then apply items 1-11 as changes to its output, with each conflicting scaffold choice listed as kept or replaced and why. The core/view split and the streams then follow as a separate step with an expected `match no`.
  * (b) Declare a deliberate exception to the rule, give the reason, and pin every scaffold value that is replaced.

  In both cases keep `src/hook.ts`.

### B2. No execution order and no per-round checkpoints
* **Reviewer lens:** `egm-implementation-readiness`
* **Affected scope:** lines 558-975.
* **Problem:** Items are grouped by layer, with loose round tags. Several things are unclear or out of place:
  * The plan does not say what `src/` holds in round 0, before the core split in round 1: a straight port, or the final view files.
  * Item 23 (`save.ts`) is tagged "rounds 1, 3, 4", but saves are round 2.
  * Item 15 cuts map rows from 9 to 7 before round 1 measures the baseline win rates.
  * Round 3 and 4 content (packs, finishes, families) sits in round 1 files (items 12, 14, 20, 22), and it is not said whether round 1 creates stubs.

  The standard requires phases that each leave the code buildable and testable.
* **Fix:** Add a Sequence section. For each round, give:
  * the item numbers, or partial items (for example "14: `RunState` without `shop.pack*`");
  * the commit boundary;
  * the acceptance commands and evidence that close the round, taken from the Rounds table's "Done when".

### B3. The data model, actions and events are left to the engineer
* **Reviewer lens:** `egm-implementation-readiness`. Also raised by: `egm-codebase-details`, `egm-style`.
* **Affected scope:** item 14 (`types.ts`, line 697), plus items 19, 21, 29 and 30.
* **Problem:**
  * These types have no field lists: `counters`, `levels`, `map`, `screen`, `fight`, `shop`, `room`, `stats`, `Monster`, `MapNode`, `Profile.settings`, `Streams`.
  * Prototype state is missing:
    * `Card.fog` (index.html:591, :755);
    * `mapIndex` (:721, :908, :917);
    * `reward`;
    * `kills`, `best`, `score`;
    * the fight fields `throws`, `lastType`, `hex`, `disc`, `phase` (:737).
  * `Action` gives names without payloads. Some actions are missing entirely:
    * start run or choose hero;
    * abandon;
    * open a pack;
    * Reliquary pick (`relicPick`, :1005);
    * camp training pick (`campPick`, :1004);
    * altar cancel (:1235);
    * the treasure acknowledgement.
  * `GameEvent` is "about 30 kinds", with 12 named and no payloads. Items 29 and 30 need one effect function per kind.
* **Fix:**
  * Give a full TypeScript declaration for every type, `FightState` included.
  * Give every `Action` its payload.
  * Add an event-to-effect table: kind, payload, effect function, config timing key.

### B4. The config values to add or move are not listed
* **Reviewer lens:** `egm-implementation-readiness`. Also raised by: `egm-codebase-details`, `egm-style`.
* **Affected scope:** item 12 (lines 668-670) and item 20.
* **Problem:**
  * "The ten or so values the reviewers found hardcoded ... and so on" is not an inventory. Its source ("the reviewers") is not cited.
  * Some claims are wrong:
    * No Hell or Brutal multipliers exist in the prototype. They are new values (spec lines 290-297).
    * `mapRows` is already config (config.js:45, value 9, min 4, max 9). Only its default changes.
  * The values that really are hardcoded go unnamed:
    * `rollItems` 10/40 and boost×15 (:966);
    * `roomType` 0.6 (:656);
    * `genMap` 0.55 and row widths 2-4 (:664, :675);
    * Reliquary boost 1 (:692);
    * delays 0.55, 1.0 and 0.22 (:895, :940, :912).
  * New values have no keys or numbers:
    * pack prices and odds;
    * shiny chance;
    * Relic and Rune pack contents;
    * the mode multiplier rows;
    * effect timing keys;
    * finish weights.
  * Echo, the fourth finish (spec line 341), is missing from the finish list.
* **Fix:** Add a table of every new or moved key: name, value, min, max, step, source line in the prototype, and the round that adds it.

### B5. TypeScript 7 breaks `typescript-eslint`, and dependency versions are unpinned
* **Reviewer lens:** `egm-codebase-details`. Also raised by: `egm-implementation-readiness`.
* **Affected scope:** items 1 and 5.
* **Problem:**
  * `docs/engine-reference/web/VERSION.md:28` pins TypeScript 7.0.2. `breaking-changes.md:84-94` says tools that need the compiler's JavaScript API (`typescript-eslint`) must use the 6.0 fallback or a dual install. As written, the lint step will not run.
  * No versions are given for any of the added packages:
    * `vite-plugin-pwa`;
    * `@vitest/coverage-v8` (must match vitest 5.0.5);
    * `tsx`;
    * `eslint`;
    * `typescript-eslint`.
  * The script strings are not spelled out. The scaffold's `build` runs `tsc --noEmit`.
* **Fix:**
  * Pin the dual-install recipe (`@typescript/native` + `typescript6`), or drop typescript-eslint.
  * Pin an exact version for every added devDependency.
  * Write out every script string.

### B6. The scripts break the studio's test and smoke contract
* **Reviewer lens:** `egm-codebase-details`
* **Affected scope:** items 1, 7 and 44.
* **Problem:**
  * The studio expects these names:
    * `engines.tsv:5` sets Web's test command to `npm test` and smoke to `npm run smoke`;
    * `test-run.sh:309-333` requires `test:unit` and `test:e2e` scripts;
    * the scaffold's `package.json:13-16` defines `test` (unit, then e2e), `test:unit`, `build:single`, and `smoke` (`playwright --grep @boot`).
  * The plan defines `test` as Vitest only and drops `test:unit`, `build:single` and `smoke`. Item 44's spec has no `@boot` tag.
  * Result: `/smoke-check`, `test-run.sh web` and `commands.smoke` all fail.
* **Fix:**
  * Keep the scaffold's script names (`test:unit`, `test:e2e`, `smoke`, and `build:single` or a documented replacement).
  * Tag one Playwright test `@boot`.
  * Have CI call `npm run test:unit`.

---

## Major

### Lens: `egm-implementation-readiness`

**M1. The family bot's heuristics and data are undefined** (also raised by: `egm-style`)
* **Affected scope:** item 39 (line 894) and item 15.
* **Problem:**
  * Several bot rules are not stated precisely:
    * "prefer the family's hand types when it's close" has no threshold;
    * "keeps the cards that build toward the family's target hand" has no algorithm;
    * "makes the family's deck changes" has no list.
  * `families.ts` has no `targetHand`, `deckChanges` or item-priority fields. Families 8 and 10 have no hand type.
  * Bot behaviour is not given for reward, pack, Reliquary and treasure choices.
  * `--policy all` and the `--hero` default are undefined.
* **Fix:**
  * Add these fields to the family schema.
  * Give a decision procedure for each action kind.
  * Put the numeric thresholds in config (for example "within 10% of the best damage").

**M2. Scoring and rule behaviour is left open** (also raised by: `egm-codebase-details`, `egm-style`)
* **Affected scope:** items 17 and 19 (line 746).
* **Problem:**
  * It is not said how `preview` handles random scoring effects such as Gambler's Die: expected value, a cloned stream, or skip them.
  * `shattered` is undefined.
  * "Fog, Cramped, Clumsy, Chaos and the other rules" is an open list.
* **Fix:**
  * Give each rule and its hook point.
  * State the preview policy for random effects.

**M3. Seeds and streams are underspecified** (also raised by: `egm-codebase-details`)
* **Affected scope:** items 13, 17-20, 22 and 33.
* **Problem:**
  * Not specified:
    * the `hashSeed` algorithm;
    * the "base value";
    * how the six stream states are derived from the run seed;
    * which file owns `runCounter` and `newRun`.
  * Goal 3 says a seed can be typed in to replay a run, but no scene or input item covers seed entry.
  * There is no mapping from the prototype's `rng()` call sites to the six streams:
    * `makeMonster` (:706, :713-718);
    * `rollItems` for the shop versus the Reliquary;
    * `rollHands`;
    * treasure gold;
    * `genAltar`;
    * shuffle and refill;
    * Fog, Crystal and Gambler;
    * Chaos (:924).
* **Fix:**
  * Write out the hash and the derivation.
  * Add a table from call site to stream.
  * Add seed entry to `select.ts` or `pause.ts`, and to `input.ts`.

**M4. The bot record and report have no schema, and Goal 2's speed target is never checked**
* **Affected scope:** items 38 and 40, Verification Plan.
* **Problem:**
  * There is no schema for the per-run record or for the report JSON.
  * Goal 2 (1,000 Normal runs in under 5 minutes) appears nowhere in the Verification Plan.
* **Fix:**
  * Define both schemas.
  * Add a timed check: `npm run bot -- --mode normal --policy random --seeds 0-999`.

**M5. Layout coordinates are left to the engineer**
* **Affected scope:** item 25.
* **Problem:**
  * Rectangles are named, but no positions or sizes are given for 360×640 or 640×360.
  * No orientation threshold is given.
  * The mapping from 44 CSS px to logical px under whole-number scaling is not stated.
* **Fix:** Give a rectangle table per orientation, or link a mockup with exact numbers.

**M6. Save failure handling is undecided**
* **Affected scope:** items 23 and 34.
* **Problem:**
  * It is not said what happens to a corrupt or newer profile: reset it (losing unlocks) or keep a backup.
  * It is not said where the "refused" message and the storage warning appear.
  * It is not said when `rb.run` is cleared.
* **Fix:** State each behaviour and the scene that shows it.

**M7. Test coverage is incomplete** (also raised by: `egm-codebase-details`, `egm-style`)
* **Affected scope:** item 43 (lines 925, 932, 936).
* **Problem:**
  * No tests are listed for:
    * map generation (the elite guarantee, reachability, the boss row);
    * the shop and rooms (reroll and heal step-ups, sell at 50%, full slots, the altar's `minDeck` of 20, Reliquary boost);
    * `engine.step` throwing on illegal actions, and `legalActions`;
    * Greedy and Echo;
    * the discard reshuffle in `refill`;
    * Chaos rule replacement;
    * stream independence;
    * `storage.ts` fallbacks;
    * `layout.ts`;
    * the bot's `report.ts` arithmetic (Wilson interval, percentiles).
  * No golden test proves the round 1 split equals the prototype.
  * Two acceptance lines are not testable as written:
    * "`assembled()` is true and false at the right thresholds" names no thresholds;
    * "an equal state" does not say deep-equal state plus identical event list.
* **Fix:**
  * List each test file with named cases and fixtures from factories or config.
  * Add a golden test comparing `evaluate` and `scoreThrow` with the prototype's outputs.
  * Write the threshold cases out, for example "false with 1 key item, true with 2; 39% vs 40% one suit for Tide".

**M8. No per-item acceptance, and no doc-comment requirement** (also raised by: `egm-codebase-details`)
* **Affected scope:** all items.
* **Problem:**
  * Only a global verification list exists; no item has its own acceptance line.
  * The coding standard requiring doc comments on public APIs (`coding-standards.md:3`, `src/CLAUDE.md:13`) is never required or linted.
* **Fix:**
  * Give each item or round an acceptance line.
  * Require doc comments on the exports in items 12-35 and 38-40.

**M9. UI evidence does not meet the standard** (also raised by: `egm-codebase-details`)
* **Affected scope:** item 44 and lines 989-993.
* **Problem:**
  * The coding standard requires a retained screenshot of each screen touched.
  * The plan names one smoke screenshot, with no filename.
  * New screens get no captures: pack, select with locks, pause, end with unlocks, and portrait versus landscape.
* **Fix:** Have Playwright reach each scene via `?scene=` and write `production/qa/evidence/round-<N>/<scene>-<orientation>.png`.

**M10. The Pages workflow and repository setup are incomplete** (also raised by: `egm-codebase-details`)
* **Affected scope:** item 7.
* **Problem:**
  * The workflow lacks:
    * `permissions` (`pages: write`, `id-token: write`);
    * the `github-pages` environment;
    * `configure-pages`;
    * `setup-node` with a Node version (the scaffold requires `^22.12 || ^24 || >=26`);
    * `concurrency`.
  * The CI gate skips e2e testing.
  * It is unclear whether `pages.yml` sits beside or replaces `/test-setup`'s CI workflow (`web.md:248`).
  * There is no user-step item for creating the repository, setting the Pages source and adding the second remote (Open Questions, line 132).
* **Fix:**
  * Give the full YAML.
  * Include `npm run smoke` or `test:e2e` in the gate.
  * State how `pages.yml` relates to `/test-setup`'s workflow.
  * Add a user-prerequisite item.

### Lens: `egm-codebase-details`

**M11. Items 9 and 10 misdescribe `/setup-engine`**
* **Problem:**
  * `docs/engine-reference/web/VERSION.md` already exists, and `web.md:210` says "Do not edit VERSION.md".
  * The code and test roots come from `engines.tsv`, not from `project.yaml` (`web.md:194-195`).
  * Setup-engine writes four commands, not two.
  * Setup-engine must run after the install.
* **Fix:**
  * Mark item 10 as existing and unchanged.
  * Correct item 9's description.
  * Order item 9 after the install.

**M12. The Vite config contradicts the scaffold**
* **Affected scope:** items 4 and 11.
* **Problem:**
  * The scaffold sets `base: './'` and `publicDir: false` (`vite.config.ts:10-14`), so `public/icons/` is not copied.
  * `BASE_PATH` is unnecessary with a relative base.
  * Item 4 does not say whether the scaffold file is modified or replaced, or whether single-file mode is kept.
* **Fix:**
  * Say "Modify scaffold `vite.config.ts`".
  * Either import the icons or enable `publicDir`.
  * Justify `BASE_PATH` against the PWA `scope` and `start_url`.

**M13. Path aliases are half-wired, and the typecheck scope is too narrow** (also raised by: `egm-implementation-readiness`)
* **Affected scope:** items 3, 4, 5 and 42.
* **Problem:**
  * Aliases are declared in `tsconfig.json` only. Nothing adds `resolve.alias` to `vite.config.ts` or makes `tsx` resolve them for the bot.
  * TypeScript 7 rejects `baseUrl` (`breaking-changes.md:75`).
  * The scaffold's `include: ["src"]` leaves `tools/` and `tests/` untypechecked.
  * Item 3 says ES2022, but the scaffold pins ES2023.
  * The lint bans need exact rules:
    * a `no-restricted-globals` list;
    * a `no-restricted-properties` rule for `Math.random`.
* **Fix:** Write out each config's exact contents.

**M14. The separate `vitest.config.ts` duplicates the scaffold's test block**
* **Affected scope:** item 42.
* **Problem:**
  * The scaffold's `vite.config.ts:23-25` already holds the test block; a separate `vitest.config.ts` takes precedence and duplicates it.
  * Without `coverage.include`, Vitest 4 and later report coverage only for loaded files (`breaking-changes.md:111-112`).
* **Fix:** Extend the existing block with `environment: node`, `coverage.include: ['src/core/**']` and the thresholds.

**M15. Playwright setup is underspecified and diverges from the scaffold** (also raised by: `egm-implementation-readiness`)
* **Affected scope:** item 44.
* **Problem:**
  * The scaffold opens `dist-single/` from disk at 1280×720, using `checkBrowser()` and the SwiftShader flags.
  * The plan says "against vite preview" without specifying:
    * a `webServer` block or port;
    * a landscape project;
    * the service-worker policy in tests;
    * how touch raises and throws cards;
    * how "same turn" is asserted after reload.
* **Fix:**
  * Modify the scaffold config instead of replacing it.
  * Add a `webServer` block plus portrait (`hasTouch`) and landscape projects.
  * Keep `checkBrowser`.
  * Specify the touch-driving method and the reload assertion.

**M16. The `window.game` hook drops prototype features and ignores the scaffold's `src/hook.ts`** (also raised by: `egm-implementation-readiness`)
* **Affected scope:** item 33.
* **Problem:**
  * The prototype's hook (index.html:1551-1567) also has `hold`, `events` and `step(n, draw, alpha)`, plus the URL parameters `?manual`, `?scene` and `?seed`.
  * The plan keeps only `scene`, `state`, `press` and `step`, and gives no fixed-step rate.
* **Fix:**
  * Reuse `src/hook.ts`.
  * Keep `hold`, `events` and the URL parameters.
  * Map `GameEvent` into `hook.events`.
  * Route the audio in item 31 through `audioContext()`.

**M17. Config lives in source code instead of an external file**
* **Affected scope:** item 12.
* **Problem:** The coding standard requires an external config file. The scaffold and grow step use `data/config.json` with value, min, max and step, and the tweak panel (`grow/tune.ts`) depends on it. A `src/core/config.ts` loses the panel.
* **Fix:** Keep the values in `data/config.json` (plus `config-notes.md`), with a typed loader in `src/core/config.ts`.

**M18. The stated scoring order contradicts the code**
* **Affected scope:** item 17.
* **Problem:**
  * The actual order (index.html:814-841) is:
    1. hex and rage;
    2. items;
    3. gambler;
    4. Weary;
    5. floor to damage;
    6. Ambush;
    7. Echo;
    8. Armor.
  * Also omitted:
    * Nullstone suspending all rules on the first throw (:780);
    * Scattershot changing the scoring set (:783);
    * retriggers from Low Blow and Mirror;
    * dead cards pushing a 0 step.
  * The return value drops `ev` (hand type) and `scoring`. Echo and the family bot need these.
* **Fix:**
  * Write the exact step order.
  * Add `handType` and `scoringIds` to the return value.

**M19. Hourglass behaviour changes without being flagged** (also raised by: `egm-implementation-readiness`)
* **Affected scope:** items 18 and 19, and the item 43 Hell test.
* **Problem:** The prototype adds Hourglass to the first countdown (index.html:724-725). The plan applies it only to the reset, in every mode. That changes Normal play and contradicts "plays the same" and the round 1 baseline.
* **Fix:**
  * Mark the change as intentional.
  * Say which modes it applies to.
  * Say which behaviour the baseline uses.

**M20. The item-effect hooks don't cover all 30 items**
* **Affected scope:** item 15.
* **Problem:** Only `(ctx) -> ScoreStep[]`, `onKill`, `onHit` and `onFightStart` are given. Items also act through:
  * the evaluator (Glove);
  * the scoring set (Scatter);
  * retriggers;
  * per-card points (:802-808);
  * hand size and discards;
  * incoming damage and reflection;
  * healing;
  * reward gold;
  * `cdMax`;
  * rule suspension (Nullstone).
* **Fix:** Enumerate the hook set and map each item to its hooks.

**M21. `genMap` is misdescribed**
* **Affected scope:** item 18.
* **Problem:**
  * The code does not guarantee "one elite in rows 2-3". It forces at least one elite in rows 2 and up, using `byRow[3]`, else `byRow[2]` (:668).
  * `genMap` bakes landscape pixel x and y into the nodes (:666, :669). Moving that into core breaks item 25's single-layout rule.
* **Fix:**
  * Correct the guarantee.
  * Keep only `r`, `c` and the jitter in core; let `layout.ts` derive x and y.

**M22. The asset root and provenance conflict with the standards** (also raised by: `egm-implementation-readiness`)
* **Affected scope:** items 26, 36, 37 and 11.
* **Problem:**
  * The studio's Web asset root is `assets/` (`engines.tsv:5`, scaffold), not `src/assets/`.
  * Provenance cannot simply be carried over:
    * the PNGs must flip from `ships: false` to `ships: true`;
    * the base64 `.js` entries must be dropped;
    * the paths must be rewritten;
    * entries must be added for the icons.
  * The loading method is unstated.
  * The icon spec is incomplete (palette, maskable safe zone).
  * "Gatewarden" is a monster, not a hero; confirm the icon choice.
  * The hero order for the unlock chain is not fixed. Should it keep the prototype's `HEROES` order (:516)?
* **Fix:**
  * Use `assets/`.
  * List the provenance edits.
  * Name the loading method.
  * Fix the hero order.

**M23. The key map is incomplete** (also raised by: `egm-style`)
* **Affected scope:** item 28 (line 815).
* **Problem:**
  * The prototype binds keys the plan omits:
    * 1-9 (Big Hands makes 9 cards; :1165);
    * Enter;
    * R and H;
    * the arrow keys;
    * Escape for the altar.
  * Actions are not attached to the listed keys.
* **Fix:** Give a full key-to-action table for each scene.

**M24. `fit()` is misdescribed**
* **Affected scope:** item 24 (line 791).
* **Problem:**
  * The prototype scales by fractions when the window is smaller than the logical size (index.html:55-56).
  * `W` and `H` are constants (640×360, :31), so portrait support needs `fit()` to take the layout size.
  * "Handles turning the phone" is vague.
* **Fix:**
  * State the scaling rule.
  * Say that `fit()` and the layout are re-run on resize and on orientation change, and that the CRT overlay is rebuilt.

### Lens: `egm-style`

**M25. Measurement wording is ambiguous, and the rubric run has no item** (also raised by: `egm-implementation-readiness`)
* **Affected scope:** lines 985-988.
* **Problem:**
  * "After each round, run `npm run bot`" is impossible in round 0, since the bot is built in round 1.
  * "Must show the round's targets" could mean display them or meet them.
  * `<m>` is undefined.
  * The rubric run (spec line 399) has no item.
* **Fix:**
  * Write: "After rounds 1, 3, 4 and 5, run ... for each `<m>` in normal, brutal, hell. The report must meet the Rounds table's 'Done when' targets, or list each miss with its measured value and gap."
  * Add an item for the rubric run.

**M26. "Pity" is undefined, and the Epic guarantee is misstated**
* **Affected scope:** lines 670, 754 and 932.
* **Problem:**
  * "Pity" is used but never defined. The spec calls the mechanism a "cap".
  * Line 932 says "guarantees an Epic"; the spec says "Epic or better".
* **Fix:**
  * Use one term.
  * Write "guarantees an Epic or better by the 8th pack without one".

**M27. Round 5 is stated as certain, but the spec makes it conditional**
* **Affected scope:** lines 710-711.
* **Problem:** The plan says "Round 5 grows the list toward 10". The spec runs round 5 only if round 4 shows too few ways to win.
* **Fix:** Write "may extend ... only if the round 4 report shows too few ways to win".

---

## Nits

| # | Lens | Location | Problem | Fix |
| --- | --- | --- | --- | --- |
| N1 | codebase-details (+IR) | item 8 | The root `.gitignore` already has `node_modules/`, `dist/` and `/test-results/`. | List only the true additions: `dist-single/`, `.vitest/`, `/playwright-report/`, `coverage/`. |
| N2 | codebase-details (+IR) | item 43 | `tests/unit/core/` is a layer, not a system. The bot test location is not given. | Use `tests/unit/scoring/`, `tests/unit/fight/` and so on. Name the bot test folder. |
| N3 | codebase-details (+IR, style) | item 47, line 968 | "Create, at save" describes this same document, which already exists. | Drop the item, or mark it done. |
| N4 | codebase-details | item 26, view | The prototype's deterministic visual random generator `vr()` (index.html:46-47) is not mentioned. | Say it is ported into `view/`. |
| N5 | codebase-details | item 12 | Where `seed`, `volume` and the Feel timings from config.js go is not stated. | State each destination. |
| N6 | codebase-details | item 46 | The brief's Out of scope line is misquoted (`design/game-brief.md:92`). | Quote it exactly, and cover the items and cards part. |
| N7 | codebase-details | item 15 | The rename of `ENH` (enhancements) to `upgrade` is not called out. | State the rename. |
| N8 | IR (+style) | item 29, line 820 | "A tap clears it" is ambiguous. | Write "skips the remaining effects and draws the final state", and say whether audio is cut. |
| N9 | style | line 730 | "The heart of the game" carries no information. | Write "the single scoring path ...". |
| N10 | style | lines 613-614 | "Enforced by a tool rather than by care" is vague. | Name the lint rules. |
| N11 | style | line 588 | Item 3 states a non-change. | Delete it; item 5 covers the rule. |
| N12 | style | lines 713, 747 | "Today" will go stale. | Write "In the prototype". |
| N13 | style | lines 669, 713 | "(Reviewer finding)" and "the reviewers" are uncited. | Cite the report path and finding ID. |
| N14 | style | lines 711-712 | "Lever" is jargon and the sentence is compressed. | Write "the map row count moves to config (7, down from 9), the main control for session length (Goal 6)". |
| N15 | style | line 809 | "Iteration 1" is unexplained. | Write "the prototype's UI restyle (commit da21b56)". |
| N16 | style | line 871 | "As real files" is unclear. | Write "copied (not linked)". |
| N17 | style | lines 905-908 | "row" vs the spec's "room"; "put together" vs `assembled()`. | Pick one term for each. |
| N18 | style | line 965 | "Minimal tier" is undefined. | Reference `modes.workflow` in `.claude/docs/workflow-modes.md`. |
| N19 | style | line 637 | "The project's CI/CD rules" has no path. | Give the path. |
| N20 | style | lines 990, 993 | "A play" and "each touched screen" are vague. | Write "one full run, or play to the first boss" and "each screen changed this round". |
| N21 | style | items 10, 24-47 | Item fields are inconsistent (Why without Proposed Changes, and the reverse). Some group headings lack round numbers. | Use the same fields in every item, and add round numbers to every heading. |
| N22 | style | line 997 | "*Drafted with EGM*" adds nothing. | Remove it, or move it to metadata. |

---

## Checked and correct (codebase-details)

These claims match the code:

* The function names `evaluate`, `scoreThrow`, `doThrow`, `finishThrow`, `monsterTurn`, `after`, `startFight`, `refill`, `rollItems` and `genMap`.
* The rarity weights.
* The Fog, Cramped, Clumsy and Chaos rules.
* The hit-flash and code-art fallback (:201-218).
* Audio starting on first input.
* The asset counts: 5 heroes and 13 monsters.
* mulberry32 as the random generator.
* The test roots `tests/unit` and `tests/integration`.
