# Round 25 research: what makes a game "hooking", and a checklist for Rulebreaker Bosses

Lens: research. Written 2026-12-01 from web sources plus the repo. I did not play the game or run the bot
for this file; every game-specific fact below comes from the files named next to it. Sources follow each
claim. Where a source is a secondary write-up rather than the primary paper or talk, it says so.

What was already known and is not repeated here: Balatro's rules and numbers (blinds, Jokers, Stakes,
packs) are in `docs/research/roguelite-mechanics-reference.txt`; the seven-part rubric is in
`docs/rubric/addictiveness.md`. This file is about *why* players come back, not about rules.

---

## 1. The core mechanisms

Two different pulls are at work, and they need different tools:

* **"One more run"** happens in the minute after a run ends. It is driven by competence, near-misses,
  unfinished goals and a cheap restart.
* **"Come back tomorrow"** happens across days. It is driven by fresh content on a schedule (a daily seed),
  a visible long ladder, and social comparison.

### 1.1 Competence, autonomy, relatedness (self-determination theory)

* **What it is.** Players keep playing games that make them feel capable (competence), free to choose
  (autonomy), and connected to others (relatedness).
* **Why it works.** Ryan, Rigby and Przybylski's four studies found these three needs explain much of a
  game's motivational pull and the player's wellbeing afterwards
  ([Ryan, Rigby & Przybylski 2006, Motivation and Emotion](https://link.springer.com/content/pdf/10.1007%2Fs11031-006-9051-8.pdf);
  [Rochester press summary](https://sciencedaily.com/releases/2006/12/061226134706.htm)).
* **How the best roguelites do it.** Competence: a build you understood and assembled yourself. Autonomy:
  several viable builds, so the choice is yours; Luck be a Landlord's designer says the game rewards mixing
  strategies in one run ([TrampolineTales Q&A](https://blog.trampolinetales.com/questions-and-danswers/)).
  Relatedness: shared daily seeds and leaderboards.
* **Failure mode.** One dominant build kills autonomy; unexplained deaths kill competence. Need-frustration
  is also linked to problem play rather than healthy play
  ([Carleton, pull and push of problem game use](https://carleton.ca/goallab/wp-content/uploads/Exploring-the-Pull-and-Push-Underlying-Problem-Video-Game-Use_-A-Self-Determination-Theory-Approach.pdf)).

### 1.2 Flow: challenge matched to skill

* **What it is.** Absorption happens when challenge is close to the player's skill, with clear goals and
  immediate feedback.
* **Why it works.** Jenova Chen's thesis and the game *Flow* built difficulty adjustment around the player's
  own choices, not hidden tuning ([Flow (video game)](https://en.wikipedia.org/wiki/Flow_(video_game));
  [Chen, Flow in Games, CACM](https://cacm.acm.org/?p=1415)). Samson ties this to two flow criteria:
  skill-challenge balance and a sense of control
  ([Samson, Flow and Difficulty Adjustment](https://sebsamson.github.io/pdf/Flow%20and%20Difficulty%20Adjustment%20in%20Video%20Games.pdf)).
* **How roguelites do it.** Player-chosen difficulty ladders: Slay the Spire's 20 Ascension levels unlock
  one at a time, each adding a cumulative penalty ([Slay the Spire, Wikipedia](https://wikipedia.com/wiki/Slay_the_Spire)).
  Vampire Survivors alternates stretches of dominance with bursts of tension
  ([Portsmouth blog, secondary](https://corporate-governance.docstore.port.ac.uk/news-events-and-blogs/blogs/popular-culture/vampire-survivors-how-developers-used-gambling-psychology-to-create-a-bafta-winning-game)).
* **Failure mode.** Hidden rubber-banding feels like cheating once noticed; a ladder with big jumps strands
  players between rungs.

### 1.3 Near-miss ("I almost had it")

* **What it is.** A loss that lands just short of a win.
* **Why it works.** In Clark et al.'s fMRI study, near-misses felt worse than clear misses but raised the
  urge to play again and recruited win-related reward circuits. The effect appeared **only when the player
  had personal control** over the outcome
  ([Clark et al. 2009, Neuron, PMC](https://pmc.ncbi.nlm.nih.gov/articles/PMC2658737)).
* **How roguelites do it.** Balatro: a run usually ends with a scoring engine that nearly reached the
  target (see the round-18 rubric, `production/qa/rubric-round-18.md`). The near-miss is the player's own
  build falling short, which is the "personal control" condition.
* **Failure mode.** Manufactured near-misses (fake "so close!" outcomes not caused by the player) are the
  slot-machine version; regular gamblers show a stronger response to them
  ([Chase & Clark 2010, PMC](https://pmc.ncbi.nlm.nih.gov/articles/PMC2861872)). Show only *true* near-misses.

### 1.4 Unfinished business (Zeigarnik / Ovsiankina)

* **What it is.** An interrupted task keeps pulling at you until you finish it.
* **Why it works.** The memory part (Zeigarnik) has replicated poorly; a 2025 meta-analysis found no
  reliable recall advantage, but did find a robust **tendency to resume** unfinished tasks (Ovsiankina)
  ([Ghibellini & Meier 2025, PDF](https://www.kog.psy.unibe.ch/e48276/e1785865/s41599-025-05000-w1_ger.pdf)).
  Rigby and Ryan use the idea to explain MMO quest logs that always show the next goal
  ([Psychology Today](https://www.psychologytoday.com/us/blog/mind-games/201303/the-zeigarnik-effect-and-quest-logs-8)).
* **How roguelites do it.** Hades advances its story on death, so every run leaves a thread open
  ([Inlander, Kasavin interview](https://inlander.com/culture/hades-writer-greg-kasavin-on-how-he-made-video-game-deaths-drive-a-feel-good-story-22725237)).
  Locked unlocks with a visible condition do the same.
* **Failure mode.** Too many open threads become a chore list; the same writer notes that making a plan
  for the goal removes the nagging ([Psychology Today](https://www.psychologytoday.com/us/blog/mind-games/201303/the-zeigarnik-effect-and-quest-logs-8)).

### 1.5 Goal gradient (speeding up near the finish)

* **What it is.** People work faster the closer they are to a reward.
* **Why it works.** Café customers bought coffee more often as their stamp card filled; a 12-stamp card
  with 2 stamps pre-filled was finished faster than a blank 10-stamp card, so *perceived* progress matters
  ([Kivetz, Urminsky & Zheng 2006, PDF](https://business.columbia.edu/sites/default/files-efs/pubfiles/1200/goalgradient.pdf)).
* **How roguelites do it.** Progress bars toward the next unlock; "3 of 5" collection counters; Vampire
  Survivors' long achievement list where even short runs earn currency
  ([GamesRadar on run length](https://www.gamesradar.com/games/roguelike/on-steam-alone-i-probably-have-3-000-hours-nobody-loves-vampire-survivors-more-than-its-creator-who-once-thought-nobody-would-play-it-for-more-than-two-hours-and-ironically-says-short-games-rule)).
* **Failure mode.** After the reward, motivation drops (post-reward reset); a bar that is always at 90%
  is a lie players learn to ignore.

### 1.6 Variable rewards (uncertain payoff)

* **What it is.** Rewards that come at unpredictable times and sizes.
* **Why it works.** Variable-ratio schedules make behaviour persistent and slow to extinguish
  ([Australian Senate report, psychology and loot boxes](https://aph.gov.au/Parliamentary_Business/Committees/Senate/Environment_and_Communications/Gamingmicro-transactions/Report/c03)).
* **How roguelites do it.** Shop and pack contents; rare editions; Balatro hides the score until the hand
  plays out, so you "watch the machine run" ([GMTK, Balatro's cursed design problem](https://gmtk.substack.com/p/balatros-cursed-design-problem)).
  Dicey Dungeons puts the randomness in plain view and makes it the thing you play with
  ([Game Developer, Dicey Dungeons](https://gamedeveloper.com/design/witch-craft-how-i-dicey-dungeons-i-balances-chance-and-predictability)).
* **Failure mode.** Paid randomness is the line into loot boxes (section 4). Unpaid, the failure is runs
  decided by luck; LocalThunk himself said Balatro has "a lot of randomness, possibly too much"
  ([Rogueliker interview](https://rogueliker.com/balatro-interview/)).

### 1.7 Loss aversion

* **What it is.** Losses weigh about twice as much as equal gains
  ([Kahneman & Tversky 1979, Prospect Theory](https://www.jstor.org/stable/1914185)).
* **How games use it.** Streaks: Duolingo says learners at a 7-day streak are 2.4 times as likely to come
  back the next day, and added Streak Freezes so a missed day does not wipe the streak
  ([Duolingo, how the streak builds habit](https://blog.duolingo.com/how-duolingo-streak-builds-habit)).
* **Failure mode.** A broken streak is a clean exit point for loyal users
  ([UX Collective, reframing streaks](https://uxdesign.cc/3-reframing-streaks-on-duolingo-5-ideas-for-a-more-healthy-and-flexible-approach-to-language-8fd89545771e));
  a survey of 859 streak designs found they mostly work through fear of losing
  ([Mobbin](https://mobbin.com/blog/streaks-are-about-losing-a-study-of-859-streak-designs)). Use gently or not at all.

### 1.8 Death that pays (making failure cheap)

* **What it is.** Losing still advances something, so the restart feels earned rather than punished.
* **Why it works.** Kasavin's goal for Hades was to take "the pain out of dying and having to restart"
  ([Game Developer](https://gamedeveloper.com/design/how-supergiant-weaves-narrative-rewards-into-i-hades-i-cycle-of-perpetual-death)).
  The team put special focus on the death moment because players see it so often
  ([VICE](https://www.vice.com/en/article/how-hades-made-a-genre-known-for-being-impossibly-hard-accessible)).
  Vampire Survivors: even aborted runs earn currency toward unlocks
  ([GamesRadar](https://www.gamesradar.com/games/roguelike/on-steam-alone-i-probably-have-3-000-hours-nobody-loves-vampire-survivors-more-than-its-creator-who-once-thought-nobody-would-play-it-for-more-than-two-hours-and-ironically-says-short-games-rule)).
* **Failure mode.** Permanent power upgrades make early runs trivial and turn skill into grind; Balatro
  carries over unlocks only, no power (reference doc, section 1.13).

### 1.9 Escalation and the "broken build"

* **What it is.** Numbers that grow faster than linearly, until the player's engine outruns the game.
* **Why it works.** Competence (1.1) made visible. A secondary analysis argues multiplicative effects are
  more memorable than additive ones ([saschb2b design notes, secondary](https://saschb2b.github.io/game-mechanics/games/balatro/design-tensions)).
* **How roguelites do it.** Balatro's Endless mode after Ante 8; Vampire Survivors' screen-clearing
  late game. Vampire Survivors' creator argues many RPGs end just as combat gets good, and roguelikes fix that
  ([GamesRadar](https://www.gamesradar.com/games/roguelike/i-felt-like-playing-30-hours-of-story-mode-was-actually-the-tutorial-too-many-rpgs-and-jrpgs-end-after-their-combat-really-gets-good-vampire-survivors-creator-says-which-is-where-the-roguelike-formula-is-so-great)).
* **Failure mode.** If every run breaks, nothing does. The broken run must be rare enough to be a story.

### 1.10 Fresh daily content and shared comparison

* **What it is.** One puzzle or seed per day, the same for everyone.
* **Why it works.** Wardle said the point is that everybody solves the same puzzle; a different word
  per player would not have caught on ([TechCrunch interview](https://techcrunch.com/?p=2256733)). The
  one-a-day limit creates scarcity and keeps sessions to about three minutes
  ([Wikipedia, Wordle](https://en.wikipedia.org/wiki/Wordle)). Slay the Spire's Daily Climb gives one try at a
  fixed seed ([Wikipedia](https://wikipedia.com/wiki/Slay_the_Spire)).
* **Failure mode.** "Play by appointment" is listed as a temporal dark pattern when missing it costs you
  ([Zagal, Björk & Lewis 2013](https://research.chalmers.se/en/publication/177148)).

---

## 2. Why Balatro is so sticky, and what imitators miss

* **The scoring is a show you wait for.** Chips and Mult count up card by card with rising sound, so a
  lucky multiplier "burns hotter" each step; the score is hidden until played
  ([GMTK](https://gmtk.substack.com/p/balatros-cursed-design-problem)).
* **Synergies the player discovers.** LocalThunk describes interlocking mechanics with "synergies that
  steer you in interesting directions", and says players find strategies he never did
  ([Rogueliker interview](https://rogueliker.com/balatro-interview/)).
* **Escalation by design.** The required score rises exponentially (reference doc 1.1), so a build must
  compound, and a compounding build feels broken in the good way.
* **Familiar input, unfamiliar game.** A poker pro credits it for leaving poker behind while keeping
  familiar hands ([GamesRadar](https://gamesradar.com/games/roguelike/after-an-unbeatable-year-for-balatro-we-asked-a-professional-poker-player-to-break-down-what-makes-the-indie-roguelike-so-good)).
  LocalThunk does not play poker and wanted no hit points, more like solitaire
  ([PC Gamer](https://www.pcgamer.com/i-dont-play-poker-at-all-says-solo-developer-who-made-the-poker-roguelike-i-cant-stop-playing/)).
* **Risk management as the meta-game.** The strategy is building something that "can't be easily
  countered" ([Rogueliker](https://rogueliker.com/balatro-interview/)). Boss Blinds are shown ahead so you can plan.
* **A fat collection.** 150 Jokers and unlock conditions give a long tail (reference doc 1.6, 1.13).
* **Touch port done properly.** Drag cards to zones, haptics on taps, every mechanic kept
  ([Engadget](https://www.engadget.com/gaming/balatro-is-an-almost-perfect-mobile-port-163050971.html);
  [Shacknews](https://shacknews.com/article/141549/balatro-mobile-impressions)).

**What imitators get wrong** (mostly opinion pieces, treat as informed opinion):

* Copying the loop or the poker surface, not the scoring engine
  ([GamesRadar, poker pro](https://gamesradar.com/games/roguelike/after-an-unbeatable-year-for-balatro-we-asked-a-professional-poker-player-to-break-down-what-makes-the-indie-roguelike-so-good);
  [itch.io dev comment](https://itch.io/post/12406928)).
* Bolting it onto another genre as a formula ([Lemmy thread](https://lemmy.nekusoul.de/post/1450106/4280034)).
* Leaning on random bonuses showing up instead of player-built engines
  ([PC Gamer, word roguelikes](https://www.pcgamer.com/games/roguelike/i-spent-2025-digging-through-all-the-word-game-roguelikes-flooding-steam-to-see-if-any-could-capture-balatros-magic-here-are-the-highly-scientific-results)).
* Publishers are now tired of the pitch, so sameness is a real risk
  ([GamesRadar](https://www.gamesradar.com/games/roguelike/subnautica-2-exec-is-tired-of-balatro-likes-says-devs-pitched-maybe-250-roguelike-deckbuilders-in-the-last-12-months/)).

**For Rulebreaker Bosses:** its difference from Balatro is HP, monsters that attack, and boss rules.
LocalThunk deliberately left HP out; this game puts it in. That is a fine identity, but it means losses
come from the monster's damage, not just a missed target, so the near-miss has to be shown in *both*
terms: "the boss had X left" and "you had Y HP left".

---

## 3. Mobile-specific needs

* **Session length.** GameAnalytics' 2025 benchmarks put the median mobile session at about 5 to 6
  minutes and top games at 8 to 9 ([GameDevReports summary](https://gamedevreports.substack.com/p/gameanalytics-mobile-gaming-benchmarks)).
  Marvel Snap aimed for about 3-minute matches because shorter games get played more often
  ([PocketGamer.biz, Brode](https://www.pocketgamer.biz/interview/82259/ben-brode-talks-marvel-snap-and-tragic-backstories/)).
  Dicey Dungeons runs are about 15 to 30 minutes ([PC Gamer review](https://pcgamer.com/dicey-dungeons-review)).
  **Implication:** a full run can be 15 to 25 minutes only if it splits into chapters of about 5 minutes
  that each end at a natural stop (a boss, a map).
* **Interruptibility.** Save after every step and resume on reopen. Hades also deliberately built
  narrative stopping points so players are not pressured ([GameDaily, Kasavin](https://www.gamedaily.biz/?p=588)).
* **One-hand play.** In Hoober's observation of 1,300+ people, 49% held the phone in one hand and 36%
  cradled it ([UX Matters](https://uxmatters.com/mt/archives/2013/02/how-do-users-really-hold-mobile-devices.php)).
  Main actions belong in the bottom half, in thumb reach.
* **First 60 seconds.** Put the most engaging mechanic first ([Unity, FTUE tips](https://unity.com/how-to/10-first-time-user-experience-tips-games));
  "get to the fun quickly" ([Roblox onboarding](https://create.roblox.com/docs/production/game-design/onboarding.md)).
  In one Supersonic case, up to a minute of unguided play caused churn ([Supersonic](https://supersonic.com/learn/blog/optimizing-ftue/)).
* **Retention benchmarks** (for calibration if the game ever has analytics): median D1 about 22%, D7 about
  4%; top 10% about 40% and 12% ([GameDevReports](https://gamedevreports.substack.com/p/gameanalytics-mobile-gaming-benchmarks)).
* **Notifications.** Apple: no promotional notifications without explicit opt-in, a settings screen to
  change it, never "Time Sensitive" for marketing, and no repeats for the same thing
  ([Apple HIG, managing notifications](https://developer.apple.com/design/human-interface-guidelines/managing-notifications.md)).
  This game is a web page/PWA; push needs explicit permission. **Recommendation: none.** A daily seed is
  enough of a reason to come back; a nag is not needed and costs trust.
* **Haptics.** Reviewers singled out Balatro mobile's light haptics on taps
  ([Shacknews](https://shacknews.com/article/141549/balatro-mobile-impressions)). Note: the web Vibration API
  works on Android Chrome but not on iPhone Safari, so treat haptics as an Android-only bonus.

---

## 4. Ethical lines (must stay true)

The game has no real money. Keep it that way. Definitions from Zagal, Björk and Lewis: a dark pattern is
used *intentionally* against the player's interest, in three groups: temporal, monetary, social
([Chalmers record](https://research.chalmers.se/en/publication/177148); [arXiv mobile study](https://arxiv.org/html/2412.05039v1)).

**Never add:**

1. **Any real-money purchase**, ads, or paid currency. Randomised paid rewards are what King and
   Delfabbro call predatory ([Massey University summary](https://www.massey.ac.nz/about/news/videogame-loot-boxes-similar-to-gambling/)).
   In-run packs bought with in-run gold are fine; they carry no outside value.
2. **Energy, timers or waits** that gate play, or "come back in 4 hours" (temporal pattern).
3. **Punishing streaks**: no streak that resets to zero with a loss-framed message. If a streak exists,
   it should only count up, never be "lost" (section 1.7).
4. **Daily FOMO that removes content**: a missed Daily Run must not cost unlocks or progress. Past
   dailies can stay playable for fun, unranked.
5. **Fake near-misses**: never show "so close" unless it is true and caused by the player's choices
   (section 1.3).
6. **Push notifications or guilt copy** ("Your hero misses you"). Apple forbids promotional pushes
   without opt-in anyway ([Apple HIG](https://developer.apple.com/design/human-interface-guidelines/managing-notifications.md)).
7. **Social pressure**: no friend invites for rewards (the "social pyramid scheme" pattern,
   [Zagal et al.](https://research.chalmers.se/en/publication/177148)). The leaderboard should stay opt-in
   to post (it already asks for a name, `src/main.ts` near line 520).
8. **Hidden odds that change to keep you playing** (rubber-banding the shop or packs after losses).

Vampire Survivors' creator left mobile gambling work and used its feel (big payouts, bright effects)
without any of its money
([PC Gamer](https://pcgamer.com/vampire-survivors-saved-its-creator-from-working-on-mobile-gambling-games)).
That is the model: gambling's sensations, none of its economics. Wardle's stance is the other model:
nothing shady with your data or your eyeballs ([TechCrunch](https://techcrunch.com/?p=2256733)).

---

## 5. Checklist for Rulebreaker Bosses (22 criteria)

What the game already has, from the files: one-tap Again with the same hero, mode and Oath
(`src/main.ts:920`), a death recap with the killer's HP left, best throw and the nearest build family
(`src/main.ts:894`), feats and Codex points that unlock items (`src/main.ts:476-511`), Oaths 1 to 5
(`src/main.ts:498-503`), a Daily Run with one seed per date and best result kept (`src/main.ts:513-515`), run
score and rank D to SS, and an online top-10 per mode. Bot median run (Normal, family bots) is 34 turns
(throws plus discards) with 9.0% wins for the Tide family
(`production/qa/bot/round-21-heldout-normal.md:9`). No `navigator.vibrate` or notification code was found
in `src/main.ts`.

"Bot" = `npx tsx tools/bot/run.ts`; "Play" = the headless-browser script in the brief; "Shot" = a retained
screenshot in `production/qa/evidence/round25/`.

| # | Criterion | Mechanism | How to check in this game |
|---|---|---|---|
| 1 | A fresh player's first scored throw happens within 60 s of opening the page. | First session | Play: new profile, time from load to the first damage number (count `step()` frames at 60 fps). Pass at 60 s or less. |
| 2 | The first throw of the first run shows a visible build-up (card by card, then hand mult, then total). | Spectacle | Shot: three frames during the first throw. Pass if the total is visibly assembled, not shown at once. |
| 3 | Big throws are louder than small ones on a sliding scale, not one threshold. | Spectacle, escalation | Play: log the effect tier for throws of 100, 1,000, 10,000 damage (round-15 hit-stop code). Pass if 3 distinct tiers. |
| 4 | A median full run takes 25 min or less, and each map takes 8 min or less. | Session length | Play 3 real runs with a stopwatch; bot median turns x measured seconds per turn. Pass on both limits. |
| 5 | Closing the tab mid-fight and reopening resumes the same fight with the same hand. | Interruptibility | Play: reload in a fight, compare `state.fight.slots` before and after. |
| 6 | Every primary action (throw, discard, pick card, continue) is in the bottom 45% of the 640-px canvas. | One-hand play | Shot of the fight, reward and shop screens; measure button y. |
| 7 | Restart after a loss is one tap and reaches the first fight in 3 taps or fewer. | Cheap restart | Play: count taps from the loss screen to the first throwable hand. |
| 8 | The loss screen states a true near-miss whenever one happened: boss HP left as a percentage and how many "best throws" it needed. | Near-miss (true only) | Bot: share of boss deaths with boss at 25% HP or less (round 19: 45%). Play: shot of a boss death; check the numbers against `state.fight.mon.hp`. |
| 9 | The loss screen names one concrete next step (the missing item of the nearest family, or the next feat). | Unfinished business | Shot of 5 loss screens; pass if each names a specific item or goal. Already partial (`deathRecap().missing`). |
| 10 | Every loss moves at least one visible bar (Codex points, feat progress, best score), shown with a "next unlock in N" counter. | Death that pays, goal gradient | Play: new profile, lose a run; shot of the loss screen. Pass if a bar visibly moves and the next unlock is named. |
| 11 | A new player gets their first unlock (item, hero or feat) within the first 3 runs. | Goal gradient, first session | Bot: greedy policy on a fresh profile, 200 seeds; median runs until the first Codex point. Pass at 3 or fewer. |
| 12 | At least 1 in 5 runs on Normal contains a "broken" throw: 10x the current monster's max HP or more. | Broken build | Bot: add a stat for throws at 10x monster HP or more; report the share of runs with at least one. |
| 13 | No single family wins more than 2x the median family's win rate. | Autonomy, variety | Bot: `--policy families --mode normal`, 300 held-out seeds (round 21 range 7% to 22%). |
| 14 | At least 80% of deaths come after a visible threat (countdown shown at 1, or a boss rule shown in advance). | Fairness, competence | Bot: tag each death with the countdown shown on the previous turn. |
| 15 | A rare event (rare pack, shiny card, first build discovered) has its own sound and screen moment, and happens in at least half of runs. | Variable reward | Bot: count rare events per run; Shot: each rare event's banner. |
| 16 | After a win there is something bigger to chase in the same session (Endless, next Oath, or a higher rank). | Escalation | Play: win a run with `unlock=all`; shot of the win screen. Pass if a next goal is offered with one tap. |
| 17 | The Daily Run is the same seed for every player on a date, and the result can be copied as a short text grid with no personal data. | Daily, relatedness | Play: two profiles, same date, compare the first map; check a "copy result" output. |
| 18 | Missing a Daily costs nothing: no lost streak, no lost unlock. | Ethics | Play: set the system date forward 2 days; check that nothing is reduced. |
| 19 | The title screen shows one "today" line: the Daily's state and the next goal. | Come back tomorrow | Shot of the title on a fresh day and after a played Daily. |
| 20 | Haptic tick on card select and a stronger pulse on big throws, on Android, with an off switch. | Feedback | Play on Android Chrome or check for `navigator.vibrate` calls behind a setting. |
| 21 | No real money, ads, timers, energy, push notifications or guilt copy anywhere. | Ethics | Grep `src/` for `Notification`, `PushManager`, `setTimeout` gating play, purchase or ad SDKs; read all player-facing strings. |
| 22 | Posting to the leaderboard stays opt-in; the name filter blocks abuse. | Ethics, relatedness | Existing `tests/unit/leaderboard.test.ts`; play: a run ends without posting unless the player confirms. |

---

## 6. Ranked: the 10 mechanisms most likely to add pull to THIS game

Ranked by expected pull for what the game already has (Again, recap, Codex, Oaths, Daily, ranks,
leaderboard) and what it lacks.

1. **Scoring spectacle, card by card.** The round-18 rubric found no chip-by-chip count-up to a big
   total, and Balatro's hook is watching the machine run (section 2). Highest pull per cost; touches only
   the view. Checklist 2, 3.
2. **A visible next-unlock bar on every loss screen.** The Codex exists but a loss does not say
   "2 more points to unlock X". Goal gradient (1.5) plus death that pays (1.8). Checklist 10.
3. **First unlock within 3 runs.** Heroes unlock with wins and greedy bots win about 5% on Normal
   (round 21), so a new player can go many runs with nothing new. Make the first Codex points easy feats.
   Checklist 11.
4. **True near-miss framing at the boss.** Already partly built (`deathRecap`); make it lead the loss
   screen when the boss was at 25% HP or less, which is 45% of boss deaths. Must stay truthful (1.3).
   Checklist 8.
5. **A post-win chase.** Endless (bosses repeat with stacking rules, score keeps climbing) or a one-tap
   "next Oath". Balatro's Endless is where broken builds live (1.9). Checklist 16.
6. **Daily Run made social.** Copyable result grid (score, rank, boss reached) like Wordle (1.10), plus
   today's line on the title. No streak penalty. Checklist 17 to 19.
7. **Measured and capped run length.** Unknown today in minutes. If a full run is over 25 minutes,
   chapters at each boss with a clean stop. Checklist 4, 5.
8. **Rare-event moments.** Make rare packs, shiny cards and first builds land as events, about once
   every other run (1.6). Checklist 15.
9. **"Broken" throw ladder.** Feats at 10k, 100k, 1M in one throw, with tiers of spectacle; the existing
   feat stops at 10k (`src/main.ts:506`). Checklist 12.
10. **Android haptics.** Cheap; adds feel to every tap. iPhone web cannot vibrate. Checklist 20.

Not recommended: streaks that can be lost, push notifications, timed events, or anything bought.

## What I did not do

I did not play the game, take screenshots or run the bot for this file; the game facts come from
`src/main.ts`, the round-21 bot report, the round-18 rubric and the design log. Several sources are
press summaries of talks I could not open (GDC Vault is members-only), and are marked as secondary.
