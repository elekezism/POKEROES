// QA helper: writes a saved run one action before a bot's win, plus that last action, so a browser
// check can finish a won run and see the leaderboard's name window (round 23).
//   npx tsx tools/bot/near-win-save.mts <out.json>
import { readFileSync, writeFileSync } from 'node:fs';
import { isOver, newRun, step, type Action } from '../../src/game/engine';
import { POLICIES } from './policies';
import { makeStreams, next } from '../../src/game/rng';
const config = JSON.parse(readFileSync('data/config.json', 'utf8'));
const tune = Object.fromEntries(Object.entries(config).filter(([, v]) => typeof v === 'object' && v !== null).map(([k, v]: [string, any]) => [k, v.value]));
for (let seed = 0; ; seed++) {
  let s = newRun(tune, seed, 'knight', 'normal', [], 0); const log: Action[] = [], r = makeStreams(seed + 7);
  for (let i = 0; i < 20000 && !isOver(s); i++) { const a = POLICIES['family:fangs'](tune, s, () => next(r, 'map')); log.push(a); s = step(tune, s, a).state; }
  if (s.screen !== 'won') continue;
  let x = newRun(tune, seed, 'knight', 'normal', [], 0); for (const a of log.slice(0, -1)) x = step(tune, x, a).state;
  const origin = { seed, hero: 'knight', mode: 'normal', locked: [], oath: 0 };
  writeFileSync(process.argv[2], JSON.stringify({ save: { version: 2, run: x, origin, log: log.slice(0, -1) }, last: log[log.length - 1] }));
  console.log('seed', seed, 'last', JSON.stringify(log[log.length - 1])); break;
}
