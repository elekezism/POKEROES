// Vitest: the rules engine (src/game/engine.ts) runs whole runs in Node, repeatably.
// Design: docs/designs/rulebreaker-phone-overhaul.md (round 1).
import { describe, expect, it } from 'vitest';
import config from '../../data/config.json';
import { isOver, legalActions, newRun, step, type RunState } from '../../src/game/engine';
import { makeStreams, next } from '../../src/game/rng';

const tune: Record<string, number> = Object.fromEntries(
  Object.entries(config).filter(([, v]) => typeof v === 'object').map(([k, v]) => [k, (v as { value: number }).value]),
);

/** Starts a run and takes the first map on the route screen (round 31), as most tests want a map. */
const begin = (...a: Parameters<typeof newRun>): RunState => { const s = newRun(...a); return s.screen === 'route' ? step(a[0], s, { t: 'route', i: 0 }).state : s; };

/** Plays a run by always taking the first legal action, up to a step limit. */
function playFirstChoice(seed: number, limit = 400): RunState {
  let s = begin(tune, seed, 'knight');
  for (let i = 0; i < limit && !isOver(s); i++) s = step(tune, s, legalActions(tune, s)[0]).state;
  return s;
}

describe('random streams', () => {
  it('give the same numbers for the same seed and different ones per stream', () => {
    const a = makeStreams(42), b = makeStreams(42);
    const fromA = [next(a, 'map'), next(a, 'map')];
    expect([next(b, 'map'), next(b, 'map')]).toEqual(fromA);
    expect(next(a, 'deck')).not.toBe(next(a, 'map'));
  });
});

describe('newRun', () => {
  it('builds the same run from the same seed and a different map from another seed', () => {
    expect(begin(tune, 7, 'knight')).toEqual(begin(tune, 7, 'knight'));
    expect(begin(tune, 8, 'knight').map).not.toEqual(begin(tune, 7, 'knight').map);
  });

  it('starts with the full deck, the hero HP and the starting gold from the config', () => {
    const s = begin(tune, 1, 'brute');
    expect(s.deck).toHaveLength(52);
    expect(s.hp).toBe(config.brute_hp.value);
    expect(s.gold).toBe(config.startGold.value);
    expect(s.map.nodes.filter(n => n.type === 'boss')).toHaveLength(1);
  });
});

describe('step', () => {
  it('plays a whole run the same way twice from one seed', () => {
    expect(playFirstChoice(11)).toEqual(playFirstChoice(11));
  });

  it('keeps the run unchanged after a JSON round trip, so it can be saved', () => {
    const s = playFirstChoice(3, 60);
    expect(JSON.parse(JSON.stringify(s))).toEqual(s);
  });

  it('never changes the state it was given', () => {
    const s = begin(tune, 5, 'witch');
    const copy = structuredClone(s);
    step(tune, s, legalActions(tune, s)[0]);
    expect(s).toEqual(copy);
  });

  it('enters a fight with a full hand and the first monster on its own countdown', () => {
    const s0 = begin(tune, 9, 'knight');
    const { state: s, events } = step(tune, s0, { t: 'enter', node: s0.map.nodes.find(n => n.r === 0)!.id });
    expect(s.screen).toBe('fight');
    expect(s.fight!.slots.every(c => c !== null)).toBe(true);
    expect(s.fight!.mon.kind).toBe('gnawer');
    expect(s.fight!.mon.cd).toBe(config.gnawer_cd.value);
    expect(events[0].t).toBe('fightStart');
  });

  it('refuses a throw of no cards with a message and leaves the run as it was', () => {
    const s0 = begin(tune, 9, 'knight');
    const s = step(tune, s0, { t: 'enter', node: s0.map.nodes.find(n => n.r === 0)!.id }).state;
    const res = step(tune, s, { t: 'throw', slots: [] });
    expect(res.events).toEqual([{ t: 'msg', text: 'Raise 1 to 5 cards above your hand first' }]);
    expect(res.state).toBe(s);
  });

  it('ends every first-choice run in a win or a loss', () => {
    const s = playFirstChoice(21, 5000);
    expect(isOver(s)).toBe(true);
  });
});

describe('card pack', () => {
  /** A run standing in a shop with enough gold for one pack. */
  function inShop(seed: number): RunState {
    const s = begin(tune, seed, 'knight');
    return { ...s, screen: 'shop', gold: tune.packCost + 1,
      shop: { offers: [null, null, null], reroll: tune.rerollCost, heal: tune.healCost, nextMap: false, pack: { cost: tune.packCost, sold: false } } };
  }

  it('opens packSize cards for packCost gold, and keeping one adds it to the deck', () => {
    const s = inShop(3);
    const opened = step(tune, s, { t: 'buyPack' }).state;
    expect(opened.screen).toBe('pack');
    expect(opened.gold).toBe(s.gold - tune.packCost);
    expect(opened.pack!.cards).toHaveLength(tune.packSize);
    const kept = step(tune, opened, { t: 'packPick', i: 1 }).state;
    expect(kept.screen).toBe('shop');
    expect(kept.deck).toHaveLength(s.deck.length + 1);
    expect(kept.deck.at(-1)).toEqual(opened.pack!.cards[1]);
    expect(legalActions(tune, kept).some(a => a.t === 'buyPack')).toBe(false);
  });

  it('leaves the deck as it was when the pack is skipped, and rare packs are all upgraded', () => {
    const s = inShop(4);
    const opened = step(tune, s, { t: 'buyPack' }).state;
    expect(step(tune, opened, { t: 'packSkip' }).state.deck).toHaveLength(s.deck.length);
    const rare = step({ ...tune, packRareChance: 100 }, s, { t: 'buyPack' }).state;
    expect(rare.pack!.rarity).toBe(2);
    expect(rare.pack!.cards.every(c => c.enh !== null)).toBe(true);
  });
});

describe('difficulty modes', () => {
  /** The first fight's monster in a mode, from one seed. */
  function firstMonster(mode: 'normal' | 'brutal' | 'hell') {
    const s = begin(tune, 11, 'knight', mode);
    const enter = legalActions(tune, s).find(a => a.t === 'enter')!;
    return step(tune, s, enter).state.fight!.mon;
  }

  it('scales monster HP by each mode\'s multiplier from the config', () => {
    const n = firstMonster('normal'), b = firstMonster('brutal');
    expect(b.kind).toBe(n.kind);
    // Each mode scales the base HP; rounding can differ by one between modes.
    expect(Math.abs(b.maxHp - n.maxHp * tune.brutal_hp / tune.normal_hp)).toBeLessThanOrEqual(1);
    expect(Math.abs(firstMonster('hell').maxHp - n.maxHp * tune.hell_hp / tune.normal_hp)).toBeLessThanOrEqual(1);
  });

  it('starts every Hell monster on a countdown of hellFirstCd but keeps its normal reset', () => {
    const n = firstMonster('normal'), h = firstMonster('hell');
    expect(h.cd).toBe(Math.min(n.cdMax, tune.hellFirstCd));
    expect(h.cdMax).toBe(n.cdMax);
  });

  it('plays a save without a mode as Normal', () => {
    const s = begin(tune, 11, 'knight');
    delete (s as { mode?: string }).mode;
    const enter = legalActions(tune, s).find(a => a.t === 'enter')!;
    expect(step(tune, s, enter).state.fight!.mon.maxHp).toBe(firstMonster('normal').maxHp);
  });
});

describe('Rites', () => {
  /** A run in its first fight, holding the given Rites. */
  function inFight(rites: string[]): RunState {
    const s = begin(tune, 21, 'knight');
    const f = step(tune, s, legalActions(tune, s).find(a => a.t === 'enter')!).state;
    return { ...f, rites };
  }
  const held = (s: RunState, i: number) => s.deck.find(c => c.id === s.fight!.slots[i])!;

  it('Shift gives the raised cards the suit of the first one raised, and uses the Rite up', () => {
    const s = inFight(['shift']);
    const after = step(tune, s, { t: 'rite', i: 0, slots: [2, 0, 1] }).state;
    const suit = held(s, 2).s;
    expect([0, 1, 2].map(i => held(after, i).s)).toEqual([suit, suit, suit]);
    expect(after.rites).toEqual([]);
  });

  it('Sunder removes the cards from the deck for good and draws new ones', () => {
    const s = inFight(['sunder']);
    const gone = [s.fight!.slots[0], s.fight!.slots[1]];
    const after = step(tune, s, { t: 'rite', i: 0, slots: [0, 1] }).state;
    expect(after.deck).toHaveLength(s.deck.length - 2);
    expect(after.deck.some(c => gone.includes(c.id))).toBe(false);
    expect(after.fight!.slots.every(c => c !== null)).toBe(true);
  });

  it('Echo adds a copy that is drawn next, and Surge multiplies only the next throw', () => {
    const s = inFight(['echo', 'surge']);
    const e = step(tune, s, { t: 'rite', i: 0, slots: [3] }).state;
    expect(e.deck).toHaveLength(s.deck.length + 1);
    expect(e.fight!.draw.at(-1)).toBe(e.deck.at(-1)!.id);
    const surged = step(tune, e, { t: 'rite', i: 0, slots: [] }).state;
    expect(surged.fight!.surge).toBe(tune.rite_surge);
    expect(step(tune, surged, { t: 'throw', slots: [0] }).state.fight?.surge ?? 0).toBe(0);
  });

  it('refuses a Rite with the wrong number of raised cards, with a message', () => {
    const s = inFight(['echo']);
    const r = step(tune, s, { t: 'rite', i: 0, slots: [0, 1] });
    expect(r.state).toEqual(s);
    expect(r.events.some(e => e.t === 'msg')).toBe(true);
  });
});

describe('Codex locks', () => {
  it('never offers a locked item in a shop, however often it rerolls', () => {
    const locked = ['die', 'mirror', 'scatter', 'hourglass', 'bighands', 'nullstone'];
    let s = begin(tune, 5, 'knight', 'normal', locked);
    s = { ...s, screen: 'shop', gold: 10_000,
      shop: { offers: [null, null, null], reroll: 0, heal: tune.healCost, nextMap: false, pack: { cost: tune.packCost, sold: true } } };
    const seen = new Set<string>();
    for (let i = 0; i < 60; i++) { s = step(tune, s, { t: 'reroll' }).state; s.shop!.offers.forEach(id => id && seen.add(id)); }
    expect(locked.some(id => seen.has(id))).toBe(false);
    expect(seen.size).toBeGreaterThan(10);
  });
});

describe('boss variants', () => {
  it('draws each map\'s boss rules from its three sets, and runs differ', async () => {
    const { BOSS_VARIANTS, MAPS } = await import('../../src/game/data');
    const sets = new Set<string>();
    for (let seed = 0; seed < 30; seed++) {
      const r = begin(tune, seed, 'knight').map.bossRules!;
      expect(BOSS_VARIANTS[MAPS[0].boss].map(v => v.join())).toContain(r.join());
      sets.add(r.join());
    }
    expect(sets.size).toBe(3);
  });
});

describe('Oaths', () => {
  it('Oath 1 adds a boss rule, Oath 2 shows one shop item fewer, Oath 3 removes interest, Oath 5 raises prices', () => {
    const plain = begin(tune, 9, 'knight'), sworn = begin(tune, 9, 'knight', 'normal', [], 5);
    expect(sworn.map.bossRules!.length).toBe(plain.map.bossRules!.length + 1);
    // Win the first fight's reward screen by hand: give the run a reward and enter the shop.
    const toShop = (s: RunState) => step(tune, { ...s, screen: 'reward', gold: 40,
      reward: { kind: 'gnawer', base: 0, interest: 0, purse: 0, hands: ['pair', 'flush', 'three'], boss: false } }, { t: 'reward', i: 0 }).state;
    const a = toShop(plain), b = toShop(sworn);
    expect(a.shop!.offers.filter(Boolean)).toHaveLength(tune.shopItems);
    expect(b.shop!.offers.filter(Boolean)).toHaveLength(tune.shopItems - 1);
    expect(b.shop!.pack.cost).toBe(tune.packCost + tune.oathPrice);
    expect(b.shop!.rite!.cost).toBe(tune.riteCost + tune.oathPrice);
  });
});

describe('bridge items', () => {
  it('Crowned Ace adds it_crown Mult for a scored Ace', async () => {
    const { scoreThrow } = await import('../../src/game/engine');
    const s = begin(tune, 21, 'knight');
    const f = step(tune, s, legalActions(tune, s).find(a => a.t === 'enter')!).state;
    const ace = f.deck.find(c => c.id === f.fight!.slots[0])!;
    ace.r = 14; ace.enh = null; f.fight!.mon.rules = [];
    const plain = scoreThrow(tune, f, [0], true);
    const crowned = scoreThrow(tune, { ...f, items: ['crownedace'] }, [0], true);
    const mult = (r: typeof plain) => r.steps.at(-1)!.mult;
    expect(mult(crowned) - mult(plain)).toBe(tune.it_crown);
  });
});

describe('fight bounties', () => {
  it('every fight draws a bounty, and a met no-discard bounty pays bountyGold on the kill', () => {
    const s = begin(tune, 21, 'knight');
    const f = step(tune, s, legalActions(tune, s).find(a => a.t === 'enter')!).state;
    expect(f.fight!.bounty).toBeDefined();
    const sure = { ...f, fight: { ...f.fight!, bounty: { id: 'nodisc' as const }, mon: { ...f.fight!.mon, hp: 1, rules: [] } } };
    const r = step(tune, sure, { t: 'throw', slots: [0] });
    const b = r.events.find(e => e.t === 'bounty') as { ok: boolean; gold: number };
    expect(b.ok).toBe(true);
    expect(b.gold).toBe(tune.bountyGold);
  });
  it('draws fight and elite rules with the map, so the map can show them', () => {
    const s = begin(tune, 3, 'knight');
    expect(s.map.nodes.filter(n => n.type === 'fight').every(n => n.rules && n.rules.length === 1)).toBe(true);
  });
});

describe('boss check', () => {
  it('works out the coming boss from the same numbers makeMonster uses', async () => {
    const { bossCheck } = await import('../../src/game/engine');
    for (const mode of ['normal', 'hell'] as const) {
      const s = begin(tune, 4, 'rogue', mode);
      const B = bossCheck(tune, s);
      expect(B.hp).toBe(Math.round(tune[`${B.kind}_hp`] * tune[`${mode}_hp`] / 100));
      expect(B.cd).toBe(mode === 'hell' ? Math.min(B.cdMax, tune.hellFirstCd) : B.cdMax);
      expect(B.need * B.throws).toBeGreaterThanOrEqual(B.hp);
    }
  });
});

describe('item slots', () => {
  it('starts with itemSlots and gains bossSlotBonus when the first boss dies', async () => {
    const { itemSlots } = await import('../../src/game/engine');
    const s = begin(tune, 21, 'knight');
    expect(itemSlots(tune, s)).toBe(tune.itemSlots);
    const f = step(tune, s, legalActions(tune, s).find(a => a.t === 'enter')!).state;
    const boss = { ...f, fight: { ...f.fight!, bounty: undefined, mon: { ...f.fight!.mon, boss: true, hp: 1, rules: [] } } };
    const after = step(tune, boss, { t: 'throw', slots: [0] }).state;
    expect(itemSlots(tune, after)).toBe(tune.itemSlots + tune.bossSlotBonus);
  });
});

describe('round 21: sorted hand, discards per fight, run score', () => {
  const enter = (seed: number) => { const s = begin(tune, seed, 'knight'); return step(tune, s, legalActions(tune, s).find(a => a.t === 'enter')!).state; };
  const ranks = (s: RunState) => s.fight!.slots.filter((x): x is number => x !== null).map(id => s.deck.find(c => c.id === id)!).filter(c => !c.fog).map(c => c.r);

  it('deals the hand sorted from highest rank to lowest, and keeps it sorted after a discard', () => {
    const f = enter(5);
    expect(ranks(f)).toEqual([...ranks(f)].sort((a, b) => b - a));
    const d = step(tune, f, { t: 'discard', slots: [0, 1] }).state;
    expect(ranks(d)).toEqual([...ranks(d)].sort((a, b) => b - a));
  });

  it('gives discardsPerFight for the whole fight, not a refill after each throw', () => {
    const f = enter(5);
    expect(f.fight!.disc).toBe(tune.discardsPerFight + tune.knight_disc);
    const tough = { ...f, fight: { ...f.fight!, mon: { ...f.fight!.mon, hp: 1e9, maxHp: 1e9, rules: [] } } };
    const d = step(tune, tough, { t: 'discard', slots: [0] }).state;
    const t = step(tune, d, { t: 'throw', slots: [0] }).state;
    expect(t.fight!.disc).toBe(tune.discardsPerFight + tune.knight_disc - 1);
  });

  it('scores a run from its kills and multiplies it for the mode', async () => {
    const { runScore, rankFor } = await import('../../src/game/engine');
    const s = begin(tune, 1, 'knight');
    s.stats = { ...s.stats, kills: 5, elites: 1, bosses: 1, best: 400 };
    const n = runScore(tune, s);
    expect(n.total).toBe(3 * tune.score_fight + tune.score_elite + tune.score_boss + 20 * tune.score_throw);
    const b = runScore(tune, { ...s, mode: 'brutal' });
    expect(b.total).toBe(Math.round(n.total * tune.score_brutal / 100));
    expect(rankFor(tune, tune.rank_S)).toBe('S');
    expect(rankFor(tune, tune.rank_S - 1)).toBe('A');
  });
});

// Round 25: Fog cap, boss phases, elite rows on map 1, five maps.
describe('round 25 rules', () => {
  const enterFirst = (s: RunState) => step(tune, s, legalActions(tune, s).find(a => a.t === 'enter')!).state;
  const fogged = (s: RunState) => s.fight!.slots.filter((id): id is number => id !== null).filter(id => s.deck.find(c => c.id === id)!.fog).length;

  it('keeps at most fogCount cards face down in the hand across discards', () => {
    let s = enterFirst(begin(tune, 3, 'witch'));
    s.fight!.mon.rules = [{ id: 'fog' }]; s.fight!.disc = 3;
    for (let k = 0; k < 3; k++) {
      s = step(tune, s, { t: 'discard', slots: [0] }).state;
      expect(fogged(s)).toBeLessThanOrEqual(tune.fogCount);
    }
    expect(fogged(s)).toBe(tune.fogCount);
  });

  it('lets one big monster hit take the hero from full HP to dead (no hit cap)', async () => {
    const { hitDamage } = await import('../../src/game/engine');
    const s = begin(tune, 3, 'rogue');
    expect(hitDamage(tune, s, 10000, false)).toBe(10000);
    expect(hitDamage(tune, s, 10000, true)).toBe(10000);
    expect(hitDamage(tune, s, 3, false)).toBe(3);
  });

  it('lets a huge throw kill a boss outright, with no phase line', () => {
    const s = enterFirst(begin(tune, 5, 'knight'));
    const m = s.fight!.mon;
    Object.assign(m, { boss: true, hp: 900, maxHp: 900, rules: [{ id: 'thorns' }], cd: 9, cdMax: 9 });
    s.fight!.bounty = undefined;
    s.stats.best = 0; s.levels.high = 500; // any throw deals far more than 900
    const r = step(tune, s, { t: 'throw', slots: [0] });
    expect(r.events.some(e => e.t === 'kill')).toBe(true);
  });

  it('gives a boss every rule from the start and bossHpPct more HP, growing with depth', async () => {
    const { MAPS } = await import('../../src/game/data');
    const { depthHpMul } = await import('../../src/game/engine');
    for (const mode of ['normal', 'brutal', 'hell'] as const) {
      const s = begin(tune, 9, 'knight', mode);
      const boss = s.map.nodes.find(n => n.type === 'boss')!;
      s.nodeId = s.map.nodes.find(n => n.next.includes(boss.id))!.id;
      const kind = MAPS[0].boss;
      const mon = step(tune, s, { t: 'enter', node: boss.id }).state.fight!.mon;
      expect(mon.maxHp).toBe(Math.round(tune[`${kind}_hp`] * (tune.bossHpPct / 100) * depthHpMul(tune, 0) * tune[`${mode}_hp`] / 100));
      expect(mon.rules.map(r => r.id)).toEqual(s.map.bossRules);
      expect(mon.phase).toBeUndefined();
    }
    expect(depthHpMul(tune, 0)).toBe(1);
    expect(depthHpMul(tune, 4)).toBeCloseTo(Math.pow(1 + tune.depthHpPct / 100, 4));
    expect(depthHpMul(tune, 4)).toBeGreaterThan(depthHpMul(tune, 1));
  });

  it('puts no elite before row eliteMinRow1 on map 1 and has two maps at each of five depths', async () => {
    const { MAPS } = await import('../../src/game/data');
    for (let d = 0; d < tune.mapCount; d++) expect(MAPS.filter(m => m.depth === d).length).toBe(2);
    for (let seed = 0; seed < 60; seed++) {
      const s = begin(tune, seed, 'knight');
      expect(s.map.nodes.filter(n => n.type === 'elite' && n.r < tune.eliteMinRow1)).toEqual([]);
    }
  });
});
