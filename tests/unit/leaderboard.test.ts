// Vitest: the online leaderboard's replay check (server/leaderboard/verify.ts).
// Design: docs/designs/rulebreaker-phone-overhaul.md, round 22.
import { describe, expect, it } from 'vitest';
import config from '../../data/config.json';
import { isOver, newRun, runScore, step, type Action, type RunState } from '../../src/game/engine';
import { cleanName, dailySeed, qualifies, verifyRun, type Submission } from '../../server/leaderboard/verify';
import { POLICIES } from '../../tools/bot/policies';
import { makeStreams, next } from '../../src/game/rng';

const tune: Record<string, number> = Object.fromEntries(
  Object.entries(config).filter(([, v]) => typeof v === 'object').map(([k, v]) => [k, (v as { value: number }).value]),
);
const NOW = Date.UTC(2026, 11, 1, 12);

/** Plays a whole run with a bot and returns it as the game would post it. */
function playedRun(seed: number, daily?: number): { sub: Submission; end: RunState } {
  const origin = { seed, hero: 'knight', mode: 'normal', locked: [] as string[], oath: 0, ...(daily ? { daily } : {}) };
  let s = newRun(tune, seed, 'knight', 'normal', [], 0);
  const log: Action[] = [], r = makeStreams(seed + 7);
  for (let i = 0; i < 20000 && !isOver(s); i++) { const a = POLICIES['family:fangs'](tune, s, () => next(r, 'map')); log.push(a); s = step(tune, s, a).state; }
  return { sub: { name: 'Tester', origin, log, score: runScore(tune, s).total }, end: s };
}

/** The first seed from `from` where the bot wins, and the first where it loses. */
function firstRun(won: boolean, from = 0) { for (let seed = from; ; seed++) { const r = playedRun(seed); if ((r.end.screen === 'won') === won) return r; } }

describe('online leaderboard check', { timeout: 180000 }, () => {
  it('accepts a real won run and stores the score and items its replay reaches', () => {
    const { sub, end } = firstRun(true);
    const res = verifyRun(tune, sub, NOW);
    expect(res.ok).toBe(true);
    if (res.ok) { expect(res.run.score).toBe(runScore(tune, end).total); expect(res.run.board).toBe('normal'); expect(res.run.items).toEqual(end.items); }
  });

  it('refuses a lost run: only wins go on a board', () => {
    const { sub } = firstRun(false);
    expect(verifyRun(tune, sub, NOW)).toEqual({ ok: false, why: 'notwin' });
  });

  it('refuses a run whose claimed score differs from its replay', () => {
    const { sub } = firstRun(true);
    expect(verifyRun(tune, { ...sub, score: sub.score + 1000 }, NOW)).toEqual({ ok: false, why: 'version' });
  });

  it('refuses a run that has not ended', () => {
    const { sub } = playedRun(3);
    expect(verifyRun(tune, { ...sub, log: sub.log.slice(0, 5) }, NOW)).toEqual({ ok: false, why: 'unfinished' });
  });

  it('refuses an impossible action instead of crashing', () => {
    const { sub } = playedRun(3);
    expect(verifyRun(tune, { ...sub, log: [{ t: 'throw', slots: [0] } as Action, ...sub.log] }, NOW)).toEqual({ ok: false, why: 'bad' });
  });

  it('only takes a Daily Run on that day seed', () => {
    const day = 20261201;
    const good = playedRun(dailySeed(day), day);
    const res = verifyRun(tune, good.sub, NOW);
    if (good.end.screen === 'won') expect(res.ok && res.run.board).toBe(`daily-${day}`); else expect(res).toEqual({ ok: false, why: 'notwin' });
    const wrong = playedRun(3, day);
    expect(verifyRun(tune, wrong.sub, NOW)).toEqual({ ok: false, why: 'daily' });
  });

  it('lets a score onto a board only while there is room or when it beats the 10th', () => {
    const ten = [100, 90, 80, 70, 60, 50, 40, 30, 20, 10];
    expect(qualifies(ten.slice(0, 9), 1)).toBe(true);
    expect(qualifies(ten, 11)).toBe(true);
    expect(qualifies(ten, 10)).toBe(false);
    expect(qualifies(ten, 5)).toBe(false);
  });

  it('cleans names and refuses empty, long or blocked ones', () => {
    expect(cleanName('  Ser   Bran  ')).toBe('Ser Bran');
    expect(cleanName('')).toBeNull();
    expect(cleanName('x'.repeat(17))).toBeNull();
    expect(cleanName('<script>')).toBeNull();
    expect(cleanName('Sh1t')).toBe('Sh1t'); // digits other than 0 are left alone; the owner deletes the rest
    expect(cleanName('shit lord')).toBeNull();
  });
});
