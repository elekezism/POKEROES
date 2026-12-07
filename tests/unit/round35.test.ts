// Vitest: round 35. Five new heroes and the Forge room.
// Design: docs/designs/content-expansion.md (section 4 and the round 35 notes).
import { describe, expect, it } from 'vitest';
import config from '../../data/config.json';
import { HEROES, type HeroId } from '../../src/game/data';
import { upsOf } from '../../src/game/hands';
import { altarPrice, forgePrice, handSize, itemSlots, legalActions, newRun, scoreThrow, shopPrice, step, type RunState } from '../../src/game/engine';
import { CAST, HERO_IDS, renderFrame } from '../../src/art/cast';
import type { Card, Upgrade } from '../../src/game/types';

const tune: Record<string, number> = Object.fromEntries(
  Object.entries(config).filter(([, v]) => typeof v === 'object').map(([k, v]) => [k, (v as { value: number }).value]),
);

/** A run in its first fight with no monster rules, and a monster that cannot die or attack. */
function fight(hero: HeroId, items: string[] = []): RunState {
  let s = newRun(tune, 7, hero, 'normal', [], 0);
  s = step(tune, s, { t: 'route', i: 0 }).state;
  s = step(tune, s, legalActions(tune, s).find(a => a.t === 'enter')!).state;
  const m = s.fight!.mon; m.rules = []; m.hp = m.maxHp = 1e7; m.cd = m.cdMax = 99;
  s.items = items.slice(); s.hp = s.maxHp = 1000;
  return s;
}
/** Sets hand slot 0 to this card. */
function first(s: RunState, r: number, enh: Upgrade | null = null): Card {
  const c = s.deck.find(d => d.id === s.fight!.slots[0])!;
  c.r = r; c.s = 'S'; c.enh = enh; c.enh2 = null; c.fog = false; c.wild = false;
  return c;
}
/** The hero's scoring steps of a preview throw of slot 0. */
const heroSteps = (s: RunState) => scoreThrow(tune, s, [0], true).steps.filter(x => x.who.t === 'hero').map(x => x.text);
/** The run in a shop with these offers. */
function shop(s: RunState, offers: string[]): RunState {
  s.fight = null; s.screen = 'shop'; s.gold = 100;
  s.shop = { offers, reroll: 5, heal: 5, nextMap: false, pack: { cost: 5, sold: true } };
  return s;
}
/** The run at a Forge with these upgrades on its first three cards. */
function forge(ups: [Upgrade | null, Upgrade | null][]): RunState {
  const s = fight('knight');
  s.fight = null; s.screen = 'forge'; s.forge = { fuses: 0 }; s.gold = 100;
  s.deck.forEach(c => { c.enh = null; c.enh2 = null; });
  ups.forEach(([a, b], i) => { s.deck[i].enh = a; s.deck[i].enh2 = b; });
  return s;
}

describe('the ten heroes', () => {
  it('has ten heroes in unlock order, each with HP, discards, hand bonuses and a sprite', () => {
    expect(HEROES.map(h => h.id)).toEqual(['knight', 'rogue', 'witch', 'brute', 'gambler', 'grim', 'pell', 'odile', 'nyx', 'sable']);
    expect(HERO_IDS).toEqual(HEROES.map(h => h.id));
    for (const h of HEROES) {
      expect(tune[`${h.id}_hp`]).toBeGreaterThan(0);
      expect(tune[`${h.id}_disc`]).toBeDefined();
      for (const key of Object.values(h.bonus)) expect(tune[key!]).toBeGreaterThan(0);
      expect(CAST[h.id].kind).toBe('hero');
      for (const anim of Object.keys(CAST[h.id].anims)) expect(renderFrame(h.id, anim, 0).w).toBeGreaterThan(0);
    }
  });

  it("Mother Grim starts each map with a Sunder Rite and gains Mult for every card Sundered", () => {
    expect(newRun(tune, 3, 'grim').rites).toEqual(['sunder']);
    expect(newRun(tune, 3, 'knight').rites).toEqual([]);
    const s = fight('grim'); first(s, 9);
    expect(heroSteps(s).some(x => x.startsWith('Last Rites'))).toBe(false);
    s.counters.sundered = 4;
    expect(heroSteps(s)).toContain(`Last Rites +${4 * tune.grim_rite} Mult`);
  });

  it('Pell has one more item slot, and his first item on a map costs less', () => {
    expect(itemSlots(tune, fight('pell'))).toBe(itemSlots(tune, fight('knight')) + tune.pell_slots);
    let s = shop(fight('pell'), ['flint', 'flint']);
    const full = shopPrice(tune, shop(fight('knight'), []), 'flint');
    expect(shopPrice(tune, s, 'flint')).toBe(Math.max(1, Math.ceil(full * (1 - tune.pell_discountPct / 100))));
    s = step(tune, s, { t: 'buy', i: 0 }).state;
    expect(shopPrice(tune, s, 'flint')).toBe(full);
  });

  it('Odile pays less at the Card Altar, and her scored upgraded cards give Mult', () => {
    const o = { kind: 'enh' as const, cardId: 1, enh: 'runed' as const, cost: 10, done: false };
    expect(altarPrice(fight('odile'), o, tune)).toBe(Math.floor(10 * (1 - tune.odile_altarPct / 100)));
    expect(altarPrice(fight('knight'), o, tune)).toBe(10);
    const plain = fight('odile'); first(plain, 9, 'serrated');
    const other = fight('knight'); first(other, 9, 'serrated');
    const m = (s: RunState) => scoreThrow(tune, s, [0], true).steps.at(-1)!.mult;
    expect(m(plain) - m(other)).toBe(tune.odile_polish);
  });

  it("Nyx gains Mult for each of the monster's rules", () => {
    const s = fight('nyx'); first(s, 9);
    expect(heroSteps(s).some(x => x.startsWith('Loophole'))).toBe(false);
    s.fight!.mon.rules = [{ id: 'armor' } as never, { id: 'weary' } as never];
    expect(heroSteps(s)).toContain(`Loophole +${2 * tune.nyx_rule} Mult`);
  });

  it('Sable holds one more card after each discard, up to the cap, until the next throw', () => {
    let s = fight('sable');
    const base = handSize(tune, s);
    for (let k = 1; k <= tune.sable_riffleMax + 1; k++) {
      s = step(tune, s, { t: 'discard', slots: [0] }).state;
      expect(handSize(tune, s)).toBe(base + Math.min(k, tune.sable_riffleMax));
      expect(s.fight!.slots.filter(x => x !== null)).toHaveLength(base + Math.min(k, tune.sable_riffleMax));
    }
    s = step(tune, s, { t: 'throw', slots: [0] }).state;
    expect(handSize(tune, s)).toBe(base);
  });
});

describe('the Forge', () => {
  it('moves the upgrades onto the chosen card and destroys the melted card', () => {
    const s = forge([['runed', 'gilded'], ['serrated', null]]);
    const [a, b] = [s.deck[0].id, s.deck[1].id], n = s.deck.length;
    const after = step(tune, s, { t: 'fuse', from: a, to: b }).state;
    expect(after.deck).toHaveLength(n - 1);
    expect(after.deck.some(c => c.id === a)).toBe(false);
    expect(upsOf(after.deck.find(c => c.id === b)!)).toEqual(['serrated', 'runed']);
  });

  it('makes the first fuse free, charges for the next, and stops at forgeFuses', () => {
    let s = forge([['runed', null], ['gilded', null], ['crystal', null]]);
    const ids = s.deck.slice(0, 6).map(c => c.id);
    expect(forgePrice(tune, s)).toBe(0);
    s = step(tune, s, { t: 'fuse', from: ids[0], to: ids[3] }).state;
    expect(s.gold).toBe(100);
    expect(forgePrice(tune, s)).toBe(tune.forgeCost);
    for (let k = 1; k < tune.forgeFuses; k++) s = step(tune, s, { t: 'fuse', from: ids[k], to: ids[3 + k] }).state;
    expect(s.gold).toBe(100 - (tune.forgeFuses - 1) * tune.forgeCost);
    expect(legalActions(tune, s).filter(a => a.t === 'fuse')).toHaveLength(0);
  });

  it('refuses a card that can take none of the upgrades, and a plain card as the one melted', () => {
    const s = forge([['runed', null], ['runed', 'gilded']]);
    const [a, b, plain] = [s.deck[0].id, s.deck[1].id, s.deck[2].id];
    expect(legalActions(tune, s).some(x => x.t === 'fuse' && x.from === a && x.to === b)).toBe(false);
    expect(legalActions(tune, s).some(x => x.t === 'fuse' && x.from === plain)).toBe(false);
    expect(legalActions(tune, s).some(x => x.t === 'fuse' && x.from === a && x.to === plain)).toBe(true);
  });

  it('appears on maps', () => {
    let seen = 0;
    for (let seed = 0; seed < 30; seed++) {
      const s = newRun(tune, seed, 'knight');
      seen += s.route!.maps.flatMap(m => m.nodes).filter(n => n.type === 'forge').length;
    }
    expect(seen).toBeGreaterThan(0);
  });
});
