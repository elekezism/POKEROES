# POKEROES content expansion: plan

5 heroes, 5 bosses with their maps, 40 items, 10 charms. Approved plan, 2026-12-06.

## 1. Why, and what the numbers say

The goal is more creative builds, not just more things. The bot reports (round 28, Normal,
1,000 runs) show where builds are thin today:

- **All 10 build families win, but in their own lane.** Win rates are 2–7% each. Wins that put
  two families together are rare (0 of 5 for Tide, 1 of 5 for Ladder). Players pick a family and
  stay in it; few items reward mixing.
- **Some hands have no build.** Four of a Kind, Straight Flush and Five of a Kind have no family.
  Five of a Kind can't even be made without duplicate cards.
- **Some systems have few payoffs.** Sundering cards (deck thinning), card upgrades, monster
  rules, item order and discards each have 1–3 items. None is a build you can aim for.

**The risk of adding 40 items:** with 108 items instead of 68, any one item shows up in a shop
about a third less often. Combos you're chasing get harder to find. The plan handles this in
section 6.

## 2. Where the new maps go (decided: C, 2026-12-06)

Today a run is 5 maps in a fixed order, each ending in its boss. The 5 new maps can fit in three
ways:

| | How it works | Good | Bad |
|---|---|---|---|
| **A. Longer run** | 10 maps in order | Simple; every boss every run | Runs twice as long (~40 min). Depth HP scaling (+15% a map, compounding) makes map 10 about 3.5x map 5's HP, so every number needs retuning |
| **B. Random pair** | Each depth (1–5) has two maps; the run draws one | Same run length; runs differ | You can't plan for a boss; you meet each boss only half the time |
| **C. Player chooses** | After each boss, pick the next map from the two at that depth, with each boss's name, rules and look shown | Same run length; a new decision each map; you can steer toward bosses your build beats | Players may always dodge the hard boss (fix: give the harder map a better reward, e.g. a Rare item room) |

**Decided: C.** It adds a real choice, keeps runs at 10–20 minutes, and fits the boss intro
screens already built. The first map's choice happens on the map screen at run start. The harder
map of each pair gets a better reward (a Rare item room) so players don't always dodge it.
Built in round 31: the bot test showed that the reward alone made the hard path the easier one
(9.0% wins against 5.5% on Normal), so every monster on a hard map has `hardMonHpPct` (115%) of its HP.
With that, the hard path wins 4.4% against the standard path's 5.5%.

**Replaced in round 36 (2026-12-07)** by the world tree of section 11, at the user's request: the
maps are areas on one linked map, entered in any order the links allow, not a pick of 1 of 2.

## 3. Five new bosses and maps

Each new map pairs with an existing one at the same depth and difficulty. Each boss brings one
**new rule** (8 new rules in all, added to the normal monster pools from that depth on), so the
new bosses play differently, not just look different.

| Depth | Map | Boss | Look | Rules | Line |
|---|---|---|---|---|---|
| 1 | The Velvet Pit (casino cellar, red felt) | **Vox-Eye**, Voice of the Velvet Pit (was the Pit Boss) | The user's painting: one great eye in a ring of speakers and sound waves | **Taxman** (each throw costs $2; at $0 it costs 3 HP), Armored | "Hear that? The House takes its cut." |
| 2 | The Hall of Masks (theatre, velvet curtains) | **Archon of the Chroma**, Lord of the Masks (was the Hanged Jester) | The user's painting: a masked robed mage in stained-glass colours with a galaxy staff | **Inverted** (2s score as Aces and Aces as 2s), Fog | "Every colour you see is a lie." |
| 3 | The Gearworks (brass clocks, steam) | **Chronos-Eye Wraith**, Keeper of the Hours (was the Clockwork Croupier) | The user's painting: an eye in a gear, wrapped in dark smoke, with orbiting clock parts | **Enrage** (attacks 1 turn sooner after each of its attacks), Greedy | "Your time is up." |
| 4 | The Rot Chapel (mossy stone, green candles) | **Sylph of Decay**, Mother of Rot (was the Plague Abbess) | The user's painting: a rotting winged fairy covered in eyes | **Hollow** (cards with no upgrade score half points), Leech | "All plain things rot." |
| 5 | The Empty Table (void, one floating card table) | **The Seraph of Eyes**, Watcher of the Empty Table (was the Void Dealer; changed 2026-12-06 at the user's request) | The user's own painted art: a hooded figure in a red-trimmed robe with a white three-eyed mask, a rainbow halo and three pairs of eye-covered wings. Drawn from `assets/boss-seraph-sheet.png`, the 30 frames of the user's GIF, not pixel art | **Silence** (no Rites this fight), **Shackled** (your leftmost item does nothing), **Shuffle** (your items change order each throw) | "I have seen every hand you will play." |

**Boss art (2026-12-06, at the user's request):** every boss is now the user's own painted art, not
pixel art. The Seraph is a 30-frame animation; the other nine are stills from the user's sheet, cut by
`tools/boss-cut.py` into `assets/boss-<id>.png`, that breathe or hover in place. Each boss keeps its id,
rules and numbers. The five old bosses became: the Gatewarden → **Oblivion Sphinx** (Riddler at the
Gate), the Hollow Matron → **The Crawling Eye-Stalker** (Mother of a Thousand Eyes), the Drowned
Knight → **Spinal-Hydra** (Coils of the Drowned Vault), the Bone Colossus → **Flesh-Weaver's
Masterpiece** (Pride of the Bone Court), the Ashen Wyrm → **The Flayed Cathedral** (The House Itself).
The old pixel figures stay in the code and show only until a painting has loaded.

Two more new rules for normal monsters: **Pickpocket** (steals $3 when it hits you) and
**Brittle** (your Crystal cards always shatter).

**New regular monsters:** each new map reuses 3 existing kinds and adds 1 new one (Card Imp,
Mask Moth, Brass Beetle, Rot Toad, Star Wisp). That's 5 more monster sprites. They could be
dropped to save art time, but the maps would then look like reskins.

**Boss variants:** like the current bosses, each new boss gets 3 rule sets, and the map draws one.

## 4. Five new heroes

Each new hero is built around one of the thin systems from section 1, so picking that hero
points you at a new build.

| # | Hero | Title | HP | Discards | Hand bonus | Ability | Look | Line |
|---|---|---|---|---|---|---|---|---|
| 6 | **Mother Grim** | The Undertaker | 70 | 3 | Four of a Kind +2 Mult | **Last Rites:** starts each map with a Sunder Rite; each card you Sunder gives +1 Mult for the rest of the run | Black veil, gravedigger's shovel, lantern | "Every card gets buried." |
| 7 | **Pell** | The Tinker | 55 | 3 | Two Pair +1 Mult | **Gearwork:** +1 item slot; the first item you buy on each map is half price | Goggles, backpack of gears, wrench | "Everything has a use." |
| 8 | **Odile** | The Jeweller | 60 | 3 | Straight Flush +3, Flush +1 Mult | **Polish:** Card Altar upgrades cost half; each scored upgraded card gives +1 Mult | Loupe over one eye, gem-studded gloves | "Every card can shine." |
| 9 | **Nyx** | The Rulethief | 65 | 3 | Three of a Kind +1 Mult | **Loophole:** +3 Mult for each rule on the monster | Masked thief draped in broken wax seals | "Rules are for the House." |
| 10 | **Sable** | The Shuffler | 55 | 5 | Pair +1 Mult | **Riffle:** each discard gives +1 hand size on the next throw (up to +2) | Long coat lined with cards, cards flowing between hands | "Cut, shuffle, deal again." |

All numbers are starting points for the bot to tune.

**Unlocks (decided: ladder only, 2026-12-06).** The ladder continues as today: a Brutal win with
hero N opens hero N+1 on Normal, so Mother Grim opens after a Brutal win with Lucky Sal, and Sable
after a Brutal win with Nyx. Reaching Sable takes 9 Brutal wins in all. The new heroes are a
long-term goal, not something most players see early.

## 5. Forty new items

Five new build families, each with 5–6 items, plus 7 **bridge** items that link existing
families. Rarity: 15 Common, 16 Uncommon, 7 Rare, 2 Legendary.

### Graveyard: thin the deck (Sunder)
Works with Bone Saw, Gravedigger and Mother Grim.

1. **Ossuary** (U): +1 Mult for each card your deck is below its starting size.
2. **Tombstone** (C): every shop offers a Sunder Rite.
3. **Grave Robber** (C): each card you Sunder gives +3 points on every throw for the rest of the run.
4. **Bare Bones** (R): x2 Mult while your deck has 30 cards or fewer.
5. **Exhume** (U): discarded face cards are destroyed and give $2.
6. **Bone Tithe** (C): each Sunder heals 3 HP.

### Armory: many items, item order
Works with Vanguard, Mimic, Echo Stone and Pell.

7. **Tool Belt** (U): +2 Mult for each item you hold.
8. **Weapon Rack** (R): your leftmost item acts twice (Echo Stone does the rightmost).
9. **Collector's Case** (U): x1.5 Mult if you hold items of 3 or more rarities.
10. **Pawn Ticket** (C): selling an item gives its full price.
11. **Magpie** (C): +1 Mult for each item you've bought this run.

### Jeweller: card upgrades
Works with Ember Brand, Midas Hand, Glass Ladder and Odile.

12. **Jeweller's Loupe** (C): +4 Mult (planned +2; raised after the round 33 bot test) for each different upgrade among the scored cards.
13. **Rune Lantern** (U): scored Runed cards also give $1.
14. **Crystal Heart** (R): each Crystal card that shatters gives this item +x0.1 Mult for the run.
15. **Masterwork** (U): upgraded cards score +25 points (planned +10).
16. **Tuning Fork** (R): Resonant cards score 3 times instead of 2.
17. **Gem Cutter** (C): your first Card Altar upgrade on each map is free.

### Rulebreaker: turn monster rules into power
Works with Broken Crown, Rule Key, Nullstone and Nyx.

18. **Contract** (C): +$1 for each rule on a monster you kill.
19. **Fine Print** (U): cards zeroed by Dead Suit or Faceless score 5 points instead of 0.
20. **Echo Chamber** (U): +4 Mult for each time in a row you've thrown the same hand type (Echo
    still zeroes the repeat, so this fights the Matron).
21. **Shackles** (U): the monster's first attack comes 1 throw later for each rule it has.
22. **Rule Eater** (L): each rule on a monster you kill gives this item +x0.1 Mult for the run.

### High Roller: Four of a Kind, Straight Flush, Five of a Kind
The hands no family uses today.

23. **Quad Crown** (U): x3 Mult on Four of a Kind (planned x2).
24. **Royal Road** (R): each Straight Flush you throw levels Straight Flush by 1.
25. **Loaded Deck** (U): at the start of each map, add a copy of your deck's most common rank.
    This makes Five of a Kind possible.
26. **Five Fingers** (L): Five of a Kind can be levelled, and scores x4 Mult (planned x3).
27. **Kicker** (C): +2 Mult (planned +1) for each thrown card that doesn't score.
28. **Big Score** (C): +40 points (planned +20) on Four of a Kind or better.

### Tempo: discards and hand size
Works with Pickpocket, Extra Pocket, Morwen and Sable.

29. **Sleight of Hand** (C): your first discard each fight is free.
30. **Card Counter** (U): +2 Mult (planned +1) for each card discarded this fight.
31. **Shuffle Up** (C): discarding exactly 5 cards gives $1.
32. **Burn Pile** (R): x(1 + 0.25 (planned 0.15) per discard this fight) Mult.
33. **Quick Hands** (U): +1 hand size on your first throw each fight.

### Bridges: link two existing families
These are the items most likely to produce builds no one has tried.

34. **Wedding Ring** (U): each suit ring also counts the other suit of its colour (Hearts with
    Diamonds, Spades with Clubs). *Tide + rings*
35. **Court Ladder** (U): x2 Mult on a Straight made of 10, J, Q, K, A. *Ladder + Court*
36. **Gilded Fang** (U): Gilded cards in a Pair give $1 and +3 Mult. *Hoard + Fangs*
37. **Thorned Heart** (C): when hit, +1 Mult on your next throw for every 5 damage taken.
    *Thornwall + any*
38. **Low Court** (C): 2s count as face cards. *Gutter + Court*
39. **Tidal Ladder** (R): for items, a Straight also counts as a Flush, and a Flush as a
    Straight. *Tide + Ladder*
40. **Ante Up** (C): pay $2 when a fight starts for +6 Mult that fight. *Hoard + any*

**Built in rounds 32 and 33.** Where the list above left a choice open, the build decided:

- **Counting from when you take the item.** Grave Robber, Crystal Heart and Rule Eater count
  only what happens after you take them, like Bone Saw. Magpie counts every item bought this run.
- **Per card.** Bone Tithe heals for each card Sundered, not each Rite.
- **Ossuary's starting size** is the deck after the charm, so Weighted Deck starts it at 44.
- **Caps.** Crystal Heart stops at x3 (`it_crystalheartMax`) and Rule Eater at x4 (`it_ruleeaterMax`).
- **Exhume** never takes the deck below `minDeck`. A destroyed card is not a Sunder.
- **Echo Chamber** counts only within one fight.
- **Low Court and Tidal Ladder** change what items see. Rules such as Faceless still use the
  real card.
- **Ante Up** charges nothing and gives nothing when you have less than $2.
- **Loaded Deck** adds a plain card with the suit of a random card of that rank.
- **The bridge items** join both of their families' key-item lists, so they also count toward
  putting those builds together.
- **Families.** Six new build families:
  - Graveyard: deck of 44 cards or fewer.
  - Armory.
  - Jeweller: 6 or more upgraded cards.
  - Rulebreaker.
  - High Roller.
  - Tempo.

  That makes 16 families. The family bots play each one.

## 6. Ten new charms

Charms set a run's direction before the first shop, so these point at the new families.

| Charm | Rarity | Effect | Unlock |
|---|---|---|---|
| **Gravekeeper's Lantern** | C | Start with 2 Sunder Rites | Sunder 20 cards |
| **Weighted Deck** | C | Remove every 2 and 3 from your starting deck | Throw 50 Pairs |
| **Route Compass** | C | Pick the next map from both options plus a preview of the map after it | Reach map 3 |
| **Tool Kit** | U | Start with a random Common item | Buy 30 items |
| **Fifth Ace** | U | Add a 5th Ace to your deck | Throw a Four of a Kind |
| **Wild Card** | U | One random card in your deck counts as every suit | Throw 25 Flushes |
| **Debt Marker** | R | Start with $25; shop items cost $1 more | Hold $60 at once |
| **Glass Pact** | R | Every starting card is Crystal; -30% max HP | Shatter 25 Crystal cards |
| **Two-Faced Coin** | R | Each fight, a coin flip: x1.5 Mult or x0.75 Mult for that fight | Win with Lucky Sal |
| **Old Friend** | L | Also get a second hero's ability (picked at random) at half strength | Unlock all 10 heroes |

**Built in round 33.**

- **Route Compass.** The route screen lists the next depth's two bosses and their rules. Those
  maps are made in advance, so the preview is exactly what you will get.
- **Wild Card.** The card shows a four-colour band. It counts as every suit for hands and rings,
  but Dead Suit still uses its printed suit.
- **Old Friend.** Its unlock cannot be reached until round 34 adds the five new heroes. Half
  strength (`ch_friendPct`, 50%) means:
  - Knight: half the block.
  - Rogue: an x1.5 Ambush.
  - Witch: half the Hex.
  - Brute: half the Rage Mult.
  - Gambler: half the chance.

  The round 34 heroes will need their own half-strength abilities.

## 7. Keeping 108 items from flooding the shop

1. **Most new items start locked.** The 7 bridges and the Common Graveyard and Tempo items are
   open from the start. The other 28 unlock through new achievements (one per item, as round 26
   did) or by unlocking the matching hero. A new player sees the same shop as today.
2. **Bigger shops (decided, 2026-12-06).** Shops show 4 items instead of 3. Today the 3 is
   written into the engine (`shopOffers` in `src/game/engine.ts`); it moves to a new
   `shopItems` setting in `data/config.json`, default 4. Oath 2 still removes one slot (4 becomes
   3). The steering that already exists stays: at `familyOfferChance` (45%), the first slot
   offers an item from the family you hold the most of, so with 4 slots the other 3 are random.
   The shop screen needs a layout that fits 4 items on a phone. More choice per shop makes runs
   easier, so the round 35 balance pass checks that Normal stays at a 4–8% win rate.

## 8. Things that change outside the content

- **Leaderboard:** the Worker replays runs with the engine's rules. New items and maps change
  what a seed does, so old scores won't replay. **Plan:** start a new season. Version the boards,
  keep the old top scores visible as "Season 1", and redeploy the Worker in the same release.
- **Saved runs:** a run saved mid-way by the old version can't load in the new one. It will end
  with a message, not crash.
- **Codex and achievements screens** need room for 15 families, 108 items, 30 charms and the new
  achievements (scrolling pages).
- **Hero select:** 10 heroes won't fit as 5 tall cards. It needs a 2-column grid or a carousel
  (a mockup comes with the hero round).

**Changed after round 33, at the user's request (2026-12-07):**

- **Mimic copies any item.** It counts as the item to its right, whatever that item is, except
  another Mimic. An item in the left-to-right pass acts twice, as before. Any other item counts
  as held twice: number effects add up per copy (two Big Hands: two more cards; Face Paint: its
  points twice; a suit ring: its Mult twice; Midas: its xMult twice), and on/off effects (Sleight,
  Glove, Clover and the like) gain nothing from a second copy. The Echo Stone and the Weapon Rack
  still repeat only pass items. This replaces "if that item can be copied" in
  `charms-legendaries-achievements.md`.
- **A card holds up to two different upgrades** (for example Runed and Gilded), and both score. The
  first upgrade fills the first slot and a different one fills the second. The Card Altar offers
  upgrades to cards with a free slot, never one the card already has. A Gild or Rune Rite on a
  card that is full replaces its second upgrade. A second upgrade draws as an inner frame and a
  line along the bottom edge in its colour. The Jeweller's Loupe counts each different upgrade
  on a card. Masterwork still adds its points once per upgraded card.

**Built in round 35 (2026-12-07): the five heroes and the Forge.**

- **Heroes.** The five heroes of section 4 are in the game with the abilities, HP, discards and
  hand bonuses above; every number is in `data/config.json` (`grim_*`, `pell_*`, `odile_*`,
  `nyx_*`, `sable_*`). Details the table left open:
  - Mother Grim's Rite is added at the start of each map only when a Rite slot is free. Her
    Mult counts every card Sundered this run, by any means.
  - Pell's lower price applies to the first item bought on each map, in any shop.
  - Odile's Polish gives its Mult once per scored upgraded card, not once per upgrade.
  - Nyx counts the monster's rules when the throw is scored, so a rule gone (Rule Key) no
    longer counts.
  - Sable's extra cards are drawn at once and leave the hand after the next throw.
  - With the Old Friend charm each new hero's ability works at `ch_friendPct` %; Pell's extra
    slot needs the full ability, so a friend Pell gives none.
- **Looks** follow the concept sheet `design/concepts/round35-heroes.png`
  (`src/art/heroes35.ts`). The hero select shows the ten heroes as a grid of 2 rows of 5, with
  the chosen hero in full below it.
- **Unlocks** follow the ladder decided above. A profile from before round 29 keeps only what it
  had among the first five heroes.
- **The Forge**, a new map room (`pForge`), added at the user's request. It does not replace the
  Card Altar. You pick an upgraded card to melt down, then a card to take its upgrades. Each
  upgrade the second card can take moves onto it (the two-upgrade limit of section 8 applies), and
  the melted card leaves the deck. A visit allows `forgeFuses` fuses: the first is free, each
  later one costs `forgeCost`. A fuse is refused when the second card can take none of the
  upgrades, or when the deck is at `minDeck`. The family and greedy bots take the free fuse only,
  from their lowest upgraded card into their highest card.
- **Tuning.** The first numbers gave Grim 8.4 % on Normal and Odile 0.6 %, Sable 1.1 %, Pell
  1.4 %. Changed: Grim HP 60 and Four of a Kind +1; Pell HP 65 and Two Pair +2; Odile HP 70,
  +1 discard, Flush +2 and Polish 3; Sable HP 65, Pair +2 and a Riffle cap of 3. Held-out bot
  runs (seeds 5000-5399, `production/qa/bot/round-35-heldout-*.md`), no run left unfinished:

  | Mode | All | Knight | Rogue | Witch | Brute | Gambler | Grim | Pell | Odile | Nyx | Sable |
  |---|---|---|---|---|---|---|---|---|---|---|---|
  | Normal | 3.5 % | 1.9 | 3.3 | 5.5 | 3.0 | 2.7 | 5.9 | 3.6 | 2.8 | 3.6 | 2.7 |
  | Brutal | 1.7 % | 1.4 | 2.3 | 3.6 | 1.1 | 1.4 | 1.6 | 2.2 | 0.6 | 0.9 | 1.4 |
  | Hell | 0.4 % | 0.5 | 0.3 | 0.9 | 0.5 | 0.3 | 0.5 | 0.5 | 0.2 | 0.2 | 0.2 |

  Every hero is within 3 points of the Normal average. Normal as a whole stays below the 4-8 %
  target, as in round 34 (3.8 %); the new heroes did not cause it.
- **No new items.** The heroes lean on items that already exist (Graveyard for Grim, Armory for
  Pell, Jeweller for Odile, Rulebreaker for Nyx, Tempo for Sable).

## 9. Build order

Each round ships on its own, with tests, bot runs and screenshots. Concept sheets come before
each art round, like round 30.

| Round | What | Why this order |
|---|---|---|
| 31 | Map choice (section 2), 8 new rules, 5 bosses and maps, 5 new monsters | Independent of items and heroes; changes run structure, so it goes first |
| 32 | Items 1–22 (Graveyard, Armory, Jeweller, Rulebreaker), their families in the bot, 4-item shops | The heroes depend on these systems existing |
| 33 | Items 23–40 (High Roller, Tempo, bridges), 10 charms, new achievements | |
| 34 | 5 heroes, the select-screen redesign, unlock paths, reveal screens | Last, so each hero lands on top of its build |
| 35 | Balance pass on held-out seeds, new leaderboard season | |

## 10. How we'll know it worked

Measured with the bot on held-out seeds after round 35, compared with round 28:

- **Mixed builds:** wins that put 2 or more families together rise from roughly 15% to 35% or more.
- **Every family can win:** all 15 families win between 3% and 10% on Normal.
- **No must-pick item:** no single item is taken in more than 40% of runs.
- **Heroes are even:** each hero's Normal win rate is within 3 points of the average.
- **Runs stay the same length:** median turns per run within 10% of today (about 42–46).
- **Normal doesn't get easier or harder overall:** win rate stays between 4% and 8%.
- Plus your own play: you try at least 3 builds you couldn't make before.

## 11. The world tree (round 36, 2026-12-07)

The user asked for a dungeon map like Doomfields': areas linked in a tree, not a pick of 1 of 2
after each boss. Decided with the user: each area is a whole map (its rooms, then its boss), and
the player may go to any linked area, sideways and back down too.

- **Shape** (`WORLD` in `src/game/data.ts`): the ten maps on a grid of 3 columns and 5 rows, row =
  the map's depth. The original maps run up the middle; each hard map sits beside its row, left and
  right in turn. Each hard map links to the middle area of its row and of the next row up (the
  depth-4 hard map: of its row and the row below). The middle areas link up the column.
- **Moving.** A run starts on either bottom area. After each boss the dungeon screen opens: every
  area not yet cleared that is linked to a cleared one can be entered. Beating a top-row boss (the
  Ashen Throne or the Empty Table) wins.
- **Detours cost.** An area's monsters are as strong as the greater of its row and the number of
  areas cleared, at most the top depth. A detour gives one more map of rooms, shops and rewards,
  fought at the run's current strength, so going back down to an easy area is never free.
  Past the top depth, each extra area cleared gives every later monster `detourHpPct` (25 %) more
  HP. Without it the bot's detours tripled the Normal win rate (3.7 % with no detours, 10.3 % with
  them, seeds 5000-5099); at 25 % it is 5.9 %, at 50 % detours became a trap (2.4 %).
  Held-out bots with it (seeds 5000-5399, 16 policies): Normal 5.0 % (round 35: 3.5 %), Brutal
  2.7 %, Hell 0.2 %, no run left unfinished. Mother Grim is the outlier at 10.6 % on Normal and Sable
  the lowest at 2.0 %; every other hero is between 2.7 % and 6.7 %.
- **Once-per-map effects** (Pell's discount, the Gemcutter, the Lodestone) count areas entered, so
  two areas at the same depth each get their own.
- **The Route Compass** now shows the bosses one passage beyond the areas you can enter.
- **The screen** shows every area as a box with its boss (a question mark until it can be entered
  or the compass shows it), the passages between them, *You are here* on the last cleared area,
  and the chosen area in full below: its boss, the boss's rules, the depth it would be fought at.
- **The bot** climbs toward the top row; while above 80 % HP and under 7 areas it detours first.
- **Saves from before** have no list of cleared areas; they count the middle path below their depth
  as cleared.

## Decisions for you

1. ~~Map structure~~: **C, player chooses** (decided); since round 36, **the world tree** (section 11).
2. ~~New hero unlocks~~: **ladder only** (decided).
3. ~~Shop~~: **4 random items per shop** (decided).
4. Anything to cut, swap or rename among the heroes, bosses, items and charms.
