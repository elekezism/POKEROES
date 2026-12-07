// Vitest: round 36. The world tree: areas linked like a dungeon, entered in any order the links allow.
// Design: docs/designs/content-expansion.md, section 11.
import { describe, expect, it } from 'vitest';
import config from '../../data/config.json';
import { MAPS, WORLD, worldLinks, worldTop } from '../../src/game/data';
import { areaDepth, legalActions, newRun, shopPrice, step, worldFrontier, type RunState } from '../../src/game/engine';

const tune: Record<string, number> = Object.fromEntries(
  Object.entries(config).filter(([, v]) => typeof v === 'object').map(([k, v]) => [k, (v as { value: number }).value]),
);

/** Takes the area at this index of the world tree's choices. */
const go = (s: RunState, map: number): RunState => step(tune, s, { t: 'route', i: s.route!.opts.indexOf(map) }).state;
/** Beats the current area's boss and leaves its shop, back on the world tree. */
function clear(s: RunState): RunState {
  s = step(tune, s, legalActions(tune, s).find(a => a.t === 'enter')!).state;
  s.fight!.bounty = undefined;
  Object.assign(s.fight!.mon, { boss: true, hp: 1, rules: [] });
  s = step(tune, s, { t: 'throw', slots: [0] }).state;
  if (s.screen === 'won') return s;
  s.screen = 'shop'; s.fight = null; s.reward = null;
  s.shop = { offers: [null, null, null], reroll: 5, heal: 5, nextMap: true, pack: { cost: 5, sold: true } };
  return step(tune, s, { t: 'leave' }).state;
}

describe('the world tree', () => {
  it('places every map once, links only real areas, and reaches the top from the bottom', () => {
    expect(WORLD.areas.map(a => a.map).sort((a, b) => a - b)).toEqual(MAPS.map((_, i) => i));
    for (const a of WORLD.areas) expect(a.row).toBe(MAPS[a.map].depth);
    const seen = new Set(WORLD.areas.filter(a => a.row === 0).map(a => a.map)), todo = [...seen];
    while (todo.length) for (const n of worldLinks(todo.pop()!)) if (!seen.has(n)) { seen.add(n); todo.push(n); }
    expect(seen.size).toBe(MAPS.length);
    expect(worldTop().sort()).toEqual([4, 9]);
  });

  it('starts on the tree with both bottom areas open, and entering one sets its map at depth 0', () => {
    const s = newRun(tune, 5, 'knight');
    expect(s.screen).toBe('route');
    expect(s.route!.opts).toEqual([0, 5]);
    const t = go(s, 5);
    expect([t.screen, t.mapId, t.mapIndex, t.visit]).toEqual(['map', 5, 0, 1]);
  });

  it('opens the areas linked to every cleared area, and never a cleared one', () => {
    let s = clear(go(newRun(tune, 5, 'knight'), 0));
    expect(s.route!.opts).toEqual([1, 5]);
    s = clear(go(s, 1));
    expect(s.route!.opts).toEqual([2, 5, 6]);
    // Going back down to the side area still leaves the way up open.
    s = clear(go(s, 5));
    expect(s.cleared).toEqual([0, 1, 5]);
    expect(s.route!.opts).toEqual([2, 6]);
  });

  it("fights an area at its row or at the number of areas cleared, whichever is more, up to the top row", () => {
    let s = clear(go(newRun(tune, 5, 'knight'), 0));
    s = clear(go(s, 5));
    expect(areaDepth(s, 1)).toBe(2);
    expect(go(s, 1).mapIndex).toBe(2);
    const deep: RunState = { ...s, cleared: [0, 1, 2, 3, 5, 6, 7, 8] };
    expect(areaDepth(deep, 9)).toBe(4);
    expect(areaDepth(deep, 0)).toBe(4);
  });

  it('wins only on a top-row boss, not on any boss fought at depth 5', () => {
    let s = newRun(tune, 5, 'knight');
    for (const id of [0, 5, 1, 6, 2]) s = clear(go(s, id));
    // Five areas cleared: the next one is fought at the top depth, but it is not a top-row area.
    s = go(s, 3);
    expect(s.mapIndex).toBe(tune.mapCount - 1);
    s = clear(s);
    expect(s.screen).toBe('route');
    expect(s.route!.opts).toEqual(expect.arrayContaining([4, 9]));
    expect(clear(go(s, 9)).screen).toBe('won');
    expect(clear(go(s, 4)).screen).toBe('won');
  });

  it('counts once-per-map effects per area entered, even at the same depth', () => {
    let s = go(newRun(tune, 5, 'pell'), 0);
    s.counters.pellMap = 1; // the first item of this area is bought
    const shopAt = (r0: RunState) => { const r = structuredClone(r0); r.gold = 100; r.screen = 'shop'; r.shop = { offers: ['flint'], reroll: 5, heal: 5, nextMap: false, pack: { cost: 5, sold: true } }; return shopPrice(tune, r, 'flint'); };
    const full = shopAt(go(newRun(tune, 5, 'knight'), 0));
    expect(shopAt(s)).toBe(full);
    s = clear(s);
    s = go(s, 5); // the side area, still depth 1 by the areas cleared
    expect(shopAt(s)).toBeLessThan(full);
  });

  it('makes monsters tougher for each area cleared past the top depth', () => {
    let s = newRun(tune, 5, 'knight');
    for (const id of [0, 5, 1, 6]) s = clear(go(s, id));
    const hpWith = (r: RunState, pct: number) => {
      const tn = { ...tune, detourHpPct: pct };
      return step(tn, structuredClone(r), legalActions(tn, r).find(a => a.t === 'enter')!).state.fight!.mon.maxHp;
    };
    // Four cleared, entering a row-2 area at depth 4: no area past the top depth yet.
    const onPace = go(s, 2);
    expect(onPace.mapIndex).toBe(4);
    expect(hpWith(onPace, 50)).toBe(hpWith(onPace, 0));
    // Five cleared and still depth 4: one area past the top depth.
    const past = go(clear(onPace), 7);
    expect(past.mapIndex).toBe(4);
    expect(hpWith(past, 50) / hpWith(past, 0)).toBeCloseTo(1.5, 1);
  });

  it('reads an old save without cleared areas as having cleared the middle path below its depth', () => {
    const s = newRun(tune, 5, 'knight');
    delete s.cleared; s.mapIndex = 2;
    expect(worldFrontier(s)).toEqual([2, 5, 6]);
  });
});
