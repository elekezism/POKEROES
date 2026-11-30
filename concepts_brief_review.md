# Concept Brief Review: Rulebreaker Bosses, addictiveness overhaul

**Mode:** BRAINSTORM (Goldfish swarm, six fresh subagent contexts)
**Concept:** a 10-20 minute, save-anywhere mobile roguelite with about 10 build families, gold-only booster packs with a rarity reveal, shorter maps (about 7 rooms plus a boss, 3 maps), effects on every transition and hit, a chain of hero unlocks, and Normal, Brutal and Hell modes. Success is measured by an addictiveness rubric and by seeded bot win rates of 10/50, 5/50 and 1/50.
**Context read:** `design/game-brief.md`, `prototypes/rulebreaker-bosses/index.html`, `prototypes/rulebreaker-bosses/config.js`, `project.yaml`

## Reviewer Status

| Reviewer | Role | Status | Notes |
| --- | --- | --- | --- |
| `egm-design` | Skeptical Game Systems Architect Brainstormer | completed (self-reported incomplete) | Could not read the PDF |
| `egm-codebase-details` | Codebase Reality-Check Brainstormer | completed | Read all of index.html; did not open the PDF |
| `egm-zoom-out` | Simplicity & Scope Brainstormer | completed (self-reported incomplete) | Could not read the PDF |
| `egm-comprehension` | Naive Player & Reader Brainstormer | completed (self-reported incomplete) | Could not read the PDF |
| `egm-implementation-readiness` | Implementation Readiness Brainstormer | completed (self-reported incomplete) | Could not read the PDF |
| `egm-structural` | Document Structure Brainstormer | completed | |

**Coverage gap:** no reviewer read `docs/research/roguelite-mechanics-reference.pdf`. The reviewers lack Claude Code's built-in PDF support, and their fallback, the poppler `pdftoppm` renderer, is not installed. As a result, nothing in the PDF about build families, packs, the Doomfields map or juice was checked against this concept. Before drafting, either install poppler and re-run, or paste the relevant PDF sections into the draft.

**Facts verified against the code (codebase-details):** 30 items (index.html:553-582), 13 monster rules (526-538), 5 heroes (516-522) and 4 enhancements (508-513) all exist. There is no `Math.random`: gameplay uses the seeded mulberry32 `rng()` (40-45) and visuals use a separate `vr()` (46-47). There is no save, no meta progression, and screen changes are bare `state.mode =` assignments.

---

## Strongest objections (cross-lens, deduplicated, Blockers first)

### 1. Game logic is fused to rendering, so save-anywhere and the headless bot cannot be built yet. Blocker
* **Lenses:** design, codebase-details, implementation-readiness, zoom-out, structural
* **Scope:** index.html:627-628 (`after()`/`busy()` task queue), 905-933, 1038 (click areas registered only while drawing), 1551-1568 (`window.game.step`)
* **Problem:** the game advances through closures queued on the animation clock. `state` holds live references: `state.hero`, the ITEMS entries (which contain `desc` functions) and `state.node`. Cards are tracked by object identity across `deck`, `F.draw`, `F.pile`, `F.slots` and `F.air` (`includes(c)`, 892-893, 1029). `cardId` is a global counter (590). None of this survives `JSON.stringify`, and none of it runs without a frame loop. Altar card removal and item selling have no keyboard path, so a bot that skips drawing cannot perform them. The script also needs the DOM and canvas as soon as it loads, so it cannot run under Node.
* **Recommendation:** treat a logic/render split as the first work item.
  - Move rules, scoring, map, economy and monsters into a `sim.js` that does no rendering.
  - Expose it as `step(state, action) -> {state, events}`, generalizing the step list that `scoreThrow` already returns (787, 842). The renderer animates those events.
  - That single change enables the bot, save at decision points, and one central hook for all effects.
  - Load it with plain `<script>` tags. `type="module"` and `fetch()` are blocked on `file://`.

### 2. Every run replays the same seed. Blocker (new finding, not in the hypothesis)
* **Lens:** codebase-details
* **Scope:** index.html:629-633 (`reset()`), 630 (`?seed=0` falls back to the config seed)
* **Problem:** `reset()` sets the seed back to `CONFIG.seed` on every restart, so map, shuffles and offers repeat each run. That rules out "one more run" pull, and the bot has no way to get 50 distinct seeds.
* **Recommendation:** derive each run's seed as base seed plus a run counter kept in storage, with `?seed=` still able to override. This keeps the rule against `Math.random`.

### 3. "Build family" is undefined, yet both success measures depend on it. Blocker
* **Lenses:** comprehension, implementation-readiness, structural, design, zoom-out
* **Problem:** the hypothesis lists content types (cards, enhancements, foil, seals, combining items, artifacts) as if they were families. A family is a winning strategy assembled from those types. There is no named list, no rule for what counts as "assembled", and no rule for when the bot has "committed". "Hard to assemble and needs some luck" has no measure.
* **Recommendation:** write a Build Families table with these columns: name, core pieces (2-3), support, target hand ranks, minimum pieces to function, and pack/shop weight. The bot reads this table as data. Possible measures for "needs luck": the share of seeds on which the bot completes its family by map 2, and the spread of win rates across seeds.

### 4. The success metrics cannot distinguish the targets and do not measure the user's complaints. Blocker
* **Lenses:** implementation-readiness, design, zoom-out, comprehension
* **Statistics:** with n=50, the 95% confidence interval for 10/50 is about 10-34% and for 5/50 about 3-22%. Fisher tests give p≈0.13 for 10 vs 5 and p≈0.10 for 5 vs 1, so the tiers do not separate. 1/50 and 0/50 cannot be told apart either. Tuning against one fixed list of 50 seeds will overfit it.
* **Bot skill:** a greedy bot at 20% may mean humans win 60% or more, which would still feel "too easy". "Random play" is undefined: uniformly random legal actions, or random cards with sensible spending? It is also unclear whether the target is per hero or per family, whether "win" means beating the map-3 boss, and what tolerance "~" allows.
* **Rubric:** a fresh agent cannot play any of the four games. Its scores for Balatro, Doomdepths and Doomfields come from memory, so they are opinion. They cannot be reproduced and they can be gamed. The zoom-out lens adds that nothing in the rubric directly tests the five complaints.
* **Recommendations:**
  - Keep two seed sets: seeds 1-50 as a deterministic regression check, and held-out seeds 1001-1500 (n≥200-500 per mode, per family) for acceptance.
  - Use bands rather than point targets. Implementation-readiness proposes Normal 14-26%, Brutal 6-14%, Hell 1-4%, the random bot ≤1%, and every family ≥50% of the Normal target. Design proposes that each family wins 6-14 of 50 on Normal.
  - Specify the bot policy:
    - hand choice: greedy expected damage, with a discard heuristic that steers toward the family;
    - spending: buy family pieces, otherwise keep gold;
    - pathing: a fixed room-preference order;
    - threats: the bot must read rules and countdowns.
  - Run the random bot on its own seeded stream.
  - Make a per-complaint checklist the acceptance gate:
    - every screen change animates;
    - each listed event has a named effect;
    - opening a pack shows a visible rarity reveal;
    - each mode meets its bot band;
    - a human playtest confirms "too easy" is fixed.
  - Keep the rubric advisory. If it stays, freeze anchored 1-5 descriptors for the 7 axes, give the agents identical source material, score with 3 fresh agents and take the median, and feed it numbers from bot logs (decisions per minute, run length, damage variance, win rate per family).

### 5. Too many new content systems at once. Blocker (zoom-out) / Major (design)
* **Lenses:** zoom-out, design, comprehension
* **Problem:** foil, seals, item combining, artifacts, packs and 10 families all land together, on top of the 13 rules × 5 heroes. Every pair of systems needs testing (for example, a seal on a Crystal card that shatters, index.html:893). Tuning them all at once hides which change fixed "too easy" or "boring". Artifacts already exist as the Reliquary room (`rollItems(3,1)`, index.html:692, 1481), so a separate artifact system duplicates items.
* **Recommendation:** add one new card layer (foil or seal, not both). Retag the existing 30 items into 5-8 families; they already cluster into suit rings, pair/three/straight/flush mults, low cards, gold hoard, scaling counters and risk dice. Grow toward 10 families only after the bot shows each one is viable.

### 6. Five modifier layers on one card are unreadable on a phone. Blocker (comprehension)
* **Lenses:** comprehension, codebase-details
* **Scope:** tooltips are hover-only (index.html:1075-1079); the card lifts on hover (1149); the canvas is 640x360
* **Problem:** a single card could carry an enhancement, a foil, a seal and item triggers, with 8 cards in hand and no hover on touch screens.
* **Recommendation:** give each layer its own visual channel (border, sheen, corner stamp, icon). Add long-press or tap-to-inspect. The score count-up should name the layer that fired at each step. Fewer layers (objection 5) also eases this.

### 7. "Mobile" conflicts with "offline from one folder". Blocker (codebase-details) / Major (design)
* **Lenses:** codebase-details, design, implementation-readiness, structural, comprehension
* **Problem:**
  - iOS cannot really open a local `index.html`.
  - On `file://`, Chrome shares one localStorage across all local files and Firefox does not, and some browsers may wipe or block it.
  - The `dist/` share copy is a different origin, so saves will not carry over.
  - The canvas is fixed landscape and the controls assume keys and mouse (index.html:31, 35-36).
  - The brief still describes mouse-and-keys controls.
* **Recommendation:** pick a target now: either a desktop browser with a phone-shaped layout, or a phone with a local server or home-screen web app.
  - Prefix storage keys with the game id and wrap storage access in try/catch.
  - Define touch targets of 44 px or more, and choose portrait or landscape.
  - Save on `visibilitychange`/`pagehide`.

### 8. Save format, versioning and migration are missing. Blocker (implementation-readiness)
* **Lenses:** implementation-readiness, design, comprehension, structural, zoom-out
* **Problem:**
  - It is undefined what "save anywhere" means during a throw, the score count-up, a pack reveal or the shop.
  - If a resume re-rolls a pack, that becomes an exploit.
  - Changing config (including through the tweak panel), renaming items or moving to 7 rows invalidates existing saves.
  - Unlock progress must never be lost because a run save is bad.
* **Recommendation:** save only at settled decision points (`!busy()`: map, shop, reward, fight in 'choose'). "Pause anytime" freezes the loop; "continue later" restores the last checkpoint and finishes any animation instantly.
  - Use a versioned, id-only schema: `{v, configHash, rng states, cardIdCounter, heroId, mode, mapIndex, map{nodes, visited, current}, deck[{r,s,enh,edition,seal}], items[{id,counters}], levels, gold, hp, fight{...}}`.
  - Run saves are disposable: drop them on a version or hash mismatch, with a notice.
  - The meta save is durable, uses explicit `vN→vN+1` migrations with fixtures, and keeps ids append-only.
  - Store run and meta under separate keys.
  - Zoom-out goes further: save only at room boundaries in phase 1.

### 9. The single global RNG stream weakens seeded comparisons and save integrity. Major
* **Lenses:** design, implementation-readiness
* **Scope:** index.html:40, 592-593
* **Problem:** an extra roll (a reroll, an opened pack) shifts the map and the monsters for the rest of the run, so bot runs that differ only in build choice also differ in content.
* **Recommendation:** split the stream into seeded streams for map, deck, shop, packs, combat and rules, all derived from the run seed. Save each stream's uint32 state. Pack contents come only from the pack stream, never from animation.

### 10. Hell's "countdown always 1" removes the core hook and breaks content. Major
* **Lenses:** design, comprehension, codebase-details, implementation-readiness, structural
* **Scope:** game-brief.md:15, 36 ("strong is slow, weak is fast"); Hourglass index.html:573, 724; Spite 908; Leech 916; boss stats bypass all scaling at 720-724
* **Problem:** reading monster speed stops being a decision.
  - Hourglass becomes either dead or a rule break.
  - Spite stacks on every throw, and with cd=1 every throw is also a hit.
  - Leech heals the monster every throw.
  - With Thorned, discarding becomes a pure HP cost.
  - Bosses skip map and row scaling.
  - On Hell the game reduces to "kill in two throws or lose".
* **Recommendation:** pick one and record it as an intended exception to the must-keep countdown rule:
  - (a) Hell forces `cdMax=1` after all other modifiers, with Hourglass stated as void; or
  - (b) Hell is countdown -1 (minimum 1) plus a power multiplier; or
  - (c) Hell adds harsher rules (an extra mild rule on every fight, a harsh rule on elites) instead.

  Add caps for Spite and Leech stacking. Put every mode multiplier in config.js, and apply mode scaling to bosses as well.

### 11. Booster packs compete with the existing shop for a small gold supply. Major
* **Lenses:** design, comprehension, structural, zoom-out, implementation-readiness
* **Scope:** config.js:16-22 (about 4 gold per fight plus at most 3 interest; items cost 4-9; heal and reroll prices)
* **Problem:** packs either push items out of the shop or need more gold, and more gold makes the game easier. Undefined so far: contents, pick 1 of N or keep everything, duplicates, what happens when the slots are full (index.html:978), pity, the number of rarity tiers (the code has 3), whether odds are shown, how long the reveal takes, and skip.
* **Recommendation:** a pack takes one of the shop's slots rather than adding one. It reveals 3 cards or items with a rarity flip, and the player picks 1. Reuse `rollItems` (963) and `RAR`/`RAR_COL` (550). Duplicates become a foil upgrade or gold. Make the reveal skippable. Put a gold budget per map, prices and odds in config.js. Alternatives: packs as a map room type (needs a brief change, since the brief avoids shop rooms on the map, line 85), or packs as kill rewards.

### 12. The concept contradicts the game brief, and the documentation tier is unresolved. Blocker (structural) / Major (comprehension)
* **Lenses:** structural, comprehension, zoom-out, implementation-readiness
* **Problem:**
  - Brief vs. concept:
    - The brief's Out of scope lists "Harder difficulty levels opened by a win" and "Heroes ... unlocked over many runs".
    - Its First minute says "Pick 1 of 5 heroes".
    - Its Avoid list rules out Doomdepths/Doomfields names and Balatro terms such as foil and seal (game-brief.md:86).
    - Its Keep section is empty.
  - Documentation tier: `project.yaml` has no `modes:` block, so `modes.workflow` resolves to `minimal` and the brief is the only design record. Seven systems will not fit in a one-page brief.
  - Placement: under `.claude/rules/prototype-code.md`, a prototype folder is not grown in place, and `production/qa/evidence/` is not one of the paths a one-shot may write to.
* **Recommendation:**
  - Decide the rigor tier before drafting (`/project-settings`).
  - Add a "Brief deltas" section that moves the unlocks and modes into scope and fills Keep with the must-keeps.
  - Rename foil and seal to fit the game's own setting.
  - Decide whether this is an in-place one-shot iteration or the `/prototype` grow step into the project root.

---

## Other Major findings, by lens

**Design (egm-design)**
- **Win-gated unlocks at the target win rates make a long grind.** At about 20%, the 4 hero unlocks take about 20 runs (about 5 hours), and Hell at about 2% takes about 50 runs per win. Recommendation: make modes unlock for the whole game. Count a map-2+ boss kill, or accumulated unlock progress, toward the next hero.
- **"Each family can win" hides dominance.** Without per-family targets, one family will carry the average.

**Codebase details (egm-codebase-details)**
- **Item effects are scattered.** Most sit in one switch (821-834), but others live in `evaluate` (glove), `discardsPerTurn` (pocket), `makeMonster` (hourglass), `openReward` (purse), `finishThrow` (vamp), `monsterTurn` (thornmail, ironskin) and the nullstone checks. Recommendation: give each item a handler for each moment it reacts to (onScoreCard, onHand, onHit, onKill, onDiscard) and run them in slot order. Combining items, seals and foils need this first.
- **Slots 5-8 are invisible.** The drawing loops stop at 4 (1120, 1424, 1521), but `itemSlots` in config can go up to 8.
- **The card image cache key** is rank+suit+enh (1085) and must be extended for foil and seal art.
- **Tuning values are hardcoded outside config.js**, which breaks the prototype standard:
  - the rarity cut-offs 10/40 and the boost of 15 (966);
  - the 0.6 heal/altar chance (656);
  - the 0.55 second-path chance (675);
  - 2-4 rooms per row (664);
  - the first two rows always being fights (655);
  - the forced elite on row 3 (668);
  - the big-hit sound threshold of 0.3 × HP (889);
  - 3 shop offers and 2 altar offers (972, 1014);
  - the +1 from pocket, bighands and hourglass (724, 731-732);
  - the Weary halving (837).
- **The run log is too thin.** `events` (48) is never cleared and records no seed, hero, mode, build or cause of death. Recommendation: add a per-run log for the bot and for balance checks.
- **Art must stay embedded in .js files** (the backdrop.js:3 pattern). Image files loaded from disk taint the canvas, and `makeDungeon` (463) then throws.
- **Nits:**
  - Spite grows by `spiteGain × map` (908), but the config comment (62) says it grows by `spiteGain`.
  - `?seed=0` is ignored.
  - The file is 1572 lines and will pass 2.5k. Split it into classic scripts: sim, data, render, fx, save.

**Zoom-out (egm-zoom-out)**
- **"Too easy" may be partly a tuning fix.** Recommendation: measure with the bot, then retune `map2Hp`, `map3Hp`, `rowHpGrowth` and the item mults before adding systems.
- **Meta unlocks multiply a fun loop; they do not create one.** Recommendation: defer the hero unlock chain until the core loop is fixed.

**Comprehension (egm-comprehension)**
- **Item vs. artifact vs. enhancement vs. foil vs. seal.** Recommendation: one table of the 6 layers with these columns: what it attaches to, source, stacking, visual marker, scoring order.
- **"Combine" is undefined.** It could mean a synergy, a merge (which frees a slot) or a set bonus. The recipes also need to be either discoverable or shown.
- **Doomfields and Doomdepths are used as specs.** Recommendation: describe the map concretely (nodes per row, connections, room-type weights) so that neither a reader nor the rubric agent needs the reference games.
- **Brutal's percentages are not given.**

**Implementation readiness (egm-implementation-readiness)**
- **There is no per-item verification.** Recommendation: each work item gets a seeded fixture test, plus a retained screenshot in `production/qa/evidence/` for anything the player can see.
- **There is no dev unlock-all flag.** Recommendation: add one and keep it out of the meta save.
- **Shortening the map is a balance change.** `mapRows` 9→7 requires retuning the row growth, re-checking the `byRow[3]` elite guarantee, and re-checking the third-room spike.

**Structural (egm-structural)**
- **This is about 7 features, not one.** Recommendation: write an umbrella spec (Heilmeier plus feature-spec) and one child doc per system (see Recommended decomposition below).
- **Unlocks and modes are one state machine.** Recommendation: one Progression and Modes doc with a state table. It must answer: per hero or for the whole account, whether a Hell win unlocks the next hero, and what the starting state is.

## Cross-cutting: run length and juice budget (Major, 5 lenses)
3 maps × (7 rooms + boss) = 24 rooms. Each transition effect takes about 0.4-0.8 s, pack reveals and the score count-up (`stepTime` 0.15 per step) add more, and together these can push a run past 20 minutes. Recommendations:
- Give each effect a duration cap in config.js; for example, screen changes under 400 ms.
- Add fast-animation and skip toggles and a reduced-motion toggle.
- Effects must never hide the countdown or the rule text.
- The bot logs decisions and simulated animation time, converted to minutes with a stated seconds-per-action figure.
- Reuse what exists: `popup`, `burst`, `shake`, `banner`, `sfx`, the monster flash and lunge, the dying fade, and `itemFlash` (index.html:646-651).
- One central `setMode()` tween that blocks input through `busy()` replaces the roughly 10 direct `state.mode` assignments and 5 `scene` assignments.
- Hook points:
  - room entry: `enterNode` (687)
  - big throw: `finishThrow` (889)
  - monster death: `killMonster` (936)
  - level-up: `levelHand` (956)
  - map change: `leaveShop` (994)

---

## Alternatives the reviewers suggest
1. **Deepen what already exists before adding layers** (design, zoom-out): rule combinations on elites, rules that react to the player's build, and retagging the 30 items into families.
2. **Packs as a shop slot** (zoom-out, design), rather than a new economy. The alternatives are packs as a map room type or as kill rewards.
3. **Hell as harsher rules or countdown -1 (minimum 1)** (design, implementation-readiness), rather than a flat countdown of 1.
4. **Save at room boundaries only in phase 1** (zoom-out), or at all settled decision points (design, codebase, implementation-readiness). Mid-animation save is out under both options.
5. **Seed plus action-log replay as the save format** (structural). It is small and gives the bot deterministic replay for free; the alternative is an id snapshot.
6. **Bot as the primary metric, rubric advisory** (zoom-out, design), with a per-complaint checklist plus one human playtest as the gate.
7. **Run the bot inside the page** with `?bot=<policy>&family=<id>&mode=<m>&seeds=a-b`: animation is zeroed and results go to a `<pre>` and a JSON download (zoom-out, implementation-readiness). A Node run would need the sim.js split.

## Scope recommendation (consensus across lenses)

**IN (phase 1, answers all five complaints)**
- Logic/render split (`sim.js`, `step()` plus an event list), per-run seeds, split RNG streams
- Seeded in-page bot with a defined policy and a per-run log; baseline it on the current build first
- A central transition wrapper and per-event effects, with caps, skip and reduced motion
- Gold-only packs as a shop slot with a rarity reveal; picks come from the pack's own RNG stream
- One new card layer (foil/edition, renamed to fit the setting)
- 5-8 families formed by retagging and extending the existing items, each with its own bot band
- Normal, Brutal and Hell as config.js multipliers, with Hourglass, Spite and Leech precedence decided
- `mapRows` 7 plus a retune
- Item handler hooks (needed before any new layer)
- Moving the hardcoded tuning values into config.js
- Brief deltas and a decision on the rigor tier

**LATER (phase 2-3)**
- Save/continue at settled points with versioning, if not pulled into phase 1
- Seals (the second new layer), only if the bot shows the families are too shallow
- Mode unlock order and the hero unlock chain (meta save with migrations)
- Growing to 10 families
- Item combining/recipes

**OUT (for now)**
- A separate artifact system (the Reliquary already covers it)
- Mid-animation or mid-throw save
- The LLM rubric as a pass/fail gate (advisory at most)
- A polished mobile release; the target platform must be decided first
- Any real-money path (state this as a non-goal and an acceptance criterion)

## Build order
The lenses broadly agree on this order:
1. Sim split and bot harness on the current build, giving a baseline win rate and run length.
2. Save/serialization by id, with round-trip tests.
3. Modes and the shorter map, retuned with the bot.
4. Item hooks and the new card layer.
5. Packs.
6. Families, each passing the bot.
7. Meta unlocks.
8. Juice pass with screenshot evidence.
9. Final acceptance on held-out seeds, then the advisory rubric.

Zoom-out and codebase-details would move juice earlier, because it is low risk and answers two complaints directly.

## Recommended decomposition (structural)

| Doc | Path |
|---|---|
| Umbrella spec (Heilmeier: Objective, Today, What's new, Who cares, Goals/Non-goals, Brief deltas, System map, Alternatives, Risks, Cost, Exams) | `docs/designs/rulebreaker-addictiveness-overhaul.md` |
| Build families and content layers | `design/gdd/build-families.md` |
| Economy and boosters | `design/gdd/booster-economy.md` |
| Progression and modes | `design/gdd/progression-modes.md` |
| Map pacing | `design/quick-specs/map-pacing.md` |
| Save/continue | `design/gdd/save-continue.md` |
| Transitions and hit feedback | `design/ux/transitions-and-hits.md` |
| Evaluation (rubric, bot, seeds, bands) | `docs/designs/rulebreaker-evaluation.md` |

## Questions the draft must answer
1. What are the families (named), and what counts as "assembled" and "committed"?
2. What sets the modifier layers apart, how do they look on a card, and in what order do they score?
3. What do packs contain, and what are their price, odds, duplicate rule, slot overflow rule, reveal sequence and skip?
4. What is saved and when; how is RNG state stored; what is the versioning and migration policy?
5. What are the bot's policy, random baseline, hero/family scope, win definition, seed sets and tolerance bands?
6. How do Hell, Hourglass, Spite, Leech and boss scaling interact?
7. Are unlocks per hero or account-wide, what does a new player start with, and how long is the grind?
8. What is the time budget per fight, shop and transition, against the 10-20 minute target?
9. Which platform: a desktop browser with a phone layout, or a real phone with a server or web app?
10. What concretely is the Doomfields-style map (nodes per row, connections, room weights)?
11. What is the rigor tier, and is this an in-place iteration or a grow step?
