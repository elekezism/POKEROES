// The bot: plays seeded runs through the rules engine, with no screen, and writes a report.
//
//   npm run bot -- --policy greedy --seeds 0-299 --out production/qa/bot/round-1-normal
//
// Options: --mode normal|brutal|hell, --oath 0-5, --policy random|greedy|families|all (or a comma list), --seeds tuning|heldout|<from>-<to>, --hero <id>|all
// (heroes are assigned round-robin across seeds), --out <path without extension>.
// Design: docs/designs/rulebreaker-phone-overhaul.md (round 1, measurement).
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { HEROES, type HeroId } from '../../src/game/data';
import { isOver, newRun, runScore, step, type RunState, type Tune, MODES, type Mode } from '../../src/game/engine';
import { hashSeed } from '../../src/game/rng';
import { POLICIES } from './policies';
import { report, type RunRecord } from './report';
import { FAMILIES, assembled } from '../../src/game/families';

const args = process.argv.slice(2);
const opt = (name: string, fallback: string) => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : fallback; };

const config = JSON.parse(readFileSync('data/config.json', 'utf8'));
const tune: Tune = Object.fromEntries(Object.entries(config).filter(([, v]) => typeof v === 'object' && v !== null).map(([k, v]) => [k, (v as { value: number }).value]));

// --set key=value,key=value overrides tuning values for this run only (for tuning experiments).
for (const kv of opt('set', '').split(',').filter(Boolean)) { const [k, v] = kv.split('='); if (!(k in tune)) throw new Error(`Unknown tuning key ${k}`); tune[k] = Number(v); }
const quiet = args.includes('--quiet');
const seedArg = opt('seeds', 'tuning');
const [from, to] = seedArg === 'tuning' ? [0, 999] : seedArg === 'heldout' ? [1_000_000, 1_000_299] : seedArg.split('-').map(Number);
const heroArg = opt('hero', 'all');
const modeArg = opt('mode', 'normal') as Mode;
const oathArg = Number(opt('oath', '0'));
if (!MODES.includes(modeArg)) throw new Error(`Unknown mode ${modeArg}`);
const policyArg = opt('policy', 'all');
const out = opt('out', 'production/qa/bot/report');
const names = policyArg === 'all' ? Object.keys(POLICIES) : policyArg === 'families' ? Object.keys(POLICIES).filter(p => p.startsWith('family:')) : policyArg.split(',').flatMap(p => p === 'families' ? Object.keys(POLICIES).filter(q => q.startsWith('family:')) : [p]);
const STEP_LIMIT = 20000;

const records: RunRecord[] = [];
const started = Date.now();
for (const name of names) {
  const policy = POLICIES[name];
  for (let seed = from; seed <= to; seed++) {
    const heroId = (heroArg === 'all' ? HEROES[(seed - from) % HEROES.length].id : heroArg) as HeroId;
    let s: RunState = newRun(tune, seed, heroId, modeArg, [], oathArg);
    let bs = hashSeed(seed, 0xb07);
    const rand = () => { bs = (bs + 0x6d2b79f5) | 0; let t = Math.imul(bs ^ (bs >>> 15), bs | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const picks: Record<string, number> = {};
    let steps = 0;
    while (!isOver(s) && steps < STEP_LIMIT) {
      const a = policy(tune, s, rand);
      if (a.t === 'buy') { const id = s.shop!.offers[a.i]!; picks[id] = (picks[id] || 0) + 1; }
      if (a.t === 'relicPick') { const id = s.relic!.offers[a.i]; picks[id] = (picks[id] || 0) + 1; }
      s = step(tune, s, a).state;
      steps++;
    }
    const node = s.nodeId === null ? null : s.map.nodes[s.nodeId];
    records.push({
      policy: name, seed, hero: heroId, won: s.screen === 'won', stuck: !isOver(s),
      map: s.mapIndex + 1, row: node ? node.r + 1 : 0, kills: s.stats.kills, throws: s.stats.throws, discards: s.stats.discards,
      bossDeath: !s.fight ? false : s.screen === 'lost' && s.fight.mon.boss, bossLeft: s.fight && s.screen === 'lost' ? s.fight.mon.hp / s.fight.mon.maxHp : 1,
      best: s.stats.best, levels: s.levels, items: s.items, picks, families: FAMILIES.filter(f => assembled(f, s)).map(f => f.id),
      score: runScore(tune, s).total, rank: runScore(tune, s).rank,
    });
  }
}
const seconds = (Date.now() - started) / 1000;
mkdirSync(dirname(out), { recursive: true });
const rep = report(records, { seeds: `${from}-${to}`, seconds, tune, mode: modeArg + (oathArg ? ` oath ${oathArg}` : '') });
writeFileSync(`${out}.json`, JSON.stringify({ summary: rep.summary, records }, null, 1));
writeFileSync(`${out}.md`, rep.markdown);
if (quiet) { for (const [p, v] of Object.entries(rep.summary)) { const x = v as { winRate: number; medianTurns: number; reachedMap: number[] }; console.log(`${p}	win ${(x.winRate * 100).toFixed(1)}%	turns ${x.medianTurns}	map2 ${(x.reachedMap[1] * 100).toFixed(0)}%	map3 ${(x.reachedMap[2] * 100).toFixed(0)}%`); } } else console.log(rep.markdown);
