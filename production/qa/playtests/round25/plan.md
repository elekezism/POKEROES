# Round 25: what to add, remove and change to make Rulebreaker Bosses more hooking

Combined from five reviews in this folder: `research.md` (what hooks players, with sources),
`first-session.md` (a new player, 3 runs, no unlocks), `veteran-depth.md` (build depth, bots on all
modes, 2 runs), `game-feel.md` (frame-by-frame throws, hits and deaths), `retention-meta.md`
(unlocks, Daily, leaderboard, return reasons). Each item names the reviews that raised it.
Cost: S = under a day, M = one to three days, L = more.

## The five things holding the hook back

1. **The best moment is flat.** A 120-damage throw and a 34,440-damage throw look and sound almost
   the same (number 28 px vs 34 px, same shake, same particles, same 209 frames). The exact damage
   is printed before you throw, so the count-up has no suspense, and it happens 200 px away from the
   monster. (game-feel; research #1)
2. **Nothing new for the first 10+ runs.** Every hero and mode needs a win, one after another, at
   5-15% win rates. About 36-48% of players unlock nothing in 10 runs; the fifth hero takes about
   39-75 runs, Brutal about 55-108, Hell about 146. The loss screen shows no progress. (retention,
   first-session; research #2, #3)
3. **Some deaths feel unfair.** Fog never turns cards back face up, so after 4-5 throws the whole
   hand is face down (confirmed at `src/game/engine.ts:352`; it caused 2 of 3 new-player deaths).
   A 700 HP elite can be room 3 on map 1. From map 2, one monster hit can exceed the hero's whole
   HP (146 vs 65), so healing and defence stop mattering. (first-session, veteran)
4. **Bosses are not fights.** All three bosses met in play died to the first throw, so their rules
   never acted. (veteran)
5. **The Daily Run is broken.** A reloaded Daily is not recorded as a Daily (reproduced); each
   player's locked items change the run; the board reads a different date than it posts to; only
   wins count, so the board is usually empty. (retention)

## The plan, in order

### Tier 1: fix what feels unfair or broken (all S)

| # | Type | Change | Raised by |
|---|---|---|---|
| 1 | CHANGE | **Fog caps face-down cards at 2 in hand**, instead of fogging 2 more on every draw. Rule text: "2 of your cards are always face down". | first-session |
| 2 | CHANGE | **Fix the Daily:** record from `runOrigin.daily` so a resumed Daily counts; start every Daily with no locked items; use one date (UTC) everywhere. | retention |
| 3 | CHANGE | **No elite before row 4 on map 1**, and mark elites on the map (horned skull, "Big" tag) with their rules shown for the selected room. | first-session |
| 4 | CHANGE | **Cap one monster hit at 55% of the hero's max HP** (bosses 70%), so a death takes two hits and healing and defence items matter. Re-tune with the bots. | veteran |

### Tier 2: the biggest hook gains

| # | Type | Change | Cost | Raised by |
|---|---|---|---|---|
| 5 | CHANGE | **The score climb at the monster:** a points box and a mult box under the monster's HP bar that pop on each step; then they slide together and the damage counts up. Steps speed up as they go (0.15 s, then x0.85 each, down to 0.06 s). | M | game-feel, research |
| 6 | CHANGE | **Hits scale with the throw:** size, shake, particles, sound and hitstop scale with damage / monster HP. A kill gets 0.12 s of hitstop; a boss kill a slow-motion beat; the hero's death a hitstop, a desaturate and a sound on the blow. | S | game-feel |
| 7 | CHANGE | **Hide the exact damage before the throw** and show a ghost bar on the monster's HP bar instead, so planning still works but the number is a reveal. *Owner's call.* | S | game-feel |
| 8 | CHANGE | **Earlier unlocks:** hero N+1 unlocks on a win with hero N **or** at 2 / 4 / 7 / 10 Codex points; the second hero also on the first Gatewarden kill. *Owner's call: changes your unlock rule.* | S | retention, first-session, research |
| 9 | ADD | **Progress on every end screen:** the cause of death in one line ("Fog hid 9 of your cards"), how close you were (true numbers only), points gained and the next unlock ("Vexa: 1 Codex point away"). | S-M | first-session, retention, research |
| 10 | CHANGE | **Boss phases:** at 66% and 33% HP a boss stops taking damage past that line and gains its next rule, so every boss takes at least 3 throws and shows its rules. Boss HP down about 25% to keep run length. | M | veteran |

### Tier 3: depth and reasons to come back

| # | Type | Change | Cost | Raised by |
|---|---|---|---|---|
| 11 | CHANGE | **Daily ranks first attempts, won or lost**; later tries are practice. Today's status on the title ("Daily: not played", "New Daily in 5 h"). No streaks. | M | retention, research |
| 12 | CHANGE | **Defence that scales:** Ironskin, Vampire and Thornmail grow with the map, so the Thornwall family can win past map 1 (now 5.3% / 1.0% / 0% on Normal / Brutal / Hell). | S | veteran |
| 13 | CHANGE | **Rewards that fit the build:** of the 3 hands offered, at least one is a hand your family or hero levels. | S | veteran |
| 14 | ADD | **A late gold sink** in the shop (an extra item slot once a map, level a hand of your choice, remove a card), since runs die with $70-186 unspent. | M | veteran, first-session |
| 15 | CHANGE | **Score the big hit:** best-throw points on a log scale, and a per-mode "Biggest hit" board. SS becomes reachable on Normal but rare (0% of bot runs now). | S | veteran, research |
| 16 | ADD | **Learn poker in the first 3 runs:** a faint outline on the best hand you hold, and a 5-card example per hand in Hand levels. Raise the 47 text calls at 7-9 px. | M | first-session |
| 17 | ADD | **A game speed setting** (1x / 1.5x / 2x), with a tap fast-forwarding at 4x; cut `arcHang` 0.35 -> 0.2 s. A throw drops from 2.6 s to about 1.8 s. | S-M | game-feel, first-session |
| 18 | ADD | **A weekly seed** with a fixed hero, Oath 2 and one twist, on its own board; and a second Codex tier of per-hero feats that unlock cosmetic outfits made with the maker. | M-L | retention |
| 19 | CHANGE | **Loosen the mode gates:** Brutal after Normal wins with any 3 heroes, Hell after Brutal wins with any 3. *Owner's call: changes your rule.* | S | retention |
| 20 | ADD | **Legendary items per hero** unlocked by Oath wins, for a long chase and new broken builds. | L | veteran |

### Remove

- **Hourglass** from the item pool (rarely matters; check Hell first). (veteran)
- **The exact damage number before a throw** (item 7, owner's call).

### Keep out

No real money, no streaks that reset, no energy or timers that take something away, no push
notifications, and near-miss messages only when they are true. (research, retention)

## Decisions only the owner can make

1. Hide the exact damage before a throw (item 7)?
2. Change the unlock rules: heroes by Codex points or a first boss kill (item 8), and Brutal/Hell
   after 3 heroes instead of all 5 (item 19)?
3. Boss phases (item 10): bosses become longer fights with damage caps per phase.

## Not tested by anyone

Sound by ear, a real phone, Oaths, Hell by hand, posting to the online board, three of the five
heroes by hand. None of the proposed numbers have been run through the bots yet; each change gets a
bot check (tuning seeds, then held-out) before it ships, as in earlier rounds.
