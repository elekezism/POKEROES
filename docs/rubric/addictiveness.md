# Addictiveness rubric

The yardstick for comparing Rulebreaker Bosses against Balatro, Doomdepths and Doomfields. A fresh
agent that did not build the game scores all four games after each round. Its report goes to
`production/qa/rubric-round-<N>.md`. The score informs decisions and gates nothing: the bot
reports are the pass or fail measures. Design: `docs/designs/rulebreaker-phone-overhaul.md`.

## How to score

*   Score each part from 1 to 10 for each game. The anchors at 3, 6 and 9 fix the scale; use the
    numbers between them freely.
*   Each score needs one or two sentences of reasons that name the evidence.
*   **Rulebreaker Bosses evidence:**
    *   the game itself: `src/game/` for the rules and `data/config.json` for the numbers;
    *   the bot reports in `production/qa/bot/`;
    *   the screenshots in `production/qa/evidence/`;
    *   the design doc;
    *   `design/game-brief.md`.
*   **Evidence for the other three:** `docs/research/roguelite-mechanics-reference.txt`, plus what
    is publicly known about each game.
*   No one has played Rulebreaker Bosses yet. Score it from its rules, numbers, bot data and
    screenshots, and mark each score that depends on feel and is not measured with "(unmeasured)".
*   The total is the plain sum of the seven parts, out of 70. Weighting is left to the reader.

## The seven parts

### 1. One-more-run pull
Does losing make the player want to start again right away?
*   **3:** losses feel random or long. Little changes between runs, and nothing new is waiting.
*   **6:** runs are short enough to restart. Each loss teaches something, and there is something to unlock.
*   **9:** a loss shows a build that nearly worked. Restarting is one tap, and every run can go a new way.

### 2. Build variety and synergy depth
How many different ways can a run win, and how deep do the combinations go?
*   **3:** one or two builds win, and most items don't combine.
*   **6:** several builds win. A few items multiply each other, and the deck can be shaped.
*   **9:** many distinct builds win. Items, cards and upgrades combine in ways players keep finding,
    and no single build dominates.

### 3. Decisions per minute
How often does the player make a choice that matters?
*   **3:** long stretches of watching, or choices with an obvious answer.
*   **6:** a real choice most turns, between combat, shops and the map.
*   **9:** nearly every action trades risk against reward, and the best line is often unclear.

### 4. Juice and feedback
Do actions feel good to take? Juice is the visual and audio feedback.
*   **3:** numbers change with little visual or audio response.
*   **6:** hits, scores and rewards have clear effects and sound, and big moments stand out.
*   **9:** scoring builds to a payoff the player waits for. Rare events (a rare pack, a shiny card,
    a huge throw) feel like events.

### 5. Fairness and readable threats
Can the player see what will hurt them and plan around it?
*   **3:** deaths come from hidden rules or sudden damage.
*   **6:** threats are shown before they hit. Most deaths can be traced to a choice.
*   **9:** every threat is readable in advance, and the hard modes are hard because of choices, not
    hidden numbers.

### 6. Pacing and run length
Does a run fit its target session, with rising tension?
*   **3:** runs drag or end before anything builds up, and they can't be paused.
*   **6:** runs fit the session, and difficulty rises with the build.
*   **9:** a clear early, middle and late game. Bosses mark chapters, and pausing and resuming never
    loses progress.

### 7. Meta progression
What carries over between runs and pulls the player toward the next one?
*   **3:** nothing carries over.
*   **6:** characters or modes unlock with wins, and there is a harder mode to aim at.
*   **9:** a long ladder of unlocks and difficulty that keeps experts busy for dozens of hours,
    without making early runs trivial.

## Prompt for the fresh agent

> You score four roguelite games against `docs/rubric/addictiveness.md` in E:\game-studio. You did
> not build any of them. Read the rubric first, then the evidence it lists. For Rulebreaker
> Bosses, read `src/game/engine.ts`, `src/game/families.ts`, `data/config.json`, the latest
> `production/qa/bot/round-*` reports, the round log in
> `docs/designs/rulebreaker-phone-overhaul.md` (the "Round log" section and its notes), and look
> at the PNGs in `production/qa/evidence/`. For Balatro, Doomdepths and Doomfields, use
> `docs/research/roguelite-mechanics-reference.txt`.
>
> Score each game on each part, with reasons. Total each game, and list the three changes that
> would most raise Rulebreaker Bosses' score, each with the part it raises. Be critical: no score
> needs to be kind. Write the report to `production/qa/rubric-round-<N>.md`.
