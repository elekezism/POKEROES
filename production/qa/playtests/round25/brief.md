# Round 25 playtest brief: what would make Rulebreaker Bosses more hooking?

The owner wants the game more addictive ("one more run"). You are one reviewer in a group. Each
reviewer has a lens; stay in yours, but note anything big outside it in one line.

## The game

A poker roguelite for phones (360x640 canvas). You pick a hero, walk a branching map (3 maps,
each ending in a boss), and each fight you hold 9 cards, discard (3 discards a fight) and throw
up to 5 at a monster. Damage = card points x a multiplier from the poker hand, levelled hands,
hero bonuses and Joker-like items. Monsters carry rules against you (Armored, Fog, Spite...) and
attack on a countdown. Rewards: hand level-ups, gold, shop, card packs, rites (Rank Up, Shift,
Sunder), build families, a run score and rank (D..SS), modes Normal/Brutal/Hell, Oaths, a Daily
Run and an online top-10 leaderboard per mode. New chibi pixel art with throw/attack/death
animations; bosses glow.

## Where things are

- Live game: https://elekezism.github.io/POKEROES/ (same as the local build).
- Local single-file build: `E:/game-studio/dist-single/index.html` (already built; rebuild with
  `npm run build:single` only if it is missing).
- Brief: `design/game-brief.md`. Design and round log: `docs/designs/rulebreaker-phone-overhaul.md`
  (read by section: Grep `^#` first). Tuning values: `data/config.json`, notes in `data/config-notes.md`.
- Rules engine: `src/game/` (engine.ts, data.ts, hands.ts, families.ts). View: `src/main.ts`.
- Earlier rubric and scores: `docs/rubric/addictiveness.md`, `production/qa/rubric-round-18.md`.
- Research PDF as text: `docs/research/roguelite-mechanics-reference.txt`.
- Screenshots of every screen: `production/qa/evidence/round*/`.

## How to play it yourself (headless browser)

Write your script in your own folder under the session scratchpad, not in the repo:
`C:/Users/alaka/AppData/Local/Temp/claude/a495dd1fc6d18a7f/9fdb8549-26df-41a4-ad61-78d2d2aaa0b6/scratchpad/<your-lens>/`

```js
// run with: B=$(bash .claude/scripts/page-shot.sh --which) B="$B" node <script>.mjs   (from E:/game-studio)
import { chromium } from 'file:///E:/game-studio/node_modules/@playwright/test/index.mjs';
import { pathToFileURL } from 'node:url';
const base = pathToFileURL('E:/game-studio/dist-single/index.html').href;
const b = await chromium.launch({ executablePath: process.env.B });
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true });
const p = await ctx.newPage(); p.on('dialog', d => d.dismiss());
await p.goto(base + '?manual=1&seed=7&unlock=all');            // seed= any number; unlock=all opens every hero
await p.waitForFunction(() => typeof window.game?.step === 'function');
const keys = (ks, after = 30) => p.evaluate(([ks, after]) => { const g = window.game; for (const k of ks) { g.press(k); g.step(); } g.step(after); }, [ks, after]);
const look = () => p.evaluate(() => ({ scene: window.game.scene, mode: window.game.state.mode, hp: window.game.state.hp, gold: window.game.state.gold }));
await keys([], 60); await keys(['Enter'], 40);                 // title -> hero select
await p.screenshot({ path: 'shot.png' });                       // then Read the png to see the screen
```

- `window.game.state` holds the whole view state (`state.fight` has `slots`, `sel`, `mon`, `disc`;
  `state.mode` is 'fight' | 'map' | 'reward' | ...). `window.game.scene` is the screen.
- Keys: Enter (confirm / continue), Digit1-9 (pick cards, choices, rooms), Space (throw),
  D (discard), Q / W (rites), L (hand levels), K (scores on title), O (leaderboard), T (title).
  Taps also work: `p.mouse.click(x, y)` in CSS pixels of the 390x844 page.
- Play several real runs and decide like a player would: read the screen (screenshots), choose
  hands, items and rooms. Take screenshots at the moments that matter for your lens and Read them.

## Bots (thousands of runs, no screen)

`npx tsx tools/bot/run.ts --policy families --mode normal --seeds 0-199 --out <scratch path> --quiet`
writes a .md and .json report: win rates per build family, run length, where runs die, score and
rank spread. `--policy greedy,random`, `--mode brutal|hell`, `--set key=value` to try a tuning change.

## Rules

- Do NOT edit anything in the repo except your one review file.
- No network posts: do not post to the online leaderboard (dismiss name prompts).
- Write your review to `production/qa/playtests/round25/<your-lens>.md`:
  1. What hooks now (with evidence: screenshot paths, bot numbers, file:line).
  2. What breaks the hook (same evidence standard). Lead with the worst.
  3. Recommendations: each one labelled ADD / REMOVE / CHANGE, with the player problem it fixes,
     a concrete design (numbers where relevant), its expected effect, its cost (S/M/L) and its
     risk. Rank them. At most 10.
- Plain English, no flattery. Say what you did not test.
