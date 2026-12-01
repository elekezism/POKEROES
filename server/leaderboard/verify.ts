// The online leaderboard's check: a submitted run is replayed with the game's own rules, and only the
// score the replay reaches is ever stored. Pure and synchronous, so it is unit-tested in Node and runs
// inside the Cloudflare Worker unchanged. Design: docs/designs/rulebreaker-phone-overhaul.md, round 22.
import { CHARM_IDS, HEROES, LOCKABLE_ITEMS } from '../../src/game/data';
import { isOver, MODES, newRun, runScore, step, type Action, type Mode, type Tune } from '../../src/game/engine';
import { hashSeed } from '../../src/game/rng';

/** What the game sends when a player posts a finished run. */
export interface Submission {
  name: string;
  /** How the run was started: the same arguments newRun took. */
  origin: { seed: number; hero: string; mode: string; locked: string[]; oath: number; daily?: number; /** The charm picked before the run (round 26). */ charm?: string };
  /** Every action that changed the run, in order. */
  log: Action[];
  /** The score the player's game showed; a different replayed score means a different game version. */
  score: number;
}

/** A run that passed: what gets stored. */
export interface Verified { score: number; rank: string; hero: string; mode: Mode; oath: number; won: boolean; map: number; board: string; name: string; items: string[]; charm?: string }

/** Limits for a submission. */
export const LIMITS = { nameMax: 16, logMax: 4000, oathMax: 5, keep: 10 };

/**
 * Whether a score earns a place on a board that holds `scores` (best first), keeping LIMITS.keep:
 * the board has room, or it beats the lowest kept score (a tie does not displace it).
 */
export function qualifies(scores: number[], score: number): boolean {
  return scores.length < LIMITS.keep || score > scores[LIMITS.keep - 1];
}

// A short list of words a name may not contain. It catches the obvious; the owner deletes the rest.
const BLOCKED = ['fuck', 'shit', 'cunt', 'nigg', 'fag', 'rape', 'nazi', 'hitler', 'whore', 'slut', 'bitch', 'dick', 'cock', 'pussy', 'porn', 'retard'];

/** Cleans a player name: trims and squeezes spaces, and returns null when it is empty, too long or blocked. */
export function cleanName(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const name = raw.normalize('NFKC').replace(/\s+/g, ' ').trim();
  if (!name || name.length > LIMITS.nameMax) return null;
  if (!/^[\p{L}\p{N} _.\-']+$/u.test(name)) return null;
  const flat = name.toLowerCase().replace(/[^a-z]/g, '').replace(/0/g, 'o');
  if (BLOCKED.some(w => flat.includes(w))) return null;
  return name;
}

/** The Daily Run's seed for a date key (yyyymmdd), as the game makes it. */
export function dailySeed(dateKey: number): number { return hashSeed(dateKey, 0xda1) >>> 0; }

/** A date key (yyyymmdd) for a time, in UTC. */
export function dateKey(ms: number): number { const d = new Date(ms); return d.getUTCFullYear() * 10000 + (d.getUTCMonth() + 1) * 100 + d.getUTCDate(); }

/**
 * Checks a submission and replays it. Returns what to store, or the reason it was refused:
 * 'name' (bad name), 'bad' (malformed or impossible run), 'unfinished' (the run did not end),
 * 'version' (the replay scored differently from the player's game, usually an older game version),
 * 'daily' (a Daily Run seed for a day that is not today, give or take one day for time zones),
 * 'notwin' (only won runs go on a board).
 */
export function verifyRun(tune: Tune, sub: Submission, nowMs: number): { ok: true; run: Verified } | { ok: false; why: string } {
  const name = cleanName(sub && sub.name);
  if (!name) return { ok: false, why: 'name' };
  const o = sub.origin;
  if (!o || !Number.isInteger(o.seed) || o.seed < 0 || o.seed > 0xffffffff) return { ok: false, why: 'bad' };
  if (!HEROES.some(h => h.id === o.hero) || !(MODES as readonly string[]).includes(o.mode)) return { ok: false, why: 'bad' };
  if (!Number.isInteger(o.oath) || o.oath < 0 || o.oath > LIMITS.oathMax) return { ok: false, why: 'bad' };
  if (!Array.isArray(o.locked) || o.locked.some(id => !LOCKABLE_ITEMS.includes(id))) return { ok: false, why: 'bad' };
  if (o.charm !== undefined && !CHARM_IDS.includes(o.charm)) return { ok: false, why: 'bad' };
  if (!Array.isArray(sub.log) || sub.log.length > LIMITS.logMax) return { ok: false, why: 'bad' };
  let board: string = o.mode;
  if (o.daily !== undefined) {
    const today = dateKey(nowMs), near = [dateKey(nowMs - 86400000), today, dateKey(nowMs + 86400000)];
    if (!near.includes(o.daily) || o.seed !== dailySeed(o.daily) || o.mode !== 'normal' || o.oath !== 0 || o.locked.length || o.charm !== undefined) return { ok: false, why: 'daily' };
    board = `daily-${o.daily}`;
  }
  let s;
  try {
    s = newRun(tune, o.seed, o.hero as never, o.mode as Mode, o.locked.slice(), o.oath, o.charm);
    for (const a of sub.log) {
      if (isOver(s)) return { ok: false, why: 'bad' };
      s = step(tune, s, a, true).state;
    }
  } catch { return { ok: false, why: 'bad' }; }
  if (!isOver(s)) return { ok: false, why: 'unfinished' };
  if (s.screen !== 'won') return { ok: false, why: 'notwin' };
  const R = runScore(tune, s);
  if (R.total !== sub.score) return { ok: false, why: 'version' };
  return { ok: true, run: { score: R.total, rank: R.rank, hero: o.hero, mode: o.mode as Mode, oath: o.oath, won: s.screen === 'won', map: s.mapIndex + 1, board, name, items: s.items.slice(), ...(o.charm ? { charm: o.charm } : {}) } };
}
