// Vitest: round 31. Two maps at each depth with a route choice after every boss, the five new bosses
// and the nine new rules. Design: docs/designs/content-expansion.md (sections 2 and 3).
import { describe, expect, it } from 'vitest';
import config from '../../data/config.json';
import { BOSS_VARIANTS, MAPS, type RuleId } from '../../src/game/data';
import { curMap, legalActions, newRun, scoreThrow, step, type RunState } from '../../src/game/engine';

const tune: Record<string, number> = Object.fromEntries(
  Object.entries(config).filter(([, v]) => typeof v === 'object').map(([k, v]) => [k, (v as { value: number }).value]),
);

/** A run in its first fight on the depth-0 map picked at the route screen, with the given rules on the monster. */
function fightWith(rules: RuleId[], route = 0, items: string[] = []): RunState {
  let s = newRun(tune, 4, 'brute');
  s = step(tune, s, { t: 'route', i: route }).state;
  s = step(tune, s, legalActions(tune, s).find(a => a.t === 'enter')!).state;
  s.fight!.mon.rules = rules.map(id => ({ id }));
  s.items = items.slice();
  return s;
}
/** Sets the card in hand slot i to a rank and upgrade. */
function setCard(s: RunState, i: number, r: number, enh: RunState['deck'][number]['enh'] = null): void {
  const c = s.deck.find(d => d.id === s.fight!.slots[i])!; c.r = r; c.enh = enh;
}
/** The points the first scored card adds in a preview throw of hand slot 0. */
const cardPoints = (s: RunState) => Number(scoreThrow(tune, s, [0], true).steps.find(x => x.who.t === 'card')!.text.replace('+', ''));
/** Throws hand slot 0 and returns the new state. */
const throw0 = (s: RunState) => step(tune, s, { t: 'throw', slots: [0] }).state;

describe('maps and routes', () => {
  it('pairs every boss with a rule set that holds its own rule, and every map has a boss with variants', () => {
    for (const M of MAPS) expect(BOSS_VARIANTS[M.boss]).toHaveLength(3);
    for (const [boss, own] of [['pitboss', 'taxman'], ['jester', 'inverted'], ['croupier', 'enrage'], ['abbess', 'hollow']] as const)
      for (const set of BOSS_VARIANTS[boss]) expect(set).toContain(own);
  });

  it('starts a run on the route screen with the two depth-0 maps, and the pick sets the map and its boss', () => {
    const s0 = newRun(tune, 7, 'knight');
    expect(s0.screen).toBe('route');
    expect(s0.route!.opts).toEqual([0, 5]);
    const s = step(tune, s0, { t: 'route', i: 1 }).state;
    expect(s.screen).toBe('map');
    expect(curMap(s).boss).toBe('pitboss');
    expect(s.map.bossRules).toContain('taxman');
    expect(s.route).toBeNull();
  });

  it('opens the world tree when the shop after a boss is left, with the areas linked to the cleared one', () => {
    // Round 36: the route screen became the world tree; area 0 links to area 1 above and area 5 beside it.
    const s = fightWith([]);
    s.shop = { offers: [null, null, null], reroll: 5, heal: 5, nextMap: true, pack: { cost: 5, sold: true } };
    s.fight = null; s.screen = 'shop';
    let t = step(tune, s, { t: 'leave' }).state;
    expect(t.screen).toBe('route');
    expect(t.cleared).toEqual([0]);
    expect(t.route!.opts).toEqual([1, 5]);
    expect(legalActions(tune, t).map(a => a.t)).toEqual(['route', 'route']);
    t = step(tune, t, { t: 'route', i: 0 }).state;
    expect([t.mapId, t.mapIndex]).toEqual([1, 1]);
  });

  it('gives every hard map an Artifact room', () => {
    for (let seed = 0; seed < 30; seed++) {
      const s = step(tune, newRun(tune, seed, 'knight'), { t: 'route', i: 1 }).state;
      expect(curMap(s).hard).toBe(true);
      expect(s.map.nodes.some(n => n.type === 'artifact')).toBe(true);
    }
  });

  it('gives a monster on a hard map hardMonHpPct of the HP it has on the standard map', () => {
    const std = fightWith([], 0).fight!.mon, hard = fightWith([], 1).fight!.mon;
    // The first monsters differ in kind, so compare each to its own base HP.
    const base = (m: { kind: string; maxHp: number }) => m.maxHp / tune[`${m.kind}_hp`];
    expect(base(hard) / base(std)).toBeCloseTo(tune.hardMonHpPct / 100, 2);
  });

  it('starts the first fight on a new map with that map\'s own first monster', () => {
    const s = fightWith([], 1);
    expect(s.fight!.mon.kind).toBe('imp');
  });
});

describe('round 31 rules', () => {
  it('Taxman takes taxGold per throw, then taxHp when the gold runs out', () => {
    const s = fightWith(['taxman']); s.gold = tune.taxGold; const m = s.fight!.mon; m.hp = m.maxHp = 1e6; m.cd = m.cdMax = 99;
    const a = throw0(s);
    expect(a.gold).toBe(0);
    const b = throw0(a);
    expect(a.hp - b.hp).toBe(tune.taxHp);
  });

  it('Inverted scores a 2 as an Ace and an Ace as a 2', () => {
    const s = fightWith(['inverted']); setCard(s, 0, 2);
    const plain = fightWith([]); setCard(plain, 0, 14);
    expect(cardPoints(s)).toBe(cardPoints(plain));
    setCard(s, 0, 14); setCard(plain, 0, 2);
    expect(cardPoints(s)).toBe(cardPoints(plain));
  });

  it('Hollow halves the points of a card with no upgrade and leaves an upgraded card whole', () => {
    const s = fightWith(['hollow']), plain = fightWith([]);
    setCard(s, 0, 13); setCard(plain, 0, 13);
    expect(cardPoints(s)).toBe(Math.floor(cardPoints(plain) / 2));
    setCard(s, 0, 13, 'runed'); setCard(plain, 0, 13, 'runed');
    expect(cardPoints(s)).toBe(cardPoints(plain));
  });

  it('Enrage takes 1 off the countdown after each attack, down to 1', () => {
    let s = fightWith(['enrage']); const m = s.fight!.mon; m.hp = m.maxHp = 1e6; m.cd = 1; m.cdMax = 3; s.hp = s.maxHp = 1e6;
    s = throw0(s);
    expect(s.fight!.mon.cdMax).toBe(2);
    s.fight!.mon.cd = 1; s = throw0(s); s.fight!.mon.cd = 1; s = throw0(s);
    expect(s.fight!.mon.cdMax).toBe(1);
  });

  it('Light Fingers steals thiefGold on each hit', () => {
    let s = fightWith(['thief']); const m = s.fight!.mon; m.hp = m.maxHp = 1e6; m.cd = 1; s.gold = 20; s.hp = s.maxHp = 1e6;
    s = throw0(s);
    expect(s.gold).toBe(20 - tune.thiefGold);
  });

  it('Silence offers no Rites and refuses one with a message', () => {
    const s = fightWith(['silence']); s.rites = ['surge'];
    expect(legalActions(tune, s).some(a => a.t === 'rite')).toBe(false);
    const r = step(tune, s, { t: 'rite', i: 0, slots: [] });
    expect(r.events.some(e => e.t === 'msg' && e.text.startsWith('Silence'))).toBe(true);
    expect(r.state.rites).toEqual(['surge']);
  });

  it('Shackled stops the leftmost item and leaves the others working', () => {
    const steps = scoreThrow(tune, fightWith(['shackled'], 0, ['whetstone', 'whetstone']), [0], true).steps;
    expect(steps.filter(x => x.who.t === 'item').length).toBe(1);
    expect(steps.some(x => x.text.startsWith('Shackled'))).toBe(true);
  });

  it('Shuffle changes the items\' order after a throw and keeps the same items', () => {
    const items = ['whetstone', 'fangs', 'twin', 'trinity', 'ladder', 'tide'];
    let changed = false;
    for (let k = 0; k < 6 && !changed; k++) {
      const s = fightWith(['shuffle'], 0, items); s.fight!.mon.hp = s.fight!.mon.maxHp = 1e6; s.streams.combat += k;
      const t = throw0(s);
      expect(t.items.slice().sort()).toEqual(items.slice().sort());
      changed = t.items.join() !== items.join();
    }
    expect(changed).toBe(true);
  });

  it('Brittle breaks every scored Crystal card', () => {
    const s = fightWith(['brittle']); s.fight!.mon.hp = s.fight!.mon.maxHp = 1e6; setCard(s, 0, 10, 'crystal');
    const id = s.fight!.slots[0];
    const t = throw0(s);
    expect(t.deck.some(c => c.id === id)).toBe(false);
  });
});
