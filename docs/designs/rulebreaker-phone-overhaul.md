# Rulebreaker Bosses: harder, deeper runs on the phone

*   **Author:** Elekez (with Claude)
*   **Status:** Proposed
*   **Date:** 2026-11-30

--------------------------------------------------------------------------------

## Review resolution (2026-11-30, overrides the sections below where they differ)

The owner delegated every open decision ("You decide everything. Start building the game"). The
decisions below follow `consolidated_review_report.md`. Each later section is updated as its round
is built.

*   **B1, round 0:** the game grows through `/prototype`'s grow step and the Web scaffold
    (`src/game/` for the rules, `data/config.json`, `assets/`, `src/hook.ts`, and the scaffold's
    scripts, tests and same-seed replay). Pages, the PWA and the lint rules go on top. This departs
    from the grow step's "no robot player or tests" default, because the owner asked for a bot.
*   **B2, round order:**
    *   R0: grow and deploy setup.
    *   R1: split the rules, add per-run seeds and the bot, and measure the baseline.
    *   R2: retune numbers only.
    *   R3: portrait layout, touch, effects and transitions, saves, PWA.
    *   R4: one Card pack and the build families.
    *   R5: modes, unlocks, and the held-out sign-off.
    *   Seals and the extra families come only if a target misses.
*   **B6, a round can fail:** a missed target blocks the next round unless the owner waives it in
    that round's report.
*   **Hosting (M8):**
    *   GitHub Pages, served from a separate public repository of the owner's that holds only the
        built game. `npm run deploy` (`tools/deploy-pages.mjs`) runs the tests, builds `dist/`, and
        force-pushes it as the only commit on that repository's `gh-pages` branch.
    *   No GitHub Actions workflow is used: this source repository never needs to be public, and no
        studio file (`.claude/`, `references/`, `docs/`) is ever published.
    *   The deploy script refuses to push into the studio template repository.
    *   Creating the repository is the owner's step.
*   **Scope (M6, M7):**
    *   The shiny finishes are folded into the existing card upgrades, with one new upgrade that
        scores twice. "Shiny" is a look, not a data field.
    *   There is one Card pack, built on the existing rarity ladder, with no pity rule.
    *   The layout is portrait only, letterboxed on desktop.
*   **Saves (M5):**
    *   The run is saved after every step.
    *   A run save with a version mismatch is discarded with a message, and only the profile is
        upgraded.
    *   The game calls `navigator.storage.persist()`.
*   **Unlocks (M3):** unlocking Hell takes 10 wins. There is a development-only "unlock all" switch
    through the hook's `params`.
*   **Measurement (M1):**
    *   The held-out seeds run once, at sign-off, and targets are checked against the 95% range.
    *   Heroes are assigned round-robin.
    *   In round 4, the owner plays 10 runs of one family, to compare with the bot.
*   **Seeds (M9):** a random base value per profile, stored in `rb.profile`.
*   **Port (M10):** the scoring order stays exactly as the prototype's. Hourglass is unchanged until
    Hell exists.
*   **View (M4):** the screen keeps drawing the previous state until the effects have played.

## Round log

| Round | State | Evidence |
| :--- | :--- | :--- |
| 0 Grow and deploy setup | Done 2026-11-30 | `production/qa/evidence/grow-rulebreaker-bosses/grow.md`; offline phone build checked in headless Edge (`production/qa/evidence/round0-phone-offline.png`) |
| 1 Rules split, seeds, bot, baseline | Done 2026-11-30 | `production/qa/bot/round-1-normal-baseline.md`: greedy bot 94.0% (90.7% to 96.2%) on Normal, against a 15% to 25% target; random bot 0.3% |
| 2 Numbers-only retune | Done 2026-11-30 | `production/qa/bot/round-2-normal.md`: no-plan greedy bot 13.3% (9.9% to 17.6%), was 94%; random bot 0.0% |
| 3 Portrait, touch, effects, saves | Done 2026-11-30 | `production/qa/evidence/round3/` (title, select, map, fight, shop at 390x844); browser test: a run survives a reload |
| 4 Card packs, shiny cards, build families | Done 2026-11-30 | `production/qa/bot/round-4-normal.md`: best family 25.5% (20.0% to 32.0%), all 7 families 10% to 25.5%, random 0.0%, no-plan greedy 7.5%; `production/qa/evidence/round4/` (shop with pack, pack flipping, pack open) |
| 5 Modes, unlocks, held-out sign-off | Done 2026-11-30 | `production/qa/bot/round-5-heldout-{normal,brutal,hell}.md` (seeds 1,000,000 to 1,000,299): best family Normal 23.7%, Brutal 9.7%, Hell 1.3%; random 0.0% in every mode. `production/qa/evidence/round5/` |
| 6 Ten build families | Done 2026-11-30 | `production/qa/bot/round-6-normal.md`: all 10 families at 5% or better on Normal (7.5% to 26.0%); `round-6-brutal.md`: best 13.0% |
| 7 Death recap, one-tap retry, boss preview, hero buffs | Done 2026-11-30 | `production/qa/bot/round-7-{normal,brutal,hell}.md`: best 25.5% / 13.0% / 2.0%, all 10 families at 5% or better on Normal; `production/qa/evidence/round7/`; rubric round 6: 38 of 70 (`production/qa/rubric-round-6.md`) |
| 8 Rites | Done 2026-11-30 | `production/qa/bot/round-8-heldout-{normal,brutal,hell}.md`: best 20.3% / 9.7% / 1.0% on held-out seeds; 7 of 10 families at 5% on Normal (Hoard 4.3%, Thornwall 4.7%, Gutter 4.7%: a narrow miss of Goal 5); `production/qa/evidence/round8/` |
| 9 Codex: item unlocks, builds discovered, best results | Done 2026-11-30 | `production/qa/evidence/round9/` (title with Codex, Codex fresh and fully unlocked); unit test: locked items never reach a shop |
| 10 Finished builds pay off; shops steer toward the nearest build | Done 2026-11-30 | `production/qa/bot/round-10-heldout-{normal,brutal,hell}.md`: best family 26.0% / 13.7% / 2.7% against greedy 7.3% / 3.0% / 0.0%; 10 of 10 families at 5% on Normal, 8 of 10 on Brutal; rubric round 9: 41 of 70 (`production/qa/rubric-round-9.md`) |
| 11 Rotating boss rules, no Chaos | Done 2026-11-30 | `production/qa/bot/round-11-heldout-{normal,brutal,hell}.md`: best family 18.0% / 9.3% / 3.3%, greedy 7.3% / 3.3% / 0.7%; 9 of 10 families at 5% on Normal; `production/qa/evidence/round11/` |
| 12 Oaths, feats, more Codex unlocks, Daily Run | Done 2026-11-30 | `production/qa/bot/round-12-normal-oath-{1,3,5}.md`: best family on Normal 17.0% / 12.0% / 10.0%; `production/qa/evidence/round12/` |
| 13 Bridge items and a two-family payoff | Done 2026-11-30 | `production/qa/bot/round-13-heldout-*.md`: best family 26.3% / 9.3% / 2.0%, greedy 9.0% / 4.0% / 0.7%; 10 of 10 families at 5% on Normal; 13.8% of Normal family-bot wins had two families; rubric round 12: 44 of 70 (`production/qa/rubric-round-12.md`) |
| 14 Fight bounties, room rules on the map, interest to $4 | Done 2026-11-30 | `production/qa/bot/round-14-heldout-*.md`: best family 17.0% / 9.7% / 2.7%, greedy 5.0% / 3.7% / 0.3%; 10 of 10 families at 5% on Normal, 5 of 10 on Brutal; `production/qa/evidence/round14/` |
| 15 Big-throw payoffs, music, fanfares | Done 2026-11-30 | `production/qa/evidence/round15/big-throw.png` (hit-stop frame: white monster, flame on the Mult chip, bigger number); no change to rules or win rates |
| 16 Boss check on the map and loss screen, rule pips on rooms | Done 2026-11-30 | `production/qa/evidence/round16/map-boss-preview.png`; unit test: the boss check matches makeMonster's numbers; rubric round 15: 42 of 70 (`production/qa/rubric-round-15.md`) |
| 17 Per-fight discard budget | Rejected 2026-11-30 | `production/qa/bot/round-17-rejected-per-fight-discards-{normal,brutal,hell}.md`: families at 5% fell to 6 of 10 on Normal and 3 of 10 on Brutal on held-out seeds; reverted |
| 18 Fifth item slot, second-family steering, Witch Hex Mult, straight-seeking Ladder bot | Done 2026-11-30 | `production/qa/bot/round-18-heldout-*.md`: best family 20.7% / 9.7% / 2.0%, greedy 7.7% / 1.3% / 0.3%; 10 of 10 families at 5% on Normal (3 of 10 on Brutal); 45% of Normal family-bot wins had two families |
| 19 Each map a climb: Gate elites, steeper rows, lighter first boss | Done 2026-12-01 | `production/qa/bot/round-19-heldout-*.md`: best family 19.0% / 12.3% / 0.7%; 10 of 10 families at 5% on Normal, 7 of 10 on Brutal; family-bot deaths at a boss 36% on Normal (target 50% or less), 45% of boss deaths with the boss at 25% HP or less; `production/qa/evidence/round19/`; rubric round 18: 42 of 70 (`production/qa/rubric-round-18.md`) |
| 20 Monster intents | Rejected 2026-12-01 | `production/qa/bot/round-20-rejected-intents-normal.md`: the intent-reading greedy bot won 4.0% against 5.3% for one that ignores intents (400 seeds); families at 5% fell to 7 of 10 on Normal and 2 of 10 on Brutal; reverted |
| 21 Owner's requests: sorted hand, 3 discards a fight, 9-card hand, run score and ranks | Done 2026-12-01 | `production/qa/bot/round-21-heldout-*.md`: best family 22.3% / 15.0% / 2.7%, greedy 5.3%, random 0.0%; 10 of 10 families at 5% on Normal, 6 of 10 on Brutal; `production/qa/evidence/round21/` (sorted 9-card hand, score on the loss screen, Scores screen, title) |
| 22 Online leaderboard (Cloudflare Worker + D1) and GitHub Pages deploy | Done 2026-12-01 | `tests/unit/leaderboard.test.ts` (6 tests: a real run passes; a faked score, a cut-short run, an impossible move, a wrong Daily seed and blocked names are refused); live check `tools/bot/leaderboard-smoke.mts`; `production/qa/evidence/round22/` (post button, posted result, online board, empty Daily board) |
| 23 Leaderboard: top 10 wins per board, with hero and items | Done 2026-12-01 | `tests/unit/leaderboard.test.ts` (8 tests: a loss is refused, a score must beat the 10th); `production/qa/evidence/round23/` (loss end screen and board, win with a new high score, board with items) |
| 24 Cast art: heroes and monsters redrawn in a chibi pixel style, with throw, attack and death animations | Done 2026-12-01 | `tests/unit/cast.test.ts` (4 tests: every animation exists, no frame is cut off, every frame moves, rendering repeats exactly); `production/qa/evidence/round24/` (contact sheets of all 18 characters, hero select, map, fight, throw wind-up and release, monster attack, hero death, each boss in a fight, the gallery) |
| 25 Hook pass (plan: `production/qa/playtests/round25/plan.md`, tiers 1 and 2): Fog cap, Daily fixes, no early elites, hit cap, boss phases, five maps, hidden damage with a ghost bar, score climb at the monster, hits scaled to the monster's HP, kill and death beats, earlier unlocks, cause and next unlock on the end screens | Done 2026-12-01, not committed | `tests/unit/engine.test.ts` (4 new tests, each seen failing on the old engine); bots on held-out seeds 200-299: Normal 12.3% (old 9.4%), Brutal 7.9% (old 6.5%), Hell 2.0% (old 1.0%); `production/qa/evidence/round25/` |
| 26 Charms, 30 items, Legendary tier, achievements, moving items, no hit cap (design: `docs/designs/charms-legendaries-achievements.md`; review: `production/qa/playtests/round26/charm-item-review.md`) | Done 2026-12-01 | `tests/unit/round26.test.ts` (13 tests); the round 25 hit cap is removed, which dropped held-out bot wins to 0.1% on Normal, so monster attack was retuned (Normal 100 to 55, Brutal 112 to 62, Hell 102 to 50); held-out seeds 200-299: Normal 7.8%, Brutal 3.7%, Hell 0.7% (`production/qa/bot/round-26-heldout-*.md`); `production/qa/evidence/round26/` (Codex tabs, charm picker, six item slots, a drag, Second Wind) |
| 27 Charm offer and tap-to-swap: a run (not a Daily) opens on a pick of 1 from up to 3 random unlocked charms, drawn from the run seed and weighted by rarity (`charmOffer`, `charmW0`-`charmW3` in `data/config.json`); the hero screen no longer has a charm picker. Items move by tapping one, then tapping another to swap them (the `moveItem` action is now a swap); dragging is removed. In the shop a tapped item shows a Sell button | Done 2026-12-02 | `tests/unit/round26.test.ts` swap test; `tests/integration/boot.spec.ts` presses through the charm pick; `production/qa/evidence/round27/` (charm pick, hero screen note, swap, shop sell) |
| 28 No boss phases; tougher with depth: bosses lose their phases and hold every rule from the start, with `bossHpPct` 140 (40% more HP) in place of the lost overkill. Every monster and boss, in every mode, has its HP multiplied by (1 + `depthHpPct`/100) for each map past the first (`depthHpPct` 15: map 5 is about 1.75 times map 1, on top of the existing map and row growth). `bossPhases`, `bossEnrage` and `juicePhaseStop` are removed | Done 2026-12-05 | `tests/unit/engine.test.ts` (a huge throw kills a boss outright; boss HP and rules in all three modes; the depth multiplier); bot tuning seeds 0-99 Normal: boss HP +0% 10.8%, +40% 5.5%, +80% 3.3%; held-out seeds 200-299: Normal 4.7% (was 7.8%), Brutal 3.0% (was 3.7%), Hell 0.4% (was 0.7%) (`production/qa/bot/round-28-heldout-*.md`); `production/qa/evidence/round28/boss-no-phases.png` |
| 29 POKEROES title; a per-hero unlock ladder; hero and boss announcements. The main menu, browser tab and home-screen app say POKEROES. Unlocks: the first hero starts open on Normal; a Normal win with a hero opens Brutal for that hero; a Brutal win opens Hell for that hero and the next hero on Normal. Codex points and the first Gatewarden kill no longer unlock heroes, and `heroCodex2`-`heroCodex5` and `modeHeroes` are removed. A profile from before round 29 keeps the heroes and modes it had (`p.kept`). A hero unlock shows a full screen with the hero's name, title, line and story (`HERO_CALL`); every boss fight opens on an intro with the boss's name, title, line, HP and rules (`BOSS_CALL`): the first meeting waits for a tap, later ones close by themselves after 2.6 s | Done 2026-12-06 | 66 unit and 4 end-to-end tests pass; headless check of the ladder on a fresh profile (Brutal and Hell locked for Ser Brannoc, Vexa locked; a Normal win opens Brutal; a Brutal win shows Vexa's screen and opens Hell); `production/qa/evidence/round29/` (title, every boss intro, the hero reveal, select screens) |
| 30 New hero and boss looks (approved from concept sheets in `design/concepts/round30-*.png`). Heroes: Ser Brannoc wears a crown on his helm and a spade tabard, and his shield is an Ace of Spades (a purple card back seen from behind); Vexa holds three red-tipped card blades in each hand; Morwen has a card in her hat band and three of her discards circle her; Gorr has a bandaged head, glowing suit tattoos and broken chain cuffs; Lucky Sal has a die for a monocle, dice in the hat band and a lucky gold coin. Bosses: the Gatewarden is a walking iron door with a keyhole eye and a key halberd; the Hollow Matron is a spider queen whose web holds stolen cards; the Drowned Knight wears weed, a croupier's visor and soaked cards; the Bone Colossus wears a crown of dead kings' cards and swings a gavel; the Ashen Wyrm lies on a hoard of chips and lost crowns and wears a gold crown. Art only: no rule or number changes | Done 2026-12-06 | 66 unit tests (every frame inside its canvas) and 4 end-to-end tests pass; every animation frame of every hero and boss checked on contact sheets; `production/qa/evidence/round30/` (each hero in a fight, each boss intro and fight, Morwen's reveal, select screens) |
| 31 Content expansion, part 1 (`docs/designs/content-expansion.md` sections 2 and 3): two maps at every depth, picked on a new route screen at the start and after every boss. The five new hard maps are The Velvet Pit, The Hall of Masks, The Gearworks, The Rot Chapel and The Empty Table. Each one tints the hall in its own colour, has its own first monster and its own fight rules, and always holds an Artifact room with rarer items (`hardRelicBoost`). Every boss now uses the user's own painted art (see `content-expansion.md` section 3 for the new names: Oblivion Sphinx, The Crawling Eye-Stalker, Spinal-Hydra, Flesh-Weaver's Masterpiece and The Flayed Cathedral on the standard maps; Vox-Eye, Archon of the Chroma, Chronos-Eye Wraith, Sylph of Decay and the Seraph of Eyes on the hard maps); the single-file build is about 2.4 MB with it. Five new bosses: the Pit Boss, the Hanged Jester, the Clockwork Croupier, the Plague Abbess and the Seraph of Eyes (first drawn as the Void Dealer; now the user's own painted, animated art, `assets/boss-seraph-sheet.png`, cut from their GIF by `tools/seraph-cut.py` and drawn smoothed at full resolution; it makes the single-file build about 2 MB). Five new monsters: the Card Imp, Mask Moth, Brass Beetle, Rot Toad and Star Wisp. Nine new rules: Taxman, Inverted, Enrage, Hollow, Silence, Shackled, Shuffle, Light Fingers and Brittle. The new numbers live in `data/config.json`. The bot picks a path at random. The bot test showed the Artifact room made the hard path the easier one, so every monster on a hard map has `hardMonHpPct` (115%) of its HP, and the Clockwork Croupier has 8400 HP (it was 7000) because its slow first countdown let builds kill it early. The bot stopped trying Rites under Silence | Done 2026-12-06 | 81 unit tests (`tests/unit/round31.test.ts` covers the routes and every new rule) and 4 end-to-end tests pass; every new frame is inside its canvas; bot, 400 seeds per family on each mode: Normal 5.2% (2.8% to 9.5% by family), Brutal 3.0%, Hell 0.3%, no stuck runs (`production/qa/bot/round-31-heldout-*.md`); with the path forced, the hard path wins 4.4% on Normal against the standard path's 5.5%, and 0.3% against 0.6% on Hell; `production/qa/evidence/round31/` (the route screen, a hard map, every new boss intro and fight, and every new monster) |
| 32-33 Content expansion, parts 2 and 3 (`docs/designs/content-expansion.md` sections 5 to 8): 40 new items (Graveyard, Armory, Jeweller, Rulebreaker, High Roller, Tempo, and seven bridge items that join two families), now 108 in all; six new families, 16 in all, each with its own bot; the shop shows 4 items (`shopItems`); 10 new charms, 30 in all (Route Compass shows the next depth's maps, Wild Card puts a card in every suit, Old Friend lends half of another hero's power, and others); 28 new achievements, each opening one of the new items; the Codex pages its charms and achievements. Tuning after the bot test: the larger item pool thinned each family's shop, so fight gold is 4 (was 3); Card Counter +2 Mult per discarded card, Burn Pile x0.25 per discard, Jeweller's Loupe +4, Masterwork +25, Quad Crown x3, Big Score +40, Kicker +2, Five Fingers x4. The High Roller bot levels three of a kind and full house first | Done 2026-12-07, not committed | `tests/unit/round32.test.ts` (40 tests: tables, every family, the 4-item shop, every new charm); 121 unit and 4 end-to-end tests pass; bot, 400 held-out seeds per family on each mode: Normal 3.8% (0.3% to 8.3% by family), Brutal 1.8%, Hell 0.3%, no stuck runs (`production/qa/bot/round-32-33-heldout-*.md`). Jeweller (1.0%) and High Roller (0.3%) stay weak for the bot even with items several times stronger, because their items need upgrades or four of a kind to fire; `production/qa/evidence/round32/` (4-item shop, Route Compass, Wild Card and free discard, Codex items, charms and achievements pages) |
| 34 Mimic copies any item, and a card holds two upgrades (`docs/designs/content-expansion.md` section 8). Mimic counts as the item to its right, any item but another Mimic: pass items act twice, and other items count as held twice, so number effects add up (`heldItems`, `count` in `src/game/engine.ts`). A card can have a second, different upgrade (`enh2`); both score, the altar offers it to cards with a free slot, and it draws as an inner frame | Done 2026-12-07, not committed | `tests/unit/round34.test.ts` (9 tests); 130 unit and 4 end-to-end tests pass; bot smoke run, 200 held-out seeds per family on Normal: 3.8%, the same as round 33, no stuck runs; `production/qa/evidence/round34/` (a hand of two-upgrade cards with Mimic copying Big Hands, the altar offering a second upgrade) |
| 35 Five new heroes and the Forge (`docs/designs/content-expansion.md` section 4 and its round 35 notes): Mother Grim, Pell, Odile, Nyx and Sable, each with an ability, HP, discards and hand bonuses in `data/config.json`, sprites in `src/art/heroes35.ts`, and the next five steps of the unlock ladder. The hero select is a grid of 2 rows of 5. The Forge is a new map room: melt an upgraded card and move its upgrades onto another card, the first fuse free, then `forgeCost`, up to `forgeFuses` a visit. The Card Altar is unchanged. Tests in `tests/unit/round35.test.ts`; screenshots in `production/qa/evidence/round35/`. |
| 36 The world tree (`docs/designs/content-expansion.md` section 11): the ten maps are areas on a tree linked by passages, `WORLD` in `src/game/data.ts`. After each boss the dungeon screen opens and any area linked to a cleared one can be entered, up, sideways or back down; a top-row boss wins. Areas are fought at the greater of their row and the areas cleared, and each area past the top depth adds `detourHpPct` monster HP. Held-out bots: Normal 5.0 %, Brutal 2.7 %, Hell 0.2 %. Tests in `tests/unit/round36.test.ts`; screenshots in `production/qa/evidence/round36/`. |

Round 1 notes:
*   The rules live in `src/game/engine.ts` behind `step(tune, state, action) -> { state, events }`. The view keeps drawing its own copy of the run until a step's events have played.
*   Each run draws from six seeded streams (`src/game/rng.ts`). The seed comes from a random per-device base and a run counter in `rb.profile`, or from `?seed=` for checks.
*   The bot (`npm run bot`) played 600 runs in 26 seconds.
*   The bot found an altar bug carried over from the prototype: removing a card that another offer would enhance. It is fixed.
*   Round 2 is a numbers-only retune against this baseline. The game is far too easy for a player with no plan.

Round 3 notes:
*   **Portrait layout (360 x 640):** every screen is laid out for a phone in portrait: title, hero select, map, fight, reward, shop, campfire, Reliquary, treasure, Card Altar, the hand levels and the end screens.
*   **Desktop:** the game is letterboxed and scales by whole numbers on big screens. On phones it fits the screen exactly.
*   **Touch:** a tap acts when the finger lifts. Holding for 0.4 s shows a tooltip instead of acting.
*   **Transitions:** every screen change plays a dithered wipe. Throws, hits, kills, level-ups and boss intros keep their effects from earlier rounds.
*   **Saves:** the run is saved after every step in `rb.run`, and the title offers Continue. A save from a different version is set aside with a message. The game asks the browser to keep its storage (`navigator.storage.persist()`), and the title suggests adding it to the Home Screen when it isn't installed.
*   **Not done:** the service worker still updates itself on its own. With saves after every step, a reload resumes the run, so no update prompt was added. Packs, shiny cards and the build families are round 4.

Round 25 notes (the owner chose tiers 1 and 2 of the hook plan, hidden damage, the new unlock rules, boss phases, and two more maps):
*   **Maps:** five, each 8 rows plus the boss (`mapRows` 8, `gateRow` 5). Map 3 is the Drowned Vault (boss: the Drowned Knight) and map 4 the Bone Court (boss: the Bone Colossus); the Ashen Throne and its Wyrm move to map 5. The new bosses reuse the Gatewarden's and the Ogre's maker figures with new palettes. Monster scaling per map is `map<N>Hp` and `map<N>Atk`.
*   **Boss phases (removed in round 28):** `bossPhases` 3. A boss cannot be pushed past 2/3 or 1/3 of its HP by one hit; crossing a line starts the next phase, and the boss gains its next rule (one rule in phase 1, one more in phase 2, all in phase 3) or `bossEnrage` % attack when it has none left. Leech heals only to the top of the current phase. Boss HP was cut to keep fights the same length (Gatewarden 1300 to 700, Matron 6000 to 3200).
*   **Fairness:** Fog keeps `fogCount` cards face down instead of fogging more on every draw; no elite before row `eliteMinRow1` on map 1; one hit takes at most `hitCapPct` (55) % of max HP, `hitCapBossPct` (70) % for a boss.
*   **Unlocks (view, `src/main.ts`):** hero N+1 opens on a win with hero N, at `heroCodex<N+1>` Codex points (2, 4, 7, 10), or (the second hero) on the first Gatewarden kill. Brutal and Hell need wins on the mode before with `modeHeroes` (3) heroes.
*   **The Daily:** one UTC date in the game and on the server, no locked items in a Daily (the server refuses a Daily with any), and it is recorded from the run's own start, so a resumed Daily counts.
*   **Feel:** the exact damage is no longer shown before a throw. A ghost bar on the monster's HP bar shows the share it would take, with "Lethal" or "Breaks phase". The points and Mult boxes climb at the monster with steps that speed up (`stepAccel`, `stepMin`), then the damage counts up. Shake, particles and hitstop follow the share of the monster's HP taken. Kills get `juiceKillStop`, boss kills `juiceBossKillStop` and a flash, and the hero's death a stop, a shake and a fade to grey.
*   **Not done from the plan:** elite rules are not shown for a selected map room (elites already have their own icon), and the ranked first-attempt Daily is tier 3.
*   **Online board:** the leaderboard server replays runs with the game's rules, so the Worker must be redeployed with this engine before new wins can post; until then they are refused as another version.

Round 24 notes (the owner's request: redraw the heroes and monsters in the style of a chibi "hero maker" pixel pack, with animations):
*   **Reference:** the owner's screenshots of a Unity "pixel hero maker" pack. The art follows its style with original characters: chibi heroes about 16 px tall with a square head, 1 px black eyes, flat colour with a one-pixel shadow, and black outlines around and between parts; chunkier monsters with three or four tones. No art from the pack was used.
*   **How it is made:** `src/art/pixel.ts` rasterises shapes and hand-drawn pixel grids into parts and outlines them; `src/art/maker.ts` is a parts-based maker like the pack's editor (square head, body, legs, arms posed by angle, with grids for helmets, hats, hair and outfits) used by the five heroes and the skeleton, ghoul, ogre and Gatewarden; `src/art/cast.ts` holds the other monsters as shaded shapes and every animation's poses. Everything renders at load from code; the old PNG sprites (`assets/heroes.js`, `assets/monsters.js`) are gone.
*   **Heroes:** front (hero select), back (map header), and from behind at 45 degrees on the left: idle (2 frames), throw (6: cards fanned, raised, cocked, released with a streak, follow-through, recover; the release lands as the first card flies) and death (6: hit, stagger, knees, fall, flat on the floor, cards spilled). A loss holds the fight on screen for 1.7 s while the hero falls.
*   **Monsters:** from the front at 45 degrees on the right: idle (2), attack (6: wind-up, lunge, strike on the frame the damage lands, recover) and death (6). Human-shaped ones fall flat, four-legged ones onto their side, fliers spin and drop, ghosts and the Matron dissolve, the slime melts.
*   **Second pass against the reference (owner's request):** black is kept for the outer outline only; where one part meets another it darkens to its own deeper shade. Hero eyes are a white pixel beside a dark pupil. Monsters gained a light rim on their upper-left edges, a dark band lower right and speckled texture on fur, stone and scales, and were scaled up; bosses stand about twice a hero's height (the Gatewarden and Crypt Ogre were redrawn larger).
*   **Boss glow:** a boss draws with a pulsing blurred light in its colour (Gatewarden orange, Matron violet, Wyrm red), a light pool behind it and embers rising around it.
*   **Layout:** every figure shares one pixel size, 5 screen pixels per art pixel (3 on hero select and the map). Monsters stand on the floor (feet at y 300); bosses are about 36-43 art pixels tall so the top panel never covers them. `?scene=figures&figpage=1..4` plays every animation. `tools/art/` has the contact-sheet, close-up, height and pixel-dump tools.

Round 23 notes (the owner's rules for the leaderboard):
*   **Only wins, only the top 10:** each board (Normal, Brutal, Hell, today's Daily Run) keeps its 10 best wins. The Worker refuses a lost run ('notwin') and a score that does not beat the 10th ('low'; a tie does not displace it), and deletes anything below 10th when a better run arrives.
*   **Name window:** when a run is won, the game reads its board. If the score would make the top 10, the name window opens by itself 1.5 seconds later. If the player closes it, the button says Leave your name. A loss, or a win below the 10th, gets no window.
*   **Board for everyone:** the end screen's Leaderboard button (key O) opens the run's board, won or lost. The Online board screen is also reachable from Scores.
*   **Hero and items:** each entry stores the hero and the run's items at the end. The board shows them as icons, and holding on an icon names the item. `server/leaderboard/migrate-23.sql` added the column and removed lost runs from the live table.

Round 22 notes (the owner's request: players post a name and score that others can see):
*   **Server:** a Cloudflare Worker (`server/leaderboard/`) with a D1 database `pokeroes-leaderboard`, at `https://pokeroes-leaderboard.pilutym.workers.dev`. `npm run lb:deploy` redeploys it; `npm run lb:schema` applies the table.
*   **Anti-cheat by replay:** the game keeps the run's start (seed, hero, mode, locked items, Oath, Daily date) and every move that changed the run. Posting sends those, not just a score. The Worker replays them with the game's own rules (`verifyRun`) and stores only the score the replay reaches. A made-up score, a cut-short run or an impossible move is refused.
    *   Replays use `step(..., inPlace = true)`, which skips the per-step copy: 1.8 ms average and 4.1 ms worst over 40 runs, inside the free plan's CPU limit (a copying replay took 21-43 ms).
    *   A run played on an older game version replays to a different score and is refused as 'version'. Redeploy the Worker whenever the rules or config change, together with the game.
    *   A bot run posted from outside the game still passes: a replay cannot tell a person from a program. The boards are for fun, not prizes.
*   **Other limits:** names are 1-16 letters, numbers, spaces and _.-', with a short blocked-word list. Each run can be posted once. 12 posts per 10 minutes from one address, which is stored only as a hash. A Daily Run must use that day's seed, give or take one day for time zones.
*   **Boards:** Normal, Brutal, Hell and today's Daily Run, top 15 each, on the new Online board screen (from Scores, or after posting).
*   **Deleting an entry:** `npx wrangler d1 execute pokeroes-leaderboard --remote --config server/leaderboard/wrangler.toml --command "DELETE FROM scores WHERE id = <id>"`.
*   **Deploy:** the game is published to the `gh-pages` branch of `elekezism/POKEROES`. `tools/deploy-pages.mjs` had a commit message with a space, which Windows split; now fixed.

Round 21 notes (the owner's requests, 2026-12-01):
*   **Sorted hand:** the hand is kept highest rank first, ties by suit (`sortHand`), after every draw and after a Rite. Fogged cards go to the right end so the order does not reveal them.
*   **3 discards a fight:** `discardsPerFight` (3) replaces `discardsPerTurn`. Hero bonuses and Extra Pocket still add to it.
    *   With an 8-card hand, only 2 of 10 families won 5% on Normal tuning seeds (round 17 saw the same).
    *   Tried on tuning seeds: a 9-card hand gave 9 of 10; monster HP 205% gave 9 of 10 but a flatter spread; both together overshot (best 21%, Normal greedy rising).
    *   Kept the 9-card hand alone (`handSize` 9). More cards to choose from replaces some of the digging that discards did.
*   **Rite name:** the Raise Rite shows as Rank Up, because "raise" already means lifting cards to throw.
*   **Run score and ranks (`runScore`, `rankFor`):**
    *   Points: 100 a monster, 300 an elite, 1,000 x the map number for each boss, 5 x the square root of the best throw, 500 for each family put together, and 3,000 + 20 a remaining HP for a win.
    *   Multipliers: Brutal x1.5, Hell x2.5, and +20% for each Oath level.
    *   Ranks: D below 1,000, then C 1,000, B 3,000, A 6,000, S 12,000 and SS 20,000.
    *   Calibration from bot runs: a Normal win scores about 13,000 to 16,000 (S), and a Brutal win about 21,000 to 23,000 (SS). A run that reaches map 3 is usually A.
    *   The top ten runs are kept in the profile and shown on the new Scores screen (title, key K). The loss and win screens show the score, the rank, and the run's place on that board.
*   **Held-out sign-off:**
    *   Brutal's best family was 15.0%, above the 7-13% band; it was 12.0% on tuning seeds. It is not retuned against held-out seeds. Watch it next round.
    *   Hell's best family rose from 0.7% to 2.7%, back inside its band.

Round 20 notes (rejected, from the round 18 rubric's third change):
*   **The change:** each attack cycle a monster showed an intent, drawn from the combat stream:
    *   Guard: the next throw does 50% damage.
    *   Open: the next throw does 150% damage.
    *   Wind-up: the next attack hits for 150%.
    *   Feed: it heals 10% when it attacks.
    *   Hell's first intent was always Wind-up, and Brutal and Hell drew the harsh intents more often.
*   **The rubric's test:** a bot that reads intents should win at least 1.5x as often as one that ignores them. Two readings were tried, and both lost to the blind bot:
    *   Spending a Guard on a single cheap card: 3.0% against 4.5%.
    *   Discarding instead of throwing into a Guard: 4.0% against 5.3%.
    *   A card spent on a Guard still ticks the countdown, and discarding gives up tempo, so neither intent made a choice worth taking.
*   **Variety also fell:** 7 of 10 families at 5% on Normal and 2 of 10 on Brutal on tuning seeds.
*   **Decision:** reverted, so the code is as it was after round 19. Intents would need a cost-free answer, such as a hand that cancels Guard, before they add decisions rather than tax.

Round 19 notes (the round 18 rubric scored 42 of 70 against Balatro's 61; its first change, with two smaller fixes):
*   **The Gate:** row 6 of every map (`gateRow`) is all elites, so every path meets one. Each carries one of the coming boss's rules, shown on the map, and pays elite gold plus a free hand level.
*   **A climb instead of a wall:**
    *   Rows grow faster: HP +34% a row, attack +20%.
    *   The Gatewarden has 1,300 HP.
    *   Monster HP is now 245% on Normal, 280% on Brutal and 250% on Hell. Hell stays above Normal.
    *   Thornwall needed Thorn Mail 45 and Iron Skin 5 to survive the steeper rows.
*   **Effect on held-out seeds:**
    *   Family-bot deaths at a boss fell to 36% on Normal and 35% on Brutal, from 53% to 74%.
    *   45% of boss deaths now come with the boss at 25% HP or less.
    *   Families at 5% on Brutal rose from 3 to 7 of 10.
    *   Hell's best family is 0.7%, just under the 1% to 4% band. Hell was not retuned on held-out seeds.
*   **The near-miss line:** it now counts the boss's attacks. When more than two of your best throws would still have been needed, it shows the damage per throw the fight needed instead.
*   **Flames:** they now rise off the Mult chip instead of covering its number.
*   **Bot report:** it adds the share of deaths at a boss, and boss deaths with the boss at 25% HP or less.

Round 18 notes (the round 15 rubric's third change, build variety):
*   **A fifth item slot:** the run gets one when the first boss dies (`bossSlotBonus`), announced with a fanfare. `itemSlots()` in the engine is now the one source for the slot count.
*   **Second-family steering:** once a family is built, the shop's steered offer goes to the nearest family not yet built.
*   **Witch:** each discard now also adds +2 Mult to the next throw (`witch_hexMult`), on top of +15 points.
*   **Ladder bot:** it now discards toward the best five-rank window when it has no straight. Round 17 found that Ladder's weakness was drawing straights, not their payoff. Ladder went from about 4% to 17% on held-out Normal.
*   **Result before the retune:** 10 of 10 families reached 5% on both Normal and Brutal (tuning seeds), and two-family wins rose to about 41%. Every mode was then too easy.
*   **Retune:** monster HP is now 225% on Normal, 315% on Brutal and 260% on Hell.
*   **Held-out result:**
    *   Normal: 10 of 10 families at 5% or better.
    *   Two-family wins: 45% of Normal family-bot wins, against the rubric's 15% target.
    *   Brutal: 3 of 10 families at 5% or better. The Brutal HP was chosen on tuning seeds and was not adjusted to the held-out result.

Round 17 notes (rejected, from the round 15 rubric's second change):
*   **The change:**
    *   Discards came from one budget per fight (5 to 7) instead of 3 every turn, and Clumsy became "1 discard this fight".
    *   Each unused discard paid $1 on the kill.
*   **What it did:**
    *   Planning paid more: the best family won about 8x the greedy bot's rate on Normal.
    *   Build variety, the rubric's weakest part, narrowed. Hoard turned the spare-discard gold into Mult, and Ladder and Thornwall, which need long fights, starved.
    *   After retuning (7 discards a fight, Normal HP 255%), held-out seeds still showed only 6 of 10 families at 5% on Normal and 3 of 10 on Brutal. Round 14 had 10 and 5.
*   **Decision:** reverted, so the code and numbers are as they were after round 16. The reports stay as evidence.
*   **A finding for later:** raising Bone Ladder's multiplier (`it_ladder`) left the Ladder bot's win rate unchanged. The family's weakness is drawing straights, not their payoff.

Round 16 notes (the round 15 rubric scored 42 of 70 against Balatro's 62. Fresh agents scored 44 and 42 on the last two passes, so a total moves about 2 points between agents. This is its first change, fairness and one-more-run pull):
*   **Boss check:** `bossCheck()` in the engine works out the coming boss as `makeMonster` will make it, from its HP, attack and countdown. From those and the hero's HP it gives the damage a throw needs to average to win.
*   **On the map:** the header shows "HP · needs about N a throw · your best", with a red, amber or green bar.
*   **Loss screen:** after a boss kills you, it says how much of the boss's HP you dealt and how many more throws like your best would have won. It also names the missing key item of your nearest build.
*   **Room rules on the map:** each fight and elite room shows a lettered pip for each rule, and the tooltip names them.
*   **Map layout:** the rows moved 2 px closer together to make room for the boss line.
*   **Not done:** the rubric asked for a "near misses at bosses" share in the bot report. It was not added.

Round 15 notes (the round 12 rubric's third change, juice and feedback):
*   **Throw tiers:** a throw that deals the monster's max HP or more is an Overkill. Three times its max HP (`juiceMassacre`) is a Massacre. Beating your best throw ever, kept in the profile, is a new best, with a "NEW BEST THROW" banner after the first fight.
*   **What a tier does:**
    *   The game freezes for 0.25 s (`juiceHitstop`).
    *   The damage number grows up to 56 px.
    *   The Mult chip bursts into flame and a rising chord plays.
    *   A Massacre adds a gold flash.
*   **Music:** an original procedural loop for each map, each with its own scale, tempo and arpeggio.
    *   Boss fights drop the bass an octave and play faster.
    *   A build payoff lifts the tempo for the rest of the fight (`musicLift`).
    *   N toggles the music, and the choice is remembered. M still mutes everything.
*   **Fanfares:** a Rare pack and each Resonant card get a fanfare and a coloured flash.
*   **Still needed:** a person playing, to say whether a record throw feels worth waiting for. No headless check can measure that.

Round 14 notes (the round 12 rubric's second change, decisions per minute):
*   **Bounties:** each fight draws a side goal, shown in the fight header. It greys out once missed.
    *   Swift: win in 2 throws or fewer.
    *   Finisher: finish with a named hand. Meeting it levels that hand.
    *   Unhurt: take no hit.
    *   No discards.
    *   Gold bounties pay $4, plus $1 on Brutal and Hell. This trades damage now against gold and levels later.
*   **Room rules on the map:** every fight and elite room's rules are drawn with the map. The node's tooltip shows them, so the path is chosen knowing them.
*   **Interest:** the cap is now $4.
*   **Bots:** the greedy bot takes a Finisher kill when one is on offer.
*   **Retune:** the extra gold made every mode too easy (Normal best 44%). Monster HP is now 190% on Normal, 240% on Brutal and 200% on Hell, so Hell stays above Normal.
*   **Not done:** the rubric's measure "at least 25% of bot throws are not the most-damage throw" needs a bounty-chasing bot. It was not measured.

Round 13 notes (the round 12 rubric scored 44 of 70: Balatro 61, Doomdepths and Doomfields 39; first change, build variety):
*   **Six bridge items**, each listed in two families:
    *   Royal Seal: Fang Pack and Court.
    *   Low Tide: Tide and Gutter.
    *   Spiked Purse: Hoard and Thornwall.
    *   Glass Ladder: Crystal and Ladder.
    *   Crowned Ace: Aces High and Court.
    *   Gilded Ladder: Ladder and Hoard.
*   **Two items that grow:**
    *   Bone Saw: Mult per card Sundered. Listed in Gutter and Aces High.
    *   Rite Candle: Mult per Rite cast. Listed in Trinity.
*   **Two families at once:** each family's payoff becomes x1.75 (`familyDual`), or x2 with three key items.
*   **Retune:**
    *   The first measurement had 5 of 10 families under 5%.
    *   Shop steering is now 45% (it was 50%; 35% was tried).
    *   Monster HP is now 130% on Normal, 170% on Brutal and 145% on Hell.
*   **Against the rubric's targets:**
    *   Two-family wins were 13.8% on Normal (target 15%).
    *   At Oath 5, 4 of 10 families reach 5% (target 5).
    *   On Brutal, 4 of 10 families reach 5%.
*   **Report fix:** Oath runs no longer compare against the Normal band.

Round 12 notes (the round 9 rubric's second change, built on the owner's modes):
*   **Oaths 1 to 5:** an opt-in ladder for each hero and mode. Each Oath keeps the ones below it.
    1.  Every boss has one more rule, shown on the map.
    2.  Shops show 2 items.
    3.  No interest.
    4.  Elites have 130% HP.
    5.  Rites and packs cost $2 more.
*   **Unlocking Oaths:** winning a hero and mode at Oath N unlocks Oath N+1 for that pair. Normal, Brutal and Hell and their unlock rules are unchanged.
*   **More unlocks:** 10 items now start locked (was 6). Codex points also come from six feats, such as dealing 10,000 damage in one throw or winning under Oath 3. The Codex lists the feats and shows wins with their Oath.
*   **Daily Run:** one seed per calendar day on Normal with no Oath. The title keeps today's best.
*   **Bot ladder (Normal):** the best family wins 17.0% at Oath 1, 12.0% at Oath 3 and 10.0% at Oath 5.

Round 11 notes (the round 9 rubric's third change):
*   **Boss variants:** each boss has three rule sets, and a map draws one when it is made. The map header shows them from the start.
*   **The Wyrm:** it no longer takes Chaos (a new rule every turn) or a hidden random rule. Each of its sets has three readable rules.
*   **The ramp:** deaths now spread across the three bosses instead of piling up at the Wyrm. The greedy bot clears map 1 in 88% of runs, near the rubric's 90% target.
    *   For most families, no single boss causes more than about half the deaths.
    *   Fang Pack still dies mostly to the Wyrm.
*   **Not done:** turn timing on a real phone, which needs a person playing.

Round 10 notes (the round 9 rubric's first change; it scored 41 of 70, Balatro 60):
*   **Build payoff:** once a family is put together, its hands get x1.5 Mult for the rest of the run, or x2 with 3 or more of its key items. It shows as a scoring step ("Fang Pack build x1.5 Mult").
*   **Steered shops:** half the time, the shop's first item is a missing key item of the family the run is nearest to finishing.
*   **Effect:** family bots now finish their family far more often. Fangs went from about 7% to 95% of its runs, and Ladder to 84%. Planning now pays: on held-out seeds the best family wins 3.5x what greedy does on Normal, and six families beat greedy on Hell.
*   **Retune:** the first measurement had the best family at 68.5%.
    *   Normal monsters now have 160% HP. Brutal is 185% and Hell 165%, so Hell keeps more HP than Normal, on top of its first countdown of 1.
    *   Fang Pack is +3 Mult. Hoard Idol gives +1 Mult per $2, and Low Blow scores 2s to 5s 5 times.
*   **Fixed:** `wyrm_hp` (22,000) was above its config maximum, which is now 40,000.
*   **Still open from that rubric:** rotating bosses and a smoother difficulty ramp (round 11), and an opt-in Oaths ladder with more Codex unlocks (round 12).

Round 9 notes (the Codex, for the rubric's lowest part, meta progression):
*   **Locked items:** Gambler's Die, Mirror, Scattershot, Hourglass, Big Hands and Nullstone start locked.
*   **Codex points:** each build family put together for the first time and each win is a Codex point. Each point unlocks the next item.
*   **Build discovered:** the first time a run puts a family together, a banner names it.
*   **The Codex screen:** opened from the title. It shows the items found (locked items show as ?), the 10 builds (unknown ones hidden until found), and each hero's best map or win in each mode.
*   **Bots:** they play with every item unlocked, as a veteran would, so the win-rate targets are unchanged.

Round 8 notes (Rites, from the round 6 rubric's third change):
*   **Rites:** one-use charms. The shop sells one per visit for $5, and you can hold 2. In a fight, raise cards and tap a Rite (keys Q and W) to cast it on them. The changes last for the rest of the run.
    *   Sunder destroys 1 or 2 cards.
    *   Echo adds a copy of a card, which you draw next. Copies make Five of a Kind possible.
    *   Shift gives 2 or 3 cards the suit of the first one raised.
    *   Raise adds one rank to 1 or 2 cards.
    *   Gild and Rune upgrade a card.
    *   Surge (15% of offers) gives the next throw x2 Mult.
*   **Bots:** every bot buys Rites and casts them for its plan. Tide shifts cards to its suit, Gutter sunders high cards, and Surge is kept for bosses or a kill it would complete.
*   **Retune:** at $3, Rites lifted the best family to 38% on Normal.
    *   Rites now cost $5, the Matron has 6,600 HP and the Wyrm 22,000.
    *   Tide's retrigger is x1.25.
    *   Buffed: Ace Charm 30 points and +6 Mult, Hoard Idol +1 Mult per $3, Grudge Stone +4, Low Blow 2s to 5s score 4 times.
*   **Held-out result:** every mode's best family is inside its band.
    *   Three families fall just under 5% on Normal: 13 to 14 wins in 300, against 15 needed.
    *   They were not tuned further on held-out seeds, which would make those seeds part of tuning.

Round 7 notes (from the round 6 rubric, 38 of 70 against Balatro's 61):
*   **Loss screen:** shows the killer's HP left as a bar ("So close" at 70% or more taken), the mode, the build family started or nearest, and the items held.
*   **Again:** its main button starts a new run straight away with the same hero and mode on a fresh seed. The title screen is a second button.
*   **Map:** the header names this map's boss and its rules from the start.
*   **Tap to skip:** a tap during a long animation plays it to the end at once.
*   **Hero buffs:** the Witch and the Gambler won almost nothing.
    *   Witch: 65 HP, Hex +15, +1 discard.
    *   Gambler: 60 HP, 35% luck.
    *   To keep Normal in its band, the Wyrm has 20,000 HP and Crystal shatters 45% of the time.
*   **Not taken from the rubric:** replacing Brutal and Hell with eight Curse levels. The owner chose those two modes and their unlock rules.

Round 6 notes:
*   **Three new families:** Aces High (Ace Charm, Scattershot, Whetstone), Thornwall (Thorn Mail, Grudge Stone, Last Breath, Iron Skin, Vampire Fang) and Gutter (Low Blow, Scattershot, Extra Pocket, with 35% of the deck at 2 to 5).
*   **Buffs that made them viable:**
    *   Low Blow now scores 2s to 5s three times. Its new tuning value is `it_lowblow`.
    *   Grudge Stone: +3 Mult per hit.
    *   Thorn Mail: 30 x map number.
    *   Last Breath now starts below 40% HP.
*   **Result:** all 10 families reach 5% on Normal, which beats Goal 5's 8 of 10. On Brutal, 3 of 10 reach 5%, so Brutal favours a few strong builds.

Round 5 notes:
*   **Modes:**
    *   Brutal: monsters have 118% HP and 112% attack.
    *   Hell: monsters have 105% HP and 102% attack, and every monster starts on a countdown of 1. After its first attack it resets to its own countdown, so slow monsters stay slow. The Hourglass adds to the reset only.
    *   The first Hell try (170% HP, 150% attack) won 0% of runs: the countdown of 1 already carries most of Hell's difficulty.
*   **Unlocks:** one win with a hero unlocks the next hero. A Normal win with every hero unlocks Brutal, and a Brutal win with every hero unlocks Hell. Wins are kept in `rb.profile`, and `?unlock=all` opens everything for checks.
*   **Held-out sign-off:** all three modes are within their targets on unseen seeds. On Brutal, 4 of 7 families reach 5%; on Hell none does, which is expected at a 1% to 4% target.
*   **Next:** three more families toward about 10, and the fresh-agent rubric scoring against Balatro, Doomdepths and Doomfields.

Round 4 notes:
*   **Card pack:** the shop sells one pack per visit ($5). It opens 3 cards and you keep one or skip. A pack is Common, Uncommon or Rare (60/30/10%). Rarer packs hold more upgraded cards, and only Rare packs can hold **Resonant** cards, which score twice.
*   **Shiny cards:** every upgraded card has a light band that sweeps across it and a coloured top edge. Pack cards turn over one by one, and upgraded ones burst into sparkles.
*   **Build families (7 of about 10):** Tide (flushes), Ladder (straights), Fang Pack (pairs), Court (face cards), Crystal (glass cannon), Hoard (gold into Mult), Trinity (three of a kind). They are defined in `src/game/families.ts`. Each has key items, hands, upgrades and sometimes a deck condition. One family bot per family plays toward it.
*   **Retune:** the first family run was far too easy: Tide won 51% and Crystal 42.5%. The fix:
    *   Bosses got more HP: 1900, 6000 and 18000.
    *   Tide's retrigger dropped to x1.5.
    *   Crystal dropped to x1.5 Mult, and its shatter chance rose to 35%.
*   **Not done:** three more families to reach 10; the held-out seed sign-off waits for round 5's modes.

Round 2 notes:
*   **What changed:**
    *   Bosses have more HP and attack: the Gatewarden 1500 HP and 36 attack, the Matron 4400 and 44, the Wyrm 13000 and 68.
    *   Maps 2 and 3 scale harder (HP x6.0 and x19.0, attack x2.8 and x4.0), and so do later rows.
    *   The economy is leaner: kill gold 3, 6 and 10, and interest capped at 2.
    *   Hand levels add less.
*   **The target this round:** a bot with no build plan should mostly lose. It now wins 13%, and the build families in round 4 must lift a planned bot into 15% to 25%.
*   **Map 1:** the no-plan bot still clears it 99% of the time. Map 1 works as the on-ramp, and deaths now cluster on maps 2 and 3.

## Overview

Rulebreaker Bosses is a roguelite where you throw poker hands at dungeon monsters. Each monster
breaks one poker rule and attacks on a countdown. Today it is a single-file browser prototype
(`prototypes/rulebreaker-bosses/`).

This design turns it into a hosted web game for phones: 10 to 20 minute runs you can pause and pick
up again, won only by planning a build. It adds the systems that make builds deep: booster packs,
shiny cards and named build families. It also adds effects on every screen change and hit, three
difficulty modes, and heroes and modes that unlock as you win.

The design has a measurement part too. A bot plays hundreds of seeded runs and reports win rates, so
the difficulty targets can be checked rather than guessed. The work happens in rounds, and the bot
measures each round before the next starts.

## The Problem

The person who made the game played it and named five problems:

1.  It is too easy.
2.  It lacks interesting mechanics.
3.  It has little of the excitement of a gamble or a gacha pull.
4.  Screens change instantly, like an app rather than a game.
5.  There are almost no effects.

The code has three more problems that block any fix:

*   **The game rules can't run without the animations.** Scoring, the monster's turn and kills all run
    inside delayed animation callbacks. So nothing can play the game faster than it draws, which
    rules out a bot, and the state can't be saved and loaded.
*   **Every run is the same run.** `reset()` uses the seed from `config.js` on every restart, so the
    map, shuffles and shop offers repeat. This alone weakens the urge to play again.
*   **Difficulty is only a feeling today.** Nobody can say what share of runs a good build wins, so
    "too easy" can't be checked after a fix.

It also isn't playable on a phone yet: a local HTML file, a landscape layout, mouse-first controls,
and no save.

The proposed fix has six parts:

*   Grow the prototype into a proper web project.
*   Split the rules into their own module, which can run without drawing anything.
*   Give each run its own seed.
*   Build a bot that plays seeded runs and reports win rates.
*   Add the new systems in rounds, with effects and saves.
*   Tune the difficulty against the bot's numbers.

## Goals

The difficulty targets are measured on a fixed set of 300 seeds per mode that are never used for
tuning (the "held-out" seeds). A "family bot" plays one named build family on purpose. A "random bot"
makes legal but random choices.

1.  **Phone web game.** The game is served over HTTPS from a static host.
    *   It loads and plays in Chrome on Android and Safari on iPhone, in portrait, at 360×640 and up.
    *   It can be installed to the home screen, and it plays offline once loaded.
    *   Desktop browsers keep working with mouse and keyboard.
2.  **Rules separate from drawing.** All game rules live in one module with no reference to the
    screen, timers or the browser page.
    *   The same seed plus the same choices always gives the same result.
    *   The bot can play 1,000 Normal runs in under 5 minutes on a laptop.
3.  **Every run is different.**
    *   Each new run gets its own seed.
    *   The map, deck shuffles, shop, packs and combat each draw from separate random streams.
    *   A seed can be shown and typed in to replay a run.
4.  **Difficulty that rewards a plan.** On the held-out seeds:

    | Mode | Target win rate, best family bot | Target win rate, random bot |
    | :--- | :--- | :--- |
    | Normal | 15% to 25% (about 10 in 50) | 1% or less |
    | Brutal | 7% to 13% (about 5 in 50) | not measured |
    | Hell | 1% to 4% (about 1 in 50) | not measured |

5.  **Many ways to win, none of them easy.**
    *   About 10 build families are named and documented.
    *   On Normal, at least 8 of them reach a 5% win rate or better with their family bot.
    *   No single family wins more than twice as often as the second best.
6.  **Session length.** The median winning Normal run takes 10 to 20 minutes on a phone at the
    default animation speed. This is estimated as the number of turns the bot takes, times the time
    per turn measured by hand on a phone.
7.  **Pause and continue.**
    *   The run saves at every settled point: on the map, in a shop or room, and at the start of each
        turn in a fight.
    *   Closing the tab or the app and coming back resumes at the last settled point.
    *   Saves carry a version number. A save from an older build either loads or is refused with a
        message, and never crashes the game.
8.  **Effects on every event.**
    *   Every screen change has a transition.
    *   Each of these events has its own effect: entering a room, a throw, a hit, a kill, a hand
        level-up, a pack opening, a shiny card reveal, a boss intro, a win and a loss.
    *   Tapping skips any effect, and there is an animation speed setting.
9.  **Gacha excitement with in-game gold only.**
    *   The shop sells booster packs that open with a flip and a rarity reveal.
    *   Shiny cards with special stats can turn up in packs.
10. **Modes and unlocks.**
    *   Brutal raises monster HP and attack.
    *   Hell starts every monster's countdown at 1, so it attacks right after the first throw. After
        that it resets to its own slower countdown, with Hell's raised HP and attack.
    *   Hero 1 starts unlocked. A win with hero N on Normal unlocks hero N+1. A Normal win with every
        hero unlocks Brutal, and a Brutal win with every hero unlocks Hell.
    *   Unlocks are saved on the device.
11. **The person who made it agrees the five complaints are fixed.** This is judged by them playing
    the hosted build, not by any score.

An addictiveness rubric (one-more-run pull, build variety, decisions per minute, effects and
feedback, fair and readable threats, pacing, progress between runs) is scored for this game and for
Balatro, Doomdepths and Doomfields by a separate agent after each round. It informs decisions but
does not pass or fail anything: the scorer cannot play any of the four games.

## Non-Goals

*   Any real-money purchase, ad or paid currency.
*   An app-store release, a native app, a game server, online leaderboards, accounts or cloud saves.
*   A separate artifact system. The Reliquary room already gives free items.
*   Saving in the middle of an animation. Saves happen only at settled points.
*   Using the rubric as a pass or fail gate.
*   Changing the core rules the brief keeps: the poker throw (points times the hand's Mult, only cards
    that form the hand score), monster rules and countdowns, the three-map branching map, and the
    pixel art and CRT look.
*   Rebuilding the art. The Pixelwright heroes, monsters and backdrop move over as they are.

## Open Questions

*   **The GitHub repository for Pages:** the user creates their own repository (public on a free
    account) and adds it as a second remote. The upstream template `origin` must never receive the
    game. Needed before round 0 can ship.
*   **The unlock chain may feel like a grind.** It takes 15 wins in all, about 25 Normal runs at a 20%
    win rate. The rule stands as set; to be checked after round 4 with play time measured.
*   **Build families:** the 10 in the Technical Plan are a first list built from today's items. Each
    one's 5% floor is only a hope until round 3's bot report.
*   **Time per turn on a phone:** this needs a hand-timed measurement before Goal 6 can be checked.

## Critical User Journeys (CUJs)

### CUJ 1: A first run on a phone

*   **Given**: A player opens the game's web address in a phone browser for the first time. Only hero
    1 and Normal are unlocked.
*   **When**: They start a run, cross the first map, buy a pack and open it, and throw hands in fights.
*   **Then**:
    *   Every screen change has a transition, and every throw, hit and kill has an effect.
    *   The pack reveal shows its rarity before the cards turn over.
    *   The first two fights are gentle, and the first big monster is a real threat.

### CUJ 2: Pause and pick up again

*   **Given**: A player is mid-run, between two throws in a fight on map 2.
*   **When**: They lock the phone, or close the browser, and come back hours later.
*   **Then**: The game offers "Continue". The run resumes at the start of that turn, with the same
    hand, deck, HP, items, gold and monster state.

### CUJ 3: Winning unlocks the next hero

*   **Given**: Only hero 1 is unlocked.
*   **When**: The player beats the map 3 boss on Normal with hero 1.
*   **Then**:
    *   The win screen announces that hero 2 is unlocked.
    *   Hero 2 is selectable from then on, on that device.
    *   Brutal stays locked until every hero has a Normal win.

### CUJ 4: Hell's first strike

*   **Given**: Hell is unlocked and a run starts on Hell.
*   **When**: The player throws their first hand in any fight.
*   **Then**: The monster attacks right after that throw, whatever its usual speed. It then resets to
    its own countdown, so slow monsters stay slower than fast ones.

### CUJ 5: Measuring a round

*   **Given**: A round of changes is finished.
*   **When**: The developer runs the bot over the held-out seeds for each mode, with every family bot
    and the random bot.
*   **Then**: The bot writes a report for each mode, family and bot type, with:
    *   win rate;
    *   median run length in turns;
    *   pick rates for hands, items and pack cards;
    *   where runs died (map and room).

    The round is accepted when the Goal 4 and 5 targets hold, or when the report says which targets
    miss and by how much.

## Technical Plan (Architecture)

### Where it lives and how it ships

*   **Project layout.** The game grows from `prototypes/rulebreaker-bosses/` into a TypeScript
    project built with Vite at the project root.
    *   The code goes in `src/` (the code root for the Web engine), tests in `tests/`, and the bot in
        `tools/bot/`.
    *   The prototype folder stays as it is, for reference.
    *   `project.yaml` gets `engine.name: Web`, through `/setup-engine`.
*   **Hosting: GitHub Pages.** A GitHub Actions workflow builds the project on each push to `main`
    and publishes `dist/` to `https://<user>.github.io/<repo>/`. Vite's `base` setting is that
    `/<repo>/` path.
*   **New dependency: a GitHub repository of the user's own.** This checkout's `origin` is the
    upstream studio template (`Donchitos/Claude-Code-Game-Studios`), which must never receive the
    game. Pages needs a separate repository the user owns, public on a free account. Creating it
    and adding it as a second remote is the user's step, done before round 0 ships.
*   **Installable and offline.** A web app manifest and a service worker, generated by
    `vite-plugin-pwa`, store the built files on the phone at first load. The game can then be added
    to the home screen and played offline.
*   **Drawing stays Canvas 2D.** The prototype's pixel-art drawing code moves over: the sprite
    loader, the CRT overlay and the dithered torch light. The Pixelwright PNGs become real files
    under `src/assets/`; they no longer need to be embedded in `.js`, because the game is now
    served over HTTPS rather than opened as a local file.

### The split: rules, events, drawing

```text
 tap / click / key
        │
        ▼
 ┌─────────────┐   Action    ┌──────────────────────────┐
 │  view/input │ ──────────► │ core/engine.step(state,  │
 └─────────────┘             │                 action)  │
        ▲                    │  → { state, events[] }   │  pure rules: no screen,
        │                    └───────────┬──────────────┘  no timers, no page
        │                                │
 ┌──────┴───────┐   events[]   ┌─────────▼──────────┐
 │ view/render  │ ◄─────────── │ view/eventPlayer   │  plays each event as an
 │ (reads state)│              │ (queue; tap skips) │  effect, then lets input in
 └──────────────┘              └─────────┬──────────┘
                                         │ state.settled?
                                         ▼
                                  app/save (localStorage)

 tools/bot ──── calls core/engine directly, thousands of runs, no view at all
```

*   **`core/` holds every rule and nothing else.**
    *   `newRun(seed, heroId, mode)` makes a run.
    *   `legalActions(state)` lists what the player may do now.
    *   `step(state, action)` returns the new state and a list of events: for example
        `cardScored { cardId, points, mult }`, `monsterAttacked { damage }` or
        `monsterKilled { kind }`.
    *   `core/` never imports from `view/` or the browser.
*   **The run state is plain data,** so it can be saved as JSON and loaded back.
    *   Cards are referred to by ID, and items, heroes and monster kinds by name strings.
    *   The tables of names, numbers and effect functions live in `core/data/`, and the state never
        holds a function.
*   **`view/eventPlayer`** turns events into effects in order: the card arc and flight, the
    rising-pitch count, screen shake, bursts, transitions. Input waits until the queue is empty, and
    a tap empties it at once. The rules have already finished, so skipping never changes the result.
*   **All tuning values live in `core/config.ts`,** typed, each with a value, minimum, maximum and
    step, as in today's `config.js`. That includes the ten or so the reviewers found hardcoded in the
    prototype.

### Seeds and random streams

*   **Per-run seeds.** The profile keeps a run counter, and each new run's seed is a hash of a base
    value and that counter.
*   **Separate streams.** Six random streams are derived from the run seed: `map`, `deck`, `shop`,
    `pack`, `combat` and `loot`. Each is its own small generator, and its position is saved in the
    state.
*   **Why separate streams matter.** Adding a pack draw then never shifts the map or the shuffles,
    so bot results stay comparable between rounds.
*   **Replays.** The seed shows on the pause screen and on the end screen, and can be typed in to
    replay a run.

### Saves and unlocks

*   **Two keys in the browser's simple key-value storage (`localStorage`):**
    *   `rb.run` holds the current run. It is written after every step that leaves the game settled:
        on the map, in a room screen, or at the start of a fight turn.
    *   `rb.profile` holds the unlocks, the run counter and the settings.
*   **Every save is versioned.** Each saved object holds a `version` number. A table of upgrade
    steps lifts an old save to the current version. A save that is newer than the game, or fails to
    load, is set aside with the message "This run was saved by a different version and can't be
    continued". The game never crashes on it.
*   **Why `localStorage` rather than the browser's database storage.** The saves are a few
    kilobytes, and the simple storage is synchronous and simple. Both kinds face the same rule that
    Safari may clear an uninstalled site's storage after 7 days without a visit; installing to the
    home screen avoids it. The pause screen says so.
*   **Unlock rules,** in `core/profile.ts`:
    *   hero 1 starts unlocked;
    *   a Normal win with hero N unlocks hero N+1;
    *   Brutal unlocks when every hero has a Normal win;
    *   Hell unlocks when every hero has a Brutal win.

### Modes

*   **Each mode is a row of multipliers in `config.ts`:** monster HP, monster attack, and the
    countdown each monster starts a fight on. Proposed starting values, to be tuned against the bot:

    | Mode | HP | Attack | Countdown at the start of a fight |
    | :--- | :--- | :--- | :--- |
    | Normal | x1 | x1 | the monster's own |
    | Brutal | x1.6 | x1.4 | the monster's own |
    | Hell | x2.4 | x1.9 | 1 |

*   **How Hell's countdown works.** After its first attack, a Hell monster resets to its own
    countdown, so slow monsters stay slow.
*   **Item interactions.** Hourglass adds 1 to that reset value, never to the first countdown. Spite
    and Leech work as now.

### Portrait layout and touch

*   **Two layouts, chosen by the screen's shape:**
    *   landscape keeps today's 640×360 layout;
    *   portrait uses a 360×640 layout, with the art still at 2×2 logical pixels.
*   **The portrait layout, top to bottom:**
    *   the monster's HP and rules;
    *   the monster with its countdown badge;
    *   the raised-card arc above a smaller hero, seen from behind;
    *   the points × Mult readout;
    *   the Discard and Throw buttons;
    *   the 8-card hand;
    *   the hero's HP, gold and 4 item slots.
*   **Touch controls.** Tap a card to raise or lower it. Press and hold a card, item or rule for its
    details, which replaces mouse hover. Buttons are at least 44×44 CSS pixels.

### New systems

*   **Booster packs.**
    *   One shop slot sells a pack instead of an item. There are three kinds:
        *   a Card pack: pick 1 of 3 cards, any of which may be upgraded or shiny;
        *   a Relic pack: pick 1 of 2 items;
        *   a Rune pack: pick 1 of 3 hand level-ups.
    *   Opening a pack is its own screen. The pack shakes, bursts into light in its rarity colour
        (Common, Rare, Epic or Legendary), then the cards flip one by one.
    *   Rarity raises the odds of shiny cards and rarer items. The rarity is drawn from the `pack`
        stream, with a cap: every 8th pack without an Epic or better is guaranteed one.
    *   Prices sit between an item and a reroll, to be tuned so packs and items compete for the
        same gold.
*   **Shiny cards.** A card may carry one shiny finish on top of its upgrade. The names are this
    game's own; Balatro's are on the brief's Avoid list:

    | Finish | Effect when the card scores |
    | :--- | :--- |
    | Gleam | +30 points |
    | Ember | +6 Mult |
    | Prism | x1.5 Mult |
    | Echo | scores a second time |

    Shiny cards shimmer in the hand, and drawing one plays a short chime and sparkle.
*   **Build families.** Each family is a set of key items, upgrades and finishes, written in
    `core/data/families.ts`.
    *   It counts as "put together" when the run owns at least 2 of its key items and meets the
        family's deck condition, if it has one.
    *   The family bot plays toward one family. The report counts, for every run, which families
        were put together.
    *   The list below re-tags the 30 existing items. Round 3 builds and tunes 5 to 8 of them: the
        ones whose key items already work, which are 1 to 3, 5, 7 and 8 at minimum. Round 5 adds the
        rest, up to 10, only if the round 4 report shows too few ways to win.

    | # | Family | Key items | Deck condition |
    | :--- | :--- | :--- | :--- |
    | 1 | Tide (flushes) | Tide Charm, a suit Ring, Four-Fingered Glove | 40% or more of the deck in one suit |
    | 2 | Ladder (straights) | Bone Ladder, Four-Fingered Glove, Gambler's Die | none |
    | 3 | Fang Pack (pairs) | Pair of Fangs, Twin Daggers, Low Blow | 6 or more cards ranked 2 to 5 |
    | 4 | Trinity (three and four of a kind) | Trinity Skull, Mirror Shard, Hunter's Mark | 2 or more ranks removed at the altar |
    | 5 | Court (face cards) | War Paint, Mirror Shard, Glass Eye | none |
    | 6 | Ace Line (high card) | Ace Pendant, Mirror Shard, Glass Eye | 2 or more extra Aces |
    | 7 | Crystal (glass cannon) | Glass Eye, Gambler's Die | 4 or more Crystal or Prism cards |
    | 8 | Hoard (gold into Mult) | Hoard Idol, Coin Purse | 4 or more Gilded cards |
    | 9 | Scatter (every card scores) | Scattershot, Whetstone | 6 or more Serrated or Gleam cards |
    | 10 | Last Stand (low HP) | Last Breath, Grudge Stone, Vampire Tooth | none |

*   **Effects.** One central transition runs on every screen change: a dithered wipe, with an iris
    into fights. Each event has an effect:
    *   a room entry zooms toward the room;
    *   a throw arcs the cards;
    *   a hit shakes the screen and flashes white;
    *   a kill bursts and pauses for a beat;
    *   a level-up sweeps light across the panel;
    *   a pack opening reveals its rarity;
    *   a shiny reveal sparkles;
    *   a boss intro shows a name card and a low rumble;
    *   a win or a loss gets a full-screen moment.

    All of these sit in `view/effects.ts`, and their timings in `config.ts`.

### Measurement

*   **The bot** (`tools/bot/`) runs in Node with no browser, calling `core/` directly.
*   **Policies.**
    *   *random* picks any legal action.
    *   *family:\<name\>* plays toward one family:
        *   it tries every subset of up to 5 cards in the hand (at most 218 for 8 cards) and scores
            each with the engine's preview;
        *   it discards toward its family's target hand;
        *   it buys, picks and removes cards by how much they add to the family;
        *   it picks map routes that balance risk against reward.
*   **Two seed sets.** Tuning seeds are 0 to 999. Held-out seeds are 1,000,000 to 1,000,299, and
    they are used only for the round report.
*   **Reports.** The bot writes `production/qa/bot/round-<N>-<mode>.json` and a readable summary
    `.md`. Each has win rate with a 95% range, median turns, pick rates, families put together, and
    deaths by map and room.
*   **The rubric.** It lives in `docs/rubric/addictiveness.md`. After each round, a fresh agent
    scores the four games against it, given the brief, the bot report and the research, and writes
    `production/qa/rubric-round-<N>.md`. It informs decisions and gates nothing.

### Rounds

| Round | Builds | Done when |
| :--- | :--- | :--- |
| 0 | Grow into the Vite project, move the art, Pages deploy and PWA, portrait layout | The prototype's game plays the same on a phone, from the Pages address |
| 1 | Split the rules from drawing, per-run seeds and streams, the bot | The bot reports today's win rates (the baseline) |
| 2 | Effects and transitions, save and continue | CUJs 1 and 2 pass on a phone |
| 3 | Packs, shiny cards, the first 5 to 8 families, the first retune | Goal 4's Normal targets hold on held-out seeds; every built family reaches 5% on Normal |
| 4 | Modes and unlocks, Brutal and Hell tuning | All Goal 4 targets hold; CUJs 3 and 4 pass |
| 5 | Grow to about 10 families, plus seals and items that combine, only if round 4's report shows too few ways to win | Goal 5 holds |

## Alternatives Considered

### Alternative A: Judge the game with the rubric alone

*   **Pros**: Fast. It needs no bot, and it compares the four games side by side.
*   **Cons**: The scorer cannot play any of the four games. For Doomdepths and Doomfields it would
    score from thin store-page research, so the result measures how well each game is documented,
    not how good it is to play.
*   **Reason for Rejection**: Opinion can't verify "too easy" or "hard to beat". The rubric stays,
    but only as advice beside the bot's numbers.

### Alternative B: Win rates over 50 runs

*   **Pros**: Matches the user's "10 in 50" wording, and it's quick to run.
*   **Cons**: At 50 runs, 10/50, 5/50 and 1/50 overlap within random variation, so a round can't be
    shown to hit or miss its target.
*   **Reason for Rejection**: Replaced by 300 held-out seeds per mode and target ranges with a 95%
    range in each report. The user's numbers survive as the middle of each range.

### Alternative C: Exactly 10 fixed winning builds

*   **Pros**: An easy target to state and test.
*   **Cons**: Players would look the builds up and follow them like recipes, which is what kills
    replay.
*   **Reason for Rejection**: The user chose more possible builds that are harder to put together and
    need some luck. The target became about 10 families, each with many versions. The variety floor
    in Goal 5 keeps any one family from dominating.

### Alternative D: Add every new system in one go

*   **Pros**: One release instead of six rounds.
*   **Cons**: If the game gets better or worse, nothing can say which change did it. It also stacks
    new rules onto players all at once, the overload the research flagged for Doomfields.
*   **Reason for Rejection**: Changes come in rounds, each measured by the bot. Seals and items that
    combine wait for round 5 and only happen if the numbers ask for them.

### Alternative E: A separate artifact system

*   **Pros**: A third kind of reward next to items and cards.
*   **Cons**: The Reliquary room already gives free items, which are artifacts in all but name. A
    third inventory would need its own slots on a phone screen that has room for 4 items.
*   **Reason for Rejection**: It duplicates an existing system.

### Alternative F: Build the bot on the current prototype code

*   **Pros**: No restructure first, so the bot arrives sooner.
*   **Cons**: The rules run inside animation callbacks. A bot would have to play every animation, or
    patch timers, and it would break with every visual change.
*   **Reason for Rejection**: Round 1 separates the rules from drawing first. The same split makes
    saves possible.

### Alternative G: Keep improving the prototype in place

*   **Pros**: No move. The one-file prototype keeps its check scripts and its commit history in
    place.
*   **Cons**:
    *   One 1,700-line HTML file can't hold a separately tested rules module, a Node bot, a service
        worker and two layouts without becoming hard to change.
    *   It can't be served as an installable phone app from a local file.
*   **Reason for Rejection**: The user chose to grow it into a project at the root. The prototype
    folder stays as a reference.

### Alternative H: Vercel or itch.io instead of GitHub Pages

*   **Pros**:
    *   Vercel: push-to-deploy with no workflow file, and a private repository is fine.
    *   itch.io: a game community, comments, and an easy path to selling.
*   **Cons**:
    *   Vercel: the free plan is non-commercial.
    *   itch.io: the game runs in an embedded frame on another domain, where Safari on iPhone limits
        storage. Saves and unlocks may be lost, and home-screen install and offline play are
        unreliable.
*   **Reason for Rejection**: The user chose GitHub Pages: free, reliable saves, push-to-deploy
    through a workflow. The trade-off: the repository must be public on a free account.

### Alternative I: The browser's database storage (IndexedDB) for saves

*   **Pros**: Larger limits and no blocking calls.
*   **Cons**: More code for saves of a few kilobytes. It faces the same Safari 7-day clearing rule
    as `localStorage`.
*   **Reason for Rejection**: It buys nothing at this size. If saves ever grow (replays, long run
    logs), the move is a single module change.

### Alternative J: A game framework (for example PixiJS or Phaser) instead of Canvas 2D

*   **Pros**: Built-in sprites, tweens, particles and scene management, which would help with the
    effects work.
*   **Cons**:
    *   The prototype's drawing code would have to be rewritten.
    *   It's a large download for a pixel-art game drawn at 360×640.
    *   It's one more library to learn and keep updated.
*   **Reason for Rejection**: The drawing code already works and the art is fixed in size. The
    effects can be built in `view/effects.ts` on Canvas 2D.

--------------------------------------------------------------------------------

## Non-Functional Requirements

*   **Performance.**
    *   60 frames per second on a mid-range phone (a 2021 Android with Chrome, or an iPhone 12 with
        Safari) during the busiest effect: a five-card throw with a kill burst.
    *   The first load is under 2 MB in total. The bot plays 1,000 Normal runs in under 5 minutes on
        a laptop.
*   **Offline and caching.**
    *   After the first visit the service worker serves every file, so the game plays with no
        network.
    *   When a new build is published, the game shows "Update ready: tap to reload" between runs,
        never mid-run. A run is never broken by a half-updated set of files.
*   **Saves.**
    *   A run save is under 50 KB.
    *   A failure to write a save (storage full, or private browsing) shows a one-line warning and
        the run carries on.
    *   A save that can't be read never crashes the game.
*   **Privacy and security.**
    *   No data leaves the phone: no analytics, no network calls after loading, no accounts.
    *   The repository is public, so it must hold no secrets. Nothing in the build needs any.
*   **Rollout and rollback.**
    *   Each round is its own commit range on `main`. The Pages workflow deploys only when tests
        pass.
    *   Rolling back means re-running the workflow on an earlier commit.
    *   The save version number guards against an older build reading a newer save.

--------------------------------------------------------------------------------

### Additional Resources

*   `concepts_brief.md` and `concepts_brief_review.md`: the brainstorm and the six Goldfish reviews
*   `design/game-brief.md`: the game's one-page brief
*   `docs/research/roguelite-mechanics-reference.pdf`: mechanics of Balatro, Doomdepths, Doomfields
*   `prototypes/rulebreaker-bosses/`: the working prototype this design grows from

### Future Improvements

*   **Seals and items that combine:** round 5, only if the numbers ask for it.
*   **A gentler unlock path:** for example, a Brutal win with any 3 heroes unlocks Hell, if play time
    shows the 15-win chain is a grind.
*   **Daily seeded run:** everyone plays the same seed for a day. It needs no server if the seed comes
    from the date, but comparing scores would need one.

--------------------------------------------------------------------------------

## Detailed Implementation Plan

Paths are relative to the project root (`E:\game-studio`). The prototype folder
`prototypes/rulebreaker-bosses/` is read from, never changed.

### Target Files to Create/Modify

#### Project setup (round 0)

##### 1. `package.json` (Create)

*   **Type / Scope**: npm project file.
*   **Proposed Changes**:
    *   Development dependencies: `vite`, `typescript`, `vite-plugin-pwa`, `vitest`, `@vitest/coverage-v8`, `@playwright/test`, `tsx`, `eslint`, `typescript-eslint`.
    *   No runtime dependencies.
    *   Scripts:
        *   `dev`, `build`, `preview`;
        *   `typecheck` (`tsc --noEmit`);
        *   `lint`;
        *   `test` (Vitest);
        *   `test:e2e` (Playwright);
        *   `bot` (`tsx tools/bot/run.ts`).
*   **Why**: the project needs a build, tests and the bot, all from one place.

##### 2. `package-lock.json` (Create, generated)

*   **Type / Scope**: lock file written by `npm install`.
*   **Why**: identical installs on the laptop and in GitHub Actions.

##### 3. `tsconfig.json` (Create)

*   **Type / Scope**: TypeScript settings.
*   **Proposed Changes**:
    *   Strict mode, ES2022 target, bundler module resolution.
    *   Path aliases `@core/*`, `@view/*` and `@app/*`.
    *   A lint rule, not this file, stops `src/core` from importing `src/view` or `src/app`.
*   **Why**: type safety for the state shapes that saves and the bot depend on.

##### 4. `vite.config.ts` (Create)

*   **Type / Scope**: build settings.
*   **Proposed Changes**:
    *   `base` is read from the environment variable `BASE_PATH`, default `/`. The Pages workflow
        sets it to `/<repo>/`.
    *   `vite-plugin-pwa` is set up with:
        *   precaching of every built file;
        *   the manifest: name "Rulebreaker Bosses", portrait orientation, dark theme colour, and
            the 192 px and 512 px icons;
        *   update mode "prompt", so updates are offered between runs and never forced mid-run.
*   **Why**: GitHub Pages serves the game from a sub-path, and the PWA plugin makes it installable
    and playable offline.

##### 5. `eslint.config.js` (Create)

*   **Type / Scope**: lint rules.
*   **Proposed Changes**:
    *   typescript-eslint's recommended rules.
    *   A `no-restricted-imports` rule that blocks any import of `view/`, `app/` or browser globals
        from files in `src/core/`.
    *   `Math.random` is banned in `src/core/`.
*   **Why**: the rules and drawing split, and repeatable runs, are enforced by a tool rather than by
    care.

##### 6. `index.html` (Create, project root)

*   **Type / Scope**: the page Vite builds from.
*   **Proposed Changes**:
    *   A full-screen canvas.
    *   A viewport meta that blocks pinch zoom.
    *   `theme-color`.
    *   A `<script type="module" src="/src/main.ts">`.
    *   The styles that stop scroll-bounce and text selection on long-press.
*   **Why**: the game's single page, set up for phones.

##### 7. `.github/workflows/pages.yml` (Create)

*   **Type / Scope**: GitHub Actions workflow.
*   **Proposed Changes**:
    *   Runs on push to `main`.
    *   Steps: `npm ci`, then `npm run typecheck`, `npm run lint` and `npm test`, then
        `BASE_PATH=/${{ github.event.repository.name }}/ npm run build`.
    *   Uploads `dist/` with `actions/upload-pages-artifact` and deploys it with
        `actions/deploy-pages`.
    *   A failing test stops the deploy.
*   **Why**: push-to-deploy hosting with tests as the gate (the project's CI/CD rules).

##### 8. `.gitignore` (Modify)

*   **Proposed Changes**: add `node_modules/`, `dist/`, `coverage/`, `test-results/`,
    `playwright-report/`.
*   **Why**: keeps build output out of the repository.

##### 9. `project.yaml` (Modify, through `/setup-engine`)

*   **Proposed Changes**: `engine.name: Web`, with the build and test commands.
*   **Why**: the studio's skills read the engine from here. The code root becomes `src/`, and the
    test roots `tests/unit/` and `tests/integration/`.

##### 10. `docs/engine-reference/web/VERSION.md` (Create, through `/setup-engine`)

*   **Why**: pins the Vite and TypeScript versions the project is built against.

##### 11. `public/icons/icon-192.png`, `public/icons/icon-512.png`, `public/icons/icon-maskable-512.png` (Create)

*   **Type / Scope**: app icons drawn in Pixelwright: the Gatewarden's burning visor on a dark
    stone tile.
*   **Why**: home-screen install needs them.

#### Rules: `src/core/` (rounds 1, 3, 4)

##### 12. `src/core/config.ts` (Create)

*   **Type / Scope**: every tuning value, each with `value`, `min`, `max` and `step`.
*   **Proposed Changes**:
    *   Everything from the prototype's `config.js`.
    *   The ten or so values the reviewers found hardcoded: the rarity weights in `rollItems`, the
        Hell and Brutal multipliers, the effect timings, and so on.
    *   New values for packs (prices, pity of 8), finishes (Gleam +30, Ember +6, Prism x1.5) and
        the family thresholds.
*   **Why**: the coding standard requires all gameplay values in config, and the bot's tuning
    changes only this file.

##### 13. `src/core/rng.ts` (Create)

*   **Proposed Changes**:
    *   `hashSeed(base, counter) -> number`.
    *   `makeStreams(runSeed) -> Streams`, giving six named mulberry32 states: map, deck, shop,
        pack, combat, loot.
    *   `next(streams, name) -> number`.
    *   `pick`, `shuffle` and `weighted` helpers that take a stream name.
    *   The stream states are plain numbers inside the run state.
*   **Why**: per-run seeds and independent streams (Technical Plan, Seeds).

##### 14. `src/core/types.ts` (Create)

*   **Proposed Changes**: plain-data types only.
    *   `RunState`: `version`, `seed`, `streams`, `mode`, `heroId`, `hp`, `maxHp`, `gold`,
        `deck: Card[]`, `items: string[]`, `counters`, `levels`, `map`, `nodeId`, `screen`,
        `fight?`, `shop?`, `room?`, `settled`, `stats`.
    *   `Card`: `id`, `rank`, `suit`, `upgrade?`, `finish?`.
    *   `Monster`, `MapNode`, `Profile`.
    *   `Action`, a tagged union: `selectCard`, `discard`, `throw`, `enterNode`, `buyItem`,
        `buyPack`, `openPackPick`, `reroll`, `heal`, `sell`, `pickReward`, `campRest`, `campTrain`,
        `altarBuy`, `altarRemove`, `leave`.
    *   `GameEvent`, a tagged union of about 30 kinds, including `cardScored`, `multApplied`,
        `damageDealt`, `monsterAttacked`, `monsterKilled`, `cardShattered`, `packOpened`,
        `rarityRevealed`, `handLevelled`, `unlockEarned`, `runWon` and `runLost`.
*   **Why**: the state must survive `JSON.stringify` and `JSON.parse` unchanged, for saves and for
    the bot.

##### 15. `src/core/data/hands.ts`, `heroes.ts`, `monsters.ts`, `rules.ts`, `items.ts`, `upgrades.ts`, `finishes.ts`, `packs.ts`, `families.ts`, `maps.ts` (Create)

*   **Proposed Changes**:
    *   The prototype's tables move here, keyed by name strings.
    *   Each item's effect becomes a function in its table entry, with the signature
        `(ctx: ScoreContext) -> ScoreStep[]` or a named hook (`onKill`, `onHit`, `onFightStart`).
    *   `families.ts` holds the families: key items, deck condition, and an `assembled(state)`
        test. Round 3 has 5 to 8 of them, and round 5 grows the list toward 10.
    *   `maps.ts` holds the 3 maps' monster lists. Rows drop from 9 to a config value starting at
        7, the session-length lever.
*   **Why**: today's item effects are spread through `scoreThrow` and elsewhere (reviewer finding).
    One table per thing makes items testable on their own and lets the bot read families.

##### 16. `src/core/evaluate.ts` (Create)

*   **Proposed Changes**: `evaluate(cards, fourFinger) -> { type, scoring, contains }`, moved from
    the prototype unchanged in behaviour.
*   **Why**: the poker evaluator, tested on its own.

##### 17. `src/core/scoring.ts` (Create)

*   **Proposed Changes**:
    *   `scoreThrow(state, cardIds, { preview }) -> { steps, damage, gold, shattered }`.
    *   It walks the hand base, then each scoring card with its retriggers, upgrades and finish,
        then hero passives, then items in slot order, then monster rules.
    *   Each step records the running points and Mult.
    *   `preview` never draws from a stream.
*   **Why**: the heart of the game. Both the event player (each step becomes an event) and the bot
    use it.

##### 18. `src/core/map.ts` (Create)

*   **Proposed Changes**: `genMap(state, mapIndex)`, moved from the prototype, using the `map`
    stream. It guarantees one elite in rows 2 to 3 and a boss at the top.
*   **Why**: map generation, repeatable from its seed.

##### 19. `src/core/fight.ts` (Create)

*   **Proposed Changes**:
    *   `startFight`, `refill`, `discard`, `resolveThrow`, `monsterTurn`, `kill`, each returning
        events.
    *   The monster starts at `firstCountdown` from the mode (1 in Hell, its own `cdMax`
        otherwise), then resets to `cdMax` (plus Hourglass).
    *   Fog, Cramped, Clumsy, Chaos and the other rules apply here.
*   **Why**: the fight rules, free of timers. Today they live in `doThrow`, `finishThrow` and
    `monsterTurn`, chained through `after()`.

##### 20. `src/core/shop.ts`, `src/core/packs.ts`, `src/core/rooms.ts` (Create)

*   **Proposed Changes**:
    *   `shop.ts`: offers (items plus one pack slot), buy, sell, reroll, heal.
    *   `packs.ts`: `rollPack(kind)` draws the rarity from the `pack` stream, applies the pity
        counter (stored in the run state), and returns 3 or 2 choices.
    *   `rooms.ts`: campfire, Reliquary, treasure and Card Altar, moved from the prototype.
*   **Why**: the economy and the new packs, in one place each.

##### 21. `src/core/engine.ts` (Create)

*   **Proposed Changes**:
    *   `newRun(seed, heroId, mode) -> RunState`.
    *   `legalActions(state) -> Action[]`.
    *   `step(state, action) -> { state, events }`, which throws on an illegal action.
    *   It sets `state.settled` to true at map, room and turn-start points.
*   **Why**: the single entry point the view, the save and the bot all use.

##### 22. `src/core/profile.ts` (Create)

*   **Proposed Changes**:
    *   `Profile`: `version`, `runCounter`, `wins[mode][heroId]`, `unlockedHeroes`,
        `unlockedModes`, `settings` (animation speed, mute, layout override).
    *   `recordWin(profile, mode, heroId) -> { profile, unlocks[] }` applies the chain from
        Goal 10.
*   **Why**: the unlock rules as a pure, tested function.

##### 23. `src/core/save.ts` (Create)

*   **Proposed Changes**:
    *   `serialize(state)` and `deserialize(json)` return `{ ok, state }` or `{ ok: false, reason }`.
    *   `MIGRATIONS: Record<number, (old) -> new>`, with `CURRENT_VERSION = 1`.
    *   The same functions handle the profile.
*   **Why**: versioned saves that refuse with a reason and never crash. Storage itself lives in
    `app/`, so `core/` stays free of the browser.

#### Drawing and input: `src/view/` (rounds 0, 2, 3)

##### 24. `src/view/canvas.ts` (Create)

*   **Proposed Changes**: `fit()` with whole-number scaling, the device pixel ratio and the CRT
    overlay, ported from the prototype. It handles turning the phone between orientations.

##### 25. `src/view/layout.ts` (Create)

*   **Proposed Changes**: `getLayout(width, height)` returns the named rectangles (monster, monster
    panel, hero, arc centre, preview, buttons, hand slots, item slots, HP bar) for landscape at
    640×360 or portrait at 360×640.
*   **Why**: one place decides positions, so the scenes never use magic numbers.

##### 26. `src/view/art.ts` (Create)

*   **Proposed Changes**: the sprite loader. It loads the PNGs from `src/assets/`, builds white and
    red silhouettes for hit flashes, and keeps the code-drawn figures as a fallback until the images
    load. It also holds the masks for suits, rooms and items, and the backdrop lighting pass.

##### 27. `src/view/ui.ts` (Create)

*   **Proposed Changes**: chamfered panels, buttons with key chips, gauges, pills and text
    helpers, ported from iteration 1. Tooltips appear on press-and-hold (400 ms) on touch, and on
    hover with a mouse.

##### 28. `src/view/input.ts` (Create)

*   **Proposed Changes**: pointer and touch events map to hit-tested UI regions, and those regions
    map to `Action`s. Keys keep working: 1 to 8, D, Space, L, M, Escape for pause.

##### 29. `src/view/eventPlayer.ts` (Create)

*   **Proposed Changes**: a queue of `GameEvent`s, each mapped to an effect with a duration scaled
    by the animation speed setting. Input is blocked while the queue plays, and a tap or key clears
    it.

##### 30. `src/view/effects.ts`, `src/view/transitions.ts` (Create)

*   **Proposed Changes**:
    *   `effects.ts`: one function per event kind from the Technical Plan's effects list, built
        from particles, shake, flash, popups, sweeps, the rarity burst and the boss name card.
    *   `transitions.ts`: a dithered wipe used by every screen change, and an iris into fights.

##### 31. `src/view/audio.ts` (Create)

*   **Proposed Changes**: the prototype's Web Audio sounds, plus sounds for the pack reveal (one
    rising chime per rarity tier), the shiny sparkle, the unlock fanfare and the transition whoosh.
    Audio starts on the first tap, as iOS requires.

##### 32. `src/view/scenes/title.ts`, `select.ts`, `map.ts`, `fight.ts`, `reward.ts`, `shop.ts`, `pack.ts`, `rooms.ts`, `pause.ts`, `end.ts` (Create)

*   **Proposed Changes**:
    *   Each scene draws from the state and `getLayout()` and gives its regions to `input.ts`.
    *   `select.ts` shows locked heroes and modes with what unlocks them.
    *   `pack.ts` is the new opening screen.
    *   `pause.ts` shows the seed, settings, "Abandon run", and the iPhone note about installing to
        keep saves.
    *   `end.ts` shows the unlocks earned.

#### App shell: `src/main.ts` and `src/app/`

##### 33. `src/main.ts` (Create)

*   **Proposed Changes**:
    *   Boot: load the profile, offer "Continue" if a run save exists.
    *   The fixed-step loop.
    *   The wiring of input, engine, event player, renderer and save.
    *   The `window.game` check hooks (`scene`, `state`, `press`, `step`), kept from the
        prototype.

##### 34. `src/app/storage.ts` (Create)

*   **Proposed Changes**: wraps `localStorage` for `rb.run` and `rb.profile`. It catches quota and
    private-mode errors and returns a warning instead of throwing.

##### 35. `src/app/pwa.ts` (Create)

*   **Proposed Changes**: registers the service worker through `virtual:pwa-register`. When an
    update is waiting, it sets a flag the title and end scenes show as "Update ready".

#### Art (round 0)

##### 36. `src/assets/heroes/*.png` (5), `src/assets/monsters/*.png` (13), `src/assets/backdrop-dungeon.png` (Create, copied)

*   **Why**: the Pixelwright art from `prototypes/rulebreaker-bosses/assets/`, copied as real
    files.

##### 37. `src/assets/provenance.yaml` (Create)

*   **Why**: each asset's origin, carried over from the prototype's record.

#### Bot: `tools/bot/` (rounds 1, 3, 4)

##### 38. `tools/bot/run.ts` (Create)

*   **Proposed Changes**:
    *   A command line: `--mode normal|brutal|hell`, `--policy random|family:<name>|all`,
        `--seeds tuning|heldout|<from>-<to>`, `--hero <id>|all`, `--out <path>`.
    *   It plays each seed to the end through `engine.step` and writes per-run records.

##### 39. `tools/bot/policies/random.ts`, `tools/bot/policies/family.ts` (Create)

*   **Proposed Changes**:
    *   `random` picks uniformly from `legalActions`.
    *   `family` takes a family name and does the following:
        *   throws: tries every subset of up to 5 cards and scores each with
            `scoreThrow(..., { preview: true })`, then takes the highest damage, preferring the
            family's hand types when it's close;
        *   discards: keeps the cards that build toward the family's target hand;
        *   shop: buys the family's key items, then packs, then heals below 40% HP;
        *   altar: makes the family's deck changes;
        *   map: prefers elites while HP is above 60%, and campfires below 35%.

##### 40. `tools/bot/report.ts` (Create)

*   **Proposed Changes**:
    *   It turns run records into a JSON file and a Markdown summary:
        *   the win rate with a 95% Wilson range;
        *   median and 90th percentile turns;
        *   pick rates for hands, items and pack cards;
        *   the share of runs where each family was put together;
        *   deaths by map and row.
    *   It flags any Goal 4 or 5 target that is missed.

##### 41. `production/qa/bot/round-<N>-<mode>.{json,md}` (Create, generated each round)

*   **Why**: the round reports, kept as evidence.

#### Tests

##### 42. `vitest.config.ts` (Create)

*   **Proposed Changes**: Node environment for `tests/unit/`, path aliases, coverage of
    `src/core/` with an 80% line threshold.

##### 43. `tests/unit/core/rng.test.ts`, `evaluate.test.ts`, `scoring.test.ts`, `engine.determinism.test.ts`, `fight.modes.test.ts`, `packs.test.ts`, `profile.unlocks.test.ts`, `save.migration.test.ts`, `families.test.ts` (Create)

*   **Proposed Changes**:
    *   **Determinism:** the same seed and actions give an equal state and events, and the stream
        states round-trip through JSON.
    *   **Hands:** every hand type, the Four-Fingered Glove, and Ace-low straights.
    *   **Scoring:** a fixed throw gives the exact steps, and each finish, upgrade and rule is
        covered.
    *   **Hell:** the first countdown is 1 and then resets to `cdMax`. Hourglass adds only to the
        reset.
    *   **Packs:** the pity guarantees an Epic by the 8th pack.
    *   **Unlocks:** the full 15-win chain.
    *   **Saves:** a v1 save loads, a corrupt or future save is refused with a reason, and a saved
        state is unchanged after a round trip.
    *   **Families:** `assembled()` is true and false at the right thresholds.

##### 44. `playwright.config.ts`, `tests/integration/smoke.spec.ts` (Create)

*   **Proposed Changes**: Playwright against `vite preview`, with a 360×640 mobile viewport and touch
    on. The script:
    1.  Boots to the title and starts a run.
    2.  Enters the first fight, raises cards and throws.
    3.  Reloads the page, then checks that "Continue" resumes the same turn.
    4.  Takes a screenshot to `production/qa/evidence/`.

#### Docs

##### 45. `docs/rubric/addictiveness.md` (Create)

*   **Proposed Changes**:
    *   The rubric's seven parts, each scored 1 to 10 with written anchors for 3, 6 and 9.
    *   The evidence each part may use: the bot report, the brief, the research, screenshots.
    *   The fresh-agent prompt template.
*   **Why**: so every round's score uses the same yardstick.

##### 46. `design/game-brief.md` (Modify)

*   **Proposed Changes**:
    *   Add `After play:` lines for this work.
    *   Update Features and Your systems with packs, finishes, families, modes, unlocks, saves and
        effects.
    *   Move "Harder difficulty levels" and "Heroes unlocked" from Out of scope into Features.
    *   Add "hosted phone web build" to Look and references.
*   **Why**: the brief is the design record at this project's minimal tier, and it must match what
    is built.

##### 47. `docs/designs/rulebreaker-phone-overhaul.md` (Create, at save)

*   **Why**: this design document, once approved.

#### Unchanged on purpose

*   `prototypes/rulebreaker-bosses/**`: kept as the reference build and the source of the art.

### Verification Plan

*   **Compilation/Build**: `npm run typecheck` and `npm run build`, both with no errors.
*   **Unit Tests**: `npm test`. Every test in item 43 passes.
*   **Static Analysis & Linting**: `npm run lint`. The `src/core` import ban and the `Math.random`
    ban have no exceptions.
*   **Test Coverage Requirement**: at least 80% line coverage of `src/core/`.
*   **E2E/Integration**: `npm run test:e2e` passes the smoke script at 360×640 with touch.
*   **Measurement**:
    *   After each round, run `npm run bot -- --mode <m> --policy all --seeds heldout`.
    *   The report must show the round's targets from the Rounds table, or name each miss with its
        size.
    *   Round 1's report is the baseline every later round is compared against.
*   **On a real phone**:
    *   Each round ends with a play on Android Chrome and iPhone Safari from the Pages address.
    *   Time 20 turns by hand to set the time-per-turn figure for Goal 6.
    *   Install to the home screen, play offline, and lock the phone mid-fight, then resume.
    *   A screenshot of each touched screen goes to `production/qa/evidence/`.
*   **Owner check**: the person who made the game plays the round's build and says whether the five
    complaints are better, worse or unchanged (Goal 11).

*Drafted with EGM*
