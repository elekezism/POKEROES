// Vitest: rounds 32 and 33. Forty new items, ten charms and 4-item shops.
// Design: docs/designs/content-expansion.md (sections 5, 6 and 7).
import { describe, expect, it } from 'vitest';
import config from '../../data/config.json';
import { ACH_ITEMS, ITEM_IDS, ITEM_RARITY, LOCKABLE_ITEMS } from '../../src/game/data';
import { evaluate, fmt } from '../../src/game/hands';
import { FAMILIES } from '../../src/game/families';
import { altarPrice, handSize, legalActions, newRun, scoreThrow, sellValue, step, type RunState } from '../../src/game/engine';
import type { Card, Upgrade } from '../../src/game/types';

const tune: Record<string, number> = Object.fromEntries(
  Object.entries(config).filter(([, v]) => typeof v === 'object').map(([k, v]) => [k, (v as { value: number }).value]),
);

/** A run in its first fight with no monster rules, the given items, and a monster that cannot die or attack. */
function fight(items: string[] = [], charm?: string): RunState {
  let s = newRun(tune, 4, 'brute', 'normal', [], 0, charm);
  s = step(tune, s, { t: 'route', i: 0 }).state;
  s = step(tune, s, legalActions(tune, s).find(a => a.t === 'enter')!).state;
  const m = s.fight!.mon; m.rules = []; m.hp = m.maxHp = 1e7; m.cd = m.cdMax = 99;
  s.items = items.slice(); s.hp = s.maxHp = 1000;
  return s;
}
/** Sets hand slot i to a card. */
function setCard(s: RunState, i: number, r: number, suit: Card['s'] = 'S', enh: Upgrade | null = null): void {
  const c = s.deck.find(d => d.id === s.fight!.slots[i])!; c.r = r; c.s = suit; c.enh = enh; c.fog = false;
}
/** Sets the first cards of the hand to these [rank, suit, upgrade] cards. */
function hand(s: RunState, cards: [number, Card['s']?, (Upgrade | null)?][]): number[] {
  cards.forEach(([r, suit, e], i) => setCard(s, i, r, suit ?? 'S', e ?? null));
  return cards.map((_, i) => i);
}
/** The item steps of a preview throw, as text. */
const itemSteps = (s: RunState, slots: number[]) => scoreThrow(tune, s, slots, true).steps.filter(x => x.who.t === 'item').map(x => x.text);
/** The damage a preview throw deals. */
const dmg = (s: RunState, slots: number[]) => scoreThrow(tune, s, slots, true).dmg;
/** Puts the run in a shop with these offers. */
function shop(s: RunState, offers: (string | null)[] = []): RunState {
  s.fight = null; s.screen = 'shop';
  s.shop = { offers, reroll: 5, heal: 5, nextMap: false, pack: { cost: 5, sold: true } };
  return s;
}

describe('tables and shops', () => {
  it('has 40 new items with the planned rarities, 28 of them locked behind achievements', () => {
    const fresh = ITEM_IDS.slice(68);
    expect(fresh).toHaveLength(40);
    const n = [0, 1, 2, 3].map(r => fresh.filter(id => ITEM_RARITY[id] === r).length);
    expect(n).toEqual([15, 16, 7, 2]);
    expect(Object.values(ACH_ITEMS).filter(id => fresh.includes(id))).toHaveLength(28);
    // Open from the start: the 7 bridges and the Common Graveyard and Tempo items.
    expect(fresh.filter(id => !LOCKABLE_ITEMS.includes(id)).sort()).toEqual(['anteup', 'bonetithe', 'courtladder', 'gildedfang', 'graverobber', 'lowcourt', 'shuffleup', 'sleight', 'thornedheart', 'tidalladder', 'tombstone', 'weddingring']);
  });

  it('names every family item as a real item, and has 16 families', () => {
    expect(FAMILIES).toHaveLength(16);
    for (const f of FAMILIES) for (const id of f.items) expect(ITEM_IDS).toContain(id);
  });

  it('shows shopItems items in a shop', () => {
    const s = fight();
    s.screen = 'reward'; s.fight = null; s.reward = { kind: 'gnawer', base: 0, interest: 0, purse: 0, hands: ['pair', 'flush', 'three'], boss: false };
    const t = step(tune, s, { t: 'reward', i: 0 }).state;
    expect(t.shop!.offers).toHaveLength(tune.shopItems);
  });
});

describe('Graveyard', () => {
  it('Ossuary gives +it_ossuary Mult for each card below the starting deck size', () => {
    const s = fight(['ossuary']); const slots = hand(s, [[9]]);
    s.deck = s.deck.filter(c => !s.fight!.slots.includes(c.id)).slice(0, 40).concat(s.deck.filter(c => s.fight!.slots.includes(c.id)));
    expect(itemSteps(s, slots)).toEqual([`+${(52 - s.deck.length) * tune.it_ossuary} Mult`]);
  });

  it('Bare Bones gives xit_barebones Mult only at it_barebonesDeck cards or fewer', () => {
    const s = fight(['barebones']); const slots = hand(s, [[9]]);
    expect(itemSteps(s, slots)).toEqual([]);
    const keep = new Set(s.fight!.slots); s.deck = s.deck.filter(c => keep.has(c.id)).concat(s.deck.filter(c => !keep.has(c.id)).slice(0, tune.it_barebonesDeck - keep.size));
    expect(itemSteps(s, slots)).toEqual([`x${tune.it_barebones} Mult`]);
  });

  it('a Sunder counts for the Grave Robber and heals with the Bone Tithe', () => {
    const s = fight(['graverobber', 'bonetithe']); s.counters.graverobber = 0; s.rites = ['sunder']; s.hp = 500;
    const t = step(tune, s, { t: 'rite', i: 0, slots: [0, 1] }).state;
    expect(t.counters.graverobber).toBe(2);
    expect(t.hp).toBe(500 + 2 * tune.it_bonetithe);
    expect(itemSteps(t, hand(t, [[9]]))).toEqual([`+${2 * tune.it_graverobber}`]);
  });

  it('the Tombstone makes every shop Rite a Sunder', () => {
    for (let seed = 0; seed < 8; seed++) {
      const s = fight(['tombstone']); s.streams.shop += seed;
      s.screen = 'reward'; s.fight = null; s.reward = { kind: 'gnawer', base: 0, interest: 0, purse: 0, hands: ['pair', 'flush', 'three'], boss: false };
      expect(step(tune, s, { t: 'reward', i: 0 }).state.shop!.rite!.id).toBe('sunder');
    }
  });

  it('Exhume destroys discarded face cards for gold and keeps the others', () => {
    const s = fight(['exhume']); hand(s, [[12], [5]]); s.gold = 0;
    const ids = [s.fight!.slots[0], s.fight!.slots[1]];
    const t = step(tune, s, { t: 'discard', slots: [0, 1] }).state;
    expect(t.deck.some(c => c.id === ids[0])).toBe(false);
    expect(t.deck.some(c => c.id === ids[1])).toBe(true);
    expect(t.gold).toBe(tune.it_exhume);
  });
});

describe('Armory', () => {
  it('Tool Belt gives +it_toolbelt Mult per item held', () => {
    const s = fight(['toolbelt', 'pocket', 'ironskin']);
    expect(itemSteps(s, hand(s, [[9]]))).toEqual([`+${3 * tune.it_toolbelt} Mult`]);
  });

  it('the Weapon Rack makes the leftmost item act twice', () => {
    const s = fight(['whetstone', 'weaponrack']);
    expect(itemSteps(s, hand(s, [[9]]))).toEqual([`+${tune.it_whetstone} Mult`, `+${tune.it_whetstone} Mult`]);
  });

  it("the Collector's Case needs items of 3 rarities", () => {
    const s = fight(['collcase', 'whetstone']);
    expect(itemSteps(s, hand(s, [[9]]))).toEqual([`+${tune.it_whetstone} Mult`]);
    s.items.push('scatter');
    expect(itemSteps(s, hand(s, [[9]]))[0]).toBe(`x${tune.it_collcase} Mult`);
  });

  it('the Pawn Ticket sells items at full price, and Magpie counts what was bought', () => {
    const s = fight(['pawnticket']);
    expect(sellValue(tune, 'glasseye', s)).toBe(tune.costUncommon);
    const t = shop(fight(['magpie']), ['whetstone', null, null, null]); t.gold = 50;
    const u = step(tune, t, { t: 'buy', i: 0 }).state;
    expect(u.counters.bought).toBe(1);
  });
});

describe('Jeweller', () => {
  it("the Jeweller's Loupe counts different upgrades among the scored cards", () => {
    const s = fight(['loupe']);
    expect(itemSteps(s, hand(s, [[9, 'S', 'runed'], [9, 'H', 'serrated'], [9, 'D', 'runed']]))).toEqual([`+${2 * tune.it_loupe} Mult`]);
  });

  it('Masterwork adds points to upgraded cards, and the Rune Lantern pays for Runed cards', () => {
    const plain = fight([]), s = fight(['masterwork', 'runelantern']);
    const a = scoreThrow(tune, plain, hand(plain, [[9, 'S', 'runed']]), true), b = scoreThrow(tune, s, hand(s, [[9, 'S', 'runed']]), true);
    expect(b.steps.find(x => x.who.t === 'card')!.text).toBe(`+${9 + tune.it_masterwork}`);
    expect(b.gold - a.gold).toBe(tune.it_runelantern);
  });

  it('the Tuning Fork makes a Resonant card score 3 times', () => {
    const s = fight(['tuningfork']);
    const n = scoreThrow(tune, s, hand(s, [[9, 'S', 'resonant']]), true).steps.filter(x => x.who.t === 'card' && x.kind === 'pts').length;
    expect(n).toBe(3);
  });

  it('the Crystal Heart grows with shattered Crystal cards', () => {
    const s = fight(['crystalheart']); s.counters.crystalheart = 0; s.fight!.mon.rules = [{ id: 'brittle' }];
    const t = step(tune, s, { t: 'throw', slots: hand(s, [[9, 'S', 'crystal']]) }).state;
    expect(t.counters.crystalheart).toBe(1);
    t.fight!.mon.rules = [];
    expect(itemSteps(t, hand(t, [[9]]))).toEqual([`x${1 + tune.it_crystalheart} Mult`]);
  });

  it('the Gem Cutter makes the first altar upgrade on each map free', () => {
    const s = fight(['gemcutter']);
    const o = { kind: 'enh' as const, cardId: s.deck[0].id, enh: 'runed' as const, cost: tune.altarEnhanceCost, done: false };
    expect(altarPrice(s, o)).toBe(0);
    s.counters.gem = s.mapIndex + 1;
    expect(altarPrice(s, o)).toBe(tune.altarEnhanceCost);
  });
});

describe('Rulebreaker', () => {
  it('Fine Print scores a Dead Suit card for it_fineprint points', () => {
    const s = fight(['fineprint']); s.fight!.mon.rules = [{ id: 'deadSuit', suit: 'S' }];
    expect(scoreThrow(tune, s, hand(s, [[9, 'S']]), true).steps.find(x => x.who.t === 'card')!.text).toBe(`+${tune.it_fineprint}`);
  });

  it('the Echo Chamber counts same-hand throws in a row', () => {
    let s = fight(['echochamber']);
    expect(itemSteps(s, hand(s, [[9], [9, 'H']]))).toEqual([]);
    s = step(tune, s, { t: 'throw', slots: hand(s, [[9], [9, 'H']]) }).state;
    expect(itemSteps(s, hand(s, [[7], [7, 'H']]))).toEqual([`+${tune.it_echochamber} Mult`]);
    s = step(tune, s, { t: 'throw', slots: hand(s, [[7], [7, 'H']]) }).state;
    expect(itemSteps(s, hand(s, [[6], [6, 'H']]))).toEqual([`+${2 * tune.it_echochamber} Mult`]);
  });

  it('Shackles delay the first attack by it_shackles per rule, and the Contract pays per rule on a kill', () => {
    let s = newRun(tune, 4, 'brute'); s = step(tune, s, { t: 'route', i: 0 }).state; s.items = ['shackles', 'contract'];
    const plain = step(tune, { ...structuredClone(s), items: [] }, legalActions(tune, s).find(a => a.t === 'enter')!).state;
    s = step(tune, s, legalActions(tune, s).find(a => a.t === 'enter')!).state;
    const m = s.fight!.mon;
    expect(m.cd - plain.fight!.mon.cd).toBe(m.rules.length * tune.it_shackles);
    m.hp = 1; s.gold = 0;
    const t = step(tune, s, { t: 'throw', slots: [0] }).state;
    expect(t.reward!.base).toBeGreaterThanOrEqual(tune.goldFight + m.rules.length * tune.it_contract);
  });

  it('the Rule Eater grows by the rules on each monster killed', () => {
    const s = fight(['ruleeater']); s.counters.ruleeater = 0; const m = s.fight!.mon; m.rules = [{ id: 'leech' }, { id: 'spite' }]; m.hp = 1;
    expect(step(tune, s, { t: 'throw', slots: [0] }).state.counters.ruleeater).toBe(2);
  });
});

describe('High Roller', () => {
  it('Quad Crown and Big Score pay on Four of a Kind; Five Fingers pays on Five of a Kind', () => {
    const s = fight(['quadcrown', 'bigscore', 'fivefingers']);
    expect(itemSteps(s, hand(s, [[9], [9, 'H'], [9, 'D'], [9, 'C']]))).toEqual([`x${tune.it_quadcrown} Mult`, `+${tune.it_bigscore}`]);
    expect(itemSteps(s, hand(s, [[9], [9, 'H'], [9, 'D'], [9, 'C'], [9, 'S']]))).toEqual([`x${tune.it_quadcrown} Mult`, `+${tune.it_bigscore}`, `x${tune.it_fivefingers} Mult`]);
  });

  it('Kicker counts thrown cards that do not score', () => {
    const s = fight(['kicker']);
    expect(itemSteps(s, hand(s, [[9], [9, 'H'], [3, 'D'], [5]]))).toEqual([`+${2 * tune.it_kicker} Mult`]);
  });

  it('the Royal Road levels Straight Flush on each Straight Flush thrown', () => {
    const s = fight(['royalroad']); const lv = s.levels.sflush;
    const t = step(tune, s, { t: 'throw', slots: hand(s, [[5], [6], [7], [8], [9]]) }).state;
    expect(t.levels.sflush).toBe(lv + 1);
  });

  it('Five Fingers lets rewards offer Five of a Kind', () => {
    let seen = false;
    for (let k = 0; k < 20 && !seen; k++) {
      const s = fight(['fivefingers']); s.streams.loot += k; s.fight!.mon.hp = 1;
      seen = step(tune, s, { t: 'throw', slots: [0] }).state.reward!.hands.includes('five');
    }
    expect(seen).toBe(true);
  });

  it('the Loaded Deck adds a card of the most common rank when a new map starts', () => {
    const s = shop(fight(['loadeddeck'])); s.shop!.nextMap = true;
    s.deck.filter(c => c.s !== 'S').slice(0, 3).forEach(c => { c.r = 7; });
    const n = s.deck.length;
    const t = step(tune, s, { t: 'leave' }).state;
    expect(t.deck).toHaveLength(n + 1);
    expect(t.deck[t.deck.length - 1].r).toBe(7);
  });
});

describe('Tempo', () => {
  it('Sleight of Hand makes the first discard free; the Card Counter, Shuffle Up and Burn Pile count discards', () => {
    let s = fight(['sleight', 'cardcounter', 'shuffleup', 'burnpile']); s.gold = 0;
    const d0 = s.fight!.disc;
    s = step(tune, s, { t: 'discard', slots: [0, 1, 2, 3, 4] }).state;
    expect(s.fight!.disc).toBe(d0);
    expect(s.gold).toBe(tune.it_shuffleup);
    s = step(tune, s, { t: 'discard', slots: [0, 1] }).state;
    expect(s.fight!.disc).toBe(d0 - 1);
    expect(itemSteps(s, hand(s, [[9]]))).toEqual([`+${7 * tune.it_cardcounter} Mult`, `x${(1 + 2 * tune.it_burnpile).toFixed(1)} Mult`]);
  });

  it('Quick Hands adds hand size until the first throw', () => {
    const s = fight(['quickhands']);
    expect(handSize(tune, s)).toBe(tune.handSize + tune.it_quickhands);
    const t = step(tune, s, { t: 'throw', slots: [0] }).state;
    expect(handSize(tune, t)).toBe(tune.handSize);
    expect(t.fight!.slots).toHaveLength(tune.handSize);
  });
});

describe('bridges', () => {
  it('the Wedding Ring lets the Blood Ring fire on Diamonds', () => {
    const s = fight(['ringH']), w = fight(['ringH', 'weddingring']);
    const m = (x: RunState) => scoreThrow(tune, x, hand(x, [[9, 'D']]), true).steps.filter(st => st.who.t === 'card' && st.kind === 'mult').length;
    expect(m(s)).toBe(0);
    expect(m(w)).toBe(1);
  });

  it('the Court Ladder pays only on a 10 to Ace Straight', () => {
    const s = fight(['courtladder']);
    expect(itemSteps(s, hand(s, [[10], [11, 'H'], [12], [13], [14]]))).toEqual([`x${tune.it_courtladder} Mult`]);
    expect(itemSteps(s, hand(s, [[9], [10, 'H'], [11], [12], [13]]))).toEqual([]);
  });

  it('the Gilded Fang adds gold and Mult to Gilded cards in a Pair', () => {
    const plain = fight([]), s = fight(['gildedfang']);
    const cards: [number, Card['s'], Upgrade][] = [[9, 'S', 'gilded'], [9, 'H', 'gilded']];
    const a = scoreThrow(tune, plain, hand(plain, cards), true), b = scoreThrow(tune, s, hand(s, cards), true);
    expect(b.gold - a.gold).toBe(2 * tune.it_gildedfangGold);
  });

  it('the Thorned Heart turns damage taken into Mult on the next throw', () => {
    const s = fight(['thornedheart']); const m = s.fight!.mon; m.cd = 1; m.atk = 3 * tune.it_thornedheart;
    const t = step(tune, s, { t: 'throw', slots: [0] }).state;
    expect(t.fight!.thorned).toBeGreaterThan(0);
    expect(itemSteps(t, hand(t, [[9]]))).toEqual([`+${t.fight!.thorned} Mult`]);
  });

  it('Low Court makes a 2 a face card for War Paint', () => {
    const s = fight(['facepaint', 'lowcourt']);
    expect(scoreThrow(tune, s, hand(s, [[2]]), true).steps.find(x => x.who.t === 'card')!.text).toBe(`+${2 + tune.it_face}`);
  });

  it('the Tidal Ladder lets the Tide Charm pay on a Straight', () => {
    const s = fight(['tide', 'tidalladder']);
    expect(itemSteps(s, hand(s, [[5], [6, 'H'], [7], [8], [9]]))).toEqual([`x${fmt(tune.it_tide)} Mult`]);
  });

  it('Ante Up pays at fight start for Mult all fight', () => {
    let s = newRun(tune, 4, 'brute'); s = step(tune, s, { t: 'route', i: 0 }).state; s.items = ['anteup']; s.gold = 10;
    s = step(tune, s, legalActions(tune, s).find(a => a.t === 'enter')!).state;
    expect(s.gold).toBe(10 - tune.it_anteCost);
    s.fight!.mon.rules = [];
    expect(itemSteps(s, [0])).toEqual([`+${tune.it_anteMult} Mult`]);
  });
});

describe('round 33 charms', () => {
  it('start the run as they say', () => {
    const base = newRun(tune, 2, 'knight');
    expect(newRun(tune, 2, 'knight', 'normal', [], 0, 'gravelantern').rites).toEqual(['sunder', 'sunder']);
    expect(newRun(tune, 2, 'knight', 'normal', [], 0, 'weighteddeck').deck.every(c => c.r > 3)).toBe(true);
    expect(newRun(tune, 2, 'knight', 'normal', [], 0, 'fifthace').deck.filter(c => c.r === 14)).toHaveLength(5);
    expect(newRun(tune, 2, 'knight', 'normal', [], 0, 'wildcard').deck.filter(c => c.wild)).toHaveLength(1);
    expect(newRun(tune, 2, 'knight', 'normal', [], 0, 'debtmarker').gold).toBe(base.gold + tune.ch_debtGold);
    const g = newRun(tune, 2, 'knight', 'normal', [], 0, 'glasspact');
    expect(g.deck.every(c => c.enh === 'crystal')).toBe(true);
    expect(g.maxHp).toBe(Math.round(base.maxHp * (1 - tune.ch_glassHp / 100)));
    const k = newRun(tune, 2, 'knight', 'normal', [], 0, 'toolkit');
    expect(k.items).toHaveLength(1);
    expect(ITEM_RARITY[k.items[0]]).toBe(0);
    const f = newRun(tune, 2, 'knight', 'normal', [], 0, 'oldfriend');
    expect(f.friend).toBeTruthy();
    expect(f.friend).not.toBe('knight');
  });

  it('a Wild Card makes a Flush with four cards of another suit', () => {
    const c = (r: number, s: Card['s'], wild = false): Card => ({ id: r, r, s, enh: null, fog: false, wild });
    expect(evaluate([c(2, 'H'), c(5, 'H'), c(8, 'H'), c(11, 'H'), c(13, 'S', true)], false).type).toBe('flush');
    expect(evaluate([c(2, 'H'), c(5, 'H'), c(8, 'H'), c(11, 'H'), c(13, 'S')], false).type).toBe('high');
  });

  it('the Two-Faced Coin sets an xMult for each fight', () => {
    const s = fight([], 'twofaced');
    expect([tune.ch_twofacedHi, tune.ch_twofacedLo]).toContain(s.fight!.coin);
  });

  it('the Route Compass shows the areas one link past the ones you can enter', () => {
    // Round 36: on the world tree the compass shows the areas linked to the frontier.
    const s = newRun(tune, 2, 'knight', 'normal', [], 0, 'compass');
    expect(s.route!.opts).toEqual([0, 5]);
    expect(s.route!.peek!.opts).toEqual([1]);
    // The map the compass showed is the one the next world tree offers.
    const shown = s.route!.peek!.maps[0].bossRules;
    let t = step(tune, s, { t: 'route', i: 0 }).state;
    t = shop(t); t.shop!.nextMap = true;
    t = step(tune, t, { t: 'leave' }).state;
    expect(t.route!.opts[0]).toBe(1);
    expect(t.route!.maps[0].bossRules).toEqual(shown);
  });

  it('Old Friend gives a second hero ability at ch_friendPct strength', () => {
    const s = fight([], 'oldfriend'); s.friend = 'rogue';
    const step0 = scoreThrow(tune, s, hand(s, [[9]]), true).steps.find(x => x.text.startsWith('Ambush'));
    expect(step0!.text).toBe(`Ambush x${1 + (tune.rogue_ambush - 1) * tune.ch_friendPct / 100} damage`);
  });
});
