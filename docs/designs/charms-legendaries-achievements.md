# Charms, 30 new items, achievements and item order (round 26 draft)

Status: **Built in round 26** (2026-12-01). It was revised after a fresh-context review
(`production/qa/playtests/round26/charm-item-review.md`). Every number is a starting value for
`data/config.json`, to be tuned with the bots.

Rarity names: Common, Uncommon, Rare, and a new **Legendary** tier.

Round 26 also removes the round 25 hit cap: one monster hit can again kill a hero from full HP.
Without the cap, the bots win 0.1% on Normal, down from 12.3% with it, on seeds 200–299. So
monster attack must be retuned before this round ships (section 6).

## 1. Charms

A charm is a buff to the hero that lasts the whole run. It does not use an item slot and cannot
be sold. Players unlock charms by playing: lifetime counts of runs, kills, bosses and wins.
Charms can be seen and checked in the Codex.

**Decided:** a run (not a Daily) opens on a pick of 1 from up to 3 random unlocked charms, weighted by rarity (round 27; round 26 had a picker on the hero select screen).
A Daily Run has no charm, so everyone plays the same run. The leaderboard replays a run with its
charm, and refuses a charm it does not know, or a Daily Run that has a charm.

"Unlock" is a lifetime count kept in the profile. Two Common charms are unlocked from the start.

| # | Charm | Rarity | Effect | Unlock |
|---|---|---|---|---|
| 1 | Thick Hide | Common | +15 max HP | Start |
| 2 | Spare Coin | Common | Start the run with +$6 | Start |
| 3 | Haggler's Tongue | Common | Shop items cost $1 less | Spend $100 in shops (lifetime) |
| 4 | Lucky Thread | Common | The first reroll in each shop is free | Reroll 20 times |
| 5 | Bandolier | Common | Hold 1 more Rite | Kill 5 elites |
| 6 | Scholar's Lens | Common | Hand-level rewards offer 4 hands instead of 3 | Level hands 25 times |
| 7 | Tithe Box | Common | Interest cap +$2 (from $4 to $6 a fight) | Hold $40 at once |
| 8 | Second Wind | Uncommon | Once a run, a hit that would kill you leaves you at 1 HP | Die 5 times |
| 9 | Opening Gambit | Uncommon | +6 Mult on your first throw each fight | Kill a monster in one throw |
| 10 | Bloodied Banner | Uncommon | +4 Mult while below half HP | Take 5 hits in one fight |
| 11 | Forge Mark | Uncommon | Start with 2 random Runed cards in the deck | Buy 10 card upgrades |
| 12 | Patient Blade | Uncommon | Each monster's first attack in a fight comes 1 throw later | Kill 100 monsters |
| 13 | Ritual Ash | Uncommon | Start each map with a random Rite | Cast 15 Rites |
| 14 | Deep Pockets | Rare | +1 item slot, -10 max HP | Beat 10 bosses |
| 15 | Big Fan | Rare | +1 hand size, -1 discard each fight | Reach map 4 |
| 16 | Lodestone | Rare | The first hand you level on each map levels twice | Level one hand to 6 |
| 17 | Lucky Coin | Rare | Shops have a 25% chance to show 1 Legendary item | Earn 10 achievements |
| 18 | Phoenix Feather | Legendary | Once a run, when you would die, revive with full HP; that monster's next attack is 1 throw later | Win 3 runs |
| 19 | Crown of Rules | Legendary | Every boss loses the first rule on its list; its phases add the others as usual | Win on Brutal |
| 20 | Echo Stone | Legendary | Your rightmost item applies twice. Only items that can be copied (section 4), never a Mimic | Win with 3 different heroes |

Totals: 7 Common, 6 Uncommon, 4 Rare, 3 Legendary.

Two charms changed while building:
- **Iron Will** (a hit takes at most 60% of max HP) became **Opening Gambit**, because the user ruled
  out a hit cap in any form.
- **Scout's Lantern** became **Bandolier**, because the map already shows every room's rules.

## 2. Thirty new items

New items join the 38 that exist now. Each new item is unlocked by one achievement (section 3).
Legendary items show in shops at 1 in 40 offers (`legendChance` 2.5%) and in boss relic picks at
15%. They cost `costLegendary` $14. "Family" is the build family the item joins
(`src/game/families.ts`); "—" means no family.

| # | Item | Rarity | Effect | Family | Unlocking achievement |
|---|---|---|---|---|---|
| 1 | Flint Spark | Common | +15 points on every throw | Aces | **Spark:** deal 1,000 damage in one throw |
| 2 | Journeyman's Ring | Common | Scored 6s to 10s give +2 Mult | — | **Middle Road:** kill a monster with a hand made only of 6s to 10s |
| 3 | Pickpocket | Common | +$1 per discard, up to $3 a fight | Hoard | **Saver:** hold $30 at once |
| 4 | Bulwark | Common | The first monster hit each fight deals half damage | Thornwall | **Close Call:** win a fight at 5 HP or less |
| 5 | Wax Seal | Common | +6 Mult when you throw exactly 5 cards | — | **Full House:** score a Full House |
| 6 | Leftovers | Common | +1 Mult for each card left in your hand after the throw | Gutter | **Steady Hand:** win a fight without discarding |
| 7 | Tally Stick | Common | +3 Mult per throw already made this fight | Thornwall | **Long Fight:** beat a boss that took 6 or more throws |
| 8 | Bone Dice | Common | +0 to +15 Mult at random on each throw | Crystal | **Roller:** win a Gambler's Die roll 3 times in one run |
| 9 | Four Winds | Common | +8 Mult when the scored cards hold 3 or more suits | Ladder | **Mixed Bag:** score a Two Pair with all four suits |
| 10 | Ember Brand | Uncommon | Serrated cards also give +3 Mult | Ladder | **Sharpened:** own 5 Serrated cards at once |
| 11 | Silver Tide | Uncommon | Flushes give +$3 | Tide | **Tidecaller:** score 10 Flushes in one run |
| 12 | War Drum | Uncommon | x2.5 Mult when the monster attacks right after this throw | Thornwall | **Just in Time:** kill a monster on the throw before its attack |
| 13 | Pair Fang | Uncommon | A hand with a Pair heals 3 HP and gets +6 Mult | Fangs | **Bloodletter:** heal 50 HP in one run |
| 14 | Gravedigger | Uncommon | +$2 for each card you Sunder | Gutter | **Thin Deck:** Sunder 5 cards in one run |
| 15 | Scholar's Quill | Uncommon | +2 Mult per level of the hand you throw | Trinity | **Studied:** level one hand to 5 |
| 16 | Understudy | Uncommon | The last scored face card scores one more time | Court | **Quad Strike:** score one card 4 times in one throw |
| 17 | Overflow Cup | Uncommon | Overkill damage comes off the next non-boss monster's HP before the fight, up to half its HP | — | **Overkill:** deal 3x a monster's max HP in one throw |
| 18 | Vanguard | Uncommon | x(1 + 0.25 per item to its left) Mult | — | **Planner:** move an item to a new place 10 times |
| 19 | Clover | Uncommon | Chance effects roll twice and keep the better result (Gambler's Die, the Gambler's Lucky, Bone Dice, Crystal breaks) | Crystal | **Lucky Streak:** get Lucky 3 times in one Gambler run |
| 20 | Mimic | Rare | Copies the effect of the item to its right (round 34: any item but another Mimic; see `content-expansion.md` section 8) | — | **Collector:** hold 5 items at once |
| 21 | Prism | Rare | For items only, scored cards count as every suit (rings fire on every card). Hands and monster rules still use the real suit | Tide | **Ringmaster:** own 2 rings at once |
| 22 | Headsman's Axe | Rare | x2 Mult against a monster below half HP | Aces | **Clean Cut:** kill an elite in one throw |
| 23 | Blood Pact | Rare | x2 Mult; each throw costs 2 HP. It never takes you below 1 HP and is not a hit (it does feed the Brute's Rage) | Thornwall | **Berserker:** win a run with the Brute |
| 24 | Rule Key | Rare | After your first throw each fight, a non-boss monster loses the first rule it lists | — | **Rulebender:** kill 15 monsters that carry a rule, in one run |
| 25 | Boss Trophy | Rare | Every boss kill levels every hand by 1 | Trinity | **Hat Trick:** beat 3 bosses in one run |
| 26 | Midas Hand | Rare | Gilded cards also give x1.2 Mult | Hoard | **Golden:** hold $60 at once |
| 27 | Martyr's Crown | Legendary | x(1 + 0.5 per hit you have taken since you got it) Mult, up to x4 | Thornwall | **Unbroken:** win a run with the Thornwall build |
| 28 | Echoing Bell | Legendary | Every scored card scores one more time; Crystal's xMult still applies once per card | Court | **Thunder:** deal 50,000 damage in one throw |
| 29 | Worldeater | Legendary | x(1 + 0.15 per monster killed since you got it) Mult, up to x3 | — | **Devourer:** kill 500 monsters (lifetime) |
| 30 | Broken Crown | Legendary | x1.5 Mult for each of these rules on the monster: Dead Suit, Faceless, Weary, Armor, Echo, Clumsy, Fog, Cramped; up to 3 (x3.4). A rule that Nullstone or Rule Key switched off gives nothing | — | **Hell Walker:** win on Hell |

Totals: 9 Common, 10 Uncommon, 7 Rare, 4 Legendary. The game will then have 68 items.

## 3. Achievements

The 6 Feats that exist now (`FEATS` in `src/main.ts`) become the first 6 achievements, and each
still gives 1 Codex point. The 30 new item achievements come after them, 36 in all. A screen
lists them, the same way the Codex lists items, and a new one shows a toast during the run.

Achievements are checked on the run state when a fight ends and when a run ends. Some need new
counters on the run: `heals`, `luckies`, `overkill`, `ruleKills`, `sunders`. Lifetime counters
live in the profile: `runs`, `kills`, `bosses`, `deaths`, `spent`, `rerolls`, `levels`,
`upgrades`, `rites`, `elites`, `moves`.

Unlocked items enter the shop pool in the run after the one where they were earned. A Daily Run
uses the full pool, as it does now.

Planner (10 item moves) can be earned in one shop, on purpose: it teaches moving items.
Thunder (50,000 in one throw) must be checked with the bots, to confirm a run can reach it.

## 4. Moving items

The scorer (`scoreThrow` in `src/game/engine.ts`) works in this order:
1. the cards, each with its upgrades and the card-based items;
2. the hero's bonus;
3. the items, **left to right**;
4. the build-family xMult and Surge.

So the order of items already changes the damage: +Mult items should sit left of xMult items,
and Vanguard wants many items to its left. What is missing is a way to move them.

- **Engine:** a new action `{ t: 'moveItem', from, to }`. Since round 27 it swaps the two items. It
  is legal on the map, in the shop, and in a fight between throws. It is free and is written to the
  run log, so the online leaderboard replays it. The `items` array is the order.
- **View (round 27):** tap an item to pick it up, then tap another item to swap the two; tapping the
  picked item again puts it down. Dragging was removed. In a shop the picked item shows a
  "Sell <item> for $N" button. During a fight the throw preview shows the new damage at once. Until
  the player has moved items 3 times, a hint under the items says "Tap two items to swap: they
  score left to right". There is no keyboard control yet.
- **What can be copied** (by Mimic and Echo Stone): only items that act in the left-to-right pass.

  | Can be copied | Cannot be copied (card-loop or passive) |
  |---|---|
  | Whetstone, Pair of Fangs, Twin Daggers, Trinity Skull, Bone Ladder, Tide Charm, Hoard Idol, Last Breath, Glass Eye, Hunter's Mark, Grudge Stone, Gambler's Die, Royal Seal, Spiked Purse, Glass Ladder, Gilded Ladder, Bone Saw, Rite Candle, and these new items: Flint Spark, Wax Seal, Leftovers, Tally Stick, Bone Dice, Four Winds, Silver Tide, War Drum, Scholar's Quill, Vanguard, Headsman's Axe, Blood Pact, Martyr's Crown, Worldeater, Broken Crown | Rings, Ace Pendant, War Paint, Crowned Ace, Low Tide, Mirror Shard, Low Blow, Scattershot, Four-Fingered Glove, Big Hands, Extra Pocket, Hourglass, Iron Skin, Nullstone, Coin Purse, Vampire Tooth, Thorn Mail, Mimic, Echoing Bell, Understudy, Prism, Journeyman's Ring, Ember Brand, Midas Hand, Pickpocket, Bulwark, Pair Fang, Gravedigger, Overflow Cup, Clover, Rule Key, Boss Trophy |

  An item that can't be copied shows "Mimic: nothing to copy" in its tooltip. A Mimic copying an
  xMult item gives the xMult once more. The largest stack is Echo Stone on a Mimic's target, and
  Echo Stone never repeats a Mimic, so an effect applies at most 3 times.
- **Tests:**
  - moving an item changes the score of a +Mult then xMult pair as expected;
  - a move is refused mid-throw;
  - a replay with moves gives the same score;
  - Mimic copies nothing from a card-loop item.

## 5. Build order

1. Item moving. It is small, and the new items need it.
2. The achievement system, with the 6 Feats moved into it.
3. The 30 items, in batches of 10, each batch checked with the bots.
4. Charms, once decision A is made.

## 6. Difficulty after the hit cap

The bots ran 100 seeds (200–299) per hero family with the cap removed:

| Mode | With cap (round 25) | Without cap | Deaths without cap |
|---|---|---|---|
| Normal | 12.3% wins | 0.1% wins | 43% die on map 1, 42% on map 2 |
| Brutal | 7.9% wins | 0.0% wins | 61% die on map 1 |

Round 25 tuned monster attack (`map3Atk`–`map5Atk` and each boss's attack) with the cap in
place. Without the cap, monster attack needs retuning. Bots play worse than people, so the target
should come from the user: what counts as "too easy", and what win rate feels right?
