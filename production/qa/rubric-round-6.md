# Addictiveness rubric: round 6

Scored by a fresh agent that built none of the four games, against `docs/rubric/addictiveness.md`.
No one has played Rulebreaker Bosses. Each of its scores that rests on feel nobody has measured is
marked **(unmeasured)**. Evidence for the other three games is
`docs/research/roguelite-mechanics-reference.txt` plus what is publicly known about them. That file
admits the two Doom games are thinly documented, so their scores are less certain than Balatro's.

| Part | Rulebreaker Bosses | Balatro | Doomdepths | Doomfields |
| :--- | ---: | ---: | ---: | ---: |
| 1. One-more-run pull | 5 (unmeasured) | 9 | 6 | 7 |
| 2. Build variety and synergy depth | 6 | 10 | 6 | 8 |
| 3. Decisions per minute | 5 (unmeasured) | 8 | 5 | 3 |
| 4. Juice and feedback | 6 (unmeasured) | 9 | 6 | 5 |
| 5. Fairness and readable threats | 6 | 8 | 5 | 4 |
| 6. Pacing and run length | 6 (unmeasured) | 8 | 6 | 6 |
| 7. Meta progression | 4 | 9 | 7 | 7 |
| **Total (of 70)** | **38** | **61** | **41** | **40** |

## Rulebreaker Bosses

Evidence read: `src/game/engine.ts`, `src/game/families.ts`, `src/game/data.ts`, `data/config.json`,
`src/main.ts` (effects, end screen, saves, unlocks), the bot reports `round-5-heldout-{normal,brutal,hell}.md`
and `round-6-{normal,brutal}.md`, the round log of `docs/designs/rulebreaker-phone-overhaul.md`, and the
PNGs in `production/qa/evidence/round3`, `round4` and `round5`. I also computed one figure from
`round-6-normal.json`: in winning planned-bot runs on Normal, the median run has 19 kills, 30 throws and
18 discards.

**1. One-more-run pull: 5 (unmeasured).** Each run gets its own seed (`nextRunSeed`), and a hero
waits to be unlocked. Against that, the map-3 boss is the most common place to die for every family
bot on Normal (for example Tide 93 deaths there, Fangs 102, Aces 90). So most losses come at the very
end of a full run, against the same fixed Wyrm, with no message on how close the run came: the end
panel in `main.ts` shows only hero, maps cleared, kills, best throw and total damage. Restarting
takes four taps (end panel, title, hero select, Start), not one. The bosses never change (`BOSS_RULES`
is fixed per map), so the first and second chapters of every run end the same way.

**2. Build variety and synergy depth: 6.** On Normal, all 10 families win at 5% or better (7.5% to
26.0%), and the best is within 1.3x of the second (`round-6-normal.md`). That is a real 6. Three things
keep it from going higher:
*   **The hard modes are narrow.** On Brutal only 3 of 10 families reach 5%; Court wins 1.0% and Gutter
    0.5% (`round-6-brutal.md`). On Hell no family reaches 5%, and the three newest families were never
    measured on Hell.
*   **Heroes don't vary much.** Witch and Gambler win 0 of 40 in most family columns on Normal, so two
    of the five heroes are traps rather than other ways to play.
*   **Deck-shaping is too weak to matter.** The Tide bot wins 20.5% but completes Tide (40% of the deck
    in one suit) in only 6.5% of runs. Its wins come from stacking the four Rings (+3 Mult per suited
    card), not from shaping a flush deck. The only ways to change the deck are one removal per Altar
    visit, one added card per Altar or pack, and a 52-card deck with a 20-card floor. The stronger
    effects that multiply (Trinity, Ladder, Tide, Glass Eye, Die, Last Breath, Crystal) mostly just
    multiply Mult. There is nothing like Balatro's retrigger, copy or scaling Jokers that players
    "keep finding".

**3. Decisions per minute: 5 (unmeasured).** A winning run spends about 1.6 throws per fight (30
throws over 19 kills), so most fights are a single throw. Before each throw the game shows the exact
damage it will deal (`scoreThrow(..., preview=true)`, drawn as "≈ N" in the fight-raised
screenshot). The only damage it leaves out is chance: the Die, the Gambler's luck and Crystal cards
breaking. With exact damage on screen, a fight often comes down to raising cards until the number
is big enough, then throwing. Discards, the countdown and rules such as Echo (no repeated hand),
Greedy (throw exactly 5 cards) and Fog do create real trade-offs. Outside fights there is a shop
after every fight (item, reroll, heal or pack, all on $3 to $10 of income), and a choice of route,
Altar and Campfire (rest or train). Each of those is a real decision, but they come at a slow rate.

**4. Juice and feedback: 6 (unmeasured).** The code covers what the rubric's 6 asks for:
*   Scoring steps play one by one, each with a beep that rises in pitch (`sfx.pts(k)` and `sfx.mult(k)`
    at `stepTime` 0.15 s), much like Balatro's count-up.
*   Hits shake the screen and throw sparks. Their size grows with the damage, and a hit over 30% of the
    monster's HP gets a heavier sound.
*   Kills, level-ups, a boss's banner showing its rules, and the win and loss screens each have their
    own sound and effect.
*   Every screen change has a dithered wipe.
*   Packs reveal their rarity and turn their cards over one by one. Upgraded cards burst into
    sparkles, and Resonant cards burst bigger (40 particles against 24).

All of the sound is plain synthesised square, saw and sine tones. Rare events don't build up much: a
Rare pack differs from a Common one only in its title and how often its cards are upgraded, and the
only pack screenshot is a Common pack of three plain cards. The design's Goal 8 asks for tap-to-skip
and an animation speed setting, and I found neither in `main.ts`. Nobody has seen any of this in
motion.

**5. Fairness and readable threats: 6.** Threats in a fight are very clear:
*   The countdown badge and a line such as "Attacks after your next throw for 5" show the next hit.
*   Each rule is spelled out ("Armored: ignores the first 12 damage of each throw").
*   The damage preview is exact.

The problems are before and around the fights:
*   **The map hides what is coming.** It shows room icons only: not which monster, not its rules, not
    the boss's rules. Elites carry a medium or harsh rule (Greedy, Weary, Echo), and those can cancel
    a whole family. Balatro shows the coming Boss Blind ahead of time.
*   **Chaos is random.** The Wyrm's Chaos swaps in a random rule after every monster turn.
*   **The last boss is a damage check.** The Wyrm (Normal attack 68, countdown 2, Spite +6 per turn)
    hits for 80 on its first attack. That kills the Witch outright (45 HP), and the Rogue (50) and
    Gambler (55) too. So the fight is "deal 18,000 in two throws".
*   **Hell is mostly one number.** Its difficulty comes from the first countdown being 1
    (`hellFirstCd`). Its HP and attack are actually lower than Brutal's (105/102 against 118/112).

**6. Pacing and run length: 6 (unmeasured).** In its favour:
*   Three maps of 9 rows, each ending on a boss, give clear chapters.
*   The run is saved after every step, and a reload resumes it (round 3 browser test; Continue on the
    title screen).

Against it:
*   The difficulty jumps in steps rather than rising with the build: map-2 monsters have 6x HP and
    map-3 monsters 19x, and the bosses have 1,900, 6,000 and 18,000 HP. Deaths pile up at each map's
    last room (row 10) rather than spreading out as tension rises.
*   Goal 6 (a 10 to 20 minute run) has never been measured. Time per turn on a phone is still an open
    question in the design.
*   Hell runs end after a median of 19 turns, mostly in map 2. That is a short run with little build-up.

**7. Meta progression: 4.** What carries over between runs is four hero unlocks and two mode
unlocks, and then the ladder ends. There is no collection, no stats or seeds kept between runs, no
daily seed and no unlocks for items or cards.

The gates also fight the hero balance. Brutal needs a Normal win with all five heroes, including the
Witch and Gambler. Hell then needs a Brutal win with all five, and the Brutal bot data has the Witch
at 0 of 40 wins in 7 of the 10 family columns. The design doc's own resolution says "Hell takes 10
wins", but the code asks for a win per hero per mode. For an expert, the top of the ladder is Hell,
which the best bot wins 1.3% of the time, so it is a wall more than a goal.

## Balatro

1. **One-more-run pull: 9.** Runs are seeded and every shop is different. A loss shows on screen
   exactly how far the score fell short of the Blind. The next run can follow a different Joker plan.
2. **Build variety and synergy depth: 10.** There are 150 Jokers that trigger left to right, with
   retriggers, copying (Blueprint and Brainstorm), scaling and xMult (Appendix A). Add enhancements,
   editions and seals on each card, plus Tarots and Spectrals that reshape the deck. Targets that grow
   exponentially force combinations rather than flat bonuses (§1.14).
3. **Decisions per minute: 8.** Every hand is a choice between playing and discarding, under a
   limited number of hands and discards. Every shop weighs interest against spending, and Jokers can
   be reordered. Some Blinds are easy enough that the answer is obvious.
4. **Juice and feedback: 9.** Chips and Mult count up visibly (§1.14), with escalating sound, and
   editions and packs look like events. This is the benchmark the rubric's 9 describes.
5. **Fairness and readable threats: 8.** The Boss Blind is shown in advance (§1.1), and the target is
   a known number. Some bosses work with hidden information (The House, The Fish and The Mark deal
   cards face down; The Wheel deals 1 in 7 face down), and the late "finisher" Blinds can punish
   builds harshly.
6. **Pacing and run length: 8.** Eight Antes of Small, Big and Boss Blinds make a clear early, middle
   and late game, and the game can be quit and resumed. Runs often go well past 30 minutes, which is
   long for a phone session.
7. **Meta progression: 9.** Fifteen decks with eight stacking Stakes each, Joker and voucher unlocks,
   the Collection, Challenges and seeded runs (§1.12, §1.13). None of it is permanent power, so early
   runs stay honest.

## Doomdepths

1. **One-more-run pull: 6.** Runs end in permadeath, with daily runs and leaderboards, and each run
   feeds resources into the town (§2.2, §2.6). The evidence on how long runs are and how much each
   loss teaches is thin.
2. **Build variety and synergy depth: 6.** The weapon type sets the class (eight classes are
   suggested), and talents can be steered by turning them off. Items roll enchantments, forge
   augments and Runewords (§2.4, §2.5). Players report that Priest and Necromancer outclass the
   others, and the combination rules are undocumented.
3. **Decisions per minute: 5.** Every turn is an action in turn-based combat, with skill cooldowns,
   but a single hero fighting with weapon skills is likely to settle into rotations. The reference
   lists the combat systems (§2.3) but not how often a turn is a real choice.
4. **Juice and feedback: 6.** A polished pixel-art mobile RPG with crits. The reference documents no
   scoring payoff, and juice beyond that cannot be judged from it.
5. **Fairness and readable threats: 5.** Stats roll within ranges and there are crits, curses and
   hidden bonus spots. Nothing documented says enemy intents are shown. The 1.1.2 change so Thorns
   can't kill you does show some care for fairness.
6. **Pacing and run length: 6.** Five main levels with bosses, plus secret levels. A player reports
   save-and-quit after fight rooms. The Sacrificial endless mode grows its enemies exponentially, so
   it ends in a wall.
7. **Meta progression: 7.** Town buildings, achievements that unlock weapons and levels, Tier 6 items,
   and an endless mode for experts (§2.6). Some of it is permanent power, which tends to make early
   runs trivial.

## Doomfields

1. **One-more-run pull: 7.** The autobattler drafts a new hero each stage, and the PvP Arena score
   at the end of a run gives a reason to go again (§3.2, §3.7). Steam reviews were 82% positive.
2. **Build variety and synergy depth: 8.** Three base classes branch to 9 tier-II and 27 tier-III
   classes, across five heroes. There are more than 100 Team Guideline effects, plus gems, runes and
   relics (§3.3, §3.5, §3.6). That is deep, though barely explained to the player.
3. **Decisions per minute: 3.** Combat is fully automatic (§3.1, §4). Every choice is made between
   fights, so most of the play time is spent watching.
4. **Juice and feedback: 5.** Game-speed control and a damage breakdown exist (§3.4). Nothing in the
   reference describes payoff moments, and autobattlers mostly show numbers changing.
5. **Fairness and readable threats: 4.** Players say the game barely explains its systems, with no
   tutorial and few tooltips (§3.8). The routes after a boss are unclear, and Patience and Fatigue are
   undocumented rules.
6. **Pacing and run length: 6.** Stages end on bosses, the game auto-saves on the map, and game speed
   can be raised. The "messy web" of routes after each boss blurs the shape of a run.
7. **Meta progression: 7.** A Collection, class unlocks, upgrades, Cursed Tactics as optional
   difficulty, the Tower of Doom, an Arena rating and more than 30 achievements. Players say the
   upgrades matter more for the Arena than for clearing runs.

## The three changes that would most raise Rulebreaker Bosses' score

### 1. A per-hero difficulty ladder and a Collection (raises 7, Meta progression; also 1)

Replace Brutal and Hell with eight stacking **Curse levels for each hero**, in the style of Balatro's
Stakes. Winning a hero's level N unlocks level N+1 for that hero only, and each level keeps the
rules of the ones below it. Each level adds one readable rule, with its values in `data/config.json`:

*   **C1:** monsters get +18% HP and +12% attack (today's Brutal).
*   **C2:** elites carry two medium-or-harsh rules instead of one medium-or-harsh and one mild.
*   **C3:** the interest cap drops from 2 to 1.
*   **C4:** each shop offers two items instead of three.
*   **C5:** every monster's first countdown is 1 (today's Hell).
*   **C6:** each boss gains one random harsh rule, shown on the map.
*   **C7:** the Card Altar's removal costs double.
*   **C8:** Wyrm HP is multiplied by 1.25.

Store progress in `rb.profile` as `curse[heroId] = highest level beaten`. Unlock heroes by **total**
Normal wins (1, 2, 4, 6), not one win per hero, so the Witch and Gambler, who win almost nothing in
the bot data, no longer block the ladder.

Add a **Collection** screen that lists:
*   all 30 items, greyed out until bought once;
*   the 10 families, each marked when first assembled (use `assembled()` from `families.ts` at the end
    of a run);
*   the best throw and highest Curse level for each hero.

Hold back 6 of the 30 items (for example Mirror, Nullstone, Big Hands, Scatter, Hourglass and Glass
Eye) until a family is first assembled, so early runs have a smaller and more readable pool.

To measure it, extend the bot to run every Curse level, and set targets such as C0 at 15% to 25%,
C4 at about 7% and C8 at 1% to 2%.

### 2. A death screen that says how close it was, a one-tap retry, and boss previews (raises 1, One-more-run pull; also 5, Fairness)

**The death screen.** In `endPanel`, for a loss, add:
*   the monster that killed you, and its HP left as a bar (for example "Wyrm 6,400 / 18,000"), which
    the engine already has at `lose()`;
*   "Your best throw 7,566 · the Wyrm needed about 9,000 per throw". Compute this as the boss's max
    HP divided by the throws the player had before its first attack;
*   the four item icons, the family that was assembled or nearest (from `assembled()`, or the most
    key items held), and the two highest hand levels.

**The retry button.** Make the main button "Again: same hero, same mode", which calls
`startRun(heroIndex)` with a fresh `nextRunSeed()` and skips the title and hero select. Keep "Change
hero" as a second button.

**Boss and elite previews.** On the map header, draw each map's boss portrait with its rules (from
`BOSS_RULES`). Elite nodes, once they are reachable, show their two rules when held. Map 2's and
map 3's boss lines can appear from the start of the run, as Balatro shows the coming Boss Blind.
That lets a player route and shop toward the rule that will kill them, so a loss traces back to a
choice.

### 3. Deck-shaping Rites that can be used in a fight (raises 2, Build variety; also 3, Decisions per minute)

Add **2 Rite slots**, separate from the 4 item slots. Rites are one-use cards, sold in the shop at
$3 each (one shop slot rerolls with the items). Add a **Rite pack** for $4 that offers one of three.
Each Rite targets the raised cards and can be used in a fight before a throw, at no cost to the
turn:

*   **Rite of the Tide:** up to 3 raised cards become the suit of the leftmost raised card.
*   **Rite of Ascent:** +1 rank to up to 2 raised cards.
*   **Rite of the Pyre:** destroy up to 2 raised cards (the deck can't go below `minDeck`).
*   **Rite of the Twin:** the left raised card becomes a copy of the right one, as Balatro's Death
    does. This is what makes Five of a Kind and Flush Five reachable.
*   **Rite of Gilding / Runes:** give 1 raised card the Gilded or Runed upgrade.
*   **Rite of the Echo (rare):** your next throw this fight scores twice, then the Rite is used up.

All values go in `data/config.json`, and the effects go in `engine.ts` as a new `{ t: 'rite'; slot;
slots }` action. The bot should learn to use Rites toward its family's deck condition.

Measure it against these targets:
*   Tide is assembled in 40% or more of Tide-bot runs (now 6.5%).
*   Crystal is assembled in 60% or more of Crystal-bot runs (now 40%).
*   At least 6 of 10 families reach 5% on Brutal (now 3).
*   Planned bots average 2.5 or more throws or Rites per fight (now about 1.6 throws).

This gives a fight a second decision beyond "throw the biggest number": use a Rite now to finish
this monster, or keep it to shape the deck for the boss.
