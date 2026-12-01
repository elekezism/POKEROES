# Round 25 playtest: veteran-depth (roguelite veteran lens)

Lens: decision depth per turn, build variety and synergies, "broken build" moments, the difficulty
curve and its fairness, how runs differ, boss design, the Brutal/Hell/Oath ladder, and whether a
skilled player keeps finding new things.

## What I did

- Read `src/game/data.ts`, `src/game/engine.ts` (scoring 368-458, monsters 295-319, rewards 530-560,
  shop 619-633, run score 974-991), `src/game/families.ts` and `data/config.json`.
- Bots: `--policy all --seeds heldout` (300 seeds x 12 policies) on normal, brutal and hell. The
  reports are in my scratch folder. **Every family number matches `production/qa/bot/round-21-heldout-*.md`
  exactly**, so nothing that affects balance has changed since round 21. The new parts are the
  random and greedy rows.
- Played 2 full runs in the headless browser (`?unlock=all`). I made every map, reward, shop, pack,
  altar, rite and boss decision myself. For ordinary fights I often used a helper that throws the
  hand with the highest preview damage, or discards the cards that are not part of it. Where the
  helper changed the outcome, I say so below.
  - Run 1: Witch, Normal, seed 11. Ladder build (Die, Glass Ladder, Glove, then Ladder; Glass Eye).
    Died on map 2 to a Rune Golem elite. 12 kills, best throw 28,980, score 4,051 (B).
  - Run 2: Brute, Brutal, seed 23. Aces High build (Ace, Bonesaw, Scatter, Crowned Ace; Trinity).
    Killed 2 bosses and died on map 3 to an Ash Hound. 19 kills, best throw 23,500, score 10,149 (A).
- Not tested: Hell or Oaths by hand, the Daily Run, the leaderboard, Gambler, Knight or Rogue by
  hand, the Tide and Crystal families by hand, and any run past the map 3 boss. I did no tuning
  experiments with the bots; the numbers in the recommendations are proposals, not measurements.

## 1. What hooks now

1. **The build comes online fast, and the hit lands.** In run 1 the first shop, with $11, sold Die
   and Glass Ladder. That is 2 Ladder key items, so the family was built after room 1
   (`families.ts:50-53`; shot `shots/veteran-depth/r1-01-first-shop.png`). By the third fight a Full
   House did 1,593. On map 2 a straight did **28,980**: Die x3, family x2, Ladder x2 and Glass Eye
   x1.5 all multiplied together (`engine.ts:427-450`). The xMult stacking makes real Balatro-style
   spikes.
2. **Bosses are readable before you commit.** The map header shows the boss HP, the damage per
   throw you need, and your best throw ("3185 HP · needs about 797 a throw · your best 396",
   `engine.ts:283-293`; shot `r1-03-map2-bosscheck.png`). The death screen says how close you were
   ("you took 79% of its HP", shot `r1-05-death-recap.png`). Both are good near-miss hooks.
3. **Some families combine in interesting ways.** Scatter plus Ace makes Aces High play like
   "throw any five cards". Sunder feeds Bonesaw permanently, and Bonesaw gives +2 Mult for each card
   sundered (`engine.ts:720`, `440`). In run 2's opening fight on the Matron, sundering 2 junk cards
   and then digging with one discard turned a 7,482 preview into 17,113, which killed a 16,800-HP
   boss (shot `r2-03-matron-oneshot-preview.png`). That was a real decision, and it paid off.
4. **The families are reasonably balanced on Normal.** Fangs leads at 22.3%; every other family is
   between 5.3% and 11.3% (normal.md, "Against the targets").

## 2. What breaks the hook (worst first)

1. **Bosses die to the first throw, so their rules never matter.** Three bosses met and all three
   died on the first throw. Warden: 5,280 against 3,185 HP (Witch, Normal). Warden: 6,644 against
   3,640 (Brute, Brutal). Matron: 17,113 against 16,800 (Brute, Brutal). The Matron's Echo and Leech
   rules, and the Warden's Thorns, Cramped and Clumsy, never got a turn. In the bots, a boss death
   is either a one-throw kill or a wall. Normal greedy: "Deaths at a boss 33.1%, Boss deaths with
   the boss at 25% HP or less: 41.5%". The design spends the boss's rule variants
   (`data.ts:60-64`) on a fight that is decided by one number check.
2. **On maps 2 and 3, HP stops being a resource: one hit kills from full.** The golem in run 1 hit
   for 146 against the Witch's 65 max HP (shot `r1-04-death-golem.png`). In run 2 an ogre showed
   attack 197 and a hound 86 with a countdown of 1, against 90 max HP. Attack scales by `map2Atk` 280%
   and `map3Atk` 400% (`config.json:91-92`) and then by +20% per row (`config.json:88`). Max HP never
   grows. Every elite on maps 2-3 is therefore "kill it in `cd` throws or die". Healing, Ironskin,
   Vampire and the Knight's block do not change that result. The death is readable, but it does not
   feel fair, and it hits the Witch and Rogue hardest. The bot reports confirm it: "map 2 row 6" is
   the top or second-largest death bucket for greedy on all three modes.
3. **Defensive items are dead past map 1.** Ironskin takes -5 off hits of 86-197
   (`engine.ts:503`, `config.json:212`). Vampire heals at most 10 a throw (`engine.ts:489`,
   `config.json:211`). Thornmail deals 45 x map against monsters with 6,000-24,000 HP
   (`engine.ts:509`). As a result the Thornwall family wins 5.3% on Normal, 1.0% on Brutal and 0% on
   Hell, the worst of all ten.
4. **There is nothing to spend gold on late.** Run 1 died holding $45. Run 2 died holding **$186**
   (shot `r2-02-map2-gold123.png` shows $123 on map 2). Interest is capped at $4
   (`config.json:12`). With 4-5 slots full there was no shop decision left for a whole map. Every
   shop became "leave". That also makes Oath 3 (no interest, `engine.ts:552`) almost free.
5. **The big number is not what the score rewards.** Best throw counts as sqrt(best) x 5
   (`engine.ts:982`), so 28,980 is worth 851 points, while a Normal win is worth 3,000 plus HP. SS
   (20,000, `config.json:62`) is **0.0% for every Normal policy**, and Normal wins land at 12,654-17,191.
   On Brutal and Hell, SS just means "won" (14.7% SS for Fangs on Brutal, all of them wins). After
   the first win, the rank gives a veteran nothing new to chase on Normal, and the spike, which is
   this game's best moment, does not move it.
6. **Fights have few real choices.** Most map 1-2 fights ended on the first throw. In run 1, at
   least 9 of 13 fights did. The sorted hand plus the exact damage preview make the throw obvious,
   and a discard is only worth thinking about when the preview is short of the monster's HP. I
   counted 1 real decision for each such fight. Rewards offer 3 random hands from all 9
   (`engine.ts:562-564`), so the hand my build used was often missing ("four / high / sflush" for a
   straight build). That choice was usually irrelevant, which makes about 30% of reward screens
   empty.
7. **Hell is mostly a coin flip at the first monster.** `hellFirstCd` is 1 (`config.json:86`), so
   every monster hits before your first throw resolves. Families on Hell win 0-2.7%; 4 of 10 win
   0% (crystal, trinity, thorns, gutter). Greedy's top Hell death is "map 1 row 6: 63". That is
   about the rules, not about building.
8. **Some families can only win on another family's back.** "Wins with two or more families":
   Crystal 20 of 22, Gutter 18 of 21. For the Crystal bot, Ladder was built in 64.7% of runs and
   Crystal in only 15.3% (normal.md). The deck conditions are too hard to meet in a 52-card deck,
   where one card from a pack or altar is drawn about 9/52 of the time (shot `r1-02-pack.png`).
   Examples: 4 Crystal cards, 40% of the deck in one suit, 35% of the deck 2s to 5s.

Outside my lens, in one line each: on the reward and shop screens, the first tap after a screen
transition is swallowed or only shows a tooltip, so I tapped twice. Selling an item takes one tap
with no confirmation.

## 3. Recommendations (ranked)

| # | Type | Player problem | Design (numbers) | Expected effect | Cost | Risk |
|---|---|---|---|---|---|---|
| 1 | CHANGE | Boss rules never act, because bosses die to the first throw | Give bosses **phases**: at 66% and 33% HP the boss sheds its damage above that line (overkill is lost) and gains its next rule variant from `BOSS_VARIANTS`. A boss always takes at least 3 throws and uses all its rules. Drop boss HP by about 25% (warden 1300 to 1000, matron 6000 to 4500, wyrm 22000 to 16500) to keep the total effort level. | Boss fights get 3+ decisions and a rule change to adapt to. The big hit still feels good, but it no longer ends the fight. | M | Overkill loss hurts the spike fantasy. Show "PHASE BREAK" juice so it still pays. Rerun the bots: boss deaths should stay at 50% or less. |
| 2 | CHANGE | One-shot deaths on maps 2-3; HP is not a resource | Cap any single monster hit at **55% of the hero's max HP** (elites and normals; bosses 70%), and lower `map3Atk` from 400 to 340. Show "Heavy blow: capped" in the intent. | A death takes 2 hits, so healing, Ironskin and Vampire work again and a death can be read 1 turn ahead. | S | Lower lethality. Re-tune normal_hp or atk with the bots so the best planned bot stays between 15% and 25%. |
| 3 | CHANGE | Defensive items and the Thornwall family are dead | Scale with the map: Ironskin -5/-15/-30 by map (`it_iron` x [1, 3, 6]). Vampire cap 10 to 10% of max HP per throw, plus 3% of damage dealt. Thornmail 45 to **10% of the monster's max HP**. | Thornwall reaches 5% or more on Brutal. A defensive pick becomes a real choice against more damage. | S | Thornmail plus Spite could snowball. Check Thornwall on Hell. |
| 4 | ADD | Gold piles up with no sink ($186 at death) | A late-game sink: **Vault** in the shop. $15: +1 item slot (once a map). $10: level a hand of your choice. $8: remove a card. Raise `interestMax` from 4 to 5 so saving still matters. | Every late shop has a real trade-off: power now, or flexibility. Oath 3 regains its bite. | M | Extra slots raise the ceiling, so watch the best bot (22.3%) and the max score. |
| 5 | CHANGE | The rank ignores the spike; SS is impossible on Normal | Best-throw points = **400 x log10(best)** (28,980 gives 1,785; 1,000,000 gives 2,400) instead of sqrt x 5. Add a per-mode **"Biggest hit" board** next to the run score. Set `rank_SS` to 17,000 on Normal. | The Balatro high becomes something to chase after the first win, and SS is reachable on Normal but rare. | S | Leaderboard replay verification has to include the new field. |
| 6 | CHANGE | Reward hand choices are often irrelevant | Rewards draw 3 hands, and **at least one is a hand your build family or hero levels** (from `Family.hands` and the hero bonus). Elites offer a 4th choice. | Fewer dead reward screens and steadier levelling. | S | Builds get slightly more deterministic. Keep 2 of the 3 random. |
| 7 | CHANGE | Deck-condition families (Crystal, Tide, Gutter) are hard to assemble in a 52-card deck | Lower the thresholds: Crystal 4 to **3** cards; Tide 40% to **33%** of one suit; Gutter 35% to **30%**. Packs show **4 cards, keep 2** when your family has a deck condition. | Crystal and Gutter can win without another family carrying them ("2+ families" share below 60%). | S | Tide could pass Fangs. Re-run the family bots. |
| 8 | CHANGE | Hell is decided at the first monster | `hellFirstCd` 1 to **2** for normals (bosses and elites keep 1), with `hell_atk` 102 to 110 to compensate. | Hell keeps its pressure but rewards building; aim for at least 6 of 10 families at 1% or more. | S | Hell gets easier at the start. Watch that the best family stays at 4% or less. |
| 9 | ADD | Nothing new for a veteran after the first win | Add **Ascension-style Oath goals**: each Oath level, won with a hero, unlocks one new **Legendary** item for that hero (5 heroes x 1). For example: Witch "Discards also level the next hand once", Brute "Rage counts double under 25% HP". Legendary is a rarity 3 with a 3% shop chance. | A long chase per hero, and new broken builds to find. | L | 5 new items to balance. Add them to the bot item pool before shipping. |
| 10 | REMOVE | Dead item slots in early shops: Hourglass and Pocket barely matter | Remove **Hourglass** (+1 countdown on reset, rarely relevant) from the pool, and fold Pocket into the Gutter family as "+1 discard, and discarded 2-5s give +1 Mult this fight". | A better hit rate for shop offers. | S | Hourglass may help Hell survival. Check greedy on Hell before cutting it. |

## Item notes (step 1 of the task)

- **Pick on sight (generic power):** Glass Eye (x1.5 always), Die (x3 at 33%, the spike engine),
  Scatter (with Ace it makes any 5 cards score), Hoard at high gold (+1 Mult per $2, and gold goes
  unspent), Big Hands, Whetstone. In greedy runs the most taken items are scatter, nullstone, die
  and bighands.
- **Strongest combinations I saw:** Die + Glass Ladder + Glove + Ladder (Ladder x2 family, with
  4-card straights from Glove). Ace + Scatter + Bonesaw + Crowned Ace with Sunder rites. The data
  also points to Fangs + Twin + Royal Seal, the top family at 22.3%.
- **Dead or near dead:** Ironskin, Vampire, Thornmail and Grudge past map 1 (section 2.3).
  Hourglass. Last Breath, which only fires under 40% HP, a state you rarely survive on maps 2-3.
  Purse, which you sell for slot space by map 2 because gold is already in excess.
