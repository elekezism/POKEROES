# Addictiveness rubric, round 9

Scored against `docs/rubric/addictiveness.md` by a fresh agent that did not build any of the games and
did not read earlier scores. Rulebreaker Bosses has not been played by a person: scores that depend
on unmeasured feel are marked "(unmeasured)".

| Part | Rulebreaker Bosses | Balatro | Doomdepths | Doomfields |
| :--- | :---: | :---: | :---: | :---: |
| 1. One-more-run pull | 6 (unmeasured) | 9 | 6 | 7 |
| 2. Build variety and synergy depth | 5 | 9 | 6 | 7 |
| 3. Decisions per minute | 6 (unmeasured) | 8 | 5 | 4 |
| 4. Juice and feedback | 6 (unmeasured) | 9 | 6 | 5 |
| 5. Fairness and readable threats | 7 | 8 | 5 | 4 |
| 6. Pacing and run length | 6 (unmeasured) | 8 | 6 | 6 |
| 7. Meta progression | 5 | 9 | 7 | 7 |
| **Total (of 70)** | **41** | **60** | **41** | **40** |

## Evidence read

*   Rules and numbers: `src/game/engine.ts`, `src/game/families.ts`, `src/game/data.ts`,
    `data/config.json`.
*   Bot data: `production/qa/bot/round-8-heldout-normal.md`, `-brutal.md` and `-hell.md` (seeds
    1,000,000 to 1,000,299, 300 runs per policy).
*   Design: the "Round log" and the round notes in `docs/designs/rulebreaker-phone-overhaul.md`, and
    the goals section of the same doc.
*   Screenshots: `production/qa/evidence/round4`, `round5`, `round7`, `round8` and `round9`.
*   View: `src/main.ts`, for the effects, the loss screen, the unlocks and the Codex.
*   The other three games: `docs/research/roguelite-mechanics-reference.txt` (Parts 1 to 4 and
    Appendix A), plus what is publicly known about them.

## Rulebreaker Bosses

**1. One-more-run pull: 6 (unmeasured).**

What works:

*   The loss screen shows the killer's HP left as a bar, with "So close" at 70% or more, plus the
    nearest build family and the items held (`endPanel` in `src/main.ts`).
*   "Again" restarts the same hero and mode in one tap (`round7/again-one-tap.png`). That is the
    9 anchor's mechanics.

What holds it back:

*   Every run starts from the same 52-card deck and goes through the same three maps.
*   The bosses come in the same order every time: Gatewarden, then Matron, then Wyrm
    (`MAPS`, `BOSS_RULES` in `data.ts`).
*   The first map is a formality. The no-plan greedy bot reaches map 2 in 99.7% of Normal runs.
*   Most losses come at the very end. The map 3 boss alone kills 134 of 259 greedy runs and 181 of
    248 Tide runs. So the typical loss costs the whole run after the opening went the same way as
    always.
*   `round7/death-recap.png` is a staged death at 0% damage, so the "So close" state has no
    screenshot.

**2. Build variety and synergy depth: 5.**

*   Ten named families exist, and 7 of 10 reach 5% on Normal. On Brutal it is 5 of 10, and on Hell
    0 of 10 (the round 8 held-out reports).
*   Building a family is worth little on top of greedy play:
    *   On Normal, the no-plan greedy bot wins 13.7% and the best family bot 20.3%.
    *   On Hell, greedy wins 1.3% and beats every family bot (the best are 1.0%).
*   Dedicated bots rarely finish their family: Tide in 25.7% of its own runs, Crystal in 22.7%. The
    best-winning family therefore wins mostly without being built. Its most-taken items are
    Gambler's Die, Whetstone and Glass Eye, which are generic power.
*   Synergy is shallow:
    *   The 30 items are mostly one flat +Mult, or one xMult on a hand type (the `switch` in
        `scoreThrow`).
    *   There are 4 item slots. No item reads or changes another item.
    *   The real multiplications are only these: retriggers (Mirror, Low Blow, Resonant) on per-card
        effects, and Rites reshaping the deck.

**3. Decisions per minute: 6 (unmeasured).**

What works:

*   Every throw is a real trade. Monsters strike on a countdown of 1 to 3, and discards are rationed.
    Thorns, Greedy, Echo and Fog bend the best hand (`fight-raised.png` shows the countdown and the
    ≈ score preview).
*   Shops offer 3 items, a pack, a Rite, a reroll and a heal, and the map branches.
*   Rites add a choice in the fight about how to shape the deck.

What holds it back:

*   Map 1 is close to risk-free, at 99%+ for every policy that has a plan.
*   The greedy bot's results sit near the planned bots'. That suggests the best line is often the
    obvious one.

**4. Juice and feedback: 6 (unmeasured).**

What works:

*   Each card and item step pops its +points or +Mult with a rising-pitch tone.
*   xMult pops are bigger.
*   Screen shake grows with the log of the damage, and kills burst with a falling arpeggio.
*   Bosses get a banner and a drone. Packs flip one by one with sparkles on upgraded cards, and shiny
    cards have a light sweep. Tap-to-skip exists.

What holds it back:

*   All sound is synthesised blips, and there is no music.
*   There is no animation-speed setting, which Goal 8 asks for.
*   Rare moments are not staged as events. A record throw, a Rare pack and a one-shot kill have no
    special treatment beyond a bigger shake. A Rare pack differs from a Common one only in its title
    text.

**5. Fairness and readable threats: 7.**

What works:

*   The fight header states when the monster attacks and for how much, and every rule is shown in
    plain words ("Attacks after your next throw for 5", "Armored: ignores the first 12 damage",
    `round8/fight.png`).
*   The map header names the boss and its rules from the start (`map-boss-preview.png`).

What holds it back:

*   The score preview leaves out the chance effects (Crystal shatter at 45%, the Die, Gambler's
    luck).
*   The Wyrm's Chaos rule rerolls a rule after every monster turn, so the final fight cannot be
    planned.
*   Hell is hard because of a number dial: a countdown of 1, plus 105% HP and 102% attack. It is
    not hard because of choices. Hell deaths spread across ordinary map 2 rows, the median run is
    21 turns, and planning does not beat greedy there. That misses the 9 anchor.

**6. Pacing and run length: 6 (unmeasured).**

What works:

*   There are three chapters, each ending in a boss.
*   The run saves after every step, and Continue resumes it.

What holds it back:

*   The tension is a cliff, not a ramp:
    *   Map 1 is cleared about 99% of the time.
    *   Map 2's boss and map 3's boss take most of the deaths. In the Normal family reports, 85 to
        181 of each family's deaths happen on the map 3 boss row.
*   Goal 6's 10-to-20-minute session was never measured. No round log entry records a time per
    turn on a phone.

**7. Meta progression: 5.**

What carries over:

*   Five heroes, each unlocked by a win with the one before.
*   Brutal, unlocked by a Normal win with every hero, and Hell, unlocked by a Brutal win with every
    hero.
*   The Codex: 6 locked items, 10 builds to discover, and a best-result grid
    (`round9/codex-*.png`).

What holds it back:

*   The item ladder is only 6 points long. Discovering families gives points too, so it ends within
    the first few hours.
*   After Hell there is nothing left to aim at. There are no per-hero difficulty layers, no
    challenges and no daily seed, although seeded runs already exist.
*   The Codex best-result grid is the only record of mastery.

**Other findings:**

*   `data/config.json` sets `wyrm_hp` to 22000, above that entry's own `max` of 20000. A tuning panel
    that clamps to the range would quietly lower the Wyrm.
*   The shop screenshot (`round8/shop-rite.png`) shows Hoard Idol at "$4". The text reads
    `it_hoard` live, so this is a stale screenshot from before the round 8 change to $3, not a bug.

## Balatro

1.  **One-more-run pull: 9.** The Boss Blind is shown an Ante ahead, a loss usually shows a Joker line
    that nearly scaled, and there are 15 decks, 150 Jokers and seeds. The next run always has a new
    shape.
2.  **Build variety and synergy depth: 9.** Appendix A lists 150 Jokers across +Mult, +Chips, xMult,
    retrigger and economy. They multiply each other and depend on order (section 1.3), and players
    still find new lines.
3.  **Decisions per minute: 8.**
    *   Each play or discard is a tactical trade, and each shop and each skip-or-take-a-Tag choice is
        strategic (1.10, 1.14 "Decisions at two speeds").
    *   Many early hands are routine.
4.  **Juice and feedback: 9.** Chips and Mult count up card by card (1.14 "Visible scoring"), with a
    flaming score on big hands. Spectral and Legendary pulls, and editions (Foil, Holo, Polychrome),
    are staged as events.
5.  **Fairness and readable threats: 8.** Boss Blinds are announced ahead and the targets are public
    (1.1). The draw order and the Wheel of Fortune odds still sink runs in ways you cannot plan for.
6.  **Pacing and run length: 8.** Eight Antes of Small, Big and Boss Blinds give a clear early, middle
    and late game, and runs save and resume. A full run often runs past 30 to 40 minutes, which is
    long for a phone session.
7.  **Meta progression: 9.** There are 8 stacking Stakes per deck across 15 decks (1.12), plus Joker,
    voucher and deck unlocks, Challenges and the Collection (1.13), with no permanent power. It keeps
    experts busy for hundreds of hours.

## Doomdepths

1.  **One-more-run pull: 6.** Permadeath is softened by town buildings and achievement unlocks (2.6),
    and daily runs give a fresh hook. Runs are long and stat-driven, and ads sit on rerolls and
    dungeon entry (2.7).
2.  **Build variety and synergy depth: 6.** Weapon-type classes (about 8), talents you can steer,
    forge augments, enchantments and Runewords (2.4, 2.5). Players report that Priest and
    Necromancer dominate.
3.  **Decisions per minute: 5.** It is turn-based with skill cooldowns, but most turns are cooldown
    rotation with an obvious answer. Most of the real choices are about loot and routes.
4.  **Juice and feedback: 6.** Pixel-art hits and crits with standard mobile feedback. No scoring
    build-up comparable to Balatro's.
5.  **Fairness and readable threats: 5.** The formulas and stat lists are undocumented (2.8). Curses
    on items and rolled stat ranges make outcomes hard to trace to a choice.
6.  **Pacing and run length: 6.** Five main levels with bosses, plus secret levels. A player reports
    you can save and quit only after a fight.
7.  **Meta progression: 7.** Town buildings, achievements that unlock weapons, levels and abilities,
    the Sacrificial endless mode, daily leaderboards and Tier 6 items (2.2, 2.5, 2.6).

## Doomfields

1.  **One-more-run pull: 7.** A new hero joins at each stage, and the class trees branch 3, then 9,
    then 27 (3.3). The async PvP Arena gives each run a score to chase (3.7).
2.  **Build variety and synergy depth: 7.**
    *   Team makeup multiplies with class evolution, more than 100 Guideline effects across 12 trees,
        gems, relics and keepsakes (3.3, 3.5, 3.6).
    *   Patch notes keep capping outliers, which suggests dominant builds keep appearing.
3.  **Decisions per minute: 4.** Combat is fully automatic (3.1), so every choice happens between
    fights. There are long stretches of watching.
4.  **Juice and feedback: 5.** Autobattle effects with a speed control and a damage breakdown (3.4).
    The player acts on none of them.
5.  **Fairness and readable threats: 4.** Players report the systems are barely explained, with no
    tutorial and few tooltips. Fatigue and Patience formulas are undocumented (3.8).
6.  **Pacing and run length: 6.** Stages end on bosses, the game auto-saves when you enter the map,
    and there is a game-speed control (3.2, 3.4). Players call the route web after a boss confusing.
7.  **Meta progression: 7.** The Collection, class unlocks (Templar after Guard), perks, more than 30
    achievements, the Tower of Doom, Cursed Tactics as optional difficulty, and the PvP rating
    (3.2, 3.6, 3.7).

## The three changes that would most raise Rulebreaker Bosses' score

### 1. Make a finished build pay off and multiply

Raises **2, build variety and synergy depth** (and 3, decisions per minute).

The bot data shows that playing toward a family barely beats playing without a plan. Finishing a
family has to change the scoring, and items have to read each other.

*   **Set bonus:**
    *   When `assembled(f, s)` first becomes true, the family's hands get x1.5 Mult for the rest of
        the run, under a new config key `famBonus`.
    *   A third key item raises it to x2.
    *   Show it as an extra `ScoreStep` from a new `{ t: 'family' }` source, and play the existing
        "Build discovered" banner each time it triggers.
*   **Steer the shop toward the nearest family:**
    *   The first shop slot rolls from the key items of the family the run is nearest to finishing,
        at a config chance `shopFamilyBias` of 50%.
    *   Today Tide is finished in only 25.7% of its own bot's runs.
*   **Six linking items:**
    *   They join the Codex unlock list.
    *   Each reads other items or the deck:
        *   +1 Mult for each item that shares your best family.
        *   The item to its right triggers twice.
        *   Gilded cards also count as Runed.
        *   xMult equal to 1 + 0.1 for each card in your deck that has an upgrade.
        *   Pairs count as Three of a Kind for items.
        *   Each Rite cast this run adds +2 Mult.
*   **Order matters:** score items left to right, as now, and let the player reorder them in the
    shop by dragging.
*   **Success measure:**
    *   On Normal, the best family wins at least 1.5 times as often as the greedy bot.
    *   Each family bot finishes its family in at least 50% of its runs.
    *   On Hell, at least 3 families beat greedy.

### 2. Oaths: an opt-in ladder on top of Normal, Brutal and Hell

Raises **7, meta progression** (and 1, one-more-run pull).

Keep the three modes and their unlock rules exactly as they are. Layer stacking Oaths on top, so
experts have dozens of hours of targets after Hell.

*   **The Oaths:** once a mode is unlocked, each hero can take Oath 1 to 5 in it, and winning Oath N
    with that hero unlocks Oath N+1. They stack, each keeping the ones below, and every value is a
    config key:
    1.  Every boss gains one extra rule from `POOL_MED`.
    2.  Shops show 2 items.
    3.  No interest.
    4.  Elites have x1.3 HP.
    5.  Rites cost +$2 and packs +$2.
*   **Codex grid:** the best-result grid becomes hero x mode x Oath. A cell shows the highest Oath
    won.
*   **Named unlock conditions:** extend `CODEX_LOCKED` from 6 to about 15 entries (with the linking
    items from change 1). Give each new one a named condition instead of a plain point:
    *   win with Tide;
    *   deal 10,000 in one throw;
    *   beat the Matron without a discard;
    *   win on Brutal Oath 3.
*   **Daily Run:** a date-derived seed, using the existing seed streams, playable once a day in any
    unlocked mode. Store the best result in `rb.profile` and show it on the title.
*   **Success measure:** a profile that has unlocked Hell still has at least 60 locked goals.

### 3. Rotating bosses and a ramp instead of a cliff

Raises **6, pacing and run length** (and 1, one-more-run pull; 5, fairness).

Today, map 1 is cleared about 99% of the time, the same three bosses come in the same order, and
the map 3 boss takes 45% to 75% of all deaths.

*   **Boss pools:**
    *   Give each map a pool of 3 bosses, built from existing rules and new combinations. For example:
        *   Map 1: Gatewarden (Armor + Fog), a Greedy + Thorns boss, or a Clumsy + Leech boss.
        *   Map 3: the Wyrm, a Weary + Spite boss, or a NoRepeat + Faceless boss.
    *   Roll the boss when the map is generated, from the `map` stream, and keep the map header
        preview.
    *   Replace the Wyrm's Chaos reroll with one extra rule that is shown from the start. That keeps
        the final fight readable.
*   **Retune toward a ramp:**
    *   Raise map 1's `rowHpGrowth` (a new per-map key) so the greedy bot clears map 1 at about 90%.
    *   Lower the boss HP so that no single row takes more than 35% of any family bot's deaths on
        Normal.
    *   Keep each mode's win-rate band.
*   **Measure the session:** time 10 turns by hand on a phone, as Goal 6 already specifies, and
    record the median winning-run length in the round log. Without it, Pacing stays "(unmeasured)".
*   **Success measure:**
    *   The deaths are spread over all three maps.
    *   The map 1 clear rate is at most 92% for greedy.
    *   The boss-row share of deaths is at most 35% per row.
    *   The median win takes 10 to 20 minutes.
