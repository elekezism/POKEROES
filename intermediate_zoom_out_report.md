# Goldfish Review Report: Stage 8 (Intermediate Zoom Out)

**Target:** `E:/game-studio/docs/designs/rulebreaker-phone-overhaul.md` (`L1-997`; FeatureRange 1-552, DetailedRange 553-997)
**Mode:** REVIEW. **Inputs:** `zoom_out_report.md` (Stage 5), `comprehension_report.md` (Stage 6), `critic_report.md` (Stage 7). The document has not changed since Stage 5.

## Reviewer Status

| Reviewer | Status |
| --- | --- |
| `egm-zoom-out` | completed (one instance; read the full document, all three reports and the needed context files; context sufficiency passed) |

**Severity breakdown:** 1 Blocker, 10 Major, 4 Nit (15 findings).

## Prioritized Findings (Blockers -> Major -> Nits)

### 1. The grow step is still not used, and two Critic fixes would rebuild it by hand (carried over from Stage 5 #1) - Severity: Blocker
* **Reviewer Lens:** `egm-zoom-out`
* **Affected Scope:** `L192-213`, `L405`, items 1-11 and 36-37. Relates to Critic S2, D19 and S9.
* **Discrepancy Description:**
  * Critic S2 confirms that assets belong in the root `assets/` folder (directory-structure.md L9).
  * S2's suggested `publicDir` conflicts with the scaffold, which sets `publicDir: false` and imports its assets (scaffold `vite.config.ts` L11-14).
  * D19's golden tests against the prototype repeat the grow step's same-seed replay.
  * S9's "Alternative K" (TypeScript and Vite) is moot, because the grow step already prescribes that stack.
* **Rationale & Recommendation:**
  * Follow the scaffold. Give item 11's `public/icons/` an explicit exception.
  * In round 1, first extract the engine while keeping the single `rng()` order, so the grow replay still matches. Then add per-run seeds and streams as a deliberate, expected change.
  * Drop the golden tests and Alternative K.
  * State that the design departs from grow section 9's default ("Write no robot player or tests of your own", `one-shot-5-grow.md` L224) because the owner asked for it.

### 2. The view shows the end state while effects are still playing - Severity: Major
* **Reviewer Lens:** `egm-zoom-out`
* **Affected Scope:** "The split" diagram and bullets, `L217-236`, `L240-243`, `L249-251`. Relates to Critic D9. Stage 5 rated this split as one of the parts that hold up.
* **Discrepancy Description:**
  * `step()` returns the fully resolved state, and `view/render` reads that state.
  * `eventPlayer` plays the effects only afterwards.
  * So lowered HP, the next hand or the reward screen appear before the card flight ends.
  * This is the only later finding that changes the core diagram.
* **Rationale & Recommendation:**
  * Do not add D9's separate "presentation state".
  * Instead, the renderer keeps drawing the previous state until the event queue is empty, then swaps to the new one.
  * Events that change a number on screen carry the value after the change (for example `damageDealt { hpAfter }`). A tap to skip just swaps early.
  * Show this in the diagram.

### 3. Save after every step instead of at "settled" points - Severity: Major
* **Reviewer Lens:** `egm-zoom-out`
* **Affected Scope:** Goal 7 (`L90-91`), Seeds (`L261-262`), Saves (`L270-272`), item 21 (`L765`, `settled`), diagram `L231`, CUJ 2 (`L157-158`).
* **Discrepancy Description:**
  * Stage 5 approved "Saves only at settled points". Critic D10 shows this lets a player reload to exploit the game, and the document text supports D10.
  * Saves happen at turn start and store the random-stream positions. A player can discard, see the new cards, close the tab and resume knowing them. The same works for opening a pack and then buying something else.
  * D10's fix needs every action sorted into "saves" and "doesn't save".
* **Rationale & Recommendation:**
  * Rules finish before any effect plays (`L251`), so the state after every `step` is already valid.
  * Write `rb.run` after every step, and drop the `settled` flag and the "settled point" wording.
  * The Non-Goal at `L123` still holds, because nothing saves mid-animation. CUJ 2 becomes "resumes after the last action".
  * This is less code than the current plan, and it closes the exploit.

### 4. No round can fail, so the round plan has no gate - Severity: Major (changes the round plan)
* **Reviewer Lens:** `egm-zoom-out`
* **Affected Scope:** CUJ 5 (`L187-188`), Rounds table (`L403-410`), Verification (`L986-987`), `L351`. Relates to Critic D2, Comprehension #1, Critic D7, and Stage 5 #2, #4 and #7.
* **Discrepancy Description:**
  * CUJ 5 and Verification accept a round when its report "names each miss". The Rounds table says the targets must hold. The two contradict each other.
  * Round 5's trigger is undefined, and Goal 5 fails by design if round 5 is skipped.
  * `L351` says "5 to 8" families but then lists 6 as the minimum.
* **Rationale & Recommendation:**
  * Adopt one rule: a missed target blocks the next round unless the owner waives it in writing.
  * Round 5 runs exactly when Goal 5 fails after round 4.
  * Suggested round plan:

    | Round | Content |
    | --- | --- |
    | R0 | The grow step, and deploy today's landscape game |
    | R1 | The rules split and the bot, plus a baseline |
    | R2 | A numbers-only retune (including rows 9→7), and the families tagged on today's content |
    | R3 | Portrait, touch, effects, saves and PWA (CUJs 1-2) |
    | R4 | The Card pack |
    | R5 | Modes, unlocks, and the held-out sign-off |
    | Conditional | More families or seals |

### 5. Use the held-out seeds once, at sign-off - Severity: Major
* **Reviewer Lens:** `egm-zoom-out`
* **Affected Scope:** Goals (`L58-60`), "Two seed sets" (`L392-393`), Verification (`L985`), item 38 `--hero all`. Relates to Critic D3, D4 and D5, and Stage 5 #8 (about 50,000 runs, roughly 4 hours a round).
* **Discrepancy Description:**
  * Each round's held-out report feeds the next round's tuning, so those seeds stop being held out (D3).
  * `L985` runs every mode every round, but Brutal and Hell only exist from round 4 on (`L409`).
  * D4 raises Hell to n=1,000, which makes the run budget even larger.
* **Rationale & Recommendation:**
  * Per-round reports use the tuning seeds and only the modes that exist in that round.
  * Assign heroes round-robin by seed, and pool the targets with a minimum per hero.
  * Run the held-out set once, at Goal 4/5 sign-off, with a larger n for Hell only.
  * Define "holds" as: the point estimate falls inside the band.

### 6. Drop the finish layer - Severity: Major
* **Reviewer Lens:** `egm-zoom-out`
* **Affected Scope:** Shiny cards table (`L333-342`), families 7 and 9 (`L362`, `L364`), `L350-351`. Strengthens Stage 5 #6 and #13. Explains Comprehension #3 and #4 and Critic Y1, D16, D17 and Y10.
* **Discrepancy Description:**
  * Every naming and definition finding about upgrades vs finishes comes from the second card layer. That includes "Echo" clashing with the monster rule and "Ember" clashing with Ember Ring.
  * Three of the finishes nearly duplicate the existing `ENH` enhancements (`index.html` L508-512).
  * The reviewers' fixes would add more description to a layer that need not exist.
* **Rationale & Recommendation:**
  * Keep one enhancement layer. Add Echo, renamed, as a fifth enhancement, and make "shiny" just the look of a rare roll.
  * Families 7 and 9 then rely only on Crystal and Serrated. Families 1-3, 5 and 7-9 can all be built from today's content, so Goal 5 can be measured in the retune round, before packs exist.
  * Add a short definition of the four existing enhancements (Comprehension #3).

### 7. Base the Card pack on the existing Card Altar and drop the other two pack kinds - Severity: Major
* **Reviewer Lens:** `egm-zoom-out`
* **Affected Scope:** Booster packs (`L322-332`), item 20 (`L754-755`), item 12 (`L670`). Strengthens Stage 5 #5. Relates to Comprehension #5 and Critic D15, Y11 and Y12.
* **Discrepancy Description:**
  * The reviewers' fixes add a pack-to-item rarity mapping table for each of three pack kinds, plus a rewording of the pity counter.
  * No stage noticed that `genAltar` (`index.html` L1012-1013) already offers "add a card", enhanced with probability `altarEnhChance`.
* **Rationale & Recommendation:**
  * Make a Card pack three of those offers, with the enhancement chance raised by pack rarity on the existing `RAR` ladder (`L550`).
  * Drop the Relic and Rune packs and the pity counter. No mapping table is then needed.

### 8. The unlock chain is miscounted, and the owner cannot reach Brutal or Hell to judge them - Severity: Major
* **Reviewer Lens:** `egm-zoom-out`
* **Affected Scope:** `L107-108`, `L135-136`, `L282-286`, `L546-547`, test `L933` ("15-win chain"), Goal 11 (`L110-111`), owner check (`L994-995`). Relates to Comprehension #2 and Critic D8.
* **Discrepancy Description:**
  * The rules as written need 10 wins: 5 on Normal and 5 on Brutal. Hell wins unlock nothing.
  * At the best bot's win rates that is about 75 runs, not 25. Test `L933` would build the wrong number into the code.
  * New in this stage: from round 4 on, the owner's Goal 11 check and the CUJ 3-4 checks cannot reach Brutal and Hell in practice.
* **Rationale & Recommendation:**
  * Correct the arithmetic.
  * Bring the "gentler path" decision forward to the round that adds unlocks.
  * Add a dev-only unlock switch through the scaffold hook's existing `params` (`src/hook.ts` L45). It should work only on the dev server, like the tweak panel.

### 9. Hosting: publish only the build, not the checkout - Severity: Major (owner decision)
* **Reviewer Lens:** `egm-zoom-out`
* **Affected Scope:** Hosting (`L200-206`), Alternative H (`L474-485`), privacy NFR (`L527`). Relates to Critic D13 and D1. Confirms Stage 5 #11.
* **Discrepancy Description:** A public repository of this checkout would publish `.claude/`, `references/` and `docs/research/`.
* **Rationale & Recommendation:**
  * `share-link.md` L64-65 says any host that serves a folder will work, because the paths are relative.
  * Publish only `dist/`, either as a Pages repository holding just the built files or on a folder host. The game's source then never sits in a second remote, which also reduces the risk of pushing to `origin` by mistake.
  * Keep `base: './'` and drop `BASE_PATH`.
  * The trade-off is that the test gate runs locally rather than in Actions. The owner should decide.

### 10. iPhone home-screen storage: fix the advice, but do not add export/import - Severity: Major
* **Reviewer Lens:** `egm-zoom-out`
* **Affected Scope:** `L278-281`, item 32 (`L842-843`). Relates to Critic D11.
* **Discrepancy Description:**
  * The pause screen tells players to install the game only after they already have progress.
  * Critic D11 says an iOS home-screen app has storage separate from Safari's. The reviewer could not verify this from the provided files.
  * If D11 is right, following the advice starts the player on an empty profile.
  * D11's fix, export and import of `rb.profile`, is a new feature built for a profile that holds 10 wins.
* **Rationale & Recommendation:**
  * Show the install note on the title screen while the profile is still empty.
  * Call `navigator.storage.persist()`.
  * Correct `L280-281`.

### 11. Profile rollback: reconcile Stage 5 #9 with Critic D12 - Severity: Major
* **Reviewer Lens:** `egm-zoom-out`
* **Affected Scope:** `L274-277`, item 23 (`L781`), rollback NFR (`L532`).
* **Discrepancy Description:**
  * Stage 5 says to remove the migration table. D12 adds backup keys, a fixed write order, and a deploy N/N-1/N rollback test.
  * Both are partly right. "Set aside" (`L276`) is undefined, and the next profile write would overwrite the unlocks.
* **Rationale & Recommendation:**
  * Do not add a migration table.
  * An older build that finds a newer profile never writes to it during that session.
  * At run end, write the profile before clearing `rb.run`.
  * Replace the deploy-rollback test with a unit test on `save.ts`.

### 12. One owner play log per round - Severity: Nit
* **Reviewer Lens:** `egm-zoom-out`
* **Affected Scope:** Goal 6 (`L86-88`), `L991`, Goal 11, `L994-995`. Relates to Critic D6 and D20.
* **Discrepancy Description:**
  * Goal 6 is checked by multiplying a turn count by a hand-timed turn.
  * Critic D20 adds separate calibration runs to measure the gap between bot and human.
* **Rationale & Recommendation:**
  * While doing the Goal 11 check, the owner logs runs played, wins and minutes per run.
  * That one record checks Goal 6 and gives the bot-to-human gap, with no new tooling.

### 13. Keep the new Risks section short - Severity: Nit
* **Reviewer Lens:** `egm-zoom-out`
* **Affected Scope:** Whole document. Relates to Critic D1.
* **Discrepancy Description:** Likelihood and owner columns add nothing on a single-owner project at the minimal tier (`L965`).
* **Rationale & Recommendation:**
  * Fold Open Questions into a plain list of risk, mitigation and round.
  * Keep D1's one-line mitigation: `git remote set-url --push origin DISABLED`.

### 14. Seeds - Severity: Nit
* **Reviewer Lens:** `egm-zoom-out`
* **Affected Scope:** `L258-266`, item 13 (`L678-680`). Relates to Comprehension #6, Critic D14 and D22, and Stage 5 #12.
* **Rationale & Recommendation:**
  * Store a random seed base per profile in `rb.profile`.
  * Drop the `loot` stream.
  * Restate `L263-264` to say that only the map stays exactly comparable between rounds.
  * Let runs on typed-in seeds count toward unlocks. An offline single-player game does not need a rule against farming.

### 15. Device performance test timing, and the preview for chance effects - Severity: Nit
* **Reviewer Lens:** `egm-zoom-out`
* **Affected Scope:** `L511-512`, `L387` / `L729`. Relates to Critic D21 and Comprehension #12.
* **Rationale & Recommendation:**
  * Move D21's device frame-rate test to the effects round. Round 0 has no "busiest effect" to measure.
  * State that the throw preview uses expected values for chance effects (Gambler's Die, Crystal shatter). The bot's choice of throw depends on this.

## Contradictions Between Stages

| Topic | Stage 5 | Later report | What the document text supports |
| --- | --- | --- | --- |
| Saves at settled points | Holds up | Critic D10: allows reload exploits | D10 (finding 3) |
| Portrait layout in round 0 | #2: move it to a later round | Critic Y18: reword round 0 but keep portrait in it | Stage 5 (`L405`; Y18 itself notes that "plays the same" cannot be tested alongside a new layout) |
| Save migrations | #9: drop them | Critic D12: add backup and rollback machinery | Both partly (reconciled in finding 11) |
| Hand-built project setup | #1: use the grow step | Critic S9 / D19: add Alternative K and golden tests | Stage 5 (finding 1) |
| Asset folder | not raised | Critic S2: use `publicDir` | The scaffold (`publicDir: false`) |

If Stage 5 #3 is accepted, Alternative G's "two layouts" (`L469`) must also change.

## Review Mitigations That Would Add Scope

The reviewer recommends rejecting these in favour of the simpler alternatives above:

| Proposed mitigation | Source | Simpler alternative |
| --- | --- | --- |
| Profile export/import | D11 | Finding 10 |
| Backup keys and a deploy-rollback test | D12 | Finding 11 |
| Pack-to-item mapping tables and pity rewording | D15, Y11, Y12 | Finding 7 |
| Upgrade/finish tagging and renames | Comprehension #3, #4, Y1 | Finding 6 |
| Golden tests against the prototype | D19 | Finding 1 |
| Alternative K | S9 | Finding 1 |
| Separate presentation state | D9 | Finding 2 |
| A classification of every action as saving or not | D10 | Finding 3 |
| Hell at n=1,000 every round | D4 | Finding 5 |
| A full Risks table | D1 | Finding 13 |

## Overall Verdict

The design's shape and round plan should change before Stage 9.

* **Architecture:** the view must keep showing the old state until the effects finish (finding 2). Saving should happen after every step, which removes both the `settled` concept and the reload exploit (finding 3).
* **Round plan:** add a real gate between rounds and a defined trigger for round 5 (finding 4). Adopt the grow step (finding 1), and do a numbers-only retune before adding any new system.
* **New systems:** most naming and specification findings come from systems that duplicate existing code: the finish layer, three pack kinds and pity. These collapse onto `ENH`, `RAR` and the altar's add-card offer (findings 6 and 7). That also lets the families be measured on today's content.
* **Measurement:** measurement should get cheaper, not larger (finding 5).
* **Unlocks:** the unlock chain needs correct arithmetic and a dev-only unlock switch so the owner can actually judge Brutal and Hell (finding 8).
