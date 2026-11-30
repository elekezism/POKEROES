# Rulebreaker Bosses: making runs harder, deeper and more exciting

* **Author:** Elekez (with Claude)
* **Date:** 2026-11-30
* **Full Goldfish findings:** `concepts_brief_review.md` (six fresh-context reviewers)

## Overview

Rulebreaker Bosses is a browser roguelite where you throw poker hands at dungeon monsters. Each monster
breaks one poker rule and attacks on a countdown. After playing it, the person who made it said it is
too easy, lacks interesting mechanics, has little gambling or gacha excitement, changes screens
instantly like an app, and has almost no effects.

This work aims to make a run of 10 to 20 minutes, aimed at roguelike and roguelite players, that you
win only by building something deliberate. About 10 families of builds (made from cards, card
upgrades, shiny cards, items that work together and artifacts) should each be able to win, but each
should be hard to put together and need some luck. Opening booster packs should feel like a gamble.
Every screen change, hit and kill should have effects. Heroes, and then Brutal and Hell difficulty,
unlock by winning. A measurement setup (a bot that plays many runs, plus a written scoring rubric)
checks progress after each round of changes.

## Analysis

The reviewers agreed on five problems. The first two come from the code, the other three from the
plan itself.

1. **Game rules and animation are tangled together, so neither a bot nor a save can be built yet.**
   - The rules run inside animation callbacks: the scoring steps, the monster's turn and the kill are
     each scheduled to fire after a delay.
   - Cards are tracked by object, not by an ID.
   - The run state holds references to tables of functions.
   - So a bot can't play a run without drawing it, and a run can't be written to storage and loaded
     back.
   - **The fix:** split the rules into a separate module that takes the current state and an action
     and returns the new state plus a list of events. The renderer then plays those events back as
     animation.
   - Every later feature depends on this split, so it has to come first.
2. **Every run uses the same seed.** The game resets to the seed in `config.js` on every restart
   (verified: `index.html`, `reset()`). So the map, the shuffles and the shop offers are identical
   every run, which by itself erodes the "one more run" pull.
   - **The fix:** give each run its own seed (a base seed plus a run counter).
   - Draw separate random numbers for the map, deck, shop, packs and combat. Then adding a new
     mechanic doesn't shift every other random roll.
3. **"Build family" is undefined, but both success measures depend on it.** Before any bot target
   means anything, each family needs three things:
   - a name;
   - the cards, upgrades and items that make it up;
   - a rule for when it counts as put together.
4. **The win-rate targets can't be told apart with 50 runs.** At 50 runs, winning 10 vs 5 vs 1 times
   is within random variation. The plan needs:
   - a few hundred fixed seeds per mode;
   - target ranges rather than exact numbers;
   - a defined "random" bot as the floor;
   - a defined "committed" bot for each family.

   A fresh agent scoring the rubric cannot play any of the four games, so its scores are opinion, not
   evidence. The rubric should advise, not decide.
5. **Too much new at once.** Shiny cards, seals, items that combine, a new artifact system, packs, 10
   families, unlocks, three modes, a save and effects everywhere would all land together. If the game
   gets better or worse, nobody could say which change did it. Artifacts already exist (the Reliquary
   room gives free items).

Other risks raised:

- **"Mobile" doesn't fit "offline from one folder".**
  - Phones can't reliably open a local HTML file.
  - Browser storage for local files is unreliable.
  - The screen assumes a landscape layout and a mouse.
- **Hell's rule weakens the game's main idea.** "Countdown always 1" removes the idea that strong
  monsters are slow. It also makes the Hourglass item, Spite and Leech behave oddly.
- **Packs compete with the shop for the same gold,** about 4 per fight. The economy needs retuning.
- **Runs may run long.** Effects on every event, plus about 24 rooms, may push a run past 20 minutes.
- **Unlocks can turn into a grind.** Unlocking heroes one win at a time could take about 5 hours.
- **The screen can't show more items.** More than 4 item slots don't fit the current layout.
- **Save files need versions.** A save from an older build must not crash a newer one.

Where the reviewers were wrong: they said the current brief forbids difficulty unlocks, hero unlocks
and the words "foil" and "seal". It doesn't. The brief lists unlocks under Out of scope as "change it
after play" and "grow it", which means later, not never. The only names it rules out are Balatro's own
names, art and characters; "foil" and "seal" are general words. Coverage gap: no reviewer could open
the research PDF, so nothing in it was checked.

## Goals vs. Non-Goals

* **In-Scope Goals:**
  - Split the game rules from the drawing. Give each run its own seed, with separate random numbers
    per system.
  - A bot that runs in the page (and headless). It plays seeded runs and logs wins, run length, picks
    and where runs die. Its first job is to measure the current game as a baseline.
  - Save and continue a run at settled points: on the map, in shops, and at the start of each turn.
  - Effects on every screen change and event (room entry, throw, hit, kill, level up, pack opening),
    each with a skip option, and a speed setting.
  - Booster packs sold in the shop, with a flip-and-reveal of the rarity. Paid with in-game gold only.
  - One new card layer: shiny cards with special stats.
  - Named build families, starting with 5 to 8 made by re-tagging the existing items and growing
    toward 10. Each family is listed with its parts and its "put together" rule.
  - Normal, Brutal and Hell set as multipliers in `config.js`. Shorter maps (about 7 rooms plus a
    boss) and a retune toward the target win-rate ranges.
  - Update the game brief to match.
* **Out-of-Scope Non-Goals:**
  - Real money of any kind.
  - A separate artifact system (the Reliquary already covers it).
  - Saving in the middle of an animation.
  - Using the rubric as a pass or fail gate.
  - An app-store release, or any game server. The phone build is a hosted web game, installable
    to the home screen.

## Alternatives Weighed

- **Score the game with the rubric alone.** Rejected: an agent that cannot play any of the games only
  gives opinion. Kept as advice beside the bot's measurements.
- **Win rates over 50 runs.** Rejected: too few runs to tell 10/50 from 5/50. Replaced by a few
  hundred fixed seeds per mode, with target ranges.
- **Exactly 10 fixed winning builds.** Rejected: players would look them up and follow a recipe. The
  user chose more possible builds that are harder to put together and need luck. The target became
  about 10 families, each with many versions.
- **Build every new system at once.** Rejected: if the game gets better or worse, there's no way to
  tell which change did it. Changes come in rounds, each measured by the bot.
- **A new artifact system.** Rejected: the Reliquary room already hands out free items.
- **Build the bot on the current code.** Rejected: the rules are inside animation callbacks, so a bot
  can't play a run without drawing it.

## Key Decisions & Staging for Next Steps

Decided with the user:
- Players: roguelike and roguelite players. Runs of 10 to 20 minutes, which can be paused and
  continued.
- Builds: many possible builds, hard to put together, needing some luck. About 10 families.
- Brutal: monsters have more HP and attack. Hell: monster countdown always 1, plus more HP and attack.
- Heroes and modes are locked, and each unlocks by winning with the previous hero or mode.
- Effects on every event.
- Gacha uses in-game gold only (assumed; the user did not object).

Decided after the Goldfish review:
1. **Platform: a real phone build, hosted on the web.**
   - It is a web game served over HTTPS and played in the phone's browser. It can be installed to
     the home screen as a Progressive Web App and works offline once loaded.
   - Saves use that site's own storage, which is reliable, unlike local files.
   - It needs a portrait layout with touch controls; desktop keeps working.
   - Hosting is a new dependency: a static host such as Vercel or itch.io. No game server.
2. **Hell: every monster's first countdown is 1, and slow monsters stay slow.**
   - Every monster attacks right after your first throw.
   - After that it resets to its own slower countdown, raised by Hell's HP and attack multipliers.
   - Strong monsters stay slower than weak ones, so the main idea holds.
   - Hourglass, Spite and Leech keep working; Hourglass adds 1 to the reset countdown, not to the
     first one.
   - (This reading of "base countdown is 1, can still be slow" is to be confirmed in the draft.)
3. **Unlocks are a chain, saved for the whole account on that device:**
   - Hero 1 starts unlocked.
   - One win with hero N on Normal unlocks hero N+1.
   - One win with every hero on Normal unlocks Brutal.
   - One win with every hero on Brutal unlocks Hell.
   - That is 15 wins in all for a player who unlocks everything. At an assumed 20% win rate on
     Normal that's about 25 Normal runs, which will feel like a grind. The draft should weigh a
     softer path, but the user's rule stands until changed.
4. **Where the work happens: grow the prototype into a proper web project at the project root.**
   - It moves to the project root as a TypeScript project built with Vite, with tests. The engine
     becomes Web (`/setup-engine`).
   - `prototypes/rulebreaker-bosses/` stays as it is, for reference.
   - This makes it easier to split the rules from the drawing, run the bot, write tests and build
     saves.

Proposed rounds after the design is approved:
0. Grow the prototype into the web project at the project root (Vite, TypeScript, tests), set the
   engine to Web, and set up hosting for the phone build.
1. Split the rules from the drawing, add per-run seeds and the bot, and measure the current game.
2. Effects and screen transitions, plus save and continue.
3. Packs, shiny cards and the first build families, then a retune to the Normal target.
4. Modes and unlocks, then tune Brutal and Hell.
5. Grow to about 10 families, plus seals and items that combine, if the measurements say it's needed.
