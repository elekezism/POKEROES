# Addictiveness rubric: round 18

Scored against `docs/rubric/addictiveness.md` by a fresh agent that did not build any of the games. Earlier
rubric reports and earlier totals were not read. "(unmeasured)" marks a Rulebreaker Bosses score that
depends on feel no person has checked yet.

| Part | Rulebreaker Bosses | Balatro | Doomdepths | Doomfields |
| :--- | ---: | ---: | ---: | ---: |
| 1. One-more-run pull | 6 (unmeasured) | 9 | 6 | 6 |
| 2. Build variety and synergy depth | 6 | 9 | 6 | 7 |
| 3. Decisions per minute | 6 (unmeasured) | 9 | 5 | 4 |
| 4. Juice and feedback | 5 (unmeasured) | 9 | 5 | 5 |
| 5. Fairness and readable threats | 7 | 8 | 5 | 4 |
| 6. Pacing and run length | 5 (unmeasured) | 8 | 6 | 6 |
| 7. Meta progression | 7 | 9 | 7 | 7 |
| **Total (of 70)** | **42** | **61** | **40** | **39** |

## Evidence read

*   Rules: `src/game/engine.ts`, `src/game/families.ts`, `src/game/data.ts`, `data/config.json`.
*   View, for the loss screen, juice, saves and meta: `src/main.ts` (`endPanel`, `deathRecap`, `againRun`,
    the Codex, Oaths, feats, Daily Run, the throw-tier and fanfare code).
*   Bots, held-out seeds 1,000,000 to 1,000,299: `production/qa/bot/round-18-heldout-normal.md`,
    `-brutal.md`, `-hell.md`, `-normal-oath-5.md`.
*   Design doc "Round log" and its round notes (round 17 is rejected and not in the game).
*   Screenshots: rounds 4, 5, 7, 8, 9, 11, 12, 14, 15 and 16 in `production/qa/evidence/`.
*   The other three games: `docs/research/roguelite-mechanics-reference.txt` (Parts 1 to 4). The Doom games'
    sources are thin (no wiki, store text and patch notes only), so their scores carry more doubt.

## Rulebreaker Bosses

**Key facts from the data:**
*   **Normal:** every family bot wins 8.3% to 20.7%, greedy 7.7% and random 0%. All 10 families reach 5%.
*   **Harder settings:** only 3 of 10 families reach 5% on Brutal, 0 of 10 on Hell (best 2.0%) and 2 of 10 at
    Normal Oath 5.
*   **Where runs die: at bosses.** Most deaths are at row 10, the boss row. Normal Fang Pack has 206 of its 238
    deaths at a boss. On Brutal, the first boss (the Warden) alone ends 34% to 71% of each family bot's runs
    (Ladder 135 of 300, Gutter 213 of 300).
*   **A hero and family that never win:** the Witch never wins with Tide in any mode (0/60 on Normal, Brutal and
    Hell), although her hero bonus is Flush +2 Mult.
*   **Tide never combines:** it has 0 two-family wins in every mode.
*   **A weak hero:** the Gambler wins 1 to 8 of 60 on Normal. Brutal unlocks only after a Normal win with every
    hero.

1.  **One-more-run pull: 6 (unmeasured).**
    *   **For:** the loss screen has a one-tap "Again" with the same hero and mode (`againRun`). After a boss
        death it says how much you dealt and how many "throws like your best" were missing, and it names the
        missing key item. The Codex always has a next unlock, and there is a Daily Run.
    *   **Against:** a typical loss is the same wall: the first boss's damage check after nine rooms of little
        risk. "Throws like your best" leaves out the boss's countdown, so it overstates how close you were. The
        retained death-recap screenshot (`round16/death-recap.png`) shows a room-1 death with "No build
        family started", which tells the player nothing.
2.  **Build variety and synergy depth: 6.**
    *   **Normal:** all 10 families win, the best is 1.2x the second, and 45% of family-bot wins used two
        families. That meets the 6 anchor.
    *   **Harder settings:** variety falls to Ladder, Fang Pack and Court on Brutal (3 of 10 at 5%) and to
        nothing on Hell.
    *   **Shallow synergy:** most of the 38 items are flat +Mult or xMult tied to a hand type (`scoreThrow`).
        Every family pays off with the same x1.5/x1.75/x2 step. Only four items scale during a run (Hunter,
        Grudge, Bone Saw, Rite Candle). Nothing copies, reorders or transforms another item, so there is little
        left to discover.
    *   **Pieces that fail:** Witch with Tide never wins, and Tide never pairs with a second family.
3.  **Decisions per minute: 6 (unmeasured).**
    *   **For:** each turn is a choice of throw, discard or Rite against a visible countdown. Bounties, room
        rules on the map, interest, packs, Rites and the Altar give real choices between fights.
    *   **Against:** discards refill to 3 every turn, so discarding toward the best hand is nearly free. There
        is no limit on throws, only the monster's countdown, so the best line is usually the biggest throw.
        Greedy max-damage play still wins 7.7% on Normal.
    *   **Not measured:** the round 14 measure (25% of throws that are not the biggest-damage throw) was never
        taken.
4.  **Juice and feedback: 5 (unmeasured).**
    *   **In the code:** hit-stop, OVERKILL and MASSACRE labels, a flaming Mult chip, chords, screen shake,
        music for each map with a boss variant and a payoff lift, fanfares for Rare packs and Resonant cards,
        and pack cards that flip.
    *   **In the screenshots:** in `round15/big-throw.png`, the flame icon covers the Mult number at the very
        moment it should read clearly. The "Armor -12" popup is drawn over the rule text.
    *   **Missing:** scoring steps tick at 0.15 s, but there is no chip-by-chip count-up to a big total the way
        Balatro builds one. No retained screenshot shows the round-18 fifth-slot fanfare.
    *   **Not measured:** nobody has played it, so the feel is unproven.
5.  **Fairness and readable threats: 7.**
    *   **For:** the countdown and attack value are on the monster. Room rules show as pips on the map, the
        boss's rule set shows from the start of a map, and the boss check ("needs about N a throw · your best")
        matches `makeMonster`. Chaos was removed.
    *   **Against:** Brutal and Hell are pure stat multipliers (315% and 260% HP, plus a first countdown of 1
        on Hell). Hard modes are hard by numbers, not choices, which keeps this below 9. The boss check covers
        only the current map, so the jump to map 3 (the Wyrm's 22,000 base HP) is never shown ahead of time.
        The preview leaves out chance effects (Die, Gambler, Crystal's 45% shatter).
6.  **Pacing and run length: 5 (unmeasured).**
    *   **For:** three maps of 9 rows, each ending in a boss, so bosses mark chapters. The run saves after
        every step and Continue resumes it.
    *   **Against:** tension does not rise inside a map. Deaths outside boss rows are rare (single digits per
        row), then the boss ends a large share of runs. That makes each map a long low-stakes stretch and a
        sudden wall. On Brutal most runs end at the first of three chapters.
    *   **Not measured:** no one has timed a run in minutes against the 10 to 20 minute target.
7.  **Meta progression: 7.**
    *   **For:** heroes unlock with wins. Brutal and Hell unlock behind all-hero wins. Oaths 1 to 5 per hero
        and mode give 75 rungs. The Codex has 10 locked items and 6 feats, there is a best-results table, and
        there is a Daily Run.
    *   **Against:** the Codex runs out after about 16 points, and it unlocks only items, never new families,
        bosses or rules. The top of the ladder is close to a lottery: the best bot wins 2% on Hell, with no
        Oaths added. The Gambler's weak Normal win rate gates Brutal for every player.

## Balatro

1.  **One-more-run pull: 9.** Runs are fast and every run can go a new way: 150 Jokers, 15 decks, and a seed to
    replay. A loss usually shows a scoring engine that nearly reached the target.
2.  **Build variety and synergy depth: 9.**
    *   **Breadth:** 150 Jokers, plus enhancements, editions, seals, Tarots, Spectrals and Vouchers (sections
        1.6 to 1.11).
    *   **Depth:** order-dependent +Mult and xMult, and copy Jokers (Blueprint, Brainstorm).
    *   **Variety:** exponential targets force multiplicative combinations, and boss rules punish relying on a
        single build.
3.  **Decisions per minute: 9.** Limited hands and discards per Blind (4 and 3), interest saving, skipping
    for Tags, and shops that sell two kinds of card make nearly every action a trade-off.
4.  **Juice and feedback: 9.** Chips and Mult count up visibly card by card (1.14). Polychrome, Negative and
    Legendary Jokers from The Soul are rare moments the player watches for.
5.  **Fairness and readable threats: 8.** The coming Boss Blind is shown in advance (1.1). Face-down cards (The
    House, Wheel, Fish, Mark) and Glass breaks add hidden or random elements, and some finisher bosses can
    simply cancel a build.
6.  **Pacing and run length: 8.** It has 8 Antes of three Blinds, with a boss at each Ante and exponential
    targets that rise with the build, so the early, middle and late game are clear. A full run is long for a
    phone session.
7.  **Meta progression: 9.**
    *   **What carries over:** unlocks only, no permanent power (1.13).
    *   **The ladder:** 8 stacking Stakes for each of 15 decks, plus Challenges and the Collection, keeps
        experts busy for hundreds of hours.

## Doomdepths

1.  **One-more-run pull: 6.**
    *   **For:** permadeath, town buildings that unlock new systems, and a Daily Run with leaderboards.
    *   **Doubt:** run length and the loss screen are not documented.
2.  **Build variety and synergy depth: 6.**
    *   **For:** weapon-defined classes (about 8), talents you can steer, enchantments, forge augments and
        Runewords (2.4, 2.5).
    *   **Against:** players report Priest and Necromancer as stronger, and recipes and formulas are
        undocumented.
3.  **Decisions per minute: 5.** Turn-based skill use with cooldowns, plus rooms and shops. Many turns in a
    stat-driven RPG have an obvious best action.
4.  **Juice and feedback: 5.** Pixel art and crits are known, but nothing in the sources describes payoff
    moments.
5.  **Fairness and readable threats: 5.** Crits are capped at 50%, and Thorns can no longer kill you since
    1.1.2. Cursed items, formulas and boss abilities are undocumented, and some fixes came only in patches.
6.  **Pacing and run length: 6.** Five levels, each ending in a boss, plus secret levels. Players report you
    can save and quit after a fight room, and the endless Sacrificial mode grows exponentially.
7.  **Meta progression: 7.** Town buildings, achievements that unlock weapons and levels, an endless mode,
    and daily leaderboards. Permanent power from the town risks making early runs trivial.

## Doomfields

1.  **One-more-run pull: 6.** Runs differ by team and class path (3 to 9 to 27 classes), and the PvP Arena
    pulls players back. The sources do not describe the loss screen or what a loss teaches.
2.  **Build variety and synergy depth: 7.**
    *   **Breadth:** five heroes, each with a three-tier tree of 27 or more class options.
    *   **Depth:** over 100 Team Guideline effects, gear enchantments, gems and relics (3.3 to 3.6).
    *   **Against:** many of the details are undocumented.
3.  **Decisions per minute: 4.** Combat is fully automatic (3.1), so every choice comes between fights, with
    long stretches of watching.
4.  **Juice and feedback: 5.** It has a damage breakdown and a speed control. Autobattle payoffs are
    watched, not caused.
5.  **Fairness and readable threats: 4.** Players say the game "barely explains" its systems and has no
    tutorial (3.8). Patience and Fatigue are undocumented, and route types are unclear.
6.  **Pacing and run length: 6.** A new hero joins at each stage, bosses open new routes, and the game saves
    on entering the map. The Tower has 10 floors.
7.  **Meta progression: 7.** Collection, class unlocks, perks, 30 or more achievements, Cursed Tactics as an
    opt-in difficulty, and the PvP Arena. Players report that meta power matters mostly in the Arena.

## The three changes that would most raise Rulebreaker Bosses' score

### 1. Turn each map from "safe rows, then a boss wall" into a rising climb

*   **Raises:** pacing (6), one-more-run pull (1) and fairness (5).
*   **Problem:**
    *   The held-out data show most deaths at bosses.
    *   On Brutal, the Warden alone ends 34% to 71% of every family bot's runs.
    *   Rows 2 to 9 rarely kill.
*   **Build:**
    *   **Move threat from the boss into the rows.** Raise `rowHpGrowth` 14 to 22 and `rowAtkGrowth` 8 to 14.
        Cut `warden_hp` 1900 to about 1500 and `matron_hp` by about 10%. Keep Normal, Brutal and Hell as
        multipliers on top, unchanged.
    *   **Add a "Gate" room on row 6 of every map.** It is a mandatory elite carrying one of the boss's own
        rules, shown on the map. Killing it pays `goldElite` and a free hand level.
    *   **Fix the near-miss line.** It should count the boss's attacks you would also have taken (use
        `bossCheck` throws, not `hp / best`). Show the line only after a boss or Gate death, so a room-1 death
        says "Try a different first room" instead of "No build family started".
    *   **Add two lines to the bot report:**
        *   Deaths at a boss as a share of all deaths. Target 50% or less in every mode.
        *   Boss deaths with the boss at 25% HP or less. Target 20% or more of boss deaths.
*   **Done when:** both targets hold on held-out seeds and each mode's best-family band is unchanged.

### 2. Items that combine with items, so variety survives Brutal and Hell

*   **Raises:** build variety (2).
*   **Problem:**
    *   On Brutal, 3 of 10 families reach 5%. On Hell, none does, and at Oath 5 only 2 do.
    *   Tide never forms a second family, and the Witch never wins with Tide.
*   **Build:**
    *   **Six Rare or Uncommon items keyed to other items or card properties, not hand types:**
        *   Mimic Mask: copies the item to its right. `scoreThrow` already walks items in slot order, so
            selling and buying now reorders the build.
        *   Prism: Runed and Resonant cards count as every suit. This lets Tide reach its 40% condition through
            upgrades, and bridges Tide with Crystal and Court.
        *   Cracked Hourglass: +x0.1 Mult per throw this fight, reset on the kill. It rewards long fights for
            Ladder and Thornwall.
        *   Ledger: +1 Mult per $1 of interest earned this run. It bridges Hoard and Tide.
        *   Twin Fang: retriggers the first Pair card for each Fang Pack key item held.
        *   Ember: a build payoff also gives +$1. It feeds Hoard and Spiked Purse.
    *   **Codex unlocks:** add each item to `CODEX_LOCKED` after the current 10, so the Codex grows.
    *   **Fix the Witch:** find out why Witch with Tide is 0 of 180 across the modes. One likely cause is that
        her extra discard goes to suit-fishing while her 65 HP will not survive the Warden before the 40%
        suit condition is met. Then give her a start that shifts 4 cards to one suit.
*   **Done when:** 6 of 10 families reach 5% on held-out Brutal, 3 of 10 at Normal Oath 5, and Tide has two-family
    wins of 10% or more.

### 3. Monster intents, so the biggest throw is not always the right one

*   **Raises:** decisions per minute (3) and fairness (5).
*   **Problem:** throws are unlimited, discards refill every turn, and greedy max-damage play is a workable
    policy.
*   **Build:**
    *   **One intent per countdown cycle,** drawn from a new seeded `intent` stream and shown on the claw badge
        with a tooltip. Intents:
        *   Guard: the next throw deals half damage.
        *   Wind-up: its next attack deals x1.5.
        *   Hex: the next throw's highest card is Fogged.
        *   Feed: heals 10% if it survives this throw.
        *   Open: the next throw deals x1.5.
    *   **Engine changes:** keep the intent in `Monster`, apply it in `scoreThrow` and `monsterTurn`, and add it
        to `bossCheck`.
    *   **Modes:**
        *   Brutal: harsher intents are drawn more often.
        *   Hell: the first intent is always Wind-up, which builds on its first countdown of 1.
        *   The owner's modes and their unlock rules stay as they are.
    *   **Bots and report:** add an intent-aware bot and report the share of throws that are not the
        biggest-damage throw.
*   **Done when:** that share is 25% or more for the family bots, and the intent-aware bot beats a bot that
    ignores intents by 1.5x or more on held-out Normal.

**Beyond these three:** four scores are marked "(unmeasured)". One recorded session on a phone, with a person
timing a run, would replace guesses for juice, pacing, pull and decisions. Fixing the flame icon that covers
the Mult number in `big-throw.png` is a small, cheap gain for juice.
