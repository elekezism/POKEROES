// Vitest: round 34. Mimic copies any item; a card holds up to two different upgrades.
// Design: docs/designs/content-expansion.md (round 34 notes).
import { describe, expect, it } from 'vitest';
import config from '../../data/config.json';
import { addUp, canUp, upsOf } from '../../src/game/hands';
import { count, handSize, has, legalActions, newRun, scoreThrow, step, type RunState } from '../../src/game/engine';
import type { Card, Upgrade } from '../../src/game/types';

const tune: Record<string, number> = Object.fromEntries(
  Object.entries(config).filter(([, v]) => typeof v === 'object').map(([k, v]) => [k, (v as { value: number }).value]),
);

/** A run in its first fight with no monster rules, the given items, and a monster that cannot die or attack. */
function fight(items: string[] = []): RunState {
  let s = newRun(tune, 4, 'brute', 'normal', [], 0);
  s = step(tune, s, { t: 'route', i: 0 }).state;
  s = step(tune, s, legalActions(tune, s).find(a => a.t === 'enter')!).state;
  const m = s.fight!.mon; m.rules = []; m.hp = m.maxHp = 1e7; m.cd = m.cdMax = 99;
  s.items = items.slice(); s.hp = s.maxHp = 1000;
  return s;
}
/** Sets hand slot 0 to this card and returns it. */
function first(s: RunState, r: number, enh: Upgrade | null = null, enh2: Upgrade | null = null): Card {
  const c = s.deck.find(d => d.id === s.fight!.slots[0])!;
  c.r = r; c.s = 'S'; c.enh = enh; c.enh2 = enh2; c.fog = false; c.wild = false;
  return c;
}
/** The final points and Mult of a preview throw of slot 0. */
function score(s: RunState): { pts: number; mult: number } {
  const last = scoreThrow(tune, s, [0], true).steps.at(-1)!;
  return { pts: last.pts, mult: last.mult };
}

describe('Mimic copies any item', () => {
  it('counts as the item to its right, but never as another Mimic', () => {
    const s = fight(['mimic', 'bighands']);
    expect(has(s, 'bighands')).toBe(true);
    expect(count(s, 'bighands')).toBe(2);
    expect(count(fight(['mimic', 'mimic', 'bighands']), 'bighands')).toBe(2);
    expect(count(fight(['bighands', 'mimic']), 'bighands')).toBe(1);
  });

  it('doubles a passive item: Big Hands and its copy add a card each', () => {
    expect(handSize(tune, fight(['mimic', 'bighands']))).toBe(handSize(tune, fight(['bighands'])) + 1);
  });

  it('doubles a card item: Face Paint adds its points twice', () => {
    const one = fight(['facepaint']); first(one, 12);
    const two = fight(['mimic', 'facepaint']); first(two, 12);
    expect(score(two).pts - score(one).pts).toBe(tune.it_face);
  });

  it('doubles a suit ring', () => {
    const one = fight(['ringS']); first(one, 9);
    const two = fight(['mimic', 'ringS']); first(two, 9);
    expect(score(two).mult - score(one).mult).toBe(tune.it_ring);
  });
});

describe('two upgrades on one card', () => {
  it('fills the first slot, then a different second; the same upgrade twice changes nothing', () => {
    const c: Card = { id: 1, r: 5, s: 'H', enh: null, fog: false };
    addUp(c, 'runed'); expect(upsOf(c)).toEqual(['runed']);
    addUp(c, 'runed'); expect(upsOf(c)).toEqual(['runed']);
    addUp(c, 'gilded'); expect(upsOf(c)).toEqual(['runed', 'gilded']);
    expect(canUp(c, 'serrated')).toBe(false);
    addUp(c, 'serrated'); expect(upsOf(c)).toEqual(['runed', 'serrated']);
  });

  it('scores both upgrades: Runed Mult and Serrated points', () => {
    const plain = fight(); first(plain, 9);
    const both = fight(); first(both, 9, 'runed', 'serrated');
    expect(score(both).pts - score(plain).pts).toBe(tune.enh_serrated);
    expect(score(both).mult - score(plain).mult).toBe(tune.enh_runed);
  });

  it('a Gilded and Runed card pays gold and gives Mult', () => {
    const s = fight(); first(s, 9, 'runed', 'gilded');
    const res = scoreThrow(tune, s, [0], true);
    expect(res.steps.some(x => x.text === `+$${tune.enh_gilded}`)).toBe(true);
    expect(res.steps.some(x => x.text === `+${tune.enh_runed} Mult`)).toBe(true);
  });

  it("the Jeweller's Loupe counts both upgrades of one card", () => {
    const s = fight(['loupe']); first(s, 9, 'runed', 'serrated');
    expect(scoreThrow(tune, s, [0], true).steps.some(x => x.text === `+${2 * tune.it_loupe} Mult`)).toBe(true);
  });

  it('the altar adds a second upgrade, and refuses a card that is full or already has it', () => {
    const s = fight();
    s.fight = null; s.screen = 'altar';
    const c = s.deck[0]; c.enh = 'runed'; c.enh2 = null;
    s.gold = 100;
    s.altar = { offers: [
      { kind: 'enh', cardId: c.id, enh: 'gilded', cost: 1, done: false },
      { kind: 'enh', cardId: c.id, enh: 'runed', cost: 1, done: false },
    ] } as RunState['altar'];
    expect(legalActions(tune, s).some(a => a.t === 'altarBuy' && a.i === 1)).toBe(false);
    const after = step(tune, s, { t: 'altarBuy', i: 0 }).state;
    expect(upsOf(after.deck.find(d => d.id === c.id)!)).toEqual(['runed', 'gilded']);
  });
});
