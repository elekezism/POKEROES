// Vitest: round 26 rules. Moving items, the Legendary tier, charms, and the item effects that depend
// on order (Mimic, Vanguard, the Echo Stone). Design: docs/designs/charms-legendaries-achievements.md.
import { describe, expect, it } from 'vitest';
import config from '../../data/config.json';
import { CHARM_IDS, COPYABLE, ITEM_IDS, ITEM_RARITY, LOCKABLE_ITEMS } from '../../src/game/data';
import { itemCost, itemSlots, legalActions, newRun, scoreThrow, step, type RunState } from '../../src/game/engine';

const tune: Record<string, number> = Object.fromEntries(
  Object.entries(config).filter(([, v]) => typeof v === 'object').map(([k, v]) => [k, (v as { value: number }).value]),
);

/** Starts a run and takes the first map on the route screen (round 31), as most tests want a map. */
const begin = (...a: Parameters<typeof newRun>): RunState => { const s = newRun(...a); return s.screen === 'route' ? step(a[0], s, { t: 'route', i: 0 }).state : s; };

/** A run in its first fight, with the monster's rules cleared and the given items and charm. */
function fightWith(items: string[], charm?: string, hero: 'brute' | 'knight' = 'brute'): RunState {
  let s = begin(tune, 4, hero, 'normal', [], 0, charm);
  s = step(tune, s, legalActions(tune, s).find(a => a.t === 'enter')!).state;
  s.fight!.mon.rules = [];
  s.items = items.slice();
  return s;
}

/** The item steps of a preview throw of the first card in hand. */
const itemSteps = (s: RunState) => scoreThrow(tune, s, [0], true).steps.filter(x => x.who.t === 'item').map(x => x.text);

describe('round 26 tables', () => {
  it('has 68 items, 4 rarities, 20 charms, and copyable and lockable items that all exist', () => {
    expect(ITEM_IDS).toHaveLength(68);
    expect(new Set(Object.values(ITEM_RARITY))).toEqual(new Set([0, 1, 2, 3]));
    expect(CHARM_IDS).toHaveLength(20);
    for (const id of COPYABLE.concat(LOCKABLE_ITEMS)) expect(ITEM_IDS).toContain(id);
  });

  it('prices a Legendary item at costLegendary', () => {
    expect(itemCost(tune, 'bell')).toBe(tune.costLegendary);
  });
});

describe('moving items', () => {
  it('changes the damage: +Mult before xMult beats xMult before +Mult', () => {
    const plusFirst = scoreThrow(tune, fightWith(['whetstone', 'glasseye']), [0], true).dmg;
    const timesFirst = scoreThrow(tune, fightWith(['glasseye', 'whetstone']), [0], true).dmg;
    expect(plusFirst).toBeGreaterThan(timesFirst);
  });

  it('swaps two items and leaves the rest where they are', () => {
    const s = step(tune, fightWith(['whetstone', 'fangs', 'glasseye']), { t: 'moveItem', from: 2, to: 0 }).state;
    expect(s.items).toEqual(['glasseye', 'fangs', 'whetstone']);
  });

  it('refuses a move out of range and a move after the run has ended', () => {
    const s = fightWith(['whetstone', 'glasseye']);
    expect(() => step(tune, s, { t: 'moveItem', from: 0, to: 5 })).toThrow();
    const over = { ...s, screen: 'lost' as const };
    expect(() => step(tune, over, { t: 'moveItem', from: 0, to: 1 })).toThrow();
  });
});

describe('items that care about order', () => {
  it('Mimic copies the item to its right, and nothing from a card-loop item', () => {
    expect(itemSteps(fightWith(['mimic', 'whetstone'])).filter(t => t === `+${tune.it_whetstone} Mult`)).toHaveLength(2);
    expect(itemSteps(fightWith(['mimic', 'ringH']))).toHaveLength(0);
  });

  it('Vanguard gives more xMult the more items sit to its left', () => {
    const far = scoreThrow(tune, fightWith(['flint', 'whetstone', 'vanguard']), [0], true).dmg;
    const near = scoreThrow(tune, fightWith(['vanguard', 'flint', 'whetstone']), [0], true).dmg;
    expect(far).toBeGreaterThan(near);
  });

  it('the Echo Stone charm repeats the rightmost item', () => {
    expect(itemSteps(fightWith(['glasseye'], 'echostone'))).toHaveLength(2);
    expect(itemSteps(fightWith(['glasseye']))).toHaveLength(1);
  });
});

describe('charms', () => {
  it('Deep Pockets gives one more item slot and less max HP', () => {
    const plain = begin(tune, 2, 'knight'), pockets = begin(tune, 2, 'knight', 'normal', [], 0, 'pockets');
    expect(itemSlots(tune, pockets)).toBe(itemSlots(tune, plain) + 1);
    expect(pockets.maxHp).toBe(plain.maxHp - tune.ch_pocketsHp);
  });

  it('Second Wind leaves the hero at 1 HP after a lethal hit, once a run', () => {
    let s = fightWith([], 'secondwind');
    s.fight!.mon.atk = 9999; s.fight!.mon.cd = 1;
    s = step(tune, s, { t: 'throw', slots: [0] }).state;
    expect(s.hp).toBe(1);
    expect(s.screen).toBe('fight');
    s.fight!.mon.cd = 1; s.fight!.mon.hp = 99999;
    s = step(tune, s, { t: 'throw', slots: [0] }).state;
    expect(s.screen).toBe('lost');
  });

  it('a lethal hit kills a hero with no charm (no hit cap)', () => {
    let s = fightWith([]);
    s.fight!.mon.atk = s.hp; s.fight!.mon.cd = 1; s.fight!.mon.hp = 99999;
    s = step(tune, s, { t: 'throw', slots: [0] }).state;
    expect(s.screen).toBe('lost');
  });

  it('the Bulwark halves the first hit of a fight only', () => {
    let s = fightWith(['bulwark']);
    const hp0 = s.hp; s.fight!.mon.atk = 20; s.fight!.mon.cd = 1; s.fight!.mon.hp = 99999;
    s = step(tune, s, { t: 'throw', slots: [0] }).state;
    expect(hp0 - s.hp).toBe(Math.round(20 * tune.it_bulwarkPct / 100));
  });

  it('the Crown of Rules takes the first rule off every boss', () => {
    const s = begin(tune, 9, 'knight', 'normal', [], 0, 'crownrules');
    const boss = s.map.nodes.find(n => n.type === 'boss')!;
    s.nodeId = s.map.nodes.find(n => n.next.includes(boss.id))!.id;
    const f = step(tune, s, { t: 'enter', node: boss.id }).state.fight!;
    expect(f.mon.rules.map(r => r.id)).toEqual(s.map.bossRules!.slice(1));
  });
});
