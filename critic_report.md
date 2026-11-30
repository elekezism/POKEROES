# Goldfish Review Report: Stage 7 (Critic Review)

**Target:** `E:/game-studio/docs/designs/rulebreaker-phone-overhaul.md` (lines 1-552)
**Mode:** REVIEW
**Standard:** `feature-spec-standard.md` (egm-design, egm-structural); egm-style used its persona only, with no document standard.

## Reviewer Status

| Reviewer | Status | Raw findings |
| --- | --- | --- |
| `egm-design` | completed | 13 Major, 11 Nit |
| `egm-structural` | completed | 4 Major, 9 Nit |
| `egm-style` | completed | 7 Major, 22 Nit |

Each reviewer ran once, in a fresh subagent context.

**After deduplication:** 0 Blocker, 21 Major, 37 Nit.

**How findings were merged:**
- When two or more lenses reported the same problem, the finding is listed once, under the lens that gave the fullest account. The other lenses are named under "Also raised by".
- When lenses gave the same finding different severities, the higher one is kept.
- Some egm-style citations pointed past line 552 (lines 670, 765 and 904). Those parts were dropped because they are out of scope.

---

## Lens: egm-design

### Major

**D1. No Risks & Mitigations section**
- **Also raised by:** egm-structural.
- **Location:** whole document. Risk material is scattered across Open Questions (130-139), NFR Saves/Privacy (508-532) and some Alternatives.
- **Problem:**
  - The standard's "Risks & Limits" rule is not met.
  - Several risks have no mitigation:
    - an accidental push of the game to the upstream template `origin` (133, 203-206);
    - the bot not playing like a human;
    - Safari clearing storage;
    - exposure through a public repository;
    - save corruption;
    - scale limits, such as the `localStorage` quota and how long bot runs take.
  - Some risks from the concepts brief were dropped:
    - effects making runs long;
    - the 4 item slots limiting builds;
    - packs competing with items for the same gold.
- **Fix:**
  - Add `## Risks & Mitigations` as a table with the columns Risk / Likelihood-Impact / Mitigation / Owner / Round that checks it.
  - For the upstream push, the mitigation could be setting the `origin` push URL to `DISABLED` or adding a pre-push hook.
  - Fold in D2 to D13. Point to the NFRs instead of repeating them.

**D2. Round acceptance can never fail**
- **Location:** CUJ 5 (187-188); Rounds table (401-410).
- **Problem:**
  - CUJ 5 says a round is "accepted when the targets hold, or when the report says which targets miss". Every round passes, because the report always lists the misses.
  - The Rounds "Done when" column says the targets must hold, which contradicts CUJ 5.
- **Fix:** Define what a miss means: the next round is blocked, the round is retuned, or the owner waives it explicitly. Make CUJ 5 and the Rounds table agree.

**D3. The held-out seeds stop being held out**
- **Location:** Goals (58-60); Measurement, "Two seed sets" (392-393).
- **Problem:** Each round's held-out report drives the next round's tuning. After several rounds, the 300 held-out seeds have effectively been tuned against.
- **Fix:** Keep a final set that is run only once, at the Goal 4 and 5 sign-off. Or rotate in a fresh held-out range each round.

**D4. The win-rate targets ignore the confidence interval and the best-of-N bias**
- **Location:** Goal 4 table (74-80); Alternative B (423-429).
- **Problem:**
  - At n=300 and 20%, the 95% interval is about ±4.5 points, roughly as wide as the whole 15-25% band.
  - Hell's 1-4% band is narrower than its own interval.
  - "Best family bot" takes the maximum over 5-10 policies, which biases the reported number upward.
  - "Holds" is never defined.
- **Fix:**
  - Define "holds", for example: the point estimate is in the band and the interval overlaps it.
  - Raise n for Hell (for example 1,000 seeds).
  - Correct for picking the best of many policies, or name the family before measuring.

**D5. The targets do not say which hero**
- **Location:** Goals 4-5 (74-85); CUJ 5.
- **Problem:**
  - The 5 heroes differ a lot. For example, Knight blocks 25% of damage and Rogue doubles the first throw.
  - It is unclear whether a target means hero 1, all heroes pooled, or the best hero.
  - The unlock chain needs wins with every hero, so a weak hero turns the gate into a wall.
- **Fix:** State the hero dimension, either per hero or pooled with a floor for each hero. Size the bot-run budget to match.

**D6. Bot win rate is never calibrated against human play**
- **Location:** Goals 4-5; Alternative A (414-421); Measurement (381-399).
- **Problem:**
  - The family bot is a heuristic, so a 20% bot rate says nothing about the human rate.
  - Complaint #1 ("too easy") is about human players.
  - Goal 11 is the only human check, and it is a yes/no verdict rather than a number.
- **Fix:** Have the owner or a tester play N runs on the tuning seeds. Record the gap between the bot's rate and the human rate, and list the gap as a risk.

**D7. Goal 5 cannot be met if Round 5 is skipped, and the family count is wrong**
- **Also raised by:** egm-structural.
- **Location:** Goal 5 (82-85); Build families (350-352); Rounds row 5 (410).
- **Problem:**
  - Goal 5 needs about 10 families, with at least 8 of them reaching 5%.
  - Round 3 builds 5-8 families. Round 5, the only route to about 10, is conditional.
  - Line 351 says "5 to 8 ... 1 to 3, 5, 7 and 8 at minimum", but that list names 6 families.
- **Fix:**
  - Either restate Goal 5 against the families actually built (for example, at least 80% of them, with a minimum of 8), or make Round 5 mandatory when Goal 5 fails after Round 4.
  - Correct the range to "6 to 8".

**D8. The unlock-chain arithmetic is wrong**
- **Also raised by:** egm-style.
- **Location:** Open Questions (135-136); Future Improvements (547, "15-win chain").
- **Problem:**
  - Under the rules at 107-108 and 283-286, unlocking everything takes 5 Normal wins plus 5 Brutal wins, which is 10. Hell wins unlock nothing.
  - "About 25 Normal runs" leaves out roughly 50 Brutal runs at about 10%. The real total is about 75 runs, or 12-19 hours.
  - The 20% rate is the best bot's rate, not a player's.
- **Fix:** Restate the count per stage, for example "10 wins: 5 Normal (~25 runs) + 5 Brutal (~50 runs)". Use per-hero rates (see D5) and record the grind as a risk with a decision date.

**D9. The view shows the final state while events are still playing**
- **Location:** Split diagram and its bullets (215-251).
- **Problem:**
  - `step()` returns the state after the throw has resolved, including the monster's turn, the refill and the next screen.
  - The diagram has `view/render` read that state while `eventPlayer` animates.
  - As a result, the lowered HP, the reward screen or the new hand would appear before the card flight finishes.
- **Fix:** Add a presentation state (shown HP, hand on screen, current scene) that the event player advances event by event, then snaps to the engine state when the queue is empty. Show this in the diagram.

**D10. Save points allow reloading to undo choices**
- **Location:** Goal 7 (89-94); Saves (268-277).
- **Problem:**
  - Saves happen only at turn start and on the map, shop or room screens, and they include the random-stream positions.
  - A player can discard, see the draws, close the tab and resume, and now knows the upcoming cards.
  - A player can buy a pack, see what is inside, close and resume, then buy something else.
  - This breaks "hard", Goal 9's gamble and the economy tuning.
- **Fix:** Save right after any action that spends a resource or reveals hidden information (discard, buy, pack roll). Or explicitly accept the risk and record it in Risks.

**D11. Installing to the iPhone home screen loses saves**
- **Location:** "Why localStorage" (278-281); Goal 1 (64); Goal 10 (109).
- **Problem:** On iOS, a home-screen web app has its own storage, separate from Safari's. The pause-screen advice to install therefore starts the player with an empty profile.
- **Fix:**
  - State this plainly and prompt the player to install before the first run.
  - Add export and import of `rb.profile`.
  - Call `navigator.storage.persist()` where it is supported.

**D12. A rollback or a crash can wipe the profile**
- **Location:** "Every save is versioned" (274-277); NFR rollback (528-532).
- **Problem:**
  - An older build refuses a newer profile and "sets it aside", but that phrase is never defined. The next write would then overwrite the unlocks.
  - `rb.run` and `rb.profile` are written separately. A crash between them can lose an unlock or offer "Continue" on a run that has already ended.
- **Fix:**
  - Move a refused save to a backup key, such as `rb.profile.v<N>.bak`, and never overwrite it.
  - At run end, write the profile before clearing `rb.run`.
  - Add a rollback test: deploy N, then N-1, then N again, and check the unlocks survive.

**D13. The public-repository hosting choice exposes unrelated material**
- **Location:** Hosting (200-206); Alternative H (474-485); NFR privacy (527).
- **Problem:**
  - Vercel is rejected because its free plan is non-commercial, but the Non-Goals already rule out any money.
  - Netlify and Cloudflare Pages, which allow private repositories, are not considered.
  - A public repository would publish `references/pasted-1.webp`, the research PDF and txt, and the whole `.claude/` template.
  - The only privacy risk listed is "no secrets".
- **Fix:** Re-weigh hosting that allows a private repository. Or specify exactly what is published, either a build-only branch or repository, or exclusions for `references/` and `docs/research/`.

### Nit

**D14. Stream separation is overstated** (263-264).
- **Problem:** Shop offers, shuffles and draws depend on earlier play. Only the map stream is truly independent.
- **Fix:** Say which streams stay comparable and which do not.

**D15. Pack rarity does not map to item rarity** (329-330).
- **Problem:** Packs use the tiers Common, Rare, Epic and Legendary. Items use Common, Uncommon and Rare.
- **Fix:** Add a table from pack tier to item tier, shiny odds and upgrade odds.

**D16. Some names collide** (324, 333, 342).
- **Problem:**
  - The finish "Echo" has the same name as the monster rule Echo.
  - The finish "Ember" collides with the item "Ember Ring".
  - The document's "upgrade" is the prototype's "enhancement".
- **Fix:** Rename the two finishes and use one term for upgrades. See also S2-style finding Y1.

**D17. "Key items already work" families depend on new features** (350-364).
- **Problem:**
  - Families 7 and 9 need the new finishes Prism and Gleam.
  - Families 5 and 6 share their key items, and family 5 has no deck condition, so the same items mark both as "put together".
- **Fix:** Give each family a unique key item or a deck condition.

**D18. The Hourglass rule is ambiguous** (301).
- **Problem:** "Never to the first countdown" reads as applying to every mode. That would change Normal, and today's prototype behaviour (index.html:724) raises both countdowns.
- **Fix:** Scope the rule to Hell only.

**D19. Nothing checks that the port behaves like the prototype** (Rounds 0-1, 405-406).
- **Fix:** Before taking the baseline, add golden tests that compare the prototype's `evaluate` and `scoreThrow` (via the `window.game` hooks) with `core/` on fixed hands.

**D20. Goal 6 counts only fight turns** (86-88).
- **Problem:** Time spent on the map, shop, pack and reward screens is ignored.
- **Fix:** Record wall-clock time per screen, or hand-time a whole run.

**D21. The 60 fps target has no basis** (511-512).
- **Problem:** The full-screen CRT and dither passes on high-density phones may not reach it.
- **Fix:** Render to a low-resolution offscreen canvas and scale it up, and add a device test to Round 0.

**D22. Seeds are underspecified** (258-266).
- **Problem:**
  - The "base value" is never defined.
  - Typed-in seeds could be used to farm known winning seeds for unlocks.
- **Fix:** Use a random base per profile, and decide whether seeded replays count toward unlocks.

**D23. GitHub Pages origin is shared** (200-213).
- **Problem:** `<user>.github.io` is one origin for all of the user's Pages sites, so they share `localStorage`.
- **Fix:** Note this, or use a custom domain. The asset-placement part of this finding is merged into S2.

**D24. Line count is wrong** (468).
- **Problem:** The prototype `index.html` is about 1,570 lines, not 1,700.
- **Fix:** Correct the figure.

---

## Lens: egm-structural

### Major

**S1. Additional Resources and Future Improvements are at the wrong heading level**
- **Also raised by:** egm-style.
- **Location:** 534-549.
- **Problem:** Both are H3 directly after `## Non-Functional Requirements`, so they render as subsections of the NFRs.
- **Fix:** Promote both to `##`. Consider moving Future Improvements next to Non-Goals.

**S2. Asset location breaks the directory standard without saying why**
- **Also raised by:** egm-design.
- **Location:** 194-198, 211-213.
- **Problem:** `.claude/docs/directory-structure.md` puts game assets in root `assets/`. The design uses `src/assets/` and `public/icons/` and never acknowledges the difference.
- **Fix:** Either use root `assets/` (with a Vite `publicDir` or an alias), or add a sentence explaining the deviation (Vite import hashing and the PWA precache). Say whether `directory-structure.md` needs a Web-engine note.

(The missing Risks section and the Goal 5 / Round 5 mismatch are merged into D1 and D7.)

### Nit

**S3. Open Questions refers to things before they are defined** (130-139).
- **Problem:** It mentions "round 0", "round 3's bot report" and "the 10 in the Technical Plan" before the Rounds section (401) and the Build families section (344) define them.
- **Fix:** Move Open Questions later in the document, or add pointers to those sections.

**S4. NFRs are placed late and repeat the Goals** (506-532).
- **Problem:** For example, the bot speed at 513 repeats Goal 2 at 69, and the save behaviour repeats Goal 7.
- **Fix:** Move the NFRs after Non-Goals and keep a single source for each figure.

**S5. The same rules are repeated in several places, so they can drift apart.**
- **Also raised by:** egm-style.
- **Problem:**
  - The Hell countdown appears at 104-106, 169-174 and 299-301. Line 105-106 also tacks on an unrelated HP and attack clause.
  - The unlock chain appears at 107-108 and 282-286.
  - The rubric-as-advice statement appears at 113-116, 124 and 397-399. Lines 113-116 are not a goal.
- **Fix:** Keep each full rule in the Technical Plan and point to it from the Goals and CUJs. Move the rubric paragraph under Measurement.

**S6. CUJ "Then" clauses are formatted inconsistently** (148-187).
- **Problem:** CUJs 1, 3 and 5 use nested bullets. CUJs 2 and 4 use prose.
- **Fix:** Use nested bullets for all of them.

**S7. Alternatives use two formats for Pros and Cons** (414-504).
- **Problem:** A-F and I use inline prose. G, H and J use nested lists.
- **Fix:** Use one style throughout.

**S8. Three rejection reasons cite only "the user chose"** (Alt C 436, Alt G 471, Alt H 484).
- **Fix:** State the technical reason first, then the owner's decision.

**S9. No alternative is given for TypeScript plus Vite** (194-195).
- **Fix:** Add a short Alternative K, for example plain ES modules with no build step.

**S10. References are bare paths and miss a format** (538-541).
- **Also raised by:** egm-style.
- **Problem:** The references are code spans, not links. Line 540 cites only the `.pdf`, although a `.txt` version also exists.
- **Fix:** Use relative Markdown links and list both formats, or name the canonical one.

---

## Lens: egm-style

### Major

**Y1. Upgrade and finish names are undefined and mixed together**
- **Also raised by:** egm-structural and egm-design.
- **Location:** Build families table (354-365); finishes (333-342).
- **Problem:**
  - Crystal, Serrated and Gilded (upgrades) and Prism and Gleam (finishes) are never defined in scope.
  - Rows 7 and 9 pair an upgrade with a finish without saying so.
  - "Glass cannon" is unexplained jargon.
- **Fix:**
  - Add an upgrade table (name and effect) next to the finish table, or tag each deck condition "(upgrade)" or "(finish)".
  - Replace "glass cannon" with the actual trade-off.

**Y2. "Seals" is undefined**
- **Also raised by:** egm-structural.
- **Location:** 410, 445-446, 545.
- **Problem:** The term first appears in the Rounds table with no definition, and the prototype does not contain it.
- **Fix:** Define it in one clause at first use, or drop it.

**Y3. "Turn" is undefined**
- **Location:** 86-88, 90-91, 157, 183, 272.
- **Problem:** The word drives both the session-length estimate and what a save restores. "Between two throws" makes it ambiguous.
- **Fix:** Define it once at first use, for example: "A turn is one throw and the discards before it; the monster's countdown ticks once per turn."

**Y4. The CUJ 1 "Then" clause is subjective**
- **Location:** 151.
- **Problem:** "First two fights gentle, first big monster a real threat" cannot be checked, yet Round 2's "Done when" (407) depends on it.
- **Fix:** Use bot measures, for example: under X% of deaths in map-1 rows 1-2, and at least Y% of map-1 deaths at the first elite.

**Y5. "Range" has two meanings**
- **Location:** 393-395, 428-429.
- **Problem:** The same word names both the target band and the statistical interval.
- **Fix:** Write "95% confidence interval" for the statistical meaning and keep "target range" for Goal 4's bands.

**Y6. The Overview's absolute claim contradicts Goal 4**
- **Location:** 16, "won only by planning a build".
- **Problem:** Goal 4 lets the random bot win up to 1% of Normal runs.
- **Fix:** "Winning depends mostly on planning a build (random play wins 1% or less on Normal)."

(The unlock-chain arithmetic finding is merged into D8.)

### Nit

**Y7. Promotional wording** (16, "builds deep").
- **Fix:** "the systems that add build choices", or point to Goal 5.

**Y8. Unsupported causal claim** (40, "This alone weakens the urge to play again").
- **Fix:** Delete the sentence. The fact before it is enough.

**Y9. Goal headings overclaim** (82, 95, 100).
- **Fix:**
  - 82: "Several viable build families".
  - 95: "Effects on listed events".
  - 100: "Booster packs bought with in-game gold only".

**Y10. "Special stats" is vague** (102).
- **Fix:** "Shiny cards carrying one finish (see New systems)."

**Y11. Pack "cap" is really a guarantee, and the wording is ambiguous** (330).
- **Problem:** The mechanism guarantees an Epic, it does not cap anything. "Every 8th pack" could mean consecutive or cumulative.
- **Fix:** "After 7 packs in a row without Epic or better, the 8th is at least Epic." Use one term throughout.

**Y12. "Rarity" has two meanings** (329).
- **Fix:** Say "pack rarity" and "item rarity" explicitly.

**Y13. The decision-maker has several names** (26, 110, 132, 205, 425, 436, 471, 484).
- **Problem:** The same person is called "the person who made the game", "the person who made it" and "the user".
- **Fix:** Pick one, such as "the owner", define it once and use it everywhere.

**Y14. Redundant "simple"** (279, "synchronous and simple").
- **Fix:** "The saves are a few kilobytes, and `localStorage` is synchronous."

**Y15. "An uninstalled site" is ambiguous** (280).
- **Fix:** "a site not added to the home screen".

**Y16. Internal jargon and vague references** (115, 199, 253, 538).
- **Also raised by:** egm-structural.
- **Problem:**
  - `/setup-engine` (199) is studio-internal.
  - "The reviewers" and "the ten or so" (253) refer to unnamed reviewers with a vague count.
  - "Six Goldfish reviews" (538) is internal jargon.
  - Balatro, Doomdepths and Doomfields (115) are named without context.
- **Fix:**
  - Gloss `/setup-engine` as the studio's engine-setup command.
  - Point to `concepts_brief_review.md` and give the exact list or count.
  - Gloss the three games where they first appear.

**Y17. "Real files" is vague** (211).
- **Fix:** "separate PNG files under `src/assets/`".

**Y18. "Plays the same on a phone" cannot be checked** (405).
- **Problem:** Round 0 also adds a portrait layout, so "the same" is not testable.
- **Fix:** "A full run can be completed in portrait on Android Chrome and iPhone Safari from the Pages URL, with unchanged rules."

**Y19. An unsourced quote** (420, "hard to beat").
- **Fix:** Attribute it to the owner, or drop it.

**Y20. Colloquial, unsupported claim** (434-435, "which is what kills replay").
- **Fix:** "which reduces how much runs differ from each other."

**Y21. "Reliable saves" is not measured** (484).
- **Fix:** "first-party storage, so saves are not limited by an embedding frame."

**Y22. No reference device for performance** (511, "a 2021 Android").
- **Fix:** Name a model, for example Pixel 6 or Galaxy A52.

**Y23. The "middle of each range" claim is inexact for Hell** (429).
- **Problem:** 2% is below the midpoint of the 1-4% band.
- **Fix:** "fall inside each range."

**Y24. Wordy opener** (20, "The design has a measurement part too.").
- **Fix:** Lead with what the bot does, for example "A bot plays hundreds of seeded runs and reports win rates, so ..."
