# Addictiveness rubric: round 12

Scored against `docs/rubric/addictiveness.md` by a fresh agent that built none of the games. No earlier
rubric report was opened. Rulebreaker Bosses (RB) was scored from `src/game/engine.ts`,
`src/game/families.ts`, `src/game/data.ts`, `data/config.json`, `src/main.ts` (effects, recap, Codex,
Oaths, Daily Run), the round 11 held-out bot reports, the round 12 Oath reports, the design doc's round log,
and the PNGs in `production/qa/evidence/round{4,5,7,8,9,11,12}`. The other three were scored from
`docs/research/roguelite-mechanics-reference.txt` and what is publicly known about them.
"(unmeasured)" marks an RB score that depends on feel no person has measured yet.

| Part | Rulebreaker Bosses | Balatro | Doomdepths | Doomfields |
| :--- | ---: | ---: | ---: | ---: |
| 1. One-more-run pull | 7 (unmeasured) | 9 | 6 | 6 |
| 2. Build variety and synergy depth | 5 | 10 | 5 | 7 |
| 3. Decisions per minute | 6 (unmeasured) | 8 | 5 | 4 |
| 4. Juice and feedback | 6 (unmeasured) | 9 | 5 | 5 |
| 5. Fairness and readable threats | 7 | 8 | 5 | 4 |
| 6. Pacing and run length | 6 (unmeasured) | 8 | 6 | 6 |
| 7. Meta progression | 7 | 9 | 7 | 7 |
| **Total (of 70)** | **44** | **61** | **39** | **39** |

## Rulebreaker Bosses

1. **One-more-run pull: 7 (unmeasured).** The loss screen (`evidence/round11/death-recap.png`) shows the
   killer's HP left as a bar with "So close: you took 79% of its HP", and the main button is a one-tap
   "Again" with the same hero and mode. Each map draws one of three boss rule sets, so runs differ. It
   stops short of 9 for two reasons. The recap lists items and the nearest family, but not what the build
   was missing. And a new profile has only the Knight (`evidence/round12/select-daily.png`) until it wins a
   Normal run, which the no-plan greedy bot does 7.3% of the time (Knight 7 of 60).
2. **Build variety and synergy depth: 5.** On Normal held-out seeds, 9 of 10 families win at 5% or better
   (4.0% to 18.0%), and the best is under 2x the second (`round-11-heldout-normal.md`). That is real
   breadth, but it is shallow:
    *   There are 30 items. Almost all are "+Mult or xMult if the hand contains X", and the x1.5 or x2
        family payoff is a flat bonus from the engine, not an interaction players discover. Shops steer
        toward the nearest family half the time, so the game picks the build for you.
    *   Family bots almost never put a second family together (0.3% to 11%).
    *   Several families rarely come together even when chased: Tide 15%, Crystal 13.7% and Gutter 16.7%
        of their own runs.
    *   Variety collapses as difficulty rises. 7 of 10 families reach 5% on Brutal, 4 of 10 at Oath 3,
        2 of 10 at Oath 5 (Thornwall and Fang Pack), and 0 of 10 on Hell.
    *   Thornwall depends on the hero: Knight 20 of 60 and Brute 22 of 60 wins, Witch 1 of 60.
3. **Decisions per minute: 6 (unmeasured).** Each throw picks up to 5 of 8 cards, with 3 discards a turn,
   a live score preview (`evidence/round8/fight-raised.png`), Rites and a visible countdown. Monster rules
   (Echo, Greedy, Dead Suit, Thorns) change the right play from fight to fight. Shops offer real trades
   between 4 item slots, rerolls, heals, packs and Rites, and the map branches. But fights have no throw
   budget, and discards refill every turn, so most throws reduce to "deal the most damage now". Interest
   caps at $2 (`interestMax` 2), so saving money is barely a decision.
4. **Juice and feedback: 6 (unmeasured).** `src/main.ts` plays each scoring step in order with a climbing
   pitch (`sfx.pts(k)`, `sfx.mult(k)`). Screen shake and the damage popup scale with log(damage), kills get
   a 50-particle burst and maximum shake, bosses get a banner and a drone, and upgraded pack cards burst
   into sparkles (`evidence/round4/pack-flipping.png`). That meets the 6 anchor. It falls short of 9:
    *   Every sound is a bare oscillator beep, and there is no music.
    *   The damage popup font caps at 34 px, so a 100,000 throw reads much like a 1,000 one.
    *   No retained screenshot shows a scoring cascade or a shiny card mid-effect.
5. **Fairness and readable threats: 7.** The fight header states "Attacks after your next throw for 5" and
   each rule in plain words (`evidence/round5/hell-first-fight.png`). Boss rules are on the map from the
   start, and the Oath 1 extra rule is too (`evidence/round12/map-oath-1-extra-boss-rule.png`). Chaos is
   gone from bosses. It falls short of 9 for three reasons:
    *   Normal and elite rooms draw their rules only on entry (`makeMonster`), so routing can't plan
        around them.
    *   Brutal is a plain 185% HP and 112% attack, and maps 2 and 3 multiply monster HP by 6 and 19
        (`map2Hp`, `map3Hp`). Those modes are hard because of hidden-feeling numbers, not choices.
    *   Fog hides 2 cards a turn.
6. **Pacing and run length: 6 (unmeasured).** Saves after every step and Continue mean pausing never loses
   progress, and three maps with a boss each give clear chapters. The median run is about 40 to 49 throws
   and discards on Normal, so wall-clock time is unmeasured. The ramp is spiky, not rising:
    *   Most deaths happen at a boss (map N row 10). Gutter loses 151 of 300 Normal runs at the first boss,
        and Trinity 187 of 300 on Hell.
    *   The 4 to 8 fights between bosses rarely threaten a planned build on Normal.
    *   On Hell, the countdown of 1 turns map 2's middle rows into attrition, and runs end around 20 to 22
        turns.
7. **Meta progression: 7.** There are five heroes unlocked in a chain, Brutal and Hell behind all-hero
   wins, and Oaths 1 to 5 for each hero and mode: 75 rungs in all (`evidence/round12/select-oath-3.png`).
   The Codex has 10 locked items, 10 builds, 6 feats and best results (`evidence/round12/codex-feats.png`),
   and there is a Daily Run. It falls short of 9 for three reasons:
    *   Codex points (10 builds, 6 feats and every win) clear all 10 item unlocks early, after which
        nothing unlocks except harder rungs.
    *   An Oath only unlocks the next Oath, with no reward of its own.
    *   The Daily Run keeps only your own best map, with no comparison to anyone.
    *   Oaths are measured on Normal only. On Normal Oath 5, the best family wins 10.0% ("MISSED, too
        hard"). Brutal and Hell Oath 5 are unmeasured and likely near 0%.

Note on the evidence: `round-12-normal-oath-3.md` reports the best family at 12.0% against a 15% to 25%
target as "within range". That label is wrong; 12.0% is below the band.

## Balatro

1. **One-more-run pull: 9.** A run takes about 30 minutes, the Boss Blind is shown in advance, and
   Collection unlocks (§1.13) mean something new is usually close. Restarting is instant, and seeds and
   decks make every run go a new way.
2. **Build variety and synergy depth: 10.** There are 150 Jokers (Appendix A), card editions, enhancements
   and seals, Planets, Tarots and Spectrals. Many builds win, and xMult combinations are still being
   found. Rotating boss rules "stop one plan from winning every time" (§1.14).
3. **Decisions per minute: 8.** Limited hands and discards for each Blind make every play-or-discard
   trade score against resources. Skip Tags, interest (§1.4) and Joker order add long-term choices.
4. **Juice and feedback: 9.** Chips and Mult count up visibly (§1.14), a score that beats the Blind sets
   the counter on fire, the music shifts, and Legendary, Negative and Polychrome pulls feel like events.
5. **Fairness and readable threats: 8.** The score target and the coming Boss are shown in advance (§1.1),
   and Stakes are rule changes rather than stat bloat (§1.12). Some face-down Boss rules (The House, The
   Fish) and late-Stake Rentals can feel like hidden swings.
6. **Pacing and run length: 8.** It has 8 Antes with 3 Blinds each, and each Ante ends in a Boss. Targets
   grow exponentially, so they rise with the build (§1.1), and a quit resumes the run. The early Antes can
   drag for veterans.
7. **Meta progression: 9.** It has 8 stacking Stakes for each of 15 decks, Joker unlock conditions,
   Challenges and seeded runs (§1.12, §1.13). Nothing gives permanent power, so early runs stay real.

## Doomdepths

1. **One-more-run pull: 6.** It has permadeath with town unlocks that carry over, daily runs with
   leaderboards, and secret levels (§2.2, §2.6). Runs through 5 levels are long, and ads gate new dungeons
   (§2.7).
2. **Build variety and synergy depth: 5.** Weapons set the class (about 8), and talents, forge
   augmentations and Runewords exist (§2.4, §2.5). Players report Priest and Necromancer as stronger, and
   the combination rules are mostly undocumented.
3. **Decisions per minute: 5.** Turn-based skills with cooldowns give a choice every turn, but cooldown
   rotation tends to have an obvious best order (§2.3).
4. **Juice and feedback: 5.** It has pixel art and crits (§2.3). The reference says nothing of its
   feedback, so this score is an estimate from a free-with-ads mobile game.
5. **Fairness and readable threats: 5.** Item stats roll within ranges, and enemy power grows exponentially
   in the endurance mode (§2.2, §2.5). Thorns no longer kill you (§2.3), but formulas are undocumented.
6. **Pacing and run length: 6.** Levels end in bosses, and players report save-and-quit after fight rooms
   (§2.2). Runs are long for a phone session.
7. **Meta progression: 7.** It has town buildings, achievements that unlock weapons and levels, an endless
   Sacrificial mode and daily leaderboards (§2.2, §2.6). Permanent town power can trivialize early runs.

## Doomfields

1. **One-more-run pull: 6.** It has PvP Arena submission at the end of each run, a Collection and
   leaderboards (§3.7). Autobattle runs mean a loss teaches less directly.
2. **Build variety and synergy depth: 7.** It has a five-hero team with a 3 to 9 to 27 class tree, more
   than 100 Team Guideline effects across 12 trees, gems and relics (§3.3, §3.6).
3. **Decisions per minute: 4.** There is no control during combat (§3.1, Part 4). The choices come between
   fights, and players watch fights in between.
4. **Juice and feedback: 5.** It has a detailed damage breakdown and a speed control (§3.4). The reference
   gives no evidence of standout feedback moments.
5. **Fairness and readable threats: 4.** Players say systems are barely explained, with no tutorial, few
   tooltips and unexplained route types (§3.2, §3.8). Patience and Fatigue formulas are hidden.
6. **Pacing and run length: 6.** It has bosses, a map that opens up after each boss, a hero gained per
   stage, auto-save on the map, and game speed (§3.2, §3.4).
7. **Meta progression: 7.** It has Collection and Keepsakes, class unlocks, Cursed Tactics as an opt-in
   difficulty, the Tower of Doom, and seasonal Arena resets (§3.6, §3.7). Players say perks matter more for
   Arena than for runs.

## Three changes that would most raise Rulebreaker Bosses' score

All three keep Normal, Brutal, Hell, their unlock rules and the Oaths as they are, and build on them.

### 1. Bridge items and a two-family payoff (raises Part 2, build variety, from 5 toward 7)

The builds are separate lanes that the game labels and steers you into. Add synergies that cross them:

*   **Twelve bridge items.** Add 12 items to `ITEM_RARITY` in `src/game/data.ts`, each listed in two
    families' `items` in `src/game/families.ts`. Each one pays off only when both halves are present.
    Examples:
    *   **Royal Pair** (Fang Pack + Court): x2 Mult if the scoring pair is face cards.
    *   **Low Tide** (Tide + Gutter): +2 Mult for each 2-to-5 card in a flush.
    *   **Spiked Purse** (Hoard + Thornwall): Thorns deal +1 damage for every $2 held.
    *   **Glass Ladder** (Crystal + Ladder): Crystal cards in a straight never shatter.
    *   **Echo Chamber** (Trinity + Rites): Echo copies count toward Three of a Kind twice.
    *   **Ace in the Hole** (Aces High + Court): Aces count as face cards.
*   **Scaling items.** Add 4 scaling items that grow from deck actions already in the engine:
    *   +1 Mult for each card Sundered this run;
    *   +0.1 xMult for each Rite cast (`stats.rites`);
    *   +3 points for each Gilded card in the deck;
    *   +1 Mult for each hand level above 1.
*   **A payoff for two families.** When a second family is put together, multiply both payoffs: set
    `familyX` to x1.75 for each of the two (new config key `familyDual`).
*   **Less steering.** Lower `familyOfferChance` from 50 to 35, so discovery matters more.
*   **Measure.** Add a `family:hybrid` bot policy that chases the two families nearest to complete. The
    targets:
    *   at least 15% of planned-bot wins on Normal with two families put together;
    *   at least 5 of 10 families at 5% or better at Normal Oath 5 (now 2 of 10);
    *   at least 4 of 10 on Brutal at Oath 3.

### 2. Fight bounties and map-visible room rules (raises Part 3, decisions per minute, from 6 toward 8)

A throw now has one right answer: the most damage. Give each fight a risk-for-reward side goal, and let
routing see the threats:

*   **Bounties.** At `startFight`, draw one bounty from a new `BOUNTIES` table in `src/game/data.ts`,
    using the `loot` stream. Show it under the rule line in the fight header. Examples:
    *   "Kill in 2 throws or fewer: +$5";
    *   "Finish with a Flush: level Flush";
    *   "Take no hit: free reroll in the next shop";
    *   "Use no discards: +1 Rite slot charge".
*   **Bounty rules.** Pay a bounty in `kill()` and show it on the reward screen. Brutal and Hell pay +$1
    more; Oath 3 removes interest, so bounties become the main faucet there.
*   **Rules on the map.** Draw each fight and elite node's rule in `genMap`, as `bossRules` is drawn now,
    and show it on the node when held or tapped. Routing then trades known risk against reward.
*   **Interest.** Raise `interestMax` from 2 to 4, so holding gold competes with buying.
*   **Measure.** Add a bot test of how often the max-damage throw is not the bot's chosen throw. The target
    is at least 25% of throws on Normal. Keep the best family on Normal in the 15% to 25% band by retuning
    `normal_hp`.

### 3. A big-throw payoff tier and music (raises Part 4, juice and feedback, from 6 toward 8)

Scoring counts up, but a record throw looks like any other. In `src/main.ts`'s `play()` `throw` case:

*   **Big-throw tiers.** Name three tiers by damage against the monster's max HP: Overkill (at least
    100%), Massacre (at least 300%) and a personal record (above the profile's best throw, stored in
    `rb.profile`).
*   **What each tier plays.** On each tier:
    *   lift the popup cap from 34 px to 56 px;
    *   hold the frame for 0.25 s before the hit;
    *   set the Mult chip on fire for as long as the count lasts;
    *   play a rising chord with a noise swell, in place of `sfx.hit`;
    *   show a "NEW BEST THROW" banner on a record, which feeds the existing 10,000-damage feat.
*   **Music.** Add a looped Web Audio bass and arpeggio for each map. The tempo and a filter open by 10% at
    each family payoff, and it switches to a boss variant when `fightStart.boss` fires.
*   **Rare events.** A Rare pack and a Resonant card get their own fanfare and a gold screen flash.
*   **Evidence.** Retain screenshots of an Overkill mid-cascade and a Rare pack reveal in
    `production/qa/evidence/round13/`. Get one human playtest note on whether a record throw is
    something the player waits for. That moves this score out of "(unmeasured)".
