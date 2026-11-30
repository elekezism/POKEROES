# Consolidated review: Rulebreaker Bosses phone overhaul

*   **Target:** `docs/designs/rulebreaker-phone-overhaul.md` (997 lines; feature spec 1..552,
    implementation plan 553..997)
*   **Mode:** consolidated, stages 5 to 9 run in order without stops, each in fresh contexts
*   **Date:** 2026-11-30

## Verdict

**Not ready to build.** There are 6 Blockers.

The overall design holds up in every stage that judged it:

*   a pure rules module behind `step(state, action)`;
*   seeded random streams;
*   a headless bot;
*   plain Canvas 2D;
*   re-tagging the existing items into build families;
*   no separate artifact system.

The failures are about how it gets built, not what gets built:

*   It ignores the studio's existing grow step and Web scaffold.
*   It has no order of work for each round.
*   Its types and config are left for the engineer to invent.
*   Its round gates can never fail.

Several new systems (finishes, three pack kinds, pity, two layouts) duplicate code the prototype
already has. Cutting them removes about a third of the findings.

## Stage reports

| Stage | Report | Blocker | Major | Nit |
| :--- | :--- | :--- | :--- | :--- |
| 5 Initial zoom-out | [zoom_out_report.md](zoom_out_report.md) | 1 | 8 | 6 |
| 6 Comprehension | [comprehension_report.md](comprehension_report.md) | 0 | 6 | 6 |
| 7 Critic (feature spec) | [critic_report.md](critic_report.md) | 0 | 21 | 37 |
| 8 Intermediate zoom-out | [intermediate_zoom_out_report.md](intermediate_zoom_out_report.md) | 1 | 10 | 4 |
| 9 Implementation readiness | [implementation_readiness_report.md](implementation_readiness_report.md) | 6 | 27 | 22 |

Many findings repeat across stages. The actions below merge them. Finding IDs use the stage prefix:
Z5, C6, CR (critic: D = design, S = structural, Y = style), Z8, IR.

## Actions

### 🔴 Blockers

**B1. Build round 0 on the studio's grow step, not by hand.**
*   **Problem:** `.claude/rules/prototype-code.md` says a prototype grows only through `/prototype`'s
    grow step (`.claude/skills/prototype/references/one-shot-5-grow.md`). That step copies
    `.claude/engines/web/scaffold/` and supplies four things:
    *   `src/game/`;
    *   `data/config.json` with the tweak panel;
    *   `assets/`;
    *   `src/hook.ts`, plus the `test:unit`, `test:e2e` and `smoke` scripts and a same-seed replay
        proof.
*   The plan writes its own `src/core/`, `config.ts`, `src/assets/` and scripts instead. That breaks
    `/smoke-check` and the studio's test runner, and it loses the tweak panel.
*   **Fix:**
    *   Round 0 runs the grow step.
    *   Pages, the PWA and the lint rules are added on top.
    *   The rules module lives in `src/game/` (or a documented sub-folder) and keeps the scaffold's
        config, assets and test layout.
    *   The design states that it departs from the grow step's default "no robot player, no tests"
        because the owner asked for a bot.
*   Verified: both files exist in the repo.

**B2. Give each round its own ordered work list with a checkpoint.** The items are grouped by layer,
not by round. Saves are tagged to the wrong round, and the change of map rows lands before round 1's
baseline is measured. Adopt this order:

| Round | Work |
| :--- | :--- |
| 0 | Grow and deploy |
| 1 | Split the rules, per-run seeds, the bot, the baseline report |
| 2 | Retune numbers only, against the baseline ("too easy" fixed on its own) |
| 3 | Portrait layout, touch, effects and transitions, saves, PWA |
| 4 | One Card pack, then the build families |
| 5 | Modes, unlocks, held-out sign-off |

*   Seals and the extra families happen only if needed.
*   Each round lists its items in the order to build them, and ends at a checkpoint.

**B3. Specify the data types in full.**
*   Every field of `RunState`, `Card`, `Monster`, `MapNode` and `Profile`.
*   Every `Action` with its payload, adding the missing ones: start run, abandon, open pack, Reliquary
    pick, campfire pick, altar cancel.
*   A table of every `GameEvent`, with its fields and the effect that plays it.
*   Events carry the value after the change (for example `hpAfter`).

**B4. Write a full config inventory.**
*   List every value with its key, default, range and step. Replace "ten or so … and so on".
*   Correct the wrong claims: `mapRows` already exists, and the mode multipliers are new values.
*   Add every new value.

**B5. Pin the toolchain.** Pin the devDependency versions to the scaffold's. Give the documented
setup that makes `typescript-eslint` work with the scaffold's TypeScript version, or drop the lint
rule and enforce the import ban with a test instead.

**B6. Let a round fail.**
*   **Problem:** CUJ 5 and the Verification Plan accept a round whenever its report "names each
    miss", but the Rounds table says the targets must hold.
*   **Fix:** a missed target blocks the next round, unless the owner waives it in writing in the
    round's report. Define round 5's trigger, and any optional round's, as a named target missing.

### 🟡 Major

**M1. Make the measurement trustworthy and affordable.**
*   **Seeds:** the held-out seeds run once, at sign-off. Tuning uses the tuning seeds only.
*   **Uncertainty:** each target is checked against the 95% range, not the point estimate. The "best
    family bot" choice is corrected for picking the best of several.
*   **Heroes:** assigned round-robin across seeds. The win-rate targets are per run, across all
    heroes.
*   **Budget:** each round runs only the modes that exist then. State the run budget and the time.
*   **Speed:** check Goal 2's speed target in CI.
*   **Bot:** define its heuristics in the plan, including all its thresholds as config values. Define
    the schema of its run records and reports.
*   **Bot versus human:** in round 4 the owner plays 10 runs of one family on Normal, and the result
    is compared with the bot's on the same seeds.

**M2. Goal 5 against the optional round 5.** Goal 5 (8 or more families at 5% or better) can't hold
if round 5 is skipped with 5 to 7 families. Make Goal 5 depend on the families built, or make the
families step required.

**M3. Fix the unlock arithmetic.**
*   With 5 heroes, unlocking Hell takes 10 wins, not 15: about 25 Normal runs plus about 50 Brutal
    runs at the target rates. Correct line 135, the test at line 933 and the open question.
*   Add a development-only "unlock all" switch through the scaffold hook's `params`, so the owner can
    judge Brutal and Hell.

**M4. Don't show results before their animation.** The view draws the engine's final state while
the effects still play. Keep drawing the previous state until the event queue is empty, then switch.

**M5. Rework saves.**
*   Save `rb.run` after every step. This removes the "settled" flag and the reload exploit, where a
    player could undo a discard or a pack.
*   Use no migration table for run saves: a version mismatch discards the run save with a message.
    Upgrade only the profile.
*   An older build never writes a newer profile. Write the profile before clearing `rb.run`.
*   Call `navigator.storage.persist()`, and show the iPhone install note while the profile is empty.
    Critic D11 says a home-screen app starts with storage separate from Safari's. This is
    unverified, so the note covers both cases.

**M6. Cut the new systems down to what's new.**
*   **Finishes:** fold them into the existing enhancements (`ENH`). The "scores twice" effect becomes
    one new enhancement, and "shiny" is a look, not a data field. This removes the Echo name clash
    with the monster rule, and the Ember clash with the item.
*   **Packs:** ship one Card pack, built on the Card Altar's existing add-card offer and the existing
    `RAR` rarity ladder. Drop the Relic pack, the Rune pack and the pity rule.

**M7. One layout.** Build portrait only, letterboxed on desktop, and drop landscape and the layout
override. `genMap` must not bake screen coordinates into the rules.

**M8. Hosting exposure (owner decision).**
*   Publish only `dist/` and keep `base: './'`.
*   Pages on a free account needs a public repository. If that is this repository, it also publishes
    `.claude/`, `references/` (your sketch) and `docs/research/`.
*   Decide: a separate game-only repository, or accept that the studio files are public.

**M9. Per-run seed source.** The "base value" must be random per profile, created on first launch
and stored in `rb.profile`. Otherwise every device plays the same sequence of runs.

**M10. Port without changing behaviour.**
*   Fix the scoring order to match the prototype (`index.html` 814-841).
*   Flag the Hourglass change, which now applies only to the reset countdown.
*   Add a replay test proving that the ported rules give the same results as the prototype for fixed
    seeds and inputs. This comes from the grow step's same-seed proof, not a separate golden-test
    suite.

**M11. Cover every item.** The item-effect hooks must cover all 30 items: list each item's hook.

**M12. Add the standard's Risks & Mitigations section.** Keep it short, one line per risk: grind,
bot not matching humans, iPhone storage, session length, the effects workload.

**M13. Meet the coding standards.**
*   Doc comments on public APIs.
*   Unit tests for map, shop, rooms, legal actions and the bot report.
*   A retained screenshot in `production/qa/evidence/` for every screen each round touches.
*   A complete Pages workflow.
*   A corrected key map and `fit()`.

### 🟢 Nit (grouped)

*   **Undefined terms:** turn, seals, Pixelwright, Reliquary, Gatewarden, Spite and Leech (monster
    rules, not items), Chaos versus "Rulebreaker", studio skills and tiers, "iteration 1", "the
    reviewers", and "range" used with two meanings.
*   **Structure:** two sections at the wrong heading level. Event payloads, the subset count and the
    asset location belong in the Detailed plan. Item 47 lists the design doc as a file to build.
*   **References:** link `concepts_brief_review.md`, and point the research link at the `.txt` as
    well as the `.pdf`.
*   **Small corrections:**
    *   The unused `loot` stream.
    *   How a preview scores random effects: say expected value, or ignore them.
    *   "Already work" and "re-tags the 30 items" in the families text.
    *   CUJ 1's subjective "Then".
    *   The Overview's absolute claim against Goal 4's ranges.
    *   The `BASE_PATH` duplicate.

## Mitigations rejected because they add scope

The reviewers proposed these. Simpler fixes above replace each one:

*   Profile export and import.
*   Backup keys plus a deploy-rollback test.
*   Pack mapping tables.
*   A separate golden-test suite, and Alternative K.
*   A separate presentation state.
*   Running Hell 1,000 times every round.
*   A full Risks table.

## Traceability

| Action | Source findings |
| :--- | :--- |
| B1 | Z5 #1, Z8 Blocker, IR Blocker 1, IR Blocker 6, CR S2 |
| B2 | IR Blocker 2, Z5 #2 #4, Z8 round plan |
| B3 | IR Blocker 3, Z8 (event after-values) |
| B4 | IR Blocker 4, C6 #9 |
| B5 | IR Blocker 5 |
| B6 | CR D2, Z8 |
| M1 | CR D3 D4 D5 D6, Z5 #8 #15, IR (bot heuristics, schemas, Goal 2) |
| M2 | C6 #1, CR D7, Z5 #7 |
| M3 | C6 #2, CR D8, Z8 (dev switch) |
| M4 | CR D9, Z8 |
| M5 | CR D10 D11 D12, Z5 #9, Z8 |
| M6 | Z5 #5 #6 #13, C6 #3 #4 #5, CR Y1 D16 D17 Y10, Z8 |
| M7 | Z5 #3, IR (genMap coordinates) |
| M8 | CR D13, Z8, Z5 #11 |
| M9 | C6 #6 |
| M10 | IR (scoring order, Hourglass, replay test), Z8 |
| M11 | IR (item hooks) |
| M12 | CR D1 |
| M13 | IR (doc comments, tests, evidence, workflow, keys, fit) |
| Nits | C6 #7-#12, CR S1 Y2-Y6 and others, Z5 #10 #12 #14, IR nits |

## Decisions for the owner before resolving

1.  **Hosting exposure (M8):** a separate game-only GitHub repository, or make this one public,
    which publishes `.claude/`, `references/` and `docs/research/`.
2.  **The leaner scope (M6, M7):** fold finishes into enhancements, ship one Card pack with no pity,
    portrait only. Or keep the larger systems and accept the extra findings.
3.  **The round order (B2):** the order above moves portrait, effects and saves to round 3, after a
    numbers-only retune in round 2.
