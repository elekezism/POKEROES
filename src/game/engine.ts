// The rules engine: every rule of a run, with no screen, timers or browser in it.
// The view sends an Action; step() returns the new state and the events that happened, and the
// view plays those events as effects. The bot calls the same step() with no view at all.
// Design: docs/designs/rulebreaker-phone-overhaul.md (round 1, the split).
import { BOSS_RULES, BOSS_VARIANTS, BOUNTIES, BOUNTY_HANDS, type BountyId, HEROES, ITEM_IDS, ITEM_RARITY, LEVELABLE, MAPS, PACK_UPGRADES, POOL_HARSH, POOL_MED, POOL_MILD, SUITS, UPGRADES, RITES, COMMON_RITES } from './data';
import { FAMILIES, assembled } from './families';
import type { HeroId, RuleId } from './data';
import { cardPts, evaluate, handMult, handPts, HAND_IDS, isFace } from './hands';
import { intIn, makeStreams, next, pick, shuffle, type Streams } from './rng';
import type { Card, HandId, Suit, Upgrade } from './types';

/** Live tuning values by name (data/config.json's values). */
export type Tune = Record<string, number>;

/** A rule a monster carries, with its parameter when it has one. */
export interface Rule { id: RuleId; suit?: Suit; v?: number }

/** The monster in a fight. cd counts throws until it attacks; it resets to cdMax. */
export interface Monster {
  kind: string; hp: number; maxHp: number; atk: number; cdMax: number; cd: number; rules: Rule[]; boss: boolean; elite: boolean;
  /** Boss phases (round 25): the phase reached, 0 first, and every rule the boss gains over its phases. */
  phase?: number; allRules?: Rule[];
}

/** The kinds of room on the map. */
export type RoomType = 'fight' | 'elite' | 'heal' | 'artifact' | 'gold' | 'altar' | 'boss';

/** A room on the map: its row and column, a small sideways offset for drawing, and the rooms it leads to. */
export interface MapNode { id: number; r: number; c: number; jx: number; type: RoomType; next: number[]; visited: boolean; /** A fight or elite room's rules, drawn with the map so the map can show them. */ rules?: RuleId[] }

/** A fight in progress. Cards are referred to by id; slots are the hand, null where a card has gone. */
export interface Fight { /** The side goal for this fight, and what it tracks. */ bounty?: { id: BountyId; hand?: HandId }; hits?: number; discs?: number; mon: Monster; draw: number[]; pile: number[]; slots: (number | null)[]; throws: number; lastType: HandId | null; hex: number; disc: number; /** xMult a Surge Rite gives the next throw; 0 when none. */ surge?: number }

/** An offer at the Card Altar. */
export interface AltarOffer { kind: 'add' | 'enh' | 'remove'; card?: Card; cardId?: number; enh?: Upgrade; cost: number; done: boolean }

/** Which screen the run is on. */
export type Screen = 'map' | 'fight' | 'reward' | 'shop' | 'pack' | 'camp' | 'relic' | 'cache' | 'altar' | 'won' | 'lost';

/** A whole run, as plain data: it saves as JSON and loads back unchanged. */
export interface RunState {
  version: 2;
  seed: number;
  streams: Streams;
  heroId: HeroId;
  /** The difficulty mode. Saves from before modes have none and play as Normal. */
  mode?: Mode;
  hp: number;
  maxHp: number;
  gold: number;
  deck: Card[];
  nextCardId: number;
  items: string[];
  /**
   * The Oath level, 0 to 5 (round 12). Each Oath keeps the ones below it: 1 every boss has one more
   * rule, 2 shops show 2 items, 3 no interest, 4 elites have more HP, 5 Rites and packs cost more.
   */
  oath?: number;
  /** Items this player has not unlocked; shops and Reliquaries never offer them. */
  locked?: string[];
  /** Item slots won during the run (round 18: one for the first boss). */
  extraSlots?: number;
  /** Rites held, cast in fights. Saves from before Rites have none. */
  rites?: string[];
  counters: Record<string, number>;
  levels: Record<HandId, number>;
  mapIndex: number;
  map: { rows: number; nodes: MapNode[]; /** The boss's rules on this map, drawn when the map is made. */ bossRules?: RuleId[] };
  nodeId: number | null;
  screen: Screen;
  fight: Fight | null;
  reward: { kind: string; base: number; interest: number; purse: number; hands: HandId[]; boss: boolean } | null;
  shop: { offers: (string | null)[]; reroll: number; heal: number; nextMap: boolean; pack: { cost: number; sold: boolean }; rite?: { id: string; cost: number; sold: boolean } } | null;
  /** An opened Card pack: its rarity (0 Common, 1 Uncommon, 2 Rare) and the cards to pick one from. */
  pack: { rarity: 0 | 1 | 2; cards: Card[] } | null;
  camp: { choices: HandId[] | null } | null;
  relic: { offers: string[] } | null;
  cache: { g: number } | null;
  altar: { offers: AltarOffer[] } | null;
  stats: { kills: number; best: number; score: number; throws: number; discards: number; /** Rites cast this run. */ rites?: number; /** Elites and bosses slain (round 21, for the run score). */ elites?: number; bosses?: number };
}

/** What the player can do. Throw and discard name hand slots, in the order the cards were raised. */
export type Action =
  | { t: 'enter'; node: number }
  | { t: 'discard'; slots: number[] }
  | { t: 'throw'; slots: number[] }
  | { t: 'reward'; i: number }
  | { t: 'buy'; i: number }
  | { t: 'sell'; slot: number }
  | { t: 'reroll' }
  | { t: 'heal' }
  | { t: 'campRest' }
  | { t: 'campTrain' }
  | { t: 'campPick'; i: number }
  | { t: 'relicPick'; i: number }
  | { t: 'altarBuy'; i: number }
  | { t: 'altarRemove'; cardId: number }
  | { t: 'buyPack' }
  | { t: 'buyRite' }
  | { t: 'rite'; i: number; slots: number[] }
  | { t: 'packPick'; i: number }
  | { t: 'packSkip' }
  | { t: 'leave' };

/** Who a scoring step came from, for where the view shows it. */
export type StepWho = { t: 'hand' } | { t: 'card'; i: number } | { t: 'hero' } | { t: 'item'; slot: number } | { t: 'rule' };

/** One step of a throw's scoring, with the running points and Mult after it. */
export interface ScoreStep { who: StepWho; text: string; kind: 'hand' | 'pts' | 'mult' | 'xmult' | 'gold' | 'bad'; pts: number; mult: number }

/** What happened during a step, in order, for the view to play. */
export type GameEvent =
  | { t: 'msg'; text: string }
  | { t: 'fightStart'; kind: string; boss: boolean; elite: boolean }
  | { t: 'room'; type: RoomType; gold?: number }
  | { t: 'discard'; slots: number[]; cardIds: number[]; hex: number; thorns: number; hpAfter: number }
  | { t: 'throw'; slots: number[]; cardIds: number[]; scoringIds: number[]; steps: ScoreStep[]; hand: HandId; dmg: number; gold: number; shatterIds: number[]; monHpAfter: number; heal: number; hpAfter: number }
  | { t: 'spite'; gain: number }
  | { t: 'attack'; dmg: number; hpAfter: number; leech: number; thorns: number; monHpAfter: number }
  | { t: 'ruleChange'; rule: RuleId }
  | { t: 'phase'; phase: number; rule: RuleId | null; enrage: number; monHpAfter: number }
  | { t: 'kill'; kind: string; boss: boolean }
  | { t: 'turn' }
  | { t: 'reward'; base: number; interest: number; purse: number }
  | { t: 'slot'; slots: number }
  | { t: 'bounty'; id: BountyId; hand?: HandId; ok: boolean; gold: number }
  | { t: 'level'; hand: HandId; lv: number }
  | { t: 'heal'; amount: number; hpAfter: number }
  | { t: 'buy'; item: string }
  | { t: 'sell'; item: string; value: number }
  | { t: 'reroll' }
  | { t: 'altar'; kind: 'add' | 'enh' | 'remove' }
  | { t: 'packOpen'; rarity: 0 | 1 | 2; cards: Card[] }
  | { t: 'buyRite'; rite: string }
  | { t: 'rite'; rite: string; slots: number[]; cardIds: number[]; copy: Card | null }
  | { t: 'packPick'; card: Card | null }
  | { t: 'newMap'; mapIndex: number; healed: number }
  | { t: 'screen'; to: Screen }
  | { t: 'won' }
  | { t: 'lost' };

/** The result of a step. */
export interface StepResult { state: RunState; events: GameEvent[] }

// ---- Small reads ------------------------------------------------------------------------

/** True when the run holds that item. */
export const has = (s: RunState, id: string): boolean => s.items.includes(id);
const counter = (s: RunState, id: string): number => s.counters[id] || 0;
const hero = (s: RunState) => HEROES.find(h => h.id === s.heroId)!;

/** A hero's Mult bonus for a hand type, from the config. */
export function heroBonus(tune: Tune, heroId: HeroId, type: HandId): number {
  const k = HEROES.find(h => h.id === heroId)!.bonus[type];
  return k ? tune[k] : 0;
}

/** True when the current monster carries the rule. */
export function hasRule(s: RunState, id: RuleId): boolean {
  return !!(s.fight && s.fight.mon.rules.some(r => r.id === id));
}

/** How many cards the hand holds now. */
export function handSize(tune: Tune, s: RunState): number {
  return tune.handSize + (has(s, 'bighands') ? 1 : 0) - (hasRule(s, 'cramped') ? 1 : 0);
}

/** How many items the run can hold: the base slots plus any won this run. */
export function itemSlots(tune: Tune, s: RunState): number { return tune.itemSlots + (s.extraSlots ?? 0); }

/** The discards a fight starts with (round 21): one budget for the whole fight, not a refill each turn. */
export function discardsPerFight(tune: Tune, s: RunState): number {
  const base = Math.max(0, tune.discardsPerFight + tune[`${s.heroId}_disc`] + (has(s, 'pocket') ? 1 : 0));
  return hasRule(s, 'clumsy') ? Math.min(1, base) : base;
}

/** An item's price by its rarity. */
export function itemCost(tune: Tune, id: string): number {
  return [tune.costCommon, tune.costUncommon, tune.costRare][ITEM_RARITY[id]];
}

/** What an item sells for. */
export function sellValue(tune: Tune, id: string): number {
  return Math.floor(itemCost(tune, id) * tune.sellPct / 100);
}

/** The rooms the player may enter next. */
export function reachable(s: RunState): MapNode[] {
  if (s.nodeId === null) return s.map.nodes.filter(n => n.r === 0);
  return s.map.nodes[s.nodeId].next.map(id => s.map.nodes[id]);
}

const card = (s: RunState, id: number): Card => s.deck.find(c => c.id === id)!;

// ---- A new run ---------------------------------------------------------------------------

/** The difficulty modes, easiest first. Each scales monster HP and attack; Hell also shortens the first countdown. */
export const MODES = ['normal', 'brutal', 'hell'] as const;
export type Mode = typeof MODES[number];

/** Starts a run with a hero, from a seed, in a difficulty mode. */
export function newRun(tune: Tune, seed: number, heroId: HeroId, mode: Mode = 'normal', locked: string[] = [], oath = 0): RunState {
  const deck: Card[] = [];
  let id = 0;
  for (const s of SUITS) for (let r = 2; r <= 14; r++) deck.push({ id: ++id, r, s, enh: null, fog: false });
  const levels = {} as Record<HandId, number>;
  HAND_IDS.forEach(h => { levels[h] = 1; });
  const s: RunState = {
    version: 2, seed, streams: makeStreams(seed), heroId, mode,
    hp: tune[`${heroId}_hp`], maxHp: tune[`${heroId}_hp`], gold: tune.startGold,
    deck, nextCardId: id + 1, items: [], locked: locked.slice(), oath, rites: [], counters: {}, levels, mapIndex: 0,
    map: { rows: 0, nodes: [] }, nodeId: null, screen: 'map',
    fight: null, reward: null, shop: null, pack: null, camp: null, relic: null, cache: null, altar: null,
    stats: { kills: 0, best: 0, score: 0, throws: 0, discards: 0 },
  };
  s.map = genMap(tune, s);
  return s;
}

// ---- The map -----------------------------------------------------------------------------

function roomType(tune: Tune, s: RunState, r: number, rows: number): RoomType {
  if (r <= 1) return 'fight';
  if (tune.gateRow > 0 && r === tune.gateRow) return 'elite'; // the Gate: every path meets a boss-flavoured elite (round 19)
  if (r === rows - 1) return next(s.streams, 'map') < 0.6 ? 'heal' : 'altar';
  const roll = next(s.streams, 'map') * 100;
  let acc = 0;
  const weights: [RoomType, number][] = [['elite', tune.pElite], ['heal', tune.pHeal], ['artifact', tune.pArtifact], ['gold', tune.pGold], ['altar', tune.pAltar]];
  for (const [t, p] of weights) { acc += p; if (roll < acc) return t === 'elite' && s.mapIndex === 0 && r < tune.eliteMinRow1 ? 'fight' : t; }
  return 'fight';
}

function genMap(tune: Tune, s: RunState): RunState['map'] {
  const rows = tune.mapRows, nodes: MapNode[] = [], byRow: MapNode[][] = [];
  for (let r = 0; r < rows; r++) {
    const count = r === 0 ? 3 : 2 + Math.floor(next(s.streams, 'map') * 3);
    const cols = shuffle(s.streams, 'map', [0, 1, 2, 3, 4]).slice(0, count).sort((a, b) => a - b);
    byRow[r] = cols.map(c => {
      const n: MapNode = { id: nodes.length, r, c, type: roomType(tune, s, r, rows), next: [], visited: false, jx: Math.round((next(s.streams, 'map') - 0.5) * 12) || 0 };
      nodes.push(n);
      return n;
    });
  }
  if (!byRow.slice(2).some(row => row.some(n => n.type === 'elite'))) { const row = byRow[Math.max(3, s.mapIndex === 0 ? tune.eliteMinRow1 : 0)] || byRow[3] || byRow[2]; if (row) row[0].type = 'elite'; }
  const boss: MapNode = { id: nodes.length, r: rows, c: 2, jx: 0, type: 'boss', next: [], visited: false };
  nodes.push(boss);
  for (let r = 0; r < rows - 1; r++) {
    const A = byRow[r], B = byRow[r + 1];
    A.forEach(a => {
      const sorted = B.slice().sort((p, q) => Math.abs(p.c - a.c) - Math.abs(q.c - a.c));
      a.next.push(sorted[0].id);
      if (sorted[1] && Math.abs(sorted[1].c - a.c) <= 1 && next(s.streams, 'map') < 0.55) a.next.push(sorted[1].id);
    });
    B.forEach(b => {
      if (!A.some(a => a.next.includes(b.id))) {
        const a = A.slice().sort((p, q) => Math.abs(p.c - b.c) - Math.abs(q.c - b.c))[0];
        a.next.push(b.id);
      }
    });
  }
  byRow[rows - 1].forEach(a => a.next.push(boss.id));
  const bossRules = pick(s.streams, 'map', BOSS_VARIANTS[MAPS[s.mapIndex].boss]).slice();
  const mi = s.mapIndex;
  nodes.forEach(n => {
    if (n.type === 'elite' && n.r === tune.gateRow) n.rules = [pick(s.streams, 'map', bossRules)];
    else if (n.type === 'elite') n.rules = [pick(s.streams, 'map', POOL_MED.concat(POOL_HARSH)), pick(s.streams, 'map', POOL_MILD)];
    else if (n.type === 'fight') n.rules = [pick(s.streams, 'map', mi === 0 && n.r < 2 ? POOL_MILD : mi === 0 ? POOL_MILD.concat(POOL_MED) : POOL_MILD.concat(POOL_MED, POOL_HARSH))];
  });
  // Oath 1: every boss carries one more rule, drawn now so the map shows it.
  if ((s.oath ?? 0) >= 1) bossRules.push(pick(s.streams, 'map', POOL_MED.concat(POOL_MILD).filter(r => !bossRules.includes(r))));
  return { bossRules, rows, nodes };
}

// ---- Monsters ----------------------------------------------------------------------------

function makeRule(tune: Tune, s: RunState, id: RuleId): Rule {
  const r: Rule = { id };
  if (id === 'deadSuit') r.suit = pick(s.streams, 'combat', SUITS);
  if (id === 'armor') r.v = tune.armorBase + tune.armorPerMap * s.mapIndex;
  return r;
}

/**
 * The coming boss, worked out as makeMonster will make it (round 16): its HP, attack, countdown, and
 * the damage a throw needs to average to kill it before it kills the hero at their current HP.
 */
export function bossCheck(tune: Tune, s: RunState): { kind: string; hp: number; atk: number; cd: number; cdMax: number; throws: number; need: number; best: number } {
  const kind = MAPS[s.mapIndex].boss, mode = s.mode ?? 'normal';
  const hp = Math.round(tune[`${kind}_hp`] * tune[`${mode}_hp`] / 100);
  const atk = Math.max(1, Math.round(tune[`${kind}_atk`] * tune[`${mode}_atk`] / 100));
  const cdMax = tune[`${kind}_cd`] + (has(s, 'hourglass') ? 1 : 0), cd = mode === 'hell' ? Math.min(cdMax, tune.hellFirstCd) : cdMax;
  const hit = hitDamage(tune, s, atk, true);
  const hitsToDie = Math.ceil(s.hp / hit), throws = cd + (hitsToDie - 1) * cdMax;
  return { kind, hp, atk, cd, cdMax, throws, need: Math.ceil(hp / throws), best: s.stats.best };
}

/**
 * What one monster hit does to the hero (round 25): attack less Ironskin, less the Knight's block,
 * at least 1, and never more than hitCapPct % of the hero's max HP (hitCapBossPct for a boss), so a
 * death takes at least two hits and healing and defence keep mattering.
 */
export function hitDamage(tune: Tune, s: RunState, atk: number, boss: boolean): number {
  let d = atk - (has(s, 'ironskin') ? tune.it_iron : 0);
  if (s.heroId === 'knight') d = Math.round(d * (1 - tune.knight_block / 100));
  const cap = Math.max(1, Math.round(s.maxHp * (boss ? tune.hitCapBossPct : tune.hitCapPct) / 100));
  return Math.min(cap, Math.max(1, d));
}

/** A map's monster HP and attack multipliers (map 1 is 1; maps 2 to 5 read map<N>Hp and map<N>Atk). */
const mapMul = (tune: Tune, mi: number, what: 'Hp' | 'Atk') => (mi === 0 ? 1 : tune[`map${mi + 1}${what}`] / 100);

/**
 * How many of a boss's rules it holds in a phase (round 25): one in the first, one more each phase,
 * and all of them in the last.
 */
export function phaseRuleCount(tune: Tune, n: number, phase: number): number {
  return phase >= tune.bossPhases - 1 ? n : Math.min(n, phase + 1);
}

/** The HP line a boss cannot be pushed below while in a phase: 0 in the last phase. */
export function phaseFloor(tune: Tune, m: Monster): number {
  // A boss made before phases (an old save) has no phase and fights as one phase.
  const P = tune.bossPhases, ph = m.phase;
  return m.boss && ph !== undefined && P > 1 && ph < P - 1 ? Math.ceil(m.maxHp * (P - 1 - ph) / P) : 0;
}

function makeMonster(tune: Tune, s: RunState, node: MapNode): Monster {
  const mi = s.mapIndex, M = MAPS[mi];
  let kind: string, rules: Rule[];
  if (node.type === 'boss') {
    kind = M.boss;
    rules = (s.map.bossRules ?? BOSS_RULES[kind]).map(id => makeRule(tune, s, id));
  } else if (node.type === 'elite') {
    kind = pick(s.streams, 'combat', M.elites);
    rules = node.rules ? node.rules.map(id => makeRule(tune, s, id)) : [makeRule(tune, s, pick(s.streams, 'combat', POOL_MED.concat(POOL_HARSH))), makeRule(tune, s, pick(s.streams, 'combat', POOL_MILD))];
  } else {
    kind = mi === 0 && node.r === 0 ? 'gnawer' : pick(s.streams, 'combat', M.kinds);
    const pool = mi === 0 && node.r < 2 ? POOL_MILD : mi === 0 ? POOL_MILD.concat(POOL_MED) : POOL_MILD.concat(POOL_MED, POOL_HARSH);
    rules = [makeRule(tune, s, pick(s.streams, 'combat', pool))];
  }
  const boss = node.type === 'boss';
  const hpMul = boss ? 1 : mapMul(tune, mi, 'Hp') * (1 + node.r * tune.rowHpGrowth / 100);
  const atkMul = boss ? 1 : mapMul(tune, mi, 'Atk') * (1 + node.r * tune.rowAtkGrowth / 100);
  const mode = s.mode ?? 'normal';
  const oathHp = node.type === 'elite' && (s.oath ?? 0) >= 4 ? tune.oathEliteHp / 100 : 1;
  const hp = Math.round(tune[`${kind}_hp`] * hpMul * oathHp * tune[`${mode}_hp`] / 100), atk = Math.max(1, Math.round(tune[`${kind}_atk`] * atkMul * tune[`${mode}_atk`] / 100));
  // The Hourglass slows the reset only; in Hell the first countdown is always hellFirstCd.
  const cdMax = tune[`${kind}_cd`] + (has(s, 'hourglass') ? 1 : 0);
  const cd = mode === 'hell' ? Math.min(cdMax, tune.hellFirstCd) : cdMax;
  if (boss && tune.bossPhases > 1) return { kind, hp, maxHp: hp, atk, cdMax, cd, rules: rules.slice(0, phaseRuleCount(tune, rules.length, 0)), allRules: rules, phase: 0, boss, elite: false };
  return { kind, hp, maxHp: hp, atk, cdMax, cd, rules, boss, elite: node.type === 'elite' };
}

// ---- Fights ------------------------------------------------------------------------------

function startFight(tune: Tune, s: RunState, node: MapNode, ev: GameEvent[]): void {
  const mon = makeMonster(tune, s, node);
  s.deck.forEach(c => { c.fog = false; });
  const bid = pick(s.streams, 'combat', [...BOUNTIES]);
  const bounty = bid === 'finisher' ? { id: bid, hand: pick(s.streams, 'combat', BOUNTY_HANDS) } : { id: bid };
  s.fight = { bounty, hits: 0, discs: 0, mon, draw: shuffle(s.streams, 'deck', s.deck.map(c => c.id)), pile: [], slots: [], throws: 0, lastType: null, hex: 0, disc: 0 };
  s.fight.disc = discardsPerFight(tune, s);
  s.fight.slots = new Array(handSize(tune, s)).fill(null);
  refill(tune, s);
  s.screen = 'fight';
  ev.push({ t: 'fightStart', kind: mon.kind, boss: mon.boss, elite: mon.elite });
}

function refill(tune: Tune, s: RunState): void {
  const F = s.fight!, size = handSize(tune, s);
  if (F.slots.length !== size) {
    const cs = F.slots.filter((c): c is number => c !== null);
    F.slots = new Array(size).fill(null);
    cs.forEach((c, i) => { if (i < size) F.slots[i] = c; else F.draw.push(c); });
  }
  const fresh: number[] = [];
  for (let i = 0; i < F.slots.length; i++) if (F.slots[i] === null) {
    if (!F.draw.length) { F.draw = shuffle(s.streams, 'deck', F.pile); F.pile = []; }
    if (!F.draw.length) break;
    const id = F.draw.pop()!;
    card(s, id).fog = false;
    F.slots[i] = id;
    fresh.push(id);
  }
  // Fog (round 25): keeps fogCount cards face down in the hand, fogging fresh cards only to make up the count.
  if (hasRule(s, 'fog')) {
    const down = F.slots.filter(id => id !== null && card(s, id).fog).length;
    shuffle(s.streams, 'deck', fresh).slice(0, Math.max(0, tune.fogCount - down)).forEach(id => { card(s, id).fog = true; });
  }
  sortHand(s);
}

/**
 * Keeps the hand in order (round 21): highest rank on the left, ties by suit, empty slots last.
 * Fogged cards go to the right end so the order does not give their rank away.
 */
export function sortHand(s: RunState): void {
  const F = s.fight!, SO = 'SHDC';
  const key = (id: number) => { const c = card(s, id); return c.fog ? -1 : c.r * 4 + (3 - SO.indexOf(c.s)); };
  const ids = F.slots.filter((c): c is number => c !== null).sort((a, b) => key(b) - key(a));
  F.slots = F.slots.map((_, i) => (i < ids.length ? ids[i] : null));
}

/** Scoring for a throw, step by step. Preview never draws a random number: chance effects are left out. */
export function scoreThrow(tune: Tune, s: RunState, slots: number[], preview: boolean) {
  const F = s.fight!;
  const cards = slots.map(i => card(s, F.slots[i]!));
  const ev = evaluate(cards, has(s, 'glove'));
  const nul = has(s, 'nullstone') && F.throws === 0;
  const rule = (id: RuleId) => !nul && F.mon.rules.some(r => r.id === id);
  const ruleObj = (id: RuleId) => F.mon.rules.find(r => r.id === id)!;
  const scoring = has(s, 'scatter') ? cards.slice() : ev.scoring;
  const lv = s.levels[ev.type];
  let pts = handPts(tune, ev.type, lv), mult = handMult(tune, ev.type, lv) + heroBonus(tune, s.heroId, ev.type);
  const steps: ScoreStep[] = [];
  let gold = 0;
  const shatter: Card[] = [];
  const push = (who: StepWho, text: string, kind: ScoreStep['kind']) => steps.push({ who, text, kind, pts, mult });
  push({ t: 'hand' }, `${ev.type}|${lv}`, 'hand');
  const f1 = (m: number) => (Number.isInteger(m) ? String(m) : m.toFixed(1));
  let first = true;
  cards.forEach((c, i) => {
    if (!scoring.includes(c)) return;
    let times = 1;
    if (has(s, 'lowblow') && c.r >= 2 && c.r <= 5) times += tune.it_lowblow;
    if (has(s, 'mirror') && first) times += 2;
    if (c.enh === 'resonant') times++;
    first = false;
    for (let t = 0; t < times; t++) {
      const who: StepWho = { t: 'card', i }, pre = t ? 'Again ' : '';
      const dead = (rule('deadSuit') && c.s === ruleObj('deadSuit').suit) || (rule('faceless') && isFace(c));
      if (dead) { push(who, pre + '0', 'bad'); continue; }
      let p = cardPts(c.r);
      if (c.enh === 'serrated') p += tune.enh_serrated;
      if (has(s, 'facepaint') && isFace(c)) p += tune.it_face;
      if (has(s, 'ace') && c.r === 14) p += tune.it_acePts;
      pts += p; push(who, `${pre}+${p}`, 'pts');
      let m = 0;
      if (c.enh === 'runed') m += tune.enh_runed;
      if (has(s, 'ace') && c.r === 14) m += tune.it_aceMult;
      if (has(s, 'ring' + c.s)) m += tune.it_ring;
      if (has(s, 'crownedace') && (c.r === 14 || isFace(c))) m += tune.it_crown;
      if (has(s, 'lowtide') && ev.contains.flush && c.r <= 5) m += tune.it_lowtide;
      if (m) { mult += m; push(who, `+${m} Mult`, 'mult'); }
      if (c.enh === 'crystal') {
        mult *= tune.enh_crystal; push(who, `x${tune.enh_crystal} Mult`, 'xmult');
        const safe = has(s, 'glassladder') && ev.contains.straight;
        if (!preview && !safe && t === times - 1 && next(s.streams, 'combat') * 100 < tune.enh_crystalBreak) shatter.push(c);
      }
      if (c.enh === 'gilded') { gold += tune.enh_gilded; push(who, `+$${tune.enh_gilded}`, 'gold'); }
    }
  });
  const hid = s.heroId, H: StepWho = { t: 'hero' };
  if (hid === 'witch' && F.hex > 0) { pts += F.hex; push(H, `Hex +${F.hex}`, 'pts'); const hm = Math.round(F.hex / tune.witch_hex) * tune.witch_hexMult; if (hm) { mult += hm; push(H, `Hex +${hm} Mult`, 'mult'); } }
  if (hid === 'brute') { const m = Math.floor((s.maxHp - s.hp) / tune.brute_rage); if (m > 0) { mult += m; push(H, `Rage +${m} Mult`, 'mult'); } }
  s.items.forEach((id, slot) => {
    const who: StepWho = { t: 'item', slot }, C = ev.contains;
    const add = (v: number, cond = true) => { if (cond && v) { mult += v; push(who, `+${f1(v)} Mult`, 'mult'); } };
    const times = (v: number, cond = true) => { if (cond) { mult *= v; push(who, `x${f1(v)} Mult`, 'xmult'); } };
    switch (id) {
      case 'whetstone': add(tune.it_whetstone); break;
      case 'fangs': add(tune.it_fangs, C.pair); break;
      case 'twin': add(tune.it_twin, C.twopair); break;
      case 'trinity': times(tune.it_trinity, C.three); break;
      case 'ladder': times(tune.it_ladder, C.straight); break;
      case 'tide': times(tune.it_tide, C.flush); break;
      case 'hoard': add(Math.floor(s.gold / tune.it_hoard)); break;
      case 'lastbreath': times(tune.it_last, s.hp < s.maxHp * tune.it_lastPct / 100); break;
      case 'glasseye': times(tune.it_eye); break;
      case 'hunter': add(counter(s, 'hunter') * tune.it_hunter); break;
      case 'grudge': add(counter(s, 'grudge') * tune.it_grudge); break;
      case 'die': if (!preview && next(s.streams, 'combat') * 100 < tune.it_dieChance) times(tune.it_dieX); break;
      case 'royalseal': times(tune.it_royal, (C.pair || C.twopair) && scoring.length > 0 && scoring.every(c => isFace(c))); break;
      case 'spikedpurse': add(Math.floor(s.gold / tune.it_spikedPer), s.hp < s.maxHp / 2); break;
      case 'glassladder': times(tune.it_glassladder, C.straight && scoring.some(c => c.enh === 'crystal')); break;
      case 'gildedladder': if (C.straight) { gold += tune.it_gildedladder; push(who, `+$${tune.it_gildedladder}`, 'gold'); } break;
      case 'bonesaw': add(counter(s, 'bonesaw') * tune.it_bonesaw); break;
      case 'ritecandle': add((s.stats.rites ?? 0) * tune.it_candle); break;
    }
  });
  if (hid === 'gambler' && !preview && next(s.streams, 'combat') * 100 < tune.gambler_chance) { mult *= tune.gambler_x; push(H, `Lucky! x${f1(tune.gambler_x)} Mult`, 'xmult'); }
  // A finished build family pays off: its hands get xMult for the rest of the run (round 10).
  const built = FAMILIES.filter(f => assembled(f, s)), dual = built.length >= 2;
  for (const f of built) if (f.hands.includes(ev.type)) {
    const x = dual ? Math.max(tune.familyDual, f.items.filter(id => has(s, id)).length >= 3 ? tune.familyX3 : 0) : f.items.filter(id => has(s, id)).length >= 3 ? tune.familyX3 : tune.familyX;
    mult *= x; push({ t: 'hero' }, `${f.name.split(' (')[0]} build x${f1(x)} Mult`, 'xmult');
  }
  if (F.surge) { mult *= F.surge; push({ t: 'hero' }, `Surge x${f1(F.surge)} Mult`, 'xmult'); }
  if (rule('weary')) { mult /= 2; push({ t: 'rule' }, 'Weary: Mult halved', 'bad'); }
  let dmg = Math.floor(pts * mult);
  if (hid === 'rogue' && F.throws === 0) { dmg = Math.floor(dmg * tune.rogue_ambush); push(H, `Ambush x${f1(tune.rogue_ambush)} damage`, 'xmult'); }
  if (rule('noRepeat') && ev.type === F.lastType) { dmg = 0; push({ t: 'rule' }, 'Echo: repeated hand deals 0', 'bad'); }
  if (rule('armor')) { const a = ruleObj('armor').v!; push({ t: 'rule' }, `Armor -${a}`, 'bad'); dmg = Math.max(0, dmg - a); }
  return { ev, steps, dmg, gold, shatter, scoring, cards };
}

/** The reason a throw of these slots is not allowed now, or null. */
export function throwBlocked(s: RunState, slots: number[]): string | null {
  const F = s.fight;
  if (!F || s.screen !== 'fight') return 'No fight';
  if (!slots.length) return 'Raise 1 to 5 cards above your hand first';
  if (new Set(slots).size !== slots.length || slots.some(i => F.slots[i] == null)) return 'Pick cards from your hand';
  if (slots.length > 5) return 'Up to 5 cards';
  const nulFirst = has(s, 'nullstone') && F.throws === 0;
  if (hasRule(s, 'greedy') && !nulFirst && slots.length !== 5) return 'Greedy: you must throw exactly 5 cards';
  return null;
}

function hurt(s: RunState, d: number): void {
  s.hp -= d;
  if (has(s, 'grudge')) s.counters.grudge = counter(s, 'grudge') + 1;
}

/**
 * Takes HP from the monster. A boss in a phase stops at that phase's line (round 25): the rest of the
 * damage is lost, it moves to the next phase and gains its next rule, or grows angrier when it has none.
 */
function hitMonster(tune: Tune, s: RunState, amount: number, ev: GameEvent[]): void {
  const F = s.fight!, m = F.mon, floor = phaseFloor(tune, m);
  m.hp -= amount;
  if (floor > 0 && m.hp <= floor) {
    m.hp = floor; m.phase = (m.phase ?? 0) + 1;
    const all = m.allRules ?? m.rules, n = phaseRuleCount(tune, all.length, m.phase);
    const gained = all.slice(m.rules.length, n);
    m.rules = all.slice(0, n);
    let enrage = 0;
    if (!gained.length && tune.bossEnrage > 0) { enrage = Math.max(1, Math.round(m.atk * tune.bossEnrage / 100)); m.atk += enrage; }
    if (gained.some(r => r.id === 'clumsy')) F.disc = Math.min(F.disc, 1);
    ev.push({ t: 'phase', phase: m.phase, rule: gained.length ? gained[gained.length - 1].id : null, enrage, monHpAfter: m.hp });
  }
  if (m.hp < 0) m.hp = 0;
}

function doThrow(tune: Tune, s: RunState, slots: number[], ev: GameEvent[]): void {
  const F = s.fight!, m = F.mon;
  const res = scoreThrow(tune, s, slots, false);
  res.cards.forEach(c => { c.fog = false; });
  slots.forEach(i => { F.slots[i] = null; });
  F.throws++; F.lastType = res.ev.type; F.hex = 0; F.surge = 0; s.stats.throws++;
  const phaseEv: GameEvent[] = [];
  hitMonster(tune, s, res.dmg, phaseEv); s.stats.score += res.dmg; s.stats.best = Math.max(s.stats.best, res.dmg);
  if (res.gold) s.gold += res.gold;
  res.cards.forEach(c => { if (!res.shatter.includes(c)) F.pile.push(c.id); });
  if (res.shatter.length) s.deck = s.deck.filter(c => !res.shatter.includes(c));
  let heal = 0;
  if (has(s, 'vamp') && res.dmg > 0) {
    const h = Math.min(tune.it_vampMax, Math.floor(res.dmg * tune.it_vamp / 100));
    const before = s.hp; s.hp = Math.min(s.maxHp, s.hp + h); heal = s.hp - before;
  }
  ev.push({ t: 'throw', slots, cardIds: res.cards.map(c => c.id), scoringIds: res.scoring.map(c => c.id), steps: res.steps, hand: res.ev.type, dmg: res.dmg, gold: res.gold, shatterIds: res.shatter.map(c => c.id), monHpAfter: m.hp, heal, hpAfter: s.hp });
  ev.push(...phaseEv);
  if (m.hp <= 0) return kill(tune, s, ev);
  monsterTurn(tune, s, ev);
}

function monsterTurn(tune: Tune, s: RunState, ev: GameEvent[]): void {
  const F = s.fight!, m = F.mon;
  if (hasRule(s, 'spite')) { const g = tune.spiteGain * (s.mapIndex + 1); m.atk += g; ev.push({ t: 'spite', gain: g }); }
  m.cd--;
  if (m.cd <= 0) {
    const d = hitDamage(tune, s, m.atk, m.boss);
    hurt(s, d); F.hits = (F.hits ?? 0) + 1;
    let leech = 0, thorns = 0;
    // Leech heals a boss only up to the top of its current phase.
    const top = m.boss && tune.bossPhases > 1 ? Math.ceil(m.maxHp * (tune.bossPhases - (m.phase ?? 0)) / tune.bossPhases) : m.maxHp;
    if (hasRule(s, 'leech')) { const before = m.hp; m.hp = Math.max(m.hp, Math.min(top, m.hp + Math.round(m.atk * tune.leechPct / 100))); leech = m.hp - before; }
    const after: GameEvent[] = [];
    if (has(s, 'thornmail')) { thorns = tune.it_thorn * (s.mapIndex + 1); hitMonster(tune, s, thorns, after); }
    m.cd = m.cdMax;
    ev.push({ t: 'attack', dmg: d, hpAfter: s.hp, leech, thorns, monHpAfter: m.hp }, ...after);
  }
  if (hasRule(s, 'chaos')) {
    const pool = POOL_MED.concat(POOL_HARSH).filter(x => x !== 'spite' && !m.rules.some(r => r.id === x));
    m.rules[2] = makeRule(tune, s, pick(s.streams, 'combat', pool));
    ev.push({ t: 'ruleChange', rule: m.rules[2].id });
  }
  if (s.hp <= 0) return lose(s, ev);
  if (m.hp <= 0) return kill(tune, s, ev);
  refill(tune, s);
  ev.push({ t: 'turn' });
}

function lose(s: RunState, ev: GameEvent[]): void {
  s.hp = Math.min(s.hp, 0);
  s.screen = 'lost';
  ev.push({ t: 'lost' }, { t: 'screen', to: 'lost' });
}

function kill(tune: Tune, s: RunState, ev: GameEvent[]): void {
  const m = s.fight!.mon;
  s.stats.kills++;
  if (m.boss) s.stats.bosses = (s.stats.bosses ?? 0) + 1; else if (m.elite) s.stats.elites = (s.stats.elites ?? 0) + 1;
  if (has(s, 'hunter')) s.counters.hunter = counter(s, 'hunter') + 1;
  ev.push({ t: 'kill', kind: m.kind, boss: m.boss });
  if (m.boss && s.mapIndex === 0 && tune.bossSlotBonus > 0) { s.extraSlots = (s.extraSlots ?? 0) + tune.bossSlotBonus; ev.push({ t: 'slot', slots: itemSlots(tune, s) }); }
  if (m.boss && s.mapIndex >= tune.mapCount - 1) { s.screen = 'won'; s.fight = null; ev.push({ t: 'won' }, { t: 'screen', to: 'won' }); return; }
  // The Gate pays a free hand level.
  const here = s.nodeId !== null ? s.map.nodes[s.nodeId] : null;
  if (here && here.type === 'elite' && here.r === tune.gateRow) levelHand(s, pick(s.streams, 'loot', LEVELABLE), ev);
  // The fight's bounty: checked on the kill, paid in gold or a hand level.
  const F = s.fight!, B = F.bounty;
  let bountyGold = 0;
  if (B) {
    const ok = B.id === 'swift' ? F.throws <= tune.bountySwiftThrows : B.id === 'finisher' ? F.lastType === B.hand
      : B.id === 'unhurt' ? (F.hits ?? 0) === 0 : (F.discs ?? 0) === 0;
    if (ok && B.id === 'finisher') levelHand(s, B.hand!, ev);
    else if (ok) bountyGold = tune.bountyGold + ((s.mode ?? 'normal') !== 'normal' ? tune.bountyHardGold : 0);
    ev.push({ t: 'bounty', id: B.id, hand: B.hand, ok, gold: bountyGold });
  }
  const base = (m.boss ? tune.goldBoss : m.elite ? tune.goldElite : tune.goldFight) + bountyGold;
  const interest = (s.oath ?? 0) >= 3 ? 0 : Math.min(tune.interestMax, Math.floor(s.gold / tune.interestPer));
  const purse = has(s, 'purse') ? tune.it_purse : 0;
  s.gold += base + interest + purse;
  s.deck.forEach(c => { c.fog = false; });
  s.reward = { kind: m.kind, base, interest, purse, hands: rollHands(s, 3), boss: m.boss };
  s.fight = null;
  s.screen = 'reward';
  ev.push({ t: 'reward', base, interest, purse }, { t: 'screen', to: 'reward' });
}

function rollHands(s: RunState, n: number): HandId[] {
  return shuffle(s.streams, 'loot', LEVELABLE.slice()).slice(0, n);
}

// ---- Shop and rooms ----------------------------------------------------------------------

function rollItems(s: RunState, n: number, boost: number, stream: 'shop' | 'loot'): string[] {
  const pool = ITEM_IDS.filter(id => !has(s, id) && !(s.locked ?? []).includes(id));
  const out: string[] = [];
  while (out.length < n && pool.length) {
    const roll = next(s.streams, stream) * 100 - boost * 15;
    const rar = roll < 10 ? 2 : roll < 40 ? 1 : 0;
    let cands = pool.filter(id => ITEM_RARITY[id] === rar);
    if (!cands.length) cands = pool;
    const id = pick(s.streams, stream, cands);
    out.push(id); pool.splice(pool.indexOf(id), 1);
  }
  return out;
}

function gainItem(s: RunState, id: string): void {
  s.items.push(id);
  if (id === 'hunter' || id === 'grudge' || id === 'bonesaw') s.counters[id] = 0;
}

function genAltar(tune: Tune, s: RunState): AltarOffer[] {
  const enh = next(s.streams, 'loot') * 100 < tune.altarEnhChance ? pick(s.streams, 'loot', UPGRADES) : null;
  const added: Card = { id: s.nextCardId++, r: intIn(s.streams, 'loot', 2, 14), s: pick(s.streams, 'loot', SUITS), enh, fog: false };
  const offers: AltarOffer[] = [{ kind: 'add', card: added, cost: tune.altarAddCost, done: false }];
  for (let i = 0; i < 2; i++) {
    const plain = s.deck.filter(c => !c.enh);
    const c = pick(s.streams, 'loot', plain.length ? plain : s.deck);
    offers.push({ kind: 'enh', cardId: c.id, enh: pick(s.streams, 'loot', UPGRADES), cost: tune.altarEnhanceCost, done: false });
  }
  offers.push({ kind: 'remove', cost: tune.altarRemoveCost, done: false });
  return offers;
}

function toMap(s: RunState, ev: GameEvent[]): void {
  s.screen = 'map';
  s.camp = null; s.relic = null; s.cache = null; s.altar = null; s.shop = null; s.reward = null; s.pack = null;
  ev.push({ t: 'screen', to: 'map' });
}

function heal(s: RunState, amount: number): number {
  const before = s.hp; s.hp = Math.min(s.maxHp, s.hp + amount); return s.hp - before;
}

function levelHand(s: RunState, id: HandId, ev: GameEvent[]): void {
  s.levels[id]++;
  ev.push({ t: 'level', hand: id, lv: s.levels[id] });
}

/**
 * A shop's three items. At familyOfferChance %, the first is a missing key item of the build family
 * the run is nearest to finishing (the one holding the most of its key items, at least one).
 */
function shopOffers(tune: Tune, s: RunState): (string | null)[] {
  const out = rollItems(s, 3, 0, 'shop');
  // Oath 2: shops show only 2 items.
  if ((s.oath ?? 0) >= 2) out[2] = null as unknown as string;
  if (next(s.streams, 'shop') * 100 >= tune.familyOfferChance) return out;
  let best: { n: number; missing: string[] } | null = null;
  for (const f of FAMILIES) {
    if (assembled(f, s)) continue; // once one family is built, the shop steers toward a second
    const n = f.items.filter(id => has(s, id)).length;
    const missing = f.items.filter(id => !has(s, id) && !(s.locked ?? []).includes(id) && !out.includes(id));
    if (n > 0 && missing.length && (!best || n > best.n)) best = { n, missing };
  }
  if (best) out[0] = pick(s.streams, 'shop', best.missing);
  return out;
}

/** Oath 5: what Rites and packs cost on top of their price. */
const oathPrice = (tune: Tune, s: RunState) => ((s.oath ?? 0) >= 5 ? tune.oathPrice : 0);

/** The Rite a shop offers: Surge at riteSurgeChance %, otherwise one of the common Rites. */
function rollRite(tune: Tune, s: RunState): string {
  return next(s.streams, 'shop') * 100 < tune.riteSurgeChance ? 'surge' : pick(s.streams, 'shop', COMMON_RITES);
}

/** Opens a Card pack: its rarity from the pack stream, then cards that are upgraded more often the rarer it is. */
function openPack(tune: Tune, s: RunState): NonNullable<RunState['pack']> {
  const roll = next(s.streams, 'pack') * 100;
  const rarity: 0 | 1 | 2 = roll < tune.packRareChance ? 2 : roll < tune.packRareChance + tune.packUncommonChance ? 1 : 0;
  const upChance = [tune.packUpgradeCommon, tune.packUpgradeUncommon, tune.packUpgradeRare][rarity];
  const cards: Card[] = [];
  for (let i = 0; i < tune.packSize; i++) {
    const enh = next(s.streams, 'pack') * 100 < upChance ? pick(s.streams, 'pack', rarity === 2 ? PACK_UPGRADES : UPGRADES) : null;
    cards.push({ id: s.nextCardId++, r: intIn(s.streams, 'pack', 2, 14), s: pick(s.streams, 'pack', SUITS), enh, fog: false });
  }
  return { rarity, cards };
}

// ---- The step ----------------------------------------------------------------------------

/**
 * Applies one action to a copy of the run and returns it with the events that happened.
 * An action the screen does not allow throws; a soft refusal (not enough gold) returns a msg event
 * and leaves the run as it was.
 */
/**
 * Applies one action. Returns a new state and leaves `state` untouched, unless `inPlace` is true: then
 * `state` itself is changed, which a replay of a finished run uses to stay fast (the online leaderboard).
 */
export function step(tune: Tune, state: RunState, action: Action, inPlace = false): StepResult {
  const s: RunState = inPlace ? state : structuredClone(state);
  const ev: GameEvent[] = [];
  const msg = (text: string): StepResult => ({ state, events: [{ t: 'msg', text }] });
  const bad = (): never => { throw new Error(`Action ${action.t} is not allowed on ${s.screen}`); };

  switch (action.t) {
    case 'enter': {
      if (s.screen !== 'map') bad();
      const n = reachable(s).find(x => x.id === action.node);
      if (!n) bad();
      const node = s.map.nodes[action.node];
      node.visited = true; s.nodeId = node.id;
      if (node.type === 'fight' || node.type === 'elite' || node.type === 'boss') startFight(tune, s, node, ev);
      else if (node.type === 'heal') { s.screen = 'camp'; s.camp = { choices: null }; ev.push({ t: 'room', type: 'heal' }); }
      else if (node.type === 'artifact') { s.screen = 'relic'; s.relic = { offers: rollItems(s, 3, 1, 'loot') }; ev.push({ t: 'room', type: 'artifact' }); }
      else if (node.type === 'gold') { const g = intIn(s.streams, 'loot', tune.goldRoomMin, tune.goldRoomMax); s.gold += g; s.screen = 'cache'; s.cache = { g }; ev.push({ t: 'room', type: 'gold', gold: g }); }
      else if (node.type === 'altar') { s.screen = 'altar'; s.altar = { offers: genAltar(tune, s) }; ev.push({ t: 'room', type: 'altar' }); }
      ev.push({ t: 'screen', to: s.screen });
      break;
    }
    case 'discard': {
      if (s.screen !== 'fight') bad();
      const F = s.fight!;
      if (!action.slots.length) return msg('Raise the cards you want to discard first');
      if (F.disc <= 0) return msg('No discards left this fight');
      if (action.slots.length > tune.throwMax || action.slots.some(i => F.slots[i] == null)) bad();
      const ids = action.slots.map(i => F.slots[i]!);
      action.slots.forEach(i => { F.slots[i] = null; });
      ids.forEach(id => { F.pile.push(id); card(s, id).fog = false; });
      F.disc--; F.discs = (F.discs ?? 0) + 1; s.stats.discards++;
      let hex = 0, thorns = 0;
      if (s.heroId === 'witch') { F.hex += tune.witch_hex; hex = tune.witch_hex; }
      if (hasRule(s, 'thorns')) { thorns = tune.thornsCost; hurt(s, thorns); }
      ev.push({ t: 'discard', slots: action.slots, cardIds: ids, hex, thorns, hpAfter: s.hp });
      if (s.hp <= 0) { lose(s, ev); break; }
      refill(tune, s);
      ev.push({ t: 'turn' });
      break;
    }
    case 'rite': {
      if (s.screen !== 'fight') bad();
      const F = s.fight!, rites = s.rites ?? [], id = rites[action.i], R = id ? RITES[id] : null;
      if (!R) bad();
      if (action.slots.some(i => F.slots[i] == null) || new Set(action.slots).size !== action.slots.length) bad();
      const n = action.slots.length;
      if (n < R!.min || n > R!.max) return msg(R!.max === 0 ? 'Lower your cards to cast this Rite' : R!.min === R!.max ? `Raise exactly ${R!.min} card${R!.min > 1 ? 's' : ''}` : `Raise ${R!.min} to ${R!.max} cards`);
      const ids = action.slots.map(i => F.slots[i]!);
      let copy: Card | null = null;
      switch (id) {
        case 'sunder':
          if (s.deck.length - n < tune.minDeck) return msg(`Your deck can't go below ${tune.minDeck} cards`);
          s.deck = s.deck.filter(c => !ids.includes(c.id)); action.slots.forEach(i => { F.slots[i] = null; });
          if (has(s, 'bonesaw')) s.counters.bonesaw = counter(s, 'bonesaw') + n; break;
        case 'echo': copy = { ...card(s, ids[0]), id: s.nextCardId++, fog: false }; s.deck.push(copy); F.draw.push(copy.id); break;
        case 'shift': { const suit = card(s, ids[0]).s; ids.forEach(cid => { card(s, cid).s = suit; }); break; }
        case 'raise': ids.forEach(cid => { const c = card(s, cid); c.r = Math.min(14, c.r + 1); }); break;
        case 'gild': card(s, ids[0]).enh = 'gilded'; break;
        case 'rune': card(s, ids[0]).enh = 'runed'; break;
        case 'surge': F.surge = tune.rite_surge; break;
      }
      ids.forEach(cid => { const c = s.deck.find(d => d.id === cid); if (c) c.fog = false; });
      s.rites = rites.filter((_, k) => k !== action.i); s.stats.rites = (s.stats.rites ?? 0) + 1;
      ev.push({ t: 'rite', rite: id!, slots: action.slots.slice(), cardIds: ids, copy: copy ? { ...copy } : null });
      if (id === 'sunder') refill(tune, s); else sortHand(s);
      break;
    }
    case 'buyRite': {
      if (s.screen !== 'shop') bad();
      const R = s.shop!.rite;
      if (!R || R.sold) bad();
      if (s.gold < R!.cost) return msg('Not enough gold');
      if ((s.rites ?? []).length >= tune.riteSlots) return msg(`You can hold ${tune.riteSlots} Rites`);
      s.gold -= R!.cost; R!.sold = true; s.rites = (s.rites ?? []).concat(R!.id);
      ev.push({ t: 'buyRite', rite: R!.id });
      break;
    }
    case 'throw': {
      const why = throwBlocked(s, action.slots);
      if (why === 'No fight' || why === 'Pick cards from your hand' || why === 'Up to 5 cards') bad();
      if (why) return msg(why);
      doThrow(tune, s, action.slots, ev);
      break;
    }
    case 'reward': {
      if (s.screen !== 'reward') bad();
      const id = s.reward!.hands[action.i];
      if (!id) bad();
      levelHand(s, id, ev);
      s.shop = { offers: shopOffers(tune, s), reroll: tune.rerollCost, heal: tune.healCost, nextMap: s.reward!.boss, pack: { cost: tune.packCost + oathPrice(tune, s), sold: false }, rite: { id: rollRite(tune, s), cost: tune.riteCost + oathPrice(tune, s), sold: false } };
      s.reward = null; s.screen = 'shop';
      ev.push({ t: 'screen', to: 'shop' });
      break;
    }
    case 'buy': {
      if (s.screen !== 'shop') bad();
      const S = s.shop!, id = S.offers[action.i];
      if (!id) bad();
      const cost = itemCost(tune, id!);
      if (s.gold < cost) return msg('Not enough gold');
      if (s.items.length >= itemSlots(tune, s)) return msg('Item slots full: click one of your items to sell it');
      s.gold -= cost; gainItem(s, id!); S.offers[action.i] = null;
      ev.push({ t: 'buy', item: id! });
      break;
    }
    case 'sell': {
      if (s.screen !== 'shop' && s.screen !== 'relic') bad();
      const id = s.items[action.slot];
      if (!id) bad();
      const v = sellValue(tune, id);
      s.items.splice(action.slot, 1); s.gold += v;
      ev.push({ t: 'sell', item: id, value: v });
      break;
    }
    case 'reroll': {
      if (s.screen !== 'shop') bad();
      const S = s.shop!;
      if (s.gold < S.reroll) return msg('Not enough gold');
      s.gold -= S.reroll; S.reroll += tune.rerollStep; S.offers = shopOffers(tune, s);
      ev.push({ t: 'reroll' });
      break;
    }
    case 'heal': {
      if (s.screen !== 'shop') bad();
      const S = s.shop!;
      if (s.hp >= s.maxHp) return msg('Already at full HP');
      if (s.gold < S.heal) return msg('Not enough gold');
      s.gold -= S.heal; S.heal += tune.healStep;
      const a = heal(s, tune.healAmount);
      ev.push({ t: 'heal', amount: a, hpAfter: s.hp });
      break;
    }
    case 'campRest': {
      if (s.screen !== 'camp' || s.camp!.choices) bad();
      const a = heal(s, Math.round(s.maxHp * tune.restHealPct / 100));
      ev.push({ t: 'heal', amount: a, hpAfter: s.hp });
      toMap(s, ev);
      break;
    }
    case 'campTrain': {
      if (s.screen !== 'camp' || s.camp!.choices) bad();
      s.camp!.choices = rollHands(s, 3);
      break;
    }
    case 'campPick': {
      if (s.screen !== 'camp' || !s.camp!.choices) bad();
      const id = s.camp!.choices![action.i];
      if (!id) bad();
      levelHand(s, id, ev);
      toMap(s, ev);
      break;
    }
    case 'relicPick': {
      if (s.screen !== 'relic') bad();
      const id = s.relic!.offers[action.i];
      if (!id) bad();
      if (s.items.length >= itemSlots(tune, s)) return msg('Item slots full: click one of your items to sell it');
      gainItem(s, id);
      ev.push({ t: 'buy', item: id });
      toMap(s, ev);
      break;
    }
    case 'altarBuy': {
      if (s.screen !== 'altar') bad();
      const o = s.altar!.offers[action.i];
      if (!o || o.done || o.kind === 'remove') bad();
      if (s.gold < o.cost) return msg('Not enough gold');
      const target = o.kind === 'enh' ? s.deck.find(c => c.id === o.cardId) ?? null : null;
      if (o.kind === 'enh' && !target) return msg('That card is no longer in your deck');
      if (o.kind === 'enh' && target!.enh) return msg('That card is already enhanced');
      s.gold -= o.cost; o.done = true;
      if (o.kind === 'add') s.deck.push(o.card!);
      else target!.enh = o.enh!;
      ev.push({ t: 'altar', kind: o.kind });
      break;
    }
    case 'altarRemove': {
      if (s.screen !== 'altar') bad();
      const o = s.altar!.offers.find(x => x.kind === 'remove')!;
      if (o.done) bad();
      if (s.gold < o.cost) return msg('Not enough gold');
      if (s.deck.length <= tune.minDeck) return msg(`Your deck can't go below ${tune.minDeck} cards`);
      if (!s.deck.some(c => c.id === action.cardId)) bad();
      s.gold -= o.cost; o.done = true;
      s.deck = s.deck.filter(c => c.id !== action.cardId);
      ev.push({ t: 'altar', kind: 'remove' });
      break;
    }
    case 'buyPack': {
      if (s.screen !== 'shop') bad();
      const P = s.shop!.pack;
      if (P.sold) bad();
      if (s.gold < P.cost) return msg('Not enough gold');
      s.gold -= P.cost; P.sold = true;
      s.pack = openPack(tune, s); s.screen = 'pack';
      ev.push({ t: 'packOpen', rarity: s.pack.rarity, cards: s.pack.cards.map(c => ({ ...c })) }, { t: 'screen', to: 'pack' });
      break;
    }
    case 'packPick':
    case 'packSkip': {
      if (s.screen !== 'pack') bad();
      let got: Card | null = null;
      if (action.t === 'packPick') { got = s.pack!.cards[action.i]; if (!got) bad(); s.deck.push(got); }
      s.pack = null; s.screen = 'shop';
      ev.push({ t: 'packPick', card: got }, { t: 'screen', to: 'shop' });
      break;
    }
    case 'leave': {
      if (s.screen === 'shop') {
        if (s.shop!.nextMap) {
          s.mapIndex++; s.map = genMap(tune, s); s.nodeId = null;
          const healed = heal(s, Math.round(s.maxHp * tune.mapHealPct / 100));
          ev.push({ t: 'newMap', mapIndex: s.mapIndex, healed });
        }
        toMap(s, ev);
      } else if (s.screen === 'relic' || s.screen === 'cache' || s.screen === 'altar') toMap(s, ev);
      else bad();
      break;
    }
  }
  return { state: s, events: ev };
}

// ---- What may be done now ----------------------------------------------------------------

/** Every way to pick 1 to `max` slots from a hand, in hand order. */
export function subsets(slots: number[], max: number): number[][] {
  const out: number[][] = [];
  const rec = (start: number, cur: number[]) => {
    if (cur.length) out.push(cur.slice());
    if (cur.length === max) return;
    for (let i = start; i < slots.length; i++) { cur.push(slots[i]); rec(i + 1, cur); cur.pop(); }
  };
  rec(0, []);
  return out;
}

/** Every action the rules allow now. Throws and discards are listed for every subset of the hand. */
export function legalActions(tune: Tune, s: RunState): Action[] {
  const out: Action[] = [];
  switch (s.screen) {
    case 'map': reachable(s).forEach(n => out.push({ t: 'enter', node: n.id })); break;
    case 'fight': {
      const F = s.fight!;
      const held = F.slots.map((c, i) => (c === null ? -1 : i)).filter(i => i >= 0);
      for (const sub of subsets(held, Math.min(5, tune.throwMax))) {
        if (!throwBlocked(s, sub)) out.push({ t: 'throw', slots: sub });
        if (F.disc > 0) out.push({ t: 'discard', slots: sub });
      }
      (s.rites ?? []).forEach((id, i) => {
        const R = RITES[id];
        for (const sub of R.max === 0 ? [[]] : subsets(held, R.max)) if (sub.length >= R.min) out.push({ t: 'rite', i, slots: sub });
      });
      break;
    }
    case 'reward': s.reward!.hands.forEach((_, i) => out.push({ t: 'reward', i })); break;
    case 'shop': {
      const S = s.shop!;
      S.offers.forEach((id, i) => { if (id && s.gold >= itemCost(tune, id) && s.items.length < itemSlots(tune, s)) out.push({ t: 'buy', i }); });
      s.items.forEach((_, slot) => out.push({ t: 'sell', slot }));
      if (s.gold >= S.reroll) out.push({ t: 'reroll' });
      if (!S.pack.sold && s.gold >= S.pack.cost) out.push({ t: 'buyPack' });
      if (S.rite && !S.rite.sold && s.gold >= S.rite.cost && (s.rites ?? []).length < tune.riteSlots) out.push({ t: 'buyRite' });
      if (s.gold >= S.heal && s.hp < s.maxHp) out.push({ t: 'heal' });
      out.push({ t: 'leave' });
      break;
    }
    case 'pack': s.pack!.cards.forEach((_, i) => out.push({ t: 'packPick', i })); out.push({ t: 'packSkip' }); break;
    case 'camp':
      if (s.camp!.choices) s.camp!.choices.forEach((_, i) => out.push({ t: 'campPick', i }));
      else out.push({ t: 'campRest' }, { t: 'campTrain' });
      break;
    case 'relic':
      s.relic!.offers.forEach((_, i) => { if (s.items.length < itemSlots(tune, s)) out.push({ t: 'relicPick', i }); });
      s.items.forEach((_, slot) => out.push({ t: 'sell', slot }));
      out.push({ t: 'leave' });
      break;
    case 'cache': out.push({ t: 'leave' }); break;
    case 'altar': {
      s.altar!.offers.forEach((o, i) => {
        if (o.done || s.gold < o.cost) return;
        if (o.kind === 'remove') { if (s.deck.length > tune.minDeck) s.deck.forEach(c => out.push({ t: 'altarRemove', cardId: c.id })); }
        else if (o.kind === 'add') out.push({ t: 'altarBuy', i });
        else { const c = s.deck.find(d => d.id === o.cardId); if (c && !c.enh) out.push({ t: 'altarBuy', i }); }
      });
      out.push({ t: 'leave' });
      break;
    }
  }
  return out;
}

/** True when the run has ended. */
export const isOver = (s: RunState): boolean => s.screen === 'won' || s.screen === 'lost';

// ---- The run score and rank (round 21) ------------------------------------------------------

/** The ranks, lowest first. A score at or above a rank's threshold (rank_<id> in the tuning) earns it. */
export const RANKS = ['D', 'C', 'B', 'A', 'S', 'SS'] as const;
export type Rank = typeof RANKS[number];

/**
 * A run's score: points for each monster, elite and boss slain (bosses worth more on later maps), a win
 * bonus with points for HP left, points for the best throw (its square root, so one huge throw does not
 * swamp the rest) and for each build family put together; the total is then multiplied for the mode
 * and Oath. Works on a run in progress or over. Formula: docs/designs/rulebreaker-phone-overhaul.md, round 21.
 */
export function runScore(tune: Tune, s: RunState): { total: number; parts: [string, number][]; mult: number; rank: Rank } {
  const won = s.screen === 'won', st = s.stats, bosses = st.bosses ?? 0, elites = st.elites ?? 0;
  const fights = Math.max(0, st.kills - bosses - elites);
  let bossPts = 0; for (let b = 1; b <= bosses; b++) bossPts += tune.score_boss * b;
  const parts: [string, number][] = [
    ['Monsters', fights * tune.score_fight],
    ['Elites', elites * tune.score_elite],
    ['Bosses', bossPts],
    ['Best throw', Math.round(Math.sqrt(Math.max(0, st.best)) * tune.score_throw)],
    ['Builds', FAMILIES.filter(f => assembled(f, s)).length * tune.score_family],
  ];
  if (won) parts.push(['Victory', tune.score_win + Math.max(0, s.hp) * tune.score_hp]);
  const mode = s.mode ?? 'normal';
  const mult = (mode === 'hell' ? tune.score_hell : mode === 'brutal' ? tune.score_brutal : 100) / 100 * (1 + (s.oath ?? 0) * tune.score_oath / 100);
  const total = Math.round(parts.reduce((n, [, v]) => n + v, 0) * mult);
  return { total, parts, mult, rank: rankFor(tune, total) };
}

/** The rank a score earns. */
export function rankFor(tune: Tune, total: number): Rank {
  let r: Rank = 'D';
  for (const id of RANKS) if (total >= tune[`rank_${id}`]) r = id;
  return r;
}
