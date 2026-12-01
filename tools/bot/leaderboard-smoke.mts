// Smoke test for the live leaderboard: posts one bot run, the same run again, and a faked score, then reads the board.
//   npx tsx tools/bot/leaderboard-smoke.mts [worker url]
// It posts as 'TEST BOT'; delete that row afterwards (see server/leaderboard/index.ts).
import { readFileSync } from 'node:fs';
import { isOver, newRun, runScore, step, type Action } from '../../src/game/engine';
import { POLICIES } from './policies';
import { makeStreams, next } from '../../src/game/rng';
const config = JSON.parse(readFileSync('data/config.json', 'utf8'));
const tune = Object.fromEntries(Object.entries(config).filter(([, v]) => typeof v === 'object' && v !== null).map(([k, v]: any) => [k, v.value]));
const URL = process.argv[2] || 'https://pokeroes-leaderboard.pilutym.workers.dev';
let s = newRun(tune, 4242, 'knight', 'normal', [], 0); const log: Action[] = []; const r = makeStreams(1);
for (let i = 0; i < 20000 && !isOver(s); i++) { const a = POLICIES['family:fangs'](tune, s, () => next(r, 'map')); log.push(a); s = step(tune, s, a).state; }
const body = { name: 'TEST BOT', origin: { seed: 4242, hero: 'knight', mode: 'normal', locked: [], oath: 0 }, log, score: runScore(tune, s).total };
const t0 = Date.now();
console.log('real', (await (await fetch(URL + '/submit', { method: 'POST', body: JSON.stringify(body) })).text()), Date.now() - t0, 'ms');
console.log('again', await (await fetch(URL + '/submit', { method: 'POST', body: JSON.stringify(body) })).text());
console.log('fake', await (await fetch(URL + '/submit', { method: 'POST', body: JSON.stringify({ ...body, score: 99999 }) })).text());
console.log('top', await (await fetch(URL + '/top?board=normal')).text());
