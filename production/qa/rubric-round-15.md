# Addictiveness rubric, round 15

Scored against `docs/rubric/addictiveness.md` by an agent that did not build any of the four games.
Earlier rubric reports were not opened. No one has played Rulebreaker Bosses: a score marked
**(unmeasured)** depends on feel that no evidence measures.

| Part | Rulebreaker Bosses | Balatro | Doomdepths | Doomfields |
| :--- | ---: | ---: | ---: | ---: |
| 1. One-more-run pull | 6 (unmeasured) | 9 | 6 | 6 |
| 2. Build variety and synergy depth | 5 | 10 | 6 | 8 |
| 3. Decisions per minute | 6 (unmeasured) | 9 | 5 | 4 |
| 4. Juice and feedback | 6 (unmeasured) | 9 | 6 | 5 |
| 5. Fairness and readable threats | 6 | 8 | 5 | 4 |
| 6. Pacing and run length | 6 (unmeasured) | 8 | 6 | 6 |
| 7. Meta progression | 7 | 9 | 7 | 7 |
| **Total (of 70)** | **42** | **62** | **41** | **40** |

## Evidence read

*   **Rulebreaker Bosses:**
    *   Rules and numbers: `src/game/engine.ts`, `src/game/families.ts`, `src/game/data.ts`, `data/config.json`.
    *   View, read where needed: `src/main.ts` for the loss screen, the select screen, the map tooltips and the fight preview.
    *   Bot reports on held-out seeds: `production/qa/bot/round-14-heldout-{normal,brutal,hell,normal-oath-5}.md`.
    *   The design doc's round log and its notes, and its Goals.
    *   Screenshots in `production/qa/evidence/` rounds 4, 5, 11, 12, 14 and 15.
*   **Balatro, Doomdepths and Doomfields:** `docs/research/roguelite-mechanics-reference.txt`, Parts 1 to 4. The Doom games' parts say their sources are thin: store pages, patch notes and reviews, with the fan wikis unreachable. Their scores are less certain.

## Rulebreaker Bosses

### 1. One-more-run pull: 6 (unmeasured)
**For:**
*   The loss screen (`round11/death-recap.png`, `endPanel` in `main.ts`) shows the killer's HP bar, a "So close" line, the build family and the items.
*   Its main button restarts the same hero and mode on a new seed in one tap.

**Against:**
*   The recap measures closeness only as the share of the monster's HP taken. It never says how far the build was from enough: damage per throw needed against damage dealt.
*   Most planned losses are boss HP checks, at "row 10" in every report. On Normal, Fangs loses 161 of 250 runs to the map 3 boss, and Trinity 134 of 252 to the map 1 boss.
*   So a loss mostly reads as "not enough damage at the boss", not as a build that nearly worked.
*   Even the best family bot loses 83% of Normal runs (Court 17.0%).
*   Whether that pulls a player back or wears them down is unmeasured.

### 2. Build variety and synergy depth: 5
**For:**
*   There are 10 families, 38 items, 7 Rites, 5 card upgrades, hand levels and 5 heroes.
*   All 10 families win 7.7% to 17.0% on Normal, so no single build dominates.

**Against:**
*   Synergy is shallow and on rails.
    *   Builds cross-combine almost never: 0 of 44 Tide wins, 0 of 50 Fangs, 0 of 51 Court and 0 of 25 Thornwall wins used two families.
    *   The two high cross-family counts, Crystal at 19 of 23 and Gutter at 26 of 30, are overlaps built into the item lists: Crystal shares Die and Glass Ladder with Ladder, and Gutter shares Scattershot and Bone Saw with Aces High.
*   With 4 item slots (`itemSlots` 4) and a 2-item threshold for a family, a build is "own two key items, take the flat x1.5 or x2". There is little room to find combinations.
*   Shops steer toward the nearest family 45% of the time, which reinforces that.
*   Variety collapses on the harder settings:
    *   5 of 10 families reach 5% on Brutal, 0 of 10 on Hell, and 3 of 10 at Oath 5.
    *   Ladder wins 0.7% on Brutal, and Hoard wins 0% at Oath 5.
*   The Witch is a weak hero: 2 to 7 wins in 60 per family on Normal, and 0 of 60 with Thornwall.

### 3. Decisions per minute: 6 (unmeasured)
**For:**
*   There is a real choice at each layer:
    *   Room rules are drawn with the map.
    *   Bounties trade damage now against gold or a hand level.
    *   Interest is capped at $4.
    *   The shop sells items, a reroll, a heal, a pack and a Rite.
    *   Rites reshape the deck.
*   The fight preview shows the hand, its points and Mult, and about how much damage it will deal before a throw.

**Against:**
*   Discards are close to free, which removes much of the in-fight tension. Each hero gets 2 to 4 discards that **refill every turn** (`F.disc = discardsPerTurn` in `monsterTurn`), and the monster does not act on a discard.
*   So the usual best line is "discard until the best hand, then throw". Only the Thorns rule and the No-discard bounty put a price on digging.
*   Round 14's own note says the "25% of throws are not the most-damage throw" measure was never taken, so no evidence shows bounties change play.

### 4. Juice and feedback: 6 (unmeasured)
**For:**
*   On paper, the effects are well covered: scoring steps one by one, hit-stop, a growing damage number, a flaming Mult chip and a chord, a Massacre gold flash, a "NEW BEST THROW" banner, per-map procedural music with a boss variant and a tempo lift on payoff, Rare-pack and Resonant fanfares, shiny-card sweeps, pack flips and screen wipes.

**Against:**
*   The only evidence of the payoff tier is `round15/big-throw.png`: a 48-damage Pair on the first Gnawer of a fresh profile. It shows a new-best flash at the smallest scale, not a throw that built up.
*   In `after-big-throw.png` the "Armor -12" popup overlaps the rule text.
*   The audio is synthesized, and the round 15 notes say no one has judged whether a record throw feels worth waiting for.
*   A Common pack (`round4/pack-open.png`) is three plain cards: an anticlimax 60% of the time.

### 5. Fairness and readable threats: 6
**For:**
*   The fight header shows the countdown and the damage of the next attack ("Attacks after your next throw for 5"), each rule in words, and a damage preview.
*   Boss rules show in the map header from the start.
*   Chaos is gone from bosses.

**Against:**
*   The threat that ends most planned runs is boss HP, and it is never shown before the fight.
    *   The map header gives the boss's name and rules (`main.ts` line 1580), but not its HP or attack.
    *   On Normal the Warden has 3,610 HP against map 1 monsters of about 85 to 250 (`warden_hp` 1900 x `normal_hp` 190%).
    *   The Wyrm has 41,800 HP. It hits for 68 every 2 throws, against a hero with 50 to 90 HP.
    *   The player finds out whether the build is enough only by walking in.
*   Room rules on the map sit in a hold-to-read tooltip (`reg(..., tooltip)` at line 1598), not on the node. On a phone they are effectively hidden while choosing a path.
*   The hard modes are hard mostly through numbers: Brutal is +140% HP and +12% attack.
*   Hell's one structural rule, a first countdown of 1, is readable in the fight header and the mode tooltip. That is the good part.
*   Chance effects add some variance the preview leaves out (`≈`):
    *   Crystal shatters 45% of the time.
    *   The Gambler's x2 is a 35% chance.
    *   The Die's x3 is a 33% chance.

### 6. Pacing and run length: 6 (unmeasured)
**For:**
*   The structure is right: 3 maps of 9 rows, each ending in a boss that marks a chapter, with a 30% heal between maps.
*   The run saves after every step and resumes on reload (round 3).

**Against:**
*   The ramp is a staircase of walls, not a rise:
    *   For 5 of 10 families on Normal, the map 1 boss is the biggest killer (Trinity 134, Gutter 133, Ladder 104, Hoard 103 deaths).
    *   Slow-building families often end before the build exists.
*   Hell runs last a median of 21 to 25 turns and mostly end on map 1 or early map 2.
*   Goal 6 (10 to 20 minutes for a winning run on a phone) has never been timed. A median of 36 to 49 bot turns suggests it is plausible, but that is not a measurement.

### 7. Meta progression: 7
**For:**
*   The ladder is long:
    *   5 heroes, unlocked by wins.
    *   Brutal after a Normal win with every hero, and Hell after a Brutal win with every hero.
    *   Oaths 1 to 5 for each hero and mode, which is 75 steps.
    *   A Codex of 10 locked items, 10 builds to discover and 6 feats.
    *   A Daily Run.
*   There is no permanent power, so early runs stay as hard as they should.

**Against:**
*   The unlocks are thin and front-loaded: 10 items, each unlocked by one Codex point. Discovering families and the first win or two spend most of the points quickly.
*   After that, the only rewards are harder Oaths.
*   The Daily Run keeps only today's best, on the device: there is no history or comparison.
*   The Hell unlock needs a Brutal win with the Witch, whose family bots win 0 to 3 of 60 on Brutal. That is a wall, not a ladder step.

## Balatro (from Part 1 of the reference)

| Part | Score | Reasons |
| :--- | ---: | :--- |
| 1 | 9 | Runs end on a visible score shortfall, so the build that nearly made it is on screen (1.1, 1.14). Restarting is instant, and decks, Stakes and seeds make each run differ. |
| 2 | 10 | 150 Jokers in 5 slots where position matters, with card enhancements, editions and seals, Tarots, Planets, Spectrals, Vouchers and 15 decks (1.6 to 1.12). Exponential targets force combinations of multipliers. |
| 3 | 9 | Play or discard on a limited budget of hands, an interest threshold every round, skip Tags, joker order and a shop each Blind (1.2, 1.4, 1.10, 1.14). |
| 4 | 9 | Chips and Mult count up on screen as each card and Joker triggers (1.14). Editions, the Soul and big chip counts are its signature moments. |
| 5 | 8 | The Boss Blind is shown an Ante ahead (1.1). Bosses are explicit rules (1.9). Face-down and random debuffs (The Wheel, Crimson Heart) and the finisher Bosses can still blindside a build. |
| 6 | 8 | 8 Antes of 3 Blinds, with Boss Blinds as chapters and a steep target curve (1.1). Runs can run long for a phone session. |
| 7 | 9 | 8 stacking Stakes for each of 15 decks, Joker and deck unlocks, Challenges and a Collection, with no permanent power (1.12, 1.13). |
| **Total** | **62** | |

## Doomdepths (from Part 2; thin sources)

| Part | Score | Reasons |
| :--- | ---: | :--- |
| 1 | 6 | Permadeath runs, procedural dungeons and town unlocks that carry over (2.1, 2.6). Reentering a dungeon is tied to ads (2.7), which adds friction. |
| 2 | 6 | Weapon type sets the kit across about 8 classes, with talents, forge augments (1 of 3), enchantments, Runewords and rolled items (2.4, 2.5). Player reports say two classes are clearly stronger. |
| 3 | 5 | Turn-based fights with skill cooldowns, a branching map and several room types (2.2, 2.3). Fights in a stat-driven RPG are often obvious. |
| 4 | 6 | Pixel art and crits. The reference gives no detail on the effects. |
| 5 | 5 | Thorns and self-damage could kill until 1.1.2. Stat formulas, alignment and many systems are undocumented (2.8). |
| 6 | 6 | 5 main levels plus secret ones, with bosses. Save-and-quit after a fight is a player report only (2.2). |
| 7 | 7 | Town buildings, achievements that unlock weapons and levels, an endless Sacrificial mode, daily runs and leaderboards (2.2, 2.6). |
| **Total** | **41** | |

## Doomfields (from Part 3; thin sources)

| Part | Score | Reasons |
| :--- | ---: | :--- |
| 1 | 6 | Each run builds a 5-hero team through a class tree. Auto-save on the map, and an Arena score at the end (3.2, 3.7). |
| 2 | 8 | 3, 9 and 27 tier classes plus later additions, more than 100 Team Guidelines in 12 trees, gems, relics and keepsakes (3.3 to 3.6). |
| 3 | 4 | Combat is fully automatic. Choices come only between fights (3.1, Part 4). |
| 4 | 5 | Autobattler spectacle and damage breakdowns (3.4). There is no evidence of a payoff moment. |
| 5 | 4 | Player reports say the game barely explains its systems, with no tutorial and few tooltips. The Patience and Fatigue formulas are unknown (3.8). |
| 6 | 6 | Stages with bosses, a new hero each stage, auto-save and adjustable game speed (3.2, 3.4). |
| 7 | 7 | A Collection, class unlocks and perks, Cursed Tactics as a self-set difficulty, the Tower of Doom and a ranked async Arena (3.2, 3.6, 3.7). |
| **Total** | **40** | |

## The three changes that would most raise Rulebreaker Bosses' score

All three keep Normal, Brutal and Hell and their unlock rules as the owner set them.

### 1. A boss check on the map and on the loss screen (raises 5, Fairness, and 1, One-more-run)
*   **In the engine:** add `bossCheck(tune, s)` to `src/game/engine.ts`. It returns the coming boss's HP, attack and countdown, computed exactly as `makeMonster` does for the current mode and Oath.
*   **On the map header** (`main.ts` near line 1580), next to the boss's rules:
    *   show "Boss: 3,610 HP, hits 36 every 2 throws";
    *   show a gauge "Your best throw: 412. You need about 900 a throw". The need is boss HP divided by the throws the hero survives at full HP: `ceil(hp / max(1, atk − blocks)) × cd`.
    *   Colour the gauge red, amber or green.
*   **On the loss screen against a boss**, replace "You took N% of its HP" with:
    *   "You dealt 2,890 of 3,610. One more throw like your best would have won";
    *   the key item that was missing, from the nearest family. `assembled` already finds the family.
*   **Room rules on the node:** draw each room's rule icon or short name under the node, not only in the hold tooltip.
*   **Measure:** add the same gauge to the bot report as "share of boss deaths where the best throw × survivable throws was within 25% of boss HP" ("near misses").

### 2. Discards from a per-fight budget, with unused discards paid out (raises 3, Decisions per minute)
*   **In the config:** replace `discardsPerTurn` with `discardsPerFight`, tuned with the bot, around 5. Keep each hero's `_disc` offset and Extra Pocket's +1. Clumsy becomes "1 discard this fight".
*   **On the kill:** pay `discardGold` (about $1) for each unused discard. Put it beside interest in `kill()` and show it on the reward screen.
*   **What it changes:** every discard now trades digging for a better hand against gold and later turns, as Balatro's hand budget does.
    *   The Witch's Hex, which pays per discard, Extra Pocket and the No-discard bounty become real decisions instead of near-free ones.
*   **Retune and measure:**
    *   Retune monster HP for each mode on tuning seeds only, back into each mode's existing target band.
    *   Then take the round 14 measure that was never taken: 25% or more of a bounty-aware bot's throws are not its highest-damage throw.

### 3. A fifth item slot won at the map 1 boss, and payoffs across families (raises 2, Build variety)
*   **Item slots:** `itemSlots` starts at 4. The map 1 boss kill adds a fifth slot (`slotsBoss1`). That marks the chapter and leaves room to hold two families at once, which 4 slots barely allow.
*   **Steering:** once one family is assembled, `shopOffers` steers its `familyOfferChance` toward the second-nearest family instead of the finished one.
*   **Cross payoffs:** add 4 "hinge" Rare items whose effect counts another family's key items, so two-family builds are a reason to play and not an accident. Examples:
    *   Tidal Ladder: Straights that are also Flushes get xMult per Tide item held.
    *   Courtly Fangs: Pairs of face cards retrigger once per Court item held.
*   **Hero rework:** in the same change, rework the Witch's Hex so she reaches the per-hero win rate of the others.
*   **Measure:**
    *   15% or more of Normal family-bot wins use two families, and the Crystal and Gutter overlaps no longer count toward it.
    *   7 or more of 10 families reach 5% on Brutal.
    *   No hero is below half the best hero's wins in any family.
