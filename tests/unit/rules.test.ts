// Vitest: the poker rules in src/game/hands.ts, run in Node with no browser.
// Design: docs/designs/rulebreaker-phone-overhaul.md (round 0, rules under test).
import { describe, expect, it } from 'vitest';
import config from '../../data/config.json';
import { cardPts, evaluate, handMult, handPts } from '../../src/game/hands';
import type { Card, Suit } from '../../src/game/types';

const tune: Record<string, number> = Object.fromEntries(
  Object.entries(config).filter(([, v]) => typeof v === 'object').map(([k, v]) => [k, (v as { value: number }).value]),
);

let id = 0;
/** A card factory: rank and suit, everything else neutral. */
const card = (r: number, s: Suit): Card => ({ id: ++id, r, s, enh: null, x: 0, y: 0, rot: 0, fog: false });

describe('evaluate', () => {
  it('scores only the pair inside a five-card throw', () => {
    const pair = [card(9, 'S'), card(9, 'H')];
    const e = evaluate([...pair, card(2, 'C'), card(5, 'D'), card(12, 'S')], false);
    expect(e.type).toBe('pair');
    expect(e.scoring).toEqual(pair);
  });

  it('finds an Ace-low straight', () => {
    const e = evaluate([card(14, 'S'), card(2, 'H'), card(3, 'C'), card(4, 'D'), card(5, 'S')], false);
    expect(e.type).toBe('straight');
    expect(e.scoring).toHaveLength(5);
  });

  it('needs five suited cards for a flush, four with the Four-Fingered Glove', () => {
    const four = [card(2, 'H'), card(7, 'H'), card(9, 'H'), card(12, 'H')];
    expect(evaluate([...four, card(4, 'S')], false).type).toBe('high');
    expect(evaluate([...four, card(4, 'S')], true).type).toBe('flush');
  });

  it('ranks a full house above a flush', () => {
    const e = evaluate([card(8, 'H'), card(8, 'S'), card(8, 'D'), card(3, 'H'), card(3, 'C')], false);
    expect(e.type).toBe('full');
  });
});

describe('hand values', () => {
  it('reads base Mult from the config and adds per level', () => {
    expect(handMult(tune, 'pair', 1)).toBe(config.h_pair_mult.value);
    expect(handMult(tune, 'pair', 3)).toBe(config.h_pair_mult.value + 2 * config.h_pair_lvmult.value);
  });

  it('gives no bonus points at level 1', () => {
    expect(handPts(tune, 'flush', 1)).toBe(0);
    expect(handPts(tune, 'flush', 2)).toBe(config.h_flush_lvpts.value);
  });

  it('scores Aces 11 and faces 10', () => {
    expect([cardPts(14), cardPts(13), cardPts(11), cardPts(10), cardPts(2)]).toEqual([11, 10, 10, 10, 2]);
  });
});
