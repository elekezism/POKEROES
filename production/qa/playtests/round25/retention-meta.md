# Round 25 review: retention and meta progression (phone)

Lens: why a player comes back tomorrow, next week and next month. Reviewer file: `retention-meta`.

## What I did

- Read the meta code in `src/main.ts`: profile and unlocks (452-475), Codex and feats (476-511), Daily Run (513-515), scores and the online board (517-604), `startRun` (606-623), end screens (894-924, 1386-1428), saves and resume (1086-1106), title, select, Codex, Scores and world scenes (1162-1360). Also `src/online.ts` and `server/leaderboard/index.ts` and `verify.ts` (Daily board keys only).
- Played in headless Edge at 390x844 on a **fresh profile, no `?unlock=all`**: the title, hero select, one full Normal run to its loss screen (my scripted player lost at the first boss), Scores (K), the online board (O; Normal and Daily tabs, read only, nothing posted), the Codex, the Daily Run, a reload in the middle of a Daily fight and Continue, and a Daily run finished after a resume. I also loaded a profile with one Knight win to see the select screen after a first unlock. Scripts are in the scratchpad (`retention-meta/play.mjs`, `daily.mjs`).
- Bots: `npx tsx tools/bot/run.ts --policy all --mode normal|brutal|hell --seeds heldout --quiet` (3,600 runs per mode). The results match `production/qa/bot/round-21-heldout-*.json` exactly, as expected, since rounds 22-24 did not change the rules. I worked out per-hero win rates and the turns in winning runs from the JSON records.
- **Not tested:** a real human win (my scripted player never won, so I saw no Victory screen, no unlock banner and no name prompt live; I read them in code). Oath selection after a win (code only). Posting to the board (not allowed). Days 7 and 30 in real time (estimated from bot rates). iOS Safari storage eviction. The service-worker update path.

Screenshots: `production/qa/playtests/round25/shots/retention-meta/`.

## Every reward a player can earn across runs, and when

| Reward | Earned by | Code | When a typical player gets it (estimate) |
|---|---|---|---|
| Hero 2-5 (Vexa, Morwen, Gorr, Lucky Sal) | A win with the **previous** hero, in any mode (a strict chain) | `heroUnlocked` main.ts:468 | Rogue after about 10-14 runs; Gambler after about 40-75 runs (table below) |
| Brutal mode | A Normal win with **all five** heroes | `modeUnlocked` main.ts:469-473 | about 55 runs (family-level play) to 108 (greedy-level play) |
| Hell mode | A Brutal win with all five heroes | same | about 145 runs at family-level play; never for a greedy-level player (greedy Gambler: 0/60 on Brutal) |
| Oath 1-5 per hero and mode (75 rungs) | A win at Oath N unlocks N+1 for that hero and mode | `oathAvailable` main.ts:501 | Only after wins, so it starts at the same point as hero 2 |
| 10 locked Codex items | 1 Codex point each; points come from new build families (10), feats (6), and hero-mode wins (15) | `codexPoints`, `lockedItems` main.ts:479-480; `CODEX_LOCKED` data.ts:32 | Fast: my first, losing run gave 1 point, and a second, short Daily run gave another. All 10 items are open by about run 8-15, almost all from builds |
| Feats (6) | Named goals: a 10,000 throw, reach map 3, two builds, 3 Rites, a Brutal win, an Oath 3 win | main.ts:504-511 | 3 of them within the first ~10 runs; the Brutal and Oath 3 feats much later |
| Best results table | Furthest map per hero and mode | `recordBest` main.ts:581 | Every run |
| Run score and rank (D-SS) and personal top 10 | Every finished run | `recordScore` main.ts:562 | Every run. A Normal win is almost always S (bot wins score 12.6k-16k); SS needs Brutal or higher |
| Daily Run best | A Daily attempt (any number of retries) | `recordBest` main.ts:585 | Every day |
| Online top 10 (Normal, Brutal, Hell, Daily) | A **win** that beats 10th place | `recordScore` main.ts:572; server verify | Only after a win |

**Bot win rates (held-out seeds 1,000,000-1,000,299, 60 runs per hero per policy)**

| Mode | Greedy (no plan) by hero K/R/W/B/G | All 10 family bots, averaged, by hero | Best family (Fangs) by hero |
|---|---|---|---|
| Normal | 7 / 7 / 3 / 7 / 3 % | 9.8 / 15.2 / 8.7 / 9.2 / 6.2 % | 18 / 30 / 18 / 28 / 17 % |
| Brutal | 5 / 5 / 3 / 5 / **0** % | 5.5 / 10.8 / 5.0 / 5.5 / 3.8 % | 12 / 23 / 15 / 15 / 10 % |
| Hell | 3 / 0 / 0 / 0 / 2 % | 1.3 / 2.2 / 0.2 / 0.3 / 0.2 % | 3 / 8 / 0 / 2 / 0 % |

**Expected runs to each unlock** (the sum of 1/p along the chain; a person reading the screen plays somewhere between greedy and the family bots, and a good player is near Fangs):

| Unlock | Greedy-level | Family-average | Fangs-level |
|---|---|---|---|
| Rogue (win with Knight) | 14 | 10 | 6 |
| Witch | 28 | 17 | 9 |
| Brute | 61 | 28 | 15 |
| Gambler | 75 | 39 | 18 |
| Brutal (Gambler win) | 108 | 55 | 24 |
| Hell (5 Brutal wins) | never in practice | about 146 | about 60 |

The odds of **no unlock at all after 10 runs** (no Knight win) are 48% at greedy level and 36% at family-average level.

**Run length.** Winning bot runs take a median of 35-47 turns (27-34 throws plus discards) over 27 rooms (3 maps x 9 rows, `mapRows` 9). The animation per throw is `arcHang` 0.35 s + `cardFly` 0.2 s per card + `stepTime` 0.15 s per scoring step + 0.12 s (main.ts:757-773, config.json:231-233), about 2.5-3 s for five cards, plus about 0.5 s for the monster's attack. Discards take 0.25 s. Add a phone player's think time of about 7 s per throw and 3-4 s per discard, and about 10 s per room for the map, rewards and shop: a **win takes about 11-14 minutes** and a typical loss (median 12 kills) about **6-9 minutes**. That fits one phone session, and save after every step covers a session that is cut short.

## 1. What hooks now

1. **Save and resume is solid.** After a reload in the middle of a fight, Continue put me back in the same fight with the same HP (66/70), monster HP (80/110) and hand (`14-title-continue.png`, `15-resumed.png`). For a phone game that is cut off by calls and notifications, this matters more than any unlock.
2. **The loss screen sells the next run.** "The Gatewarden had 1232 / 3185 HP left. You took 61%. 2 more throws like your best would have won", the rank badge, "New best score!", and a one-tap "Again" (`05-run1-end.png`; `endPanel` main.ts:1386).
3. **The Codex gives early drip.** The first build discovered unlocked an item in run 1 ("1 Codex point. Next unlock: Mirror Shard", `10-codex.png`). Builds 1 of 10 and feats 0 of 6 are visible goals.
4. **Hero select shows what is locked and how to open it** ("Win a run with Ser Brannoc to unlock", `02-select-fresh.png`). After one win the next hero appears with a different ability (`22-select-after-one-win.png`).
5. **The online board is nearly empty, which is a hook while it lasts.** Normal has one entry (S, 15,978) and the Daily board is empty (`08-online-normal.png`, `09-online-daily.png`). Any player's first win gets a place.
6. **Nothing is manipulative.** There is no money, no energy, no timer that takes something away, no streak to lose, no ads. The Daily is optional and keeps your best. The name window opens only on a qualifying win and can be dismissed. Keep it that way: see recommendation 10.

## 2. What breaks the hook (worst first)

1. **Every unlock hangs on wins, in one chain, and wins are rare.** Heroes 2-5 each need a win with the one before (main.ts:468), Brutal needs all five (main.ts:472), and Oaths need wins. At realistic win rates of 5-15%, a third to a half of players have unlocked nothing after 10 runs. A typical player needs about 40-75 runs (8-15 hours) to see the fifth hero. The weakest links are the Witch and the Gambler (3% for greedy play). A new player's week-one goal list is one item long ("win with the Knight"), and losing is the usual result.
2. **The Daily Run is broken in four ways, and it is the main day-7 reason to return.**
   - *A resumed Daily is not counted as a Daily.* `state.daily` is not saved, so after a reload or Continue, `recordBest` does not update the Daily best (main.ts:585) and the score entry is saved with `daily: false` (main.ts:566). Reproduced: an uninterrupted Daily saved `daily {best: 0}` and an entry with `daily: true`; the same Daily after a reload and Continue saved no `daily` and `daily: false` (`daily.mjs` output; `20-daily-after-resume-end.png`). On a phone, interrupted runs are normal.
   - *Not everyone plays the same Daily.* `startRun` passes the player's own locked items (main.ts:615-616), so a new player's Daily is missing 10 items that a veteran's has, on the "same" seed. Run origin seen: `locked: [die, mirror, ... nullstone]`.
   - *Local date against UTC.* The client's `todayKey` uses the local date (main.ts:514) for the seed and `origin.daily`. The board view and the "does it qualify" check ask for `board=daily`, which the server reads as the **UTC** date (`server/leaderboard/index.ts:33`), but a post goes to `daily-<local date>` (`verify.ts:73`). East of UTC after local midnight, the board you see is not the board you post to. This comes from reading the code; I did not post to test it.
   - *Wins only, unlimited retries.* The Daily board takes only wins (round 23), so it is empty on most days (`09-online-daily.png`; a Normal win rate of 5-15%). Retries on the same seed are unlimited, so the board rewards learning the seed by heart, not one good attempt.
3. **The end screen shows no meta progress.** After a loss, which is about 85-95% of runs, it shows the run but not "+1 Codex point, next unlock: Mirror Shard", or "Rogue: win with Ser Brannoc (best: map 1)", or what an Oath would open (`05-run1-end.png`). The unlock text exists only on a win (`win()` main.ts:902). The Codex and its progress sit two screens away.
4. **The Codex runs dry early.** Its 10 locked items open by about run 8-15, almost all from builds discovered. After that, points buy nothing, and feats are only 6. There are no cosmetics and no per-hero goals. Between Codex exhaustion (~run 12) and Brutal (~run 55), the only new things are heroes, and each one is gated by a win.
5. **The Daily's status is hidden on a phone.** "Today's best: none yet / map 2 / won" lives only in the Daily button's tooltip (main.ts:1197), which needs a hover or a long press. The title looks the same before and after today's Daily (`01-title-fresh.png` against `21-title-after-resumed-daily.png`). There is no "new Daily in 5 h".
6. **Ranks flatten at the top on Normal.** Almost every Normal win is S (bot wins 12.6k-16k; S is 12,000; SS 20,000 needs a Brutal win or better). The personal Scores screen is a single list mixing losses (`07-scores.png`), with no per-hero bests. For a mid-level player, "beat my best" becomes "win again".
7. **The Hell ladder top is a lottery.** Best family 2.7%, Witch, Brute and Gambler 0-0.3%. Five Hell wins with Oaths is not a goal a person can plan for. That is acceptable as an apex, but it should not be the only long goal.
8. (Outside my lens, one line) My simple scripted player got stuck against Greedy ("throw exactly 5") when it held fewer than 5 cards it wanted to throw (`17-daily-end.png`). A real player can throw any 5, so this is my script's limit, not a bug.

## 3. Recommendations (ranked)

1. **CHANGE: Fix the Daily so it is one fair run per day.** *Problem:* resumed Dailies are lost; players play different item pools; the board reads a different date than it posts to (break 2). *Design:* (a) read the Daily flag from `runOrigin.daily` in `recordBest` and `recordScore` instead of `state.daily` (it already survives a resume through `rb.run`); (b) start the Daily with `locked = []` (every item open) for everyone, which `verify.ts:67` already accepts; (c) use the UTC date for `todayKey` in Daily code, matching `server dateKey`, and show "Daily resets in 5 h 12 m" in local time. *Effect:* the Daily becomes the same contest for everyone, and phone interruptions no longer erase it. *Cost:* S. *Risk:* low. Redeploy the Worker together with the game (round 22 rule); a Daily started before the update may fail to post that day.
2. **CHANGE: Unlock heroes by progress as well as wins.** *Problem:* half of players unlock nothing in 10 runs (break 1). *Design:* hero N+1 unlocks at the first of (a) a win with hero N, or (b) Codex points of 2 / 4 / 7 / 10 for the Rogue / Witch / Brute / Gambler. Show both paths on the locked card: "Win with Ser Brannoc, or reach 2 Codex points (1/2)". *Effect:* on bot discovery rates, the Rogue opens by about run 2-4 and all five heroes by about run 12-20 for most players, which gives variety while they learn to win. Wins still open them sooner. *Cost:* S (`heroUnlocked`, `lockText`, one test). *Risk:* a new player meets the weaker heroes earlier (the Gambler wins 3-6%). Mitigate by keeping the Knight as the default pick.
3. **ADD: A "Progress" block on both end screens.** *Problem:* losses show no meta gain (break 3). *Design:* one panel line or two above "Again": "+2 Codex points (3/10): unlocked Mirror Shard. Next: Scatter Shot at 4." and "Next hero: Vexa: win with Ser Brannoc (your best: map 1, Gatewarden at 39%)". On a Daily: "Daily: map 1, today's best: map 2". Use the data that already exists (`codexPoints`, `checkDiscoveries`' `got`, `recordBest`). *Effect:* every loss pays visibly, which is the strongest day-1 return reason. *Cost:* S. *Risk:* a busier end panel on a 360x640 canvas. Drop "Monsters slain" to make room.
4. **CHANGE: Score the Daily board on first attempts, wins and losses alike.** *Problem:* the Daily board is empty most days, and retries reward memorising the seed (break 2). *Design:* the first finished Daily attempt per device per day is "ranked" and goes on the board by score, won or lost (the Worker accepts `notwin` for `daily-*` boards only). Later attempts are labelled "practice" and kept locally. Show "#14 of 37 today" (the Worker counts that day's rows; keep the top 10 visible plus your own place). *Effect:* the Daily board has entries every day, and a 7%-win-rate player still has a rank to beat. *Cost:* M (Worker rule, a per-day device hash, client label). *Risk:* more posts; the rate limit already exists. "First attempt" can be dodged by clearing storage; the board is for fun (round 22 note), so that is acceptable.
5. **ADD: Today's Daily status on the title.** *Problem:* status hidden in a tooltip (break 5). *Design:* a line under the Daily button: "Daily: not played" (highlighted), "Daily: map 2", "Daily: won ✓", plus "New Daily in 5 h". No streak count and no penalty for missing a day. *Effect:* a visible reason to tap the game open each day. *Cost:* S. *Risk:* none.
6. **CHANGE: Loosen the mode gates.** *Problem:* Brutal at about 55-108 runs, Hell at about 146 or never (break 1). *Design:* Brutal unlocks after Normal wins with **any 3 heroes**, Hell after Brutal wins with any 3. Keep "all five" as a Codex feat ("Win Normal with every hero"). *Effect:* Brutal around run 25-45 at family-average play, with the SS rank and the score multiplier as new targets. *Cost:* S. *Risk:* this changes a rule the owner set ("The owner's modes and their unlock rules stay as they are", rubric round 18 line 233). **Owner decision.** If it is declined, recommendation 2 alone eases the hero half.
7. **ADD: A second Codex tier of goals and rewards.** *Problem:* the Codex is empty by about run 12 (break 4). *Design:* 15 per-hero feats (for each hero: reach map 3, win, rank S) and 5 score feats (first A, first S, first SS, 25,000 total, 10 builds). Each feat earns a cosmetic made with the existing parts-based maker (`src/art/maker.ts`): a palette swap per hero for a win, a gold trim for an Oath 3 win, a card back for Codex 20/30/40. Cosmetics only, never power. *Effect:* about 30 more goals that bridge runs 12-60, and players can show off on the online board (it already shows the hero; add the palette). *Cost:* M. *Risk:* art time; keep the swaps to 2-3 per hero.
8. **ADD: A weekly challenge seed with a fixed twist.** *Problem:* after a week, the Daily is the only shared goal, and it is always Normal. *Design:* one seed per ISO week with a fixed hero, a fixed Oath (2), and one named twist chosen from existing rules (for example, every boss is Armored, or Fangs items in the first shop). Its own board, scored by the first attempt, open from day one (no unlock needed). *Effect:* a day-7 and day-30 reason with no new systems. It also shows new players heroes they have not unlocked. *Cost:* M (a board key, a seed rule, one title button). *Risk:* one more screen on the title; put it as a tab on the Daily button.
9. **CHANGE: The Scores screen shows bests by hero and mode.** *Problem:* one mixed top-10 list, and Normal wins are all S (break 6). *Design:* tabs All / Knight / Rogue / ... with the best score, the best rank and the best map per mode, merged with the Codex "Best results" table. Add a rank above SS for Normal play only by score (for example "SS" at 18,000 on any mode, so a high-HP Normal win with two builds can reach it). *Effect:* "beat my Vexa best" is a goal a losing player can reach. *Cost:* S-M. *Risk:* retuning rank thresholds changes old ranks shown on the board. Recompute them on display only.
10. **Keep out (a guard, not a feature): no streaks with penalties, no timers that take something away, no real money.** *Problem:* recommendations 4, 5 and 8 add daily and weekly beats, and those are the usual way into manipulative designs. *Design:* write into `design/game-brief.md` that a missed Daily costs nothing, that there are no streak counters that reset, no energy, no purchases, and no notifications by default. *Effect:* the game stays honest while gaining return reasons. *Cost:* S. *Risk:* none.

## Return reasons at day 1, day 7 and day 30 (after the fixes)

- **Day 1 (after 1-3 runs):** today it is "win with the Knight" (about 10 runs away) and a Codex item or two. With recommendations 2, 3 and 5 it becomes "Vexa is 1 Codex point away", today's Daily line on the title, and a visible "+1 point" after every loss.
- **Day 7 (after ~10-20 runs):** today most players have 1-2 heroes, an empty Codex tier and a Daily board with nothing on it. With recommendations 1, 4, 7 and 8: all heroes playable, a ranked Daily place every day, a weekly seed, and per-hero feats.
- **Day 30 (after ~40-60 runs):** today a good player reaches Brutal and Oaths, and an average one is still opening the Gambler. With recommendations 6, 7 and 9: Brutal/SS for most players, Oath ladders, cosmetics, and the weekly board. Hell remains the apex lottery, which is fine.
