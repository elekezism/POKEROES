# The values' notes

What `prototypes/rulebreaker-bosses/config.js` said beside its values, kept here because `data/config.json`
holds no comments. The values themselves are in `data/config.json`.

- `seed`: every gameplay random call reads rng(), seeded from this (or ?seed= in the address)

---- Turn and hand
- `handSize`: cards held
- `discardsPerTurn`: discards each turn, before hero bonus
- `throwMax`: most cards raised, thrown or discarded at once

---- Economy (gold)
- `goldFight`: gold for a normal kill
- `interestPer`: +1 gold per this much held, after a kill
- `rerollCost`: first shop reroll
- `rerollStep`: added per reroll in one shop
- `healCost`: first heal bought in one shop
- `healAmount`: HP per heal bought
- `costCommon`: item prices by rarity
- `sellPct`: % of price back when selling

---- Rooms
- `restHealPct`: campfire rest, % of max HP
- `mapHealPct`: healed when a new map starts
- `altarEnhChance`: % an added card comes enhanced
- `minDeck`: removal stops at this deck size

---- Map
- `mapRows`: rooms before the boss
- `mapCount`: maps in a run
- `pElite`: room weights (%), the rest are fights

---- Monster scaling (the challenge ramp)
- `rowHpGrowth`: % monster HP per room deeper
- `rowAtkGrowth`: % monster attack per room deeper
- `map2Hp`: % HP on map 2
- `map2Atk`: % attack on map 2
- `armorBase`: Armored rule, map 1
- `spiteGain`: Spite: attack gained per failed throw
- `leechPct`: Leech: heals this % of its attack
- `thornsCost`: Thorned: HP per discard
- `fogCount`: Fog: cards dealt face down

---- Hands: base Mult, and what each level adds (points, Mult)

---- Card enhancements (altar)
- `enh_serrated`: +points when scored
- `enh_runed`: +Mult when scored
- `enh_crystal`: xMult when scored
- `enh_gilded`: gold when scored

---- Heroes: HP, extra discards, hand Mult bonuses, ability values
- `knight_block`: % less damage taken
- `rogue_ambush`: first throw's damage multiplier
- `witch_hex`: points per discard, on the next throw
- `brute_rage`: HP missing per +1 Mult

---- Monsters: HP, attack, turns between attacks (map-1 values; maps scale them)

---- Items (Joker-like): their numbers
- `it_thorn`: damage back per hit, times the map number

---- Feel (seconds)
- `arcHang`: cards hang in the arc before flying
- `shakeMax`: screen shake cap, pixels

- packCost: price of the shop's Card pack
- packSize: cards shown when a pack opens (pick one)
- packRareChance / packUncommonChance: % chance a pack is Rare / Uncommon (the rest Common)
- packUpgradeCommon / Uncommon / Rare: % chance each card in a pack of that rarity is upgraded
- normal_hp / normal_atk, brutal_hp / brutal_atk, hell_hp / hell_atk: % of monster HP and attack in each difficulty mode (Normal 100)
- hellFirstCd: in Hell, every monster's first countdown (its reset after attacking stays its own)
- it_lowblow: extra times each scored 2-5 scores with Low Blow
- riteCost / riteSlots: price of the shop's Rite and how many Rites you can hold
- riteSurgeChance: % chance the shop's Rite is Surge
- rite_surge: xMult a Surge Rite gives the next throw
- familyX / familyX3: xMult a finished build family gives its hands (x3 with 3 or more key items)
- familyOfferChance: % chance a shop's first item is a missing key item of the nearest build family
- oathEliteHp: % elite HP at Oath 4 and above
- oathPrice: extra $ on Rites and packs at Oath 5
- it_crown, it_lowtide, it_royal, it_spikedPer, it_glassladder, it_gildedladder: the six bridge items (round 13)
- it_bonesaw: +Mult per card destroyed with Sunder; it_candle: +Mult per Rite cast this run
- familyDual: the payoff each family gives when two are put together in one run
- bountyGold / bountyHardGold: gold for a met fight bounty, and the extra on Brutal and Hell
- bountySwiftThrows: the most throws a 'swift' bounty allows
- musicVol: music loudness under the master volume
- juiceMassacre: damage as a multiple of the monster's max HP that counts as a Massacre
- juiceHitstop: seconds the game freezes on a big throw
- musicLift: tempo multiplier after a build payoff, for the rest of the fight
- bossSlotBonus: item slots won by beating the first boss (round 18)
- witch_hexMult: Mult each Witch discard adds to the next throw, on top of witch_hex points
- gateRow: the map row (0-based) where every room is a Gate elite carrying one boss rule and paying a free hand level; 0 turns Gates off
- discardsPerFight: discards each fight starts with (replaces discardsPerTurn, round 21); the hero's _disc and Extra Pocket add to it
- score_fight / score_elite: points per monster / elite slain; score_boss: points per boss times its map number (1, 2, 3)
- score_throw: points per square root of the best throw; score_family: points per build family put together
- score_win: points for a win, plus score_hp per HP left; score_brutal / score_hell: % score multiplier for the mode; score_oath: +% per Oath level
- rank_D..rank_SS: the score each rank needs (calibrated from bot runs, round 21)
- handSize raised 8 -> 9 in round 21 to offset 3 discards per fight (bot: 9 of 10 families at 5%+ on Normal tuning seeds, vs 2 of 10 at 8)
