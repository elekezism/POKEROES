# Round 25 review: first session (a new player on a phone)

Lens: the first 60 seconds, the first run, onboarding, how clear the rules and UI are, the first loss,
and whether a new player starts a second run.

## What I did

- Built nothing and edited nothing. I played the local single-file build (`dist-single/index.html`)
  at 390x844 with touch on, **without `?unlock=all`**, Ser Brannoc on Normal (the only hero open on
  a fresh save).
- **Run 1, seed 11.** I played the first fight by hand: I read each screen, raised a pair, then a
  straight. A beginner-style script played the rest of the run. It took the best visible poker
  hand, discarded when it only had High Card or a weak Pair, took the room the game highlights,
  bought the first items it could afford, and levelled the hand it threw most. Died on map 2,
  fight 12 (Web Mother, Weary), with **$71 unspent**.
- **Run 2, seed 23.** Same script. Died on map 2, fight 10 (Ghoul, Fog), with the whole hand face
  down.
- **Run 3, seed 42.** Same script, but it also heals in the shop. Died on **map 1, room 3** (Crypt
  Ogre elite, Fog + Thorned) after 53 s of play.
- Logs and scripts are in my scratchpad folder, not in the repo.
- I checked one rule against the engine directly (Fog; the script is in the scratchpad) and ran the
  bot: `--policy random,greedy --hero knight --seeds 0-299`.
- Screenshots: `production/qa/playtests/round25/shots/first-session/`.

**What I did not test:** a real phone, sound, holding a finger down to read a tooltip (headless
touch did not open them), winning a run, any other hero, Brutal or Hell, casting a Rite, card
packs, the relic room, the Daily run, or the online board.

## What hooks now

1. **The start is fast.** Begin, Start, then tap a room: 3 taps and about 5 s to the first hand
   (`01-title.png`, `02-select.png`, `03-map.png`, `04-fight-first.png`). My first fight was
   9 inputs: raise 2 cards, Throw, raise 5 cards, Throw.
2. **The fight screen is honest about the threat.** The header says it in words: "Attacks after
   your next throw for 5" and "Leech: Heals itself when it hits you". The sword badge on the
   monster shows the countdown. I understood each monster's rules before they hurt me in every
   fight (`04-fight-first.png`, `r1-fight8-start.png`). Big monsters and bosses get a banner and a
   label (`r2-fight5-start.png`).
3. **The preview teaches scoring.** It appears as soon as you raise cards: "Pair, Lv1, 2 cards
   score, 18 x 3 ≈ 54" (`05-raised.png`). The big gold damage number lands on the monster
   (`06b-throw-mid2.png`). This is how a new player learns that a straight beats a pair.
4. **Power spikes come early and feel great.** In run 1, four items in, Two Pair or Full House
   throws one-shot every map 1 fight, including the 3185 HP boss (best throw 3477;
   `r1-fight8-start.png`, `r1-end-over.png`). Bounties ("win in 2 throws or fewer", "finish it
   with a Flush") give each fight a small extra goal.
5. **The loss screen pulls you back.** "So close: you took 78% of its HP", a rank badge (B), "New
   best score!" and one big "Again: Ser Brannoc, Normal" button. A second run is one tap away
   (`r1-end-over.png`).

## What breaks the hook (worst first)

1. **Fog silently turns your whole hand face down. It caused 2 of my 3 deaths.** The rule text
   says "2 cards each draw are dealt face down". In fact face-down cards stay face down while they
   sit in the hand, and every draw flips 2 more (`src/game/engine.ts:352`). Throw a pair and both
   new cards are face down. After 4 or 5 throws all 9 cards are face down.
   - The engine check (my script, a fight with Fog, throwing 2 face-up cards each turn): the hand
     goes from 9 face-up cards, to 7, 5, 3, 1, then 0.
   - Run 2: after one discard, 4 of 9 cards were face down (`r2-fog-after-discard.png`). After
     the next throw, every card was face down (`r2-fog-all.png`). The next three throws were blind
     High Cards into a 2068 HP Ghoul that hits for 44.
   - Run 3: the Crypt Ogre also had **Thorned**, so every discard cost HP. My script threw 9 times
     for 9 to 28 damage each, against 700 HP, and died.
   - A new player has no idea the hand will fill up face down. It reads as "the game cheated".
2. **A hard elite can sit in room 3 on the default path, and the map does not say it is hard.**
   - Run 3 met a 700 HP elite (hits for 31, Fog + Thorned) as its third room. The fight before it
     was a 197 HP Bone Archer (`r3-first-map.png`).
   - 2 of the 3 start rooms lead into that elite. `roomType` lets `pElite` roll from row 2, and a
     fallback forces an elite into row 3 (`src/game/engine.ts:218-240`).
   - On the map, an elite is a red skull. Its rules are single letters in 10-px circles ("F", "T",
     "W", "A", "D", "C", "L", "S"). There is no legend. You can only read the letters by holding a
     finger down for 0.4 s, and nothing on screen says you can (`13-map-elite-tooltip.png`,
     `src/main.ts:94`).
3. **The death screen does not say why you died.**
   - Run 3 ended with "Missing for your build: Four-Fingered Glove or Gambler's Die"
     (`r3-end-over.png`). That is build jargon a first-time player cannot act on. The real cause
     was Fog plus Thorned.
   - It does not say how close you are to unlocking the next hero. The select screen shows four
     locked heroes, each behind "Win a run with X" (`02-select.png`).
   - The bot's greedy policy (a decent hand-picker) wins **7.0%** with the knight (21 of 300). The
     random policy wins 0% and dies in map 1 in 100% of runs, 79% of them in the first five rooms.
     So a typical newcomer sees nothing new unlocked for about 10 or more runs.
4. **The game never teaches poker.**
   - The only tutorial is one line in the first fight: "Tap cards to raise up to 5 above your hand.
     Only cards that make the hand deal damage." The second sentence is broken English. The line
     disappears after the first throw (`04-fight-first.png`, `src/main.ts:1523`).
   - The Hand levels list names Straight, Full House and Five of a Kind but shows no example of
     any of them. It writes each hand's score as "0 + cards x 3" (`12-hand-levels.png`).
   - It opens from a 72x12-canvas-px button, about 78x13 CSS px (`src/main.ts:1058`).
   - A player who does not know poker will throw pairs forever. Pairs are what make Fog lethal
     (see 1).
5. **The game does not tell you to heal.** In run 1 the script walked into a Weary fight at 42/70
   HP with $71 in its purse, while Heal +15 costs $4. It lost 51 HP in 3 throws (`r1-fight12-start.png`,
   `r1-end-over.png`). Nothing in the shop or on the map warns about low HP. This was my script's
   choice, but it is a very human one: new players save gold.
6. **Text is too small to read on a phone.**
   - 47 `text`/`para` calls in `src/main.ts` use 7 to 9 canvas px. At 390 px wide that is 7.6 to
     9.8 CSS px. Examples: the boss check ("3185 HP · needs about 531 a throw · your best 0", in
     red, before you have thrown anything), the hero ability line on the map, "Lv1, 2 cards score",
     and "now 0 + cards x 3". At real size they are barely legible (`14-zoom-bosscheck-1x.png`,
     `15-zoom-reward-1x.png`).
   - Cards are 34x48 canvas px, about 37x52 CSS px, almost touching: under the 44 px tap guideline.
     Map rooms are about 37 CSS px across.
7. **You wait too long, and nothing tells you that a tap skips it.**
   - A throw that does not kill takes 120 to 190 frames (2.0 to 3.2 s) before the game takes input
     again. A killing throw takes 220 to 280 frames (3.7 to 4.7 s) before the reward screen.
   - Run 1 spent 9168 frames (153 s) on animation over 12 fights, about 13 s a fight.
   - Tapping skips the animation (`src/main.ts:1723`), but nothing on screen says so.
   - Every fight is followed by Victory, then Bone Market, then the map: 3 more taps before the
     next fight.
8. **Small clutter that makes the game look broken.**
   - The "Bounty! +$4" popup prints on top of the "Three of a Kind" title on the reward screen
     (`10-reward.png`).
   - The "Two Pair is now Lv2" toast covers the third shop item (`r1-first-shop.png`).
   - Two greyed-out "Rite" buttons sit in every fight before you own any Rite (`04-fight-first.png`).
   - The title screen lists keyboard keys ("1-9 raise, D discard, Space throw, M mute, N music")
     to phone players (`01-title.png`).

Outside my lens, one line: the greedy bot's 7.0% win rate with the knight on Normal is below the
15-25% target in the bot's own report.

## Recommendations (ranked)

1. **CHANGE: Fog caps the number of face-down cards, not the number per draw.**
   - **Problem:** the whole hand goes face down. It caused 2 of my 3 deaths and reads as unfair.
   - **Design:** at most `fogCount` (2) face-down cards in hand at once. When you draw, flip only
     enough fresh cards to bring the hand back up to 2. Optionally, a face-down card turns face up
     after it has been in hand for 2 throws. Change the rule text to "2 of your cards are always
     face down".
   - **Effect:** Fog stays a small tax and no longer forces blind High Card throws. The rule now
     does what it says.
   - **Cost:** S (`engine.ts:352`, plus the rule text).
   - **Risk:** low. Fog gets easier, so re-run the bot for its effect on win rate.
2. **CHANGE: no elite before row 4 on map 1, and make elites readable on the map.**
   - **Problem:** a 700 HP elite with two rules in room 3 kills new players. You cannot tell what
     a room holds without a hidden long-press.
   - **Design:**
     - No `pElite` roll before row 3 on map 1. Move the fallback elite from row 3 to row 4
       (`engine.ts:220-240`).
     - Draw elites with a horned skull, a "BIG" tag and a gold ring around the room.
     - Under "Tap a lit room", show the rule names in full for the room the cursor is on.
   - **Effect:** fewer room-3 deaths on the first run, and route choice becomes a real decision.
   - **Cost:** S.
   - **Risk:** low. Map 1 gets slightly easier for veterans.
3. **CHANGE: the death screen leads with the cause and the next goal.**
   - **Problem:** the first loss gives no lesson and no reason to come back. It ends on build
     jargon.
   - **Design:**
     - Line 1: the biggest source of damage or failure, for example "Fog hid 9 of your cards.
       Discard face-down cards to see new ones" or "Weary halved your Mult. Heal before Weary
       monsters".
     - Line 2: progress, for example "Reach the Gatewarden to unlock Vexa".
     - Show the "Missing for your build" line only after 3 runs.
   - **Effect:** each loss teaches one thing and gives a goal for the next run.
   - **Cost:** S to M. `deathRecap` already exists.
   - **Risk:** low.
4. **CHANGE: unlock the second hero on the first boss kill, not on a full win.**
   - **Problem:** with a 7% (greedy) to 0% (random) win rate, a new player is stuck with one hero
     for 10 or more runs. Four locked heroes look like a wall.
   - **Design:**
     - Vexa unlocks on the first Gatewarden kill. Greedy reaches map 2 in 80% of runs, so most
       players get her in their first 1 to 3 runs.
     - Morwen unlocks on the first map 2 boss kill. The rest unlock on wins, as now.
     - Show "NEW HERO" on the results screen.
   - **Effect:** a new reward in the first session. That is the strongest "one more run" pull.
   - **Cost:** S.
   - **Risk:** medium. It spends the unlock rewards faster.
5. **ADD: a "best hand" hint and a hand cheat sheet for the first 3 runs.**
   - **Problem:** players who do not know poker throw pairs and never learn straights or flushes.
   - **Design:**
     - In the first 3 runs, cards that make the best available hand get a faint gold outline. One
       tap on the hint raises them.
     - In Hand levels, add a 5-card mini example per hand, for example "Straight: 5 in a row".
     - Rewrite the tutorial line: "Raise up to 5 cards that make a poker hand. Cards that are not
       part of the hand score nothing."
   - **Effect:** a faster sense of mastery and earlier big throws.
   - **Cost:** M.
   - **Risk:** low. Switch it off after 3 runs, or let players turn it off in settings.
6. **CHANGE: warn about low HP.**
   - **Problem:** new players save gold and die with money in their purse (run 1: $71 unspent).
   - **Design:**
     - In the shop, when HP is under 60% and gold covers it, the Heal button pulses with the text
       "Low HP".
     - On the map, rooms where the monster hits for at least a third of your current HP get a
       small red "!".
   - **Effect:** fewer deaths that feel avoidable.
   - **Cost:** S.
   - **Risk:** low.
7. **ADD: two one-time hints, "Hold anything to read it" and "Tap to speed up".**
   - **Problem:** tooltips and animation skipping are invisible on a phone, and each fight costs
     about 13 s of waiting.
   - **Design:** show each as a toast the first time it is useful: on the first map, and during
     the first throw animation. Also set kill-throw animations to at most about 2.5 s at default
     speed.
   - **Effect:** players read the map rules and play faster.
   - **Cost:** S.
   - **Risk:** low.
8. **CHANGE: no text smaller than 10 canvas px, and tap targets of at least 44 CSS px.**
   - **Problem:** key numbers are unreadable at 390 px.
   - **Design:**
     - Move the 47 calls at 7 to 9 px up to 10 px or more, shortening the text where needed (the
       boss check line, the hero ability line, the reward subline).
     - Make the Hand levels button 92x28 canvas px.
     - Make each room's tap area at least 40 canvas px across.
   - **Effect:** a new player can read the boss check and the item text.
   - **Cost:** M. It needs layout passes on the map, reward and shop screens.
   - **Risk:** low to medium (layout churn).
9. **REMOVE: the empty Rite buttons and the keyboard keys on touch devices.**
   - **Problem:** dead grey buttons and keyboard hints look like unfinished UI, and a new player
     cannot tell what "Rite" means.
   - **Design:**
     - Hide the Rite buttons until the player owns a Rite, then animate them in with the Rite's
       name.
     - Hide the "Keys:" line and the key chips when the input is touch.
   - **Effect:** a cleaner first screen.
   - **Cost:** S.
   - **Risk:** low.
10. **CHANGE: popups must not cover the reward and shop text, and the hand score should read in
    plain words.**
    - **Problem:** "Bounty! +$4" covers "Three of a Kind", "Two Pair is now Lv2" covers a shop
      item, and "now 0 + cards x 3" is cryptic.
    - **Design:**
      - Put both popups in the gold line and the header area.
      - Write the hand score as "card points x 3 Mult" (Lv1) or "+20 points, x4 Mult" (Lv2).
    - **Effect:** the reward screen reads as a reward.
    - **Cost:** S.
    - **Risk:** low.
