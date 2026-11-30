# Goldfish Review Report: Stage 5 (Initial Zoom Out)

**Target:** `E:/game-studio/docs/designs/rulebreaker-phone-overhaul.md` (`1-997`; FeatureRange 1-552, DetailedRange 553-997)
**Mode:** REVIEW. **Standard:** `zoom-out-standard.md`. **Scope:** full file.

## Reviewer Status

| Reviewer | Status |
| --- | --- |
| `egm-zoom-out` (instance A) | completed |
| `egm-zoom-out` (instance B) | completed |

Context sufficiency passed for both instances: the objective (five player complaints plus three code blockers, a phone build, measurable difficulty) and the motivation are clear.

To check for reuse, both instances also read framework files outside the supplied context: `.claude/rules/prototype-code.md`, `.claude/skills/prototype/references/one-shot-5-grow.md`, `.claude/engines/web/README.md`, and (instance A only) `.claude/engines/web/scaffold/src/hook.ts`.

**Severity breakdown (after deduplication):** 1 Blocker, 8 Major, 6 Nit.

## Prioritized Findings (Blockers -> Major -> Nits)

### 1. Round 0 skips the studio's required grow step and rebuilds the web scaffold by hand. Severity: Blocker
* **Reviewer Lens:** `egm-zoom-out` (A and B)
* **Affected Scope:** Technical Plan, "Where it lives and how it ships" (L192-213); Rounds table, round 0 (L405); Detailed items 1-11 (L560-659), 12 (L663-673), 33 (L846-855) and 36-37 (to L877).
* **Discrepancy Description:**
  * `.claude/rules/prototype-code.md` says a one-shot "grows only through `/prototype`'s grow step". That step (`one-shot-5-grow.md`, `.claude/scripts/one-shot-grow.sh`, `.claude/engines/web/scaffold/`) already provides:
    * the pinned `package.json` and lockfile, and the Vite, TypeScript and Playwright configs;
    * `src/hook.ts` (`window.game`, `?seed=`, `?manual=1`, `press`, `step`);
    * `data/config.json` with the tweak panel (`src/dev/tune.ts`);
    * `assets/` carried over with `provenance.yaml`;
    * browser-free rules in `src/game/` with starter Vitest and Playwright tests;
    * a same-seed replay that proves the grown game plays the same as the prototype;
    * the `engine.name: Web` record.
  * The design never names this step. It goes through `/setup-engine` and specifies everything by hand, with different conventions:
    * `src/core/config.ts` instead of `data/config.json`, which silently drops the tweak panel;
    * `src/core/` instead of `src/game/`;
    * `src/assets/` instead of `assets/`;
    * its own `window.game` hooks in `main.ts` instead of `src/hook.ts`.
  * Round 0's done-condition ("plays the same on a phone") is what the grow step's replay proves. The design has no equivalent proof.
* **Rationale & Recommendation:**
  * Make round 0 "run `/prototype`'s grow step", then add only what is new on top: the Pages workflow, the PWA (vite-plugin-pwa, icons), ESLint with the import ban and the `Math.random` ban.
  * Keep tuning values in `data/config.json` (rules code can import JSON without touching the browser). Use `src/game/`, or state why `core/` has to differ. Reuse `src/hook.ts`.
  * In the Detailed Plan, re-label the files the grow step creates as "from the grow step, then modified" instead of "Create".

### 2. Round 0 builds the phone view on code that round 1 then splits apart. Severity: Major
* **Reviewer Lens:** `egm-zoom-out` (A and B)
* **Affected Scope:** Rounds table, rows 0-1 (L405-406); Detailed "Drawing and input (rounds 0, 2, 3)" (L786), items 24-25 (L786-798).
* **Discrepancy Description:** The portrait layout and touch input are written against the prototype's tangled loop in round 0. Round 1 then moves the rules out and rewires input to send `Action`s to `engine.step`, so the round 0 view work is done twice. It also mixes a layout change, which changes behaviour, into the step meant to prove "plays the same".
* **Rationale & Recommendation:** Round 0: grow the prototype and deploy the existing landscape game to Pages. Round 1: the rules split and the bot. Move the portrait layout, touch and PWA to round 2, alongside the new `view/scenes`, effects and saves, where CUJ 1 and CUJ 2 are checked anyway.

### 3. Keeping both a landscape and a portrait layout is work no goal asks for. Severity: Major
* **Reviewer Lens:** `egm-zoom-out` (A and B)
* **Affected Scope:** Goal 1 (L62-65); "Portrait layout and touch" (L304-318); Detailed items 22 (layout-override setting) and 25 (`getLayout` for both).
* **Discrepancy Description:** Goal 1 asks for portrait on phones and that desktop "keeps working with mouse and keyboard". It does not ask for a landscape layout. With two layouts, every scene, effect position, Playwright check and screenshot exists twice, through all six rounds. The layout-override setting is speculative.
* **Rationale & Recommendation:** Build one portrait layout (360×640), letterboxed and scaled on desktop, with mouse hover and keys kept. Remove the layout override and move landscape to Future Improvements. A single `getLayout()` keeps the option open.

### 4. "Too easy" is never retuned on its own, and round 3 is the bundle that Alternative D rejects. Severity: Major
* **Reviewer Lens:** `egm-zoom-out` (A and B)
* **Affected Scope:** The Problem (L28, L47-54); Rounds table, round 3 (L401-410, especially L408); Alternative D (L440-446); Detailed item 15 (map rows, L711-712).
* **Discrepancy Description:**
  * Alternative D rejects "everything at once" because "nothing can say which change did it". Round 3 then lands packs, finishes, 5-8 families and the first retune together.
  * Cutting `mapRows` from 9 to 7 is a real balance change. It is buried in a Detailed item and missing from the Rounds table.
  * The concept review noted that "too easy" may be largely a tuning problem (`map2Hp`, `rowHpGrowth`, item multipliers; `concepts_brief_review.md` L183).
* **Rationale & Recommendation:** Add a numbers-only retune of today's content, including the rows change, right after the round 1 baseline (round 2, or a round 3a), measured against Goal 4's Normal band. Then measure packs, and then finishes, as separate steps on top. List the rows change in the Rounds table.

### 5. Booster packs add three kinds, a second rarity ladder and a pity rule. Severity: Major
* **Reviewer Lens:** `egm-zoom-out` (A and B)
* **Affected Scope:** New systems, "Booster packs" (L322-332); Detailed item 20 (`rollPack(kind)`, L750-757).
* **Discrepancy Description:**
  * Three pack kinds triple the reveal flows, the tuning and the bot's buying logic:
    * the Relic pack duplicates the shop's item slots and the Reliquary (`rollItems(3,1)`), the same reason Alternative E gives for rejecting a separate artifact system;
    * the Rune pack duplicates the level-up picked after every kill.
  * Packs use four rarities (Common/Rare/Epic/Legendary), while items use the prototype's three (`RAR = ['Common','Uncommon','Rare']`, index.html L550). There is no mapping between the two ladders.
  * The pity counter (every 8th pack) adds state before anyone knows whether packs feel stingy.
* **Rationale & Recommendation:** Ship one Card pack in round 3. Reuse `RAR`/`RAR_COL` and `rollItems`, or define one rarity scale shared by items and packs. Leave pity out until the bot's pack logs show long droughts. Add Relic or Rune packs only if a later report asks for them.

### 6. Most shiny finishes repeat the existing altar enhancements. Severity: Major
* **Reviewer Lens:** `egm-zoom-out` (B)
* **Affected Scope:** New systems, Shiny cards table (L333-343); Card type `upgrade?` plus `finish?` (L692).
* **Discrepancy Description:** Three of the four finishes match enhancements already in `config.js`: Gleam (+30 points) ≈ Serrated (+20 points), Ember (+6 Mult) ≈ Runed (+4 Mult), Prism (x1.5 Mult) ≈ Crystal (x2, shatters). Only Echo is a new effect. A second, near-identical layer doubles what a card can carry. It adds cases to the scoring order and makes the hand harder to read on a 360-wide phone screen, which concept review objection 6 rated a Blocker. The gacha excitement comes from the pack reveal, not from a second stat layer.
* **Rationale & Recommendation:** Have Card packs deal cards with the existing enhancements, with better odds at higher pack rarity. Add Echo as a fifth enhancement. Make "shiny" the look of a rare-rolled card rather than a separate data field. Add a real second layer only if a bot report shows too little build variety.

### 7. Goal 5's family count can fail by design if the optional round 5 does not run. Severity: Major
* **Reviewer Lens:** `egm-zoom-out` (B)
* **Affected Scope:** Goal 5 (L82-85); "Build families" (L350-352); Rounds 3 and 5 (L408, L410).
* **Discrepancy Description:** Goal 5 requires at least 8 families at a win rate of 5% or better. Round 3 builds "5 to 8", and round 5, which grows the list toward 10, runs only if the numbers ask for it. If round 3 builds 5 and round 4's report looks fine, Goal 5 fails by construction. The optional round is in effect required.
* **Rationale & Recommendation:** Either state Goal 5 against the families actually built (for example, "every built family reaches 5%, with at least 5 families") or commit to 8 in round 3. Make round 5's trigger and Goal 5 say the same thing.

### 8. The win-rate targets do not say which hero is measured, and the cost of measuring is never stated. Severity: Major
* **Reviewer Lens:** `egm-zoom-out` (B)
* **Affected Scope:** Goals 4-5 (L74-85); CUJ 5 (L176-188); Detailed item 38 (`--hero <id>|all`); Verification, "Measurement" (L984-988); bot Policies (L386-391).
* **Discrepancy Description:**
  * There are five heroes with different HP and bonuses, and unlocks depend on wins per hero. The targets never say whether "best family bot" means one hero, all heroes pooled, or every hero separately.
  * Running `--policy all --hero all` over 300 held-out seeds in 3 modes is about 5 × 11 × 3 × 300 ≈ 50,000 runs, roughly 4 hours per round at the stated speed. The design does not acknowledge this.
  * The family policies hard-code HP thresholds (40%, 60%, 35%) that are not in config.
* **Rationale & Recommendation:** Define what is measured: for example, heroes assigned round-robin by seed, targets pooled across heroes, plus a minimum per hero. State the run budget per round. Move the bot's thresholds into config.

### 9. Run saves get a migration system that version 1 does not need. Severity: Major
* **Reviewer Lens:** `egm-zoom-out` (A rated it Major, B rated it Nit; recorded as Major because the run-state shape changes almost every round, so a promise to migrate run saves means a new migration each round)
* **Affected Scope:** "Saves and unlocks" (L274-277); Detailed item 23 (`MIGRATIONS`, `CURRENT_VERSION = 1`, L777-784); item 43's migration test (L934).
* **Discrepancy Description:** A migration table with nothing to migrate serves only future needs. A run save is minutes to hours old and can be thrown away. Only the profile (unlocks) is worth keeping across versions, which is the split the concept review recommended (`concepts_brief_review.md` L101-103).
* **Rationale & Recommendation:** For run saves, check the version only, and on a mismatch set the save aside with the existing message. Give the profile a version field, and add its first migration only when its shape first changes. Narrow the save tests to match.

### 10. The rubric costs work every round and decides nothing. Severity: Nit
* **Reviewer Lens:** `egm-zoom-out` (A and B)
* **Affected Scope:** Goals paragraph (L113-116); Measurement, "The rubric" (L397-399); Detailed item 45 (L949-955).
* **Discrepancy Description:** Each round, a fresh agent scores four games against written anchors from a prompt template. By the document's own account, the scorer cannot play any of the games and the rubric gates nothing. The three reference games' scores do not change between rounds.
* **Rationale & Recommendation:** Keep the rubric, since the user asked for it. Score the reference games once, then score only this game, after rounds 3 and 4. Goal 11 (the owner plays the build) stays the real judge.

### 11. `BASE_PATH` duplicates what the scaffold's relative base already does. Severity: Nit
* **Reviewer Lens:** `egm-zoom-out` (A and B)
* **Affected Scope:** Hosting (L200-202); Detailed items 4 (L595-596) and 7 (L633).
* **Discrepancy Description:** The scaffold's `vite.config.ts` uses `base: './'`, which already works from a GitHub Pages sub-path. The environment variable is extra wiring.
* **Rationale & Recommendation:** Keep the relative base. Add `BASE_PATH` only if the vite-plugin-pwa manifest `scope` or `start_url` turns out to need an absolute path, and say so.

### 12. Code-level detail in the Technical Plan, and a `loot` stream that nothing uses. Severity: Nit
* **Reviewer Lens:** `egm-zoom-out` (A and B)
* **Affected Scope:** "The split" (L238-243, event payloads such as `cardScored { cardId, points, mult }`); bot Policies (L387, "at most 218 for 8 cards"); random streams (L260, `loot`).
* **Discrepancy Description:** Event field shapes and the card-subset count are implementation detail inside a feature-level section. The `loot` stream is never tied to any draw: the shop, packs, the Reliquary and kill gold already have owners or need none, and the concept brief listed five streams, not six.
* **Rationale & Recommendation:** Move the payload and subset details to Detailed items 14 and 39. Either say which draws `loot` owns or drop it.

### 13. Two finish names already mean something else in the game. Severity: Nit
* **Reviewer Lens:** `egm-zoom-out` (A)
* **Affected Scope:** Shiny cards table (L333-342).
* **Discrepancy Description:** "Echo" is the name of the existing `noRepeat` monster rule (index.html L537). "Ember" overlaps the existing item Ember Ring (index.html L562).
* **Rationale & Recommendation:** Rename both finishes. If finding 6 is accepted, rename only the one that becomes a fifth enhancement.

### 14. File-list and reference errors. Severity: Nit
* **Reviewer Lens:** `egm-zoom-out` (A and B)
* **Affected Scope:** Detailed item 47 (L968-970); Additional Resources (L540).
* **Discrepancy Description:** Item 47 lists this design document itself as a file to create. Additional Resources links to `docs/research/roguelite-mechanics-reference.pdf`, but the file in the workspace is `roguelite-mechanics-reference.txt`.
* **Rationale & Recommendation:** Drop item 47. Point the reference at the existing file, or add the PDF.

### 15. The bot's tuning thresholds are not data-driven. Severity: Nit
* **Reviewer Lens:** `egm-zoom-out` (B)
* **Affected Scope:** bot Policies (L386-391); Detailed item 38/39.
* **Discrepancy Description:** The family policies hard-code HP thresholds (40%, 60%, 35%). This conflicts with the project standard that tuning values live in external config.
* **Rationale & Recommendation:** Move the thresholds into config (`data/config.json`, per finding 1).

## What Holds Up (both instances agree)

* The rules/drawing split through `step(state, action) -> {state, events}`.
* Separate seeded random streams, and a seed per run.
* Saves only at settled points, in `localStorage`.
* Plain Canvas 2D rather than a framework, which matches the scaffold's default starter.
* Re-tagging the existing 30 items into families instead of adding new content.
* No separate artifact system; unlocks wait until round 4; seals and item combinations are held back as conditional round 5 work.
