# Game Brief: Rulebreaker Bosses

## In your words
planning on A poker based roguelite game where player choose a hero and fight a monster each round. monsters and heroes have their own hp stat. each turn hero fan out 5 cards in the air above his hand to through at monster. The damage done to monster will be calculating by total point of 5 cards multiply with x where x is higher when the rank of hand is higher in regular poker hands rank. before the cards been throw, player can discards up to 5 cards for 3 times each turn.
-EAcH HERO HAVE DIFFERENT HP, BONUS X MULTI STAT with different hands, bonus discard ...
-monsters have their own attack stat and have delay turns like 1 can attack once for every 2 hero's turns. their stats will be higher with bosses.
-you get to choose a hand to level up from 3 after killing monster and some gold. after each round is a shop where you can spend gold to buy item or reroll shop or to buy some health.
-only cards that make a hand counts except when you have some specific items
* be punchy and roguelite. learn some mechanics from balatro, doomdepth and doomfields to make the game fun
* back of hero will face the viewer, hero on the bottom left, monster on the top right, hero's hp and items on the bottom right, monster hp on the top left
* the dungeon system can be something like in the image but without the shop. some room heal heros, some give special artifact, some give golds, some big monster, the end is bosses
* it can borrow doomfields dungeon map and balatro's jokers system as items
Concept picked: Rulebreaker Bosses.
1. Heroes: lets start with 5 heroes, each with different stats and abilities.
2. Threat: monster does show countdown, strong monster is slower, weak monster is faster. monster gets stronger the deeper you went to the dungeon
3. Deck: a standard 52-card deck reshuffled at the start of every fight, with cards worth Ace 11, faces 10, numbers face value. players can add cards, remove or enhance at special rooms using golds
4. Look: dark-fantasy pixel art in the spirit of Doomdepths and Doomfields, with a torch-lit dungeon, chunky monsters and a glowing card throw with a CRT glow and dither
5. Challenge: dying end the run. challenge starts around third fights
6. Goal: several maps in a row like doomfields
7. Slice: make the whole game
Sketch: hero on the left with 5 cards fanned above the raised hand; monster top right; "Monster HP" bar top left; "HP" bar and "Items" (4 slots) bottom right.
After play: REDESIGN THE GAME TO LOOK MORE MODERN
After play: Light touch (keep the pixel art and the CRT; tidy the interface: type, spacing, gauges, buttons)
After play: USE PLAYWRIGHT PLUGGIN TO REDESIGN ASSETS FOR THE GAME SO IT LOOKS MORE INTERESTING (Pixelwright; heroes first)
After play: Yes, monsters next
After play: Yes, backgrounds

**Pitch:** Throw poker hands at dungeon monsters, and outplay each boss's twisted rule before its countdown hits zero.

**Genre:** roguelike deckbuilder (poker-hand combat)

**Controls:** mouse or touch: click cards to select, Discard or Throw buttons, click a map room to move. Keys: 1–8 select cards, D discard, Space throw. *(guessed)*

**Question:** Does reading a monster's rule and countdown, then building the right poker hand under that pressure, stay fun over a full three-map run?

**Hooks:** each monster breaks a poker rule (one suit is dead, only one discard, face cards are worth 0); visible attack countdowns where strong monsters are slow and weak ones fast; hand ranks are your weapon and you level them up.

**Intent:** payoff builds *(from Balatro)*

## Look and references
- Look: dark-fantasy pixel art, torch-lit stone dungeon, chunky monsters with distinct silhouettes; cards glow as they fan out and fly with a trail; CRT scanlines and dither over the whole screen. Palette: deep blue-black stone (ground), warm torch orange (light, hero), blood red (threat, monster HP), pale bone and gold (cards, accent); shadows cooler, light warmer. Art at 320×180 (2×2 logical pixels on a 640×360 screen), scaled up by whole numbers. Signature: the 5 thrown cards hang in a glowing arc above the hero's hand before they fly. Every figure drawn, no emoji, no plain circles. Heroes and all 13 monsters: hand-drawn sprites from the Pixelwright studio (assets/hero-*.png, assets/monster-*.png). Backdrop: a Pixelwright stone hall with a portcullis gate framing the monster, banner, chains and sconces (assets/backdrop-dungeon.png), lit in code by the two torches with dithered falloff. Interface: Bahnschrift for numbers and labels, the serif for names and headers; chamfered obsidian panels, gradient gauges, buttons with key chips, points and Mult as pills.
- References: Doomdepths and Doomfields (the dark pixel dungeon, the branching map web, the acts), Balatro (hand ranks × points, Joker-style items, CRT glow, rule-changing bosses); references/ sketch (screen layout) and map screenshot (map shape).
- View: 2D · Camera: static fight screen, the hero seen from behind at left, the monster facing them at top right.

## First minute
Pick 1 of 5 heroes (portrait, HP, hand bonus, ability). The map appears and you click the first fight. A rat-thing appears with "attacks in 1". You're dealt 8 cards, select a pair, and a hint shows "Pair: 2 cards × 2". You discard junk once, find three of a kind, and throw: the cards arc up above your hand, fly, and the damage counts up card by card, then × mult, and the monster bursts. You pick 1 of 3 hands to level up, take gold, buy your first item in the shop, and you're back on the map.

## Challenge
Fights 1–2 are gentle. The third room on any path is a real fight: an elite or a fast monster whose rule bites. Monster HP, attack and rule harshness grow each row and each map. Bosses have big HP, a slow but heavy attack and the harshest rules. Dying ends the run; you restart with a fresh hero choice.

## Core loop
- Choose a room on the branching map.
- Fight: select, discard (3 times), throw a hand; damage = scoring cards' points × the hand's mult; the monster's countdown ticks and it hits back.
- Win: pick 1 of 3 hands to level up, plus gold, then the shop (items, reroll, health).
- Repeat up the map; beat the boss to reach the next map.

## Goal & fail state
- Win: beat the boss of map 3 *(provisional: "several maps", taken as 3)*.
- Fail: hero HP reaches 0, which ends the run.

## Features
- [x] Fight screen in the sketch's layout: hero, monster, HP bars, 4 item slots, 8-card hand
- [x] Poker scoring: only scoring cards count; points (A 11, faces 10) × hand mult; damage counts up card by card
- [x] 3 discards of up to 5 cards each, then throw; a monster countdown that ticks per throw and hits for its attack
- [x] Monster rules (8+ kinds), elites and 3 bosses; at least 4 monster kinds per map, each with its own speed and attack
- [x] 5 heroes: HP, per-hand mult bonuses, bonus discards, one ability each
- [x] After a kill: pick 1 of 3 hands to level up, plus gold; shop with ~25 Joker-like items, reroll and buy health
- [x] 3-map branching dungeon: fight, elite, heal, artifact, gold, card altar (add, remove or enhance cards for gold) and boss rooms
- [x] Juice: card arc and throw, rising count, screen shake, kill burst, CRT glow

## Your systems
- choose a hero (5 heroes) · in the slice
- poker hand combat with discards · in the slice
- monster countdown and rules · in the slice
- hand level up after a kill · in the slice
- shop after each fight (items, reroll, health) · in the slice
- Joker-like items · in the slice
- branching dungeon map, several maps · in the slice
- card add / remove / enhance rooms · in the slice

## Keep
-

## Avoid
- Shop rooms on the map (the shop comes after each fight instead)
- Balatro's, Doomdepths' and Doomfields' names, art, characters and UI

## Out of scope
- Written events with choices: add it as a feature
- Harder difficulty levels opened by a win: change it after play
- Potions and other one-use items: change it after play
- Heroes, items and cards unlocked over many runs: grow it

## Build order
1. One full run: hero select, 3 maps, fights with rules and countdowns, rewards, shop, the boss of map 3, and death that ends the run.

---
**Kill condition:** if choosing what to throw feels automatic (always the obvious best hand) after one tuning round. *(guessed)*

**Who it's for / what they feel:** Balatro and Slay the Spire fans who want poker combos with a fight's pressure. *(guessed)*

**Games you love / don't:** Love Balatro (the scoring and Jokers), Doomdepths and Doomfields (the dungeon and maps).
