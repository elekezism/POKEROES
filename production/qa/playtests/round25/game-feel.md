# Round 25 playtest: game feel and juice

Lens: how a throw, a hit, a kill and a death feel; score-climb spectacle; timing and waiting;
readability during the action; the new pixel art.

## What I did

- Headless Edge (`?manual=1&unlock=all`), stepping the game one frame (1/60 s) at a time and logging
  `state.popups`, `shake`, `hitstop`, `fight.disp` and the animation state on every frame.
- Knight, seed 7: a real Two Pair throw (108 damage, Armored monster), then a "No damage" throw and
  the monster's attack. Witch, seed 21: 16 real throws over 3 fights (gnawer, skeleton, bat) with a
  simple pair/flush picker, frames counted for each throw.
- Forced scenarios on seed 7 (I edited `window.game.run` in the page, not the repo): Two Pair at Lv40
  against a 1,000,000 HP monster (34,440 damage) and against a 900 HP monster (Massacre and kill);
  Two Pair Lv1 at the same HP (120 damage) as the small-hit control; the hero at 3 HP against a
  30-attack monster (death); and bosses forced as the brief allows (`mon.kind = 'wyrm'|'warden'|'matron'`, `boss = true`).
- Read `src/main.ts` (play() event handlers 741-850, applyStep 725-734, sfx 154-187, popups and
  shake 681-686, hitstop 1112, tap-to-skip 1722-1726, fight HUD 1503-1548), `src/art/cast.ts`,
  `src/art/pixel.ts`, and `data/config.json` (juice 45-46, timing 231-234).

Screenshots: `production/qa/playtests/round25/shots/game-feel/`
- `throw-normal-sheet.png`: a 108-damage throw, then the monster's attack, frame by frame
- `preview-shows-result.png`, `midcount-f74.png`, `damage-f138.png`: the same throw at full size
- `hit-massacre-sheet.png`: a 34,440 Massacre, frames 132-174
- `witch-kill-sheet.png`: a real kill (skeleton), frames 84-138
- `nodamage-then-attack-sheet.png`: a throw blocked by Armor, then the monster's lunge
- `hero-death-sheet.png`: the lethal hit and the hero's fall, frames 60-240
- `boss-wyrm-glow.png`, `boss-warden-glow.png`, `boss-matron-glow.png`: forced bosses

## Measurements (60 fps frames from pressing Space)

| Moment | Frames | Seconds |
|---|---|---|
| Hero throw animation starts | 10 | 0.17 |
| First card leaves the arc (`arcHang` 0.35) | 21 | 0.35 |
| Each non-scoring card (`cardFly` + 0.04) | +14 | +0.24 |
| Each scoring card (`cardFly` 0.2 + `stepTime` 0.15 per step) | +21 | +0.35 |
| Damage number: 1 card / 2 cards / 4 + kicker / 5 cards | 51 / 72-81 / 128 / 135 | 0.85 / 1.2-1.35 / 2.13 / 2.25 |
| Hitstop on a record or Overkill (`juiceHitstop` 0.25) | +15 | +0.25 |
| Can act again, no monster attack | damage + 33 | |
| Can act again, monster attacks (+0.8 s) | 209-234 | 3.5-3.9 |
| Kill to reward screen | damage + 109 | +1.8 |
| Lethal hit to loss screen | 244 total | 4.1 |
| Witch run, 16 real throws, time until input returns | 84-244, mean 157 | mean 2.6 |

**Small hit against big hit (no record, same monster, `hit-*` runs):**

| | 120 damage | 34,440 damage (287x) |
|---|---|---|
| Damage number size | 28 px | 34 px (capped, `main.ts:780`) |
| Screen shake | 8 | 9 (capped by `shakeMax` 9) |
| Burst particles | 14 | 14 |
| Hit sound | `sfx.hit(false)` | `sfx.hit(false)`: identical (big only above 30% of max HP, `main.ts:789`) |
| Time on screen | 209 frames | 209 frames |

A 287 times bigger throw is 1.2x the text and 1.1x the shake, sounds the same, and lasts the same.
Only Overkill (damage at or above max HP), Massacre (3x max HP) or a personal record adds the chord,
the 0.25 s hitstop, the screen flash and the label.

## 1. What hooks now

- **The points climb has the right bones.** Each scoring card plays `sfx.pts(k)` a 7% pitch step
  above the last (`main.ts:175`), so a 5-card hand climbs a fourth in pitch. This is Balatro's
  chip-count trick, and it works by ear even in code.
- **Overkill and Massacre land.** Massacre (`hit-massacre-sheet.png` f132): a yellow full-screen
  flash, the monster white, a 56 px white number, a red MASSACRE label, a 4-note chord, 0.25 s
  hitstop and a NEW BEST THROW banner. It is the one moment that reads as a payoff.
- **The kill reads.** `witch-kill-sheet.png`: white flash for 0.12 s, the skeleton's 6-frame fall,
  a fade at 0.8-1.05 s, 50 particles, maximum shake and a falling 4-note sting (`main.ts:812-816`).
- **The art matches the reference style.** Chibi figures with a near-black outer outline
  (`OUTLINE = '#100a14'`, `src/art/pixel.ts:16`), three tones per material, and readable
  silhouettes at 360 px wide. The boss glow (pulsing floor light, rising embers, a coloured rim,
  `main.ts:1436-1447`) makes the wyrm look like a boss (`boss-wyrm-glow.png`).
- **The monster attack telegraphs.** A 0.45 s lunge (14 px forward, 8 px down) with the attack frames,
  the hit landing 13 frames in, a red flash on the hero and a -N popup (`nodamage-then-attack-sheet.png`).
- **Tap to skip exists** (`main.ts:1722-1726`).

## 2. What breaks the hook (worst first)

1. **The result is shown before the throw, so the climb has no suspense.** While cards are
   raised, the panel prints the exact damage: `≈ 108` (`preview-shows-result.png`,
   `main.ts:1520-1522`). Then the throw spends 2.1 s counting up to a number the player already
   read. Balatro shows the hand and its base chips x mult when you select, never the total; the
   total is the reveal. Here the reveal is a formality.
2. **The climb happens in the wrong place and too small.** The cards and the +10 popups are at
   the monster (y 200-260), drawn at 11 px with no outline over a busy sprite
   (`midcount-f74.png`). The running tally is a 16 px pill in the panel at y 418, 160-230 px
   away, which changes its digits without any bounce. Mult is already final on frame 1 (`[0,3]`
   then `[40,3]`, and `[780,42]` at Lv40), so most throws are a points tick and then a number
   appears. There is no "points x mult" moment: the multiplication that is the game's whole idea
   is never shown happening.
3. **Big and small throws feel the same** (table above). Size, shake and sound are capped or log
   scaled so hard that 120 and 34,440 are nearly the same on screen, unless the throw kills
   outright. The run's power curve, the hook of a poker roguelite, is not felt throw to throw.
4. **Waiting.** A mean of 2.6 s, and up to 4.1 s, between throws in a real run, at 5-6 throws
   a fight. Most of it is fixed: 0.35 s arc hang, 0.24 s per kicker card that does nothing, 0.35 s
   per scoring card at a flat pace (no acceleration), 0.8 s per monster attack. Skipping needs a tap
   and jumps straight to the end (losing the payoff); Space and Enter do not skip. The "animation
   speed setting" in the design (`docs/designs/rulebreaker-phone-overhaul.md:448`) is not built.
5. **The Feat popup spoils the throw.** "Feat: Deal 10,000 damage in one throw" appears at frame 38,
   about 90 frames before the damage lands, because `checkDiscoveries()` runs as soon as the engine
   returns (`main.ts:712`), not after the animation (`hit-massacre-sheet.png`, the cyan line).
6. **The arc covers the monster's face.** The raised cards hang at (92, 214), over the gnawer's head
   for the whole count (`midcount-f74.png`); the cards then fly only about 100 px. The throw reads
   as cards dropping onto the monster, not as the hero throwing them. The reference sketch fans the
   cards above the hero's hand.
7. **The death is quiet.** The lethal -23 is the same 16 px popup as a -4 scratch; no hitstop or
   slow motion; the hero falls over 0.55 s, then 1.1 s of a still screen before the loss screen
   (`hero-death-sheet.png` f108-f240).
8. **Small things.** The damage number has no thousands separator (`34440`) while the Feat text
   has one (`10,000`). The NEW BEST THROW banner draws over the monster and the damage number
   (f153+). The Overkill flames spawn at (290, 420), on the panel edge, and are 2 px dots: I could
   not find them in the sheet. A forced wyrm is cut off by the right edge of the screen and its
   countdown badge sits on its wing (`boss-wyrm-glow.png`; forced, so a real boss room may differ).

## 3. Recommendations (ranked)

**1. CHANGE: move the climb to the monster and show the multiplication.** Fixes 2 and 3.
Put a points box and a mult box (each 48x24, 18 px digits, blue and red as now) under the
monster's HP bar, at y about 150. Each step pops its box 1.0 -> 1.35 -> 1.0 scale over 6 frames
and the +N text flies from the card into the box over 8 frames. The hand's base mult arrives as
its own step (+0.15 s) instead of being there on frame 1. At the end the two boxes slide together
over 10 frames, then the damage number counts up from 0 over `12 + 6 * log10(dmg)` frames (24 at
100, 39 at 34,440) with ticking `sfx.pts` notes. Keep the panel pill as the record.
Effect: the core idea, points x mult, becomes the spectacle, as in Balatro. Cost M. Risk: low;
layout space at y 140-170 must be checked against monster rules lines and the bounty text.

**2. CHANGE: stop printing the exact total before the throw** (owner's call: this trades planning
precision for suspense). Fixes 1. Options, pick one:
(a) show the hand, level and base points x mult only, as Balatro does;
(b) show a ghost bar on the monster's HP bar for the estimate, with no number;
(c) show only "Lethal" (a skull) when the estimate kills, otherwise nothing.
I would take (b): planning keeps working, the number stays a reveal. Effect: the 2 s climb gains
a reason to watch. Cost S. Risk: medium; earlier rounds may rely on the exact number for
tutorial clarity, and Fog already hides it (`≈ ?`), so the code path exists.

**3. CHANGE: scale the hit to the throw, relative to the monster.** Fixes 3. Let
`r = dmg / monster max HP`. Damage text `22 + 26 * min(1, r)` px (22 at a scratch, 48 at a full
bar), plus the existing tier bonus; shake `2 + 7 * min(1, r)`; burst `8 + 40 * min(1, r)`
particles; `sfx.hit` in four bands (r < 0.1, < 0.3, < 1, kill) with the low thump at volume
0.2 / 0.3 / 0.4 / 0.5; a 4-frame hitstop from r >= 0.3, 15 frames for tiers as now. Put new
constants in `data/config.json` (juice*). Effect: a build that is working feels like it.
Cost S. Risk: low; more shake at mid range, watch motion comfort (keep `shakeMax`).

**4. CHANGE: cut dead time and accelerate the count.** Fixes 4. `arcHang` 0.35 -> 0.2;
non-scoring cards fly together with the first card (saves 0.24 s each); `stepTime` starts at 0.15
and multiplies by 0.85 each step down to 0.06 (Balatro's acceleration); monster attack 0.8 -> 0.6 s.
Make Space, Enter and a tap fast-forward at 4x instead of jumping to the end, and build the
1x / 1.5x / 2x speed setting the design promises. Expected: mean throw-to-act 2.6 s -> about 1.8 s
on a real run, about 2 minutes saved over a 3-map run. Cost S (timings) + M (speed setting).
Risk: low; bots are unaffected (view only).

**5. CHANGE: run discovery popups after the animation.** Fixes 5. Call `checkDiscoveries()` in the
last `after(T, ...)` of `play()`, or queue its popups there, and show a Feat as a 1.2 s banner
under the damage number rather than an 11 px line. Cost S. Risk: none.

**6. CHANGE: fan the cards above the hero and throw them from the hand.** Fixes 6. Move the arc to
about (70, 250), left of the monster (the reference sketch's layout); launch each card on the
hero's release frame from the hand position; flight 0.2 -> 0.26 s over about 180 px with a 60 px
arc. Effect: the hero visibly throws; the monster stays readable during the count.
Cost S. Risk: medium; check against the tallest hero sprite, the wyrm, and the 5-card arc width
(5 x 30 px = 150 px).

**7. ADD: a kill beat on every killing blow.** Today a kill by a small hit gets no hitstop. Add
7 frames (0.12 s) of hitstop on any kill, hold the white flash for the hitstop, and for a boss
kill run the next 0.4 s at 0.4x speed with a 0.3 s white flash. Cost S. Risk: none.

**8. ADD: a death beat.** Fixes 7. On the lethal hit: 15 frames of hitstop, the -N at 24 px,
desaturate the scene 0 -> 70% over 0.4 s, start `sfx.lose` at the hit, and cut the still hold
before the loss screen from 1.1 s to 0.6 s. Cost S. Risk: none; one more 0.25 s on a screen the
player sees once a run.

**9. CHANGE: popup legibility.** Fixes 2 (small part). +N popups 11 -> 14 px with a 1 px
`#100a14` outline, placed above the card that scored (that card bumps 1.0 -> 1.2 for 6 frames)
instead of at random over the monster (`stepPos`, `main.ts:719-724`); damage numbers with
thousands separators (`34,440`); the NEW BEST THROW banner below the monster at y about 330.
Cost S. Risk: none.

**10. CHANGE: fit the bosses to the frame.** Scale each boss so its sprite fits x 150-356 and
move the countdown badge to the sprite's top-left. Cost S. Risk: low. Confidence low: I saw it only
with a forced wyrm in a first-room fight.

## Outside my lens (one line each)

- My simple picker lost 66 HP to 3 first-map fights without discards, at 5-6 throws a fight;
  the length of a fight multiplies every timing above, so pacing and balance are linked.

## Not tested

- Sound by ear: headless, so the sound notes come from reading `sfx` (`main.ts:169-187`), not
  listening. Music and its "lift" were not checked.
- A boss reached in real play: bosses were forced into first-room fights.
- Rites, packs, shop, the win screen, the Rogue, Brute and Gambler animations, and real-phone
  performance (particle counts, `shadowBlur` on the boss glow).
- Tap-to-skip by touch in the frame log (only keyboard input was stepped).
