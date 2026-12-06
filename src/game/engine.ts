// The rules engine: every rule of a run, with no screen, timers or browser in it.
// The view sends an Action; step() returns the new state and the events that happened, and the
// view plays those events as effects. The bot calls the same step() with no view at all.
// Design: docs/designs/rulebreaker-phone-overhaul.md (round 1, the split).
import { BOSS_RULES, BOSS_VARIANTS, BOUNTIES, BOUNTY_HANDS, type BountyId, HEROES, ITEM_IDS, ITEM_RARITY, LEVELABLE, MAPS, PACK_UPGRADES, POOL_HARSH, POOL_MED, POOL_MILD, SUITS, UPGRADES, RITES, COMMON_RITES, COPYABLE, CROWN_RULES } from './data';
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
  /** Boss phases (round 25, removed in round 28): kept only so an old save still loads. */
  phase?: number; allRules?: Rule[];
}

/** The kinds of room on the map. */
export type RoomType = 'fight' | 'elite' | 'heal' | 'artifact' | 'gold' | 'altar' | 'boss';

/** A room on the map: its row and column, a small sideways offset for drawing, and the rooms it leads to. */
export interface MapNode { id: number; r: number; c: number; jx: number; type: RoomType; next: number[]; visited: boolean; /** A fight or elite room's rules, drawn with the map so the map can show them. */ rules?: RuleId[] }

/** A fight in progress. Cards are referred to by id; slots are the hand, null where a card has gone. */
export interface Fight { /** The side goal for this fight, and what it tracks. */ bounty?: { id: BountyId; hand?: HandId }; hits?: number; discs?: number; mon: Monster; draw: number[]; pile: number[]; slots: (number | null)[]; throws: number; lastType: HandId | null; hex: number; disc: number; /** xMult a Surge Rite gives the next throw; 0 when none. */ surge?: number; /** Gold Pickpocket paid this fight. */ picked?: number }

/** An offer at the Card Altar. */
export interface AltarOffer { kind: 'add' | 'enh' | 'remove'; card?: Card; cardId?: number; enh?: Upgrade; cost: number; done: boolean }

/** Which screen the run is on. */
export type Screen = 'route' | 'map' | 'fight' | 'reward' | 'shop' | 'pack' | 'camp' | 'relic' | 'cache' | 'altar' | 'won' | 'lost';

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
  /** The charm picked before the run (round 26), or none. */
  charm?: string;
  /** Item slots won during the run (round 18: one for the first boss). */
  extraSlots?: number;
  /** Rites held, cast in fights. Saves from before Rites have none. */
  rites?: string[];
  counters: Record<string, number>;
  levels: Record<HandId, number>;
  /** The depth, 0 to 4: how many bosses are behind the run. */
  mapIndex: number;
  /** Which map in MAPS the run is on (round 31). Saves from before have none: the depth's original map. */
  mapId?: number;
  /** The next depth's two maps, made in advance, while the player picks one (round 31). */
  route?: { opts: number[]; maps: RunState['map'][] } | null;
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
  stats: { kills: number; best: number; score: number; throws: number; discards: number; /** Rites cast this run. */ rites?: number; /** Elites and bosses slain (round 21, for the run score). */ elites?: number; bosses?: number;
    /** Round 26, for achievements and charm unlocks: gold held at most, gold spent, rerolls, hand levels, upgrades bought, HP healed. */
    maxGold?: number; spent?: number; rerolls?: number; levels?: number; upgrades?: number; healed?: number;
    /** Round 26: one-off feats of this run, by id (true once done). */
    did?: Record<string, boolean> };
}

/** What the player can do. Throw and discard name hand slots, in the order the cards were raised. */
export type Action =
  | { t: 'enter'; node: number }
  | { t: 'route'; i: number }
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
  | { t: 'moveItem'; from: number; to: number }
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
  | { t: 'route'; mapId: number }
  | { t: 'screen'; to: Screen }
  | { t: 'move'; from: number; to: number }
  | { t: 'charm'; charm: string; text: string }
  | { t: 'won' }
  | { t: 'lost' };

/** The result of a step. */
export interface StepResult { state: RunState; events: GameEvent[] }

// ---- Small reads ------------------------------------------------------------------------

/** True when the run holds that item. */
export const has = (s: RunState, id: string): boolean => s.items.includes(id);
/** True when the run's charm is that one. */
export const charmIs = (s: RunState, id: string): boolean => s.charm === id;
/** Marks a one-off feat of this run (round 26), read by the view's achievements. */
const did = (s: RunState, id: string): void => { (s.stats.did ??= {})[id] = true; };
const counter = (s: RunState, id: string): number => s.counters[id] || 0;
const hero = (s: RunState) => HEROES.find(h => h.id === s.heroId)!;

/** A hero's Mult bonus for a hand type, from the config. */
export function heroBonus(tune: Tune, heroId: HeroId, type: HandId): number {
  const k = HEROES.find(h => h.id === heroId)!.bonus[type];
  return k ? tune[k] : 0;
}

/** The map the run is on (round 31). */
export const curMap = (s: RunState) => MAPS[s.mapId ?? s.mapIndex];
/** The maps at a depth, by index in MAPS (round 31: two per depth). */
export const mapsAtDepth = (d: number): number[] => MAPS.map((m, i) => (m.depth === d ? i : -1)).filter(i => i >= 0);

/** True when the current monster carries the rule. */
export function hasRule(s: RunState, id: RuleId): boolean {
  return !!(s.fight && s.fight.mon.rules.some(r => r.id === id));
}

/** How many cards the hand holds now. */
export function handSize(tune: Tune, s: RunState): number {
  return tune.handSize + (has(s, 'bighands') ? 1 : 0) + (charmIs(s, 'bigfan') ? 1 : 0) - (hasRule(s, 'cramped') ? 1 : 0);
}

/** How many items the run can hold: the base slots plus any won this run. */
export function itemSlots(tune: Tune, s: RunState): number { return tune.itemSlots + (s.extraSlots ?? 0); }

/** How many Rites the run can hold: the Bandolier charm holds one more (round 26). */
export function riteSlots(tune: Tune, s: RunState): number { return tune.riteSlots + (charmIs(s, 'bandolier') ? 1 : 0); }

/** The discards a fight starts with (round 21): one budget for the whole fight, not a refill each turn. */
export function discardsPerFight(tune: Tune, s: RunState): number {
  const base = Math.max(0, tune.discardsPerFight + tune[`${s.heroId}_disc`] + (has(s, 'pocket') ? 1 : 0) - (charmIs(s, 'bigfan') ? 1 : 0));
  return hasRule(s, 'clumsy') ? Math.min(1, base) : base;
}

/** An item's price by its rarity. */
export function itemCost(tune: Tune, id: string): number {
  return [tune.costCommon, tune.costUncommon, tune.costRare, tune.costLegendary][ITEM_RARITY[id]];
}

/** What an item costs this run in a shop: the Haggler's Tongue charm takes a little off (round 26). */
export function shopPrice(tune: Tune, s: RunState, id: string): number {
  return Math.max(1, itemCost(tune, id) - (charmIs(s, 'haggler') ? tune.ch_haggler : 0));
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
export function newRun(tune: Tune, seed: number, heroId: HeroId, mode: Mode = 'normal', locked: string[] = [], oath = 0, charm?: string): RunState {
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
  if (charm) applyCharm(tune, s, charm);
  openRoute(tune, s);
  return s;
}

/** Sets a run's charm and does what it does at the start (round 26). Charms that act later are read where they act. */
function applyCharm(tune: Tune, s: RunState, charm: string): void {
  s.charm = charm;
  if (charm === 'thickhide') { s.maxHp += tune.ch_thickhide; s.hp = s.maxHp; }
  if (charm === 'sparecoin') s.gold += tune.ch_sparecoin;
  if (charm === 'pockets') { s.extraSlots = (s.extraSlots ?? 0) + 1; s.maxHp = Math.max(1, s.maxHp - tune.ch_pocketsHp); s.hp = s.maxHp; }
  if (charm === 'forge') shuffle(s.streams, 'loot', s.deck.filter(c => !c.enh)).slice(0, tune.ch_forge).forEach(c => { c.enh = 'runed'; });
  if (charm === 'ash') s.rites = [pick(s.streams, 'loot', COMMON_RITES)];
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
  const M = curMap(s), bossRules = pick(s.streams, 'map', BOSS_VARIANTS[M.boss]).slice();
  const mi = s.mapIndex, extra = M.rules ?? [];
  // A hard map (round 31) always has an Artifact room, and it offers rarer items.
  if (M.hard && !nodes.some(n => n.type === 'artifact')) { const row = byRow[Math.min(rows - 2, 4)] || byRow[2]; const n = row.find(x => x.type !== 'elite') || row[0]; n.type = 'artifact'; }
  nodes.forEach(n => {
    if (n.type === 'elite' && n.r === tune.gateRow) n.rules = [pick(s.streams, 'map', bossRules)];
    else if (n.type === 'elite') n.rules = [pick(s.streams, 'map', POOL_MED.concat(POOL_HARSH)), pick(s.streams, 'map', POOL_MILD)];
    else if (n.type === 'fight') n.rules = [pick(s.streams, 'map', mi === 0 && n.r < 2 ? POOL_MILD : mi === 0 ? POOL_MILD.concat(POOL_MED, extra) : POOL_MILD.concat(POOL_MED, POOL_HARSH, extra))];
  });
  // Oath 1: every boss carries one more rule, drawn now so the map shows it.
  if ((s.oath ?? 0) >= 1) bossRules.push(pick(s.streams, 'map', POOL_MED.concat(POOL_MILD).filter(r => !bossRules.includes(r))));
  return { bossRules, rows, nodes };
}

/**
 * Makes the current depth's maps and puts the run on the route screen, where the player picks one
 * (round 31). A depth with one map is entered directly. Both maps are made now, so the screen can
 * show each boss's rules.
 */
function openRoute(tune: Tune, s: RunState): void {
  const opts = mapsAtDepth(s.mapIndex), keep = s.mapId;
  const maps = opts.map(id => { s.mapId = id; return genMap(tune, s); });
  s.mapId = keep;
  if (opts.length === 1) { s.mapId = opts[0]; s.map = maps[0]; s.route = null; s.nodeId = null; s.screen = 'map'; return; }
  // Until a map is picked, the run shows the first one (saves and tools that read the map see a real one).
  s.mapId = opts[0]; s.map = maps[0]; s.nodeId = null;
  s.route = { opts, maps }; s.screen = 'route';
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
  const kind = curMap(s).boss, mode = s.mode ?? 'normal';
  const hp = Math.round(tune[`${kind}_hp`] * tune[`${mode}_hp`] / 100);
  const atk = Math.max(1, Math.round(tune[`${kind}_atk`] * tune[`${mode}_atk`] / 100));
  const cdMax = tune[`${kind}_cd`] + (has(s, 'hourglass') ? 1 : 0), cd = mode === 'hell' ? Math.min(cdMax, tune.hellFirstCd) : cdMax;
  const hit = hitDamage(tune, s, atk, true);
  const hitsToDie = Math.ceil(s.hp / hit), throws = cd + (hitsToDie - 1) * cdMax;
  return { kind, hp, atk, cd, cdMax, throws, need: Math.ceil(hp / throws), best: s.stats.best };
}

/**
 * What one monster hit does to the hero: attack less Ironskin, less the Knight's block, at least 1.
 * There is no cap: a hit can kill from full HP (the round 25 cap was removed in round 26).
 */
export function hitDamage(tune: Tune, s: RunState, atk: number, _boss: boolean): number {
  let d = atk - (has(s, 'ironskin') ? tune.it_iron : 0);
  if (s.heroId === 'knight') d = Math.round(d * (1 - tune.knight_block / 100));
  return Math.max(1, d);
}

/** A map's monster HP and attack multipliers (map 1 is 1; maps 2 to 5 read map<N>Hp and map<N>Atk). */
const mapMul = (tune: Tune, mi: number, what: 'Hp' | 'Atk') => (mi === 0 ? 1 : tune[`map${mi + 1}${what}`] / 100);

/**
 * How much tougher monsters get with depth, in every mode (round 28): HP is multiplied by
 * (1 + depthHpPct / 100) for each map past the first, bosses included.
 */
export function depthHpMul(tune: Tune, mapIndex: number): number {
  return Math.pow(1 + tune.depthHpPct / 100, Math.max(0, mapIndex));
}

function makeMonster(tune: Tune, s: RunState, node: MapNode): Monster {
  const mi = s.mapIndex, M = curMap(s);
  let kind: string, rules: Rule[];
  if (node.type === 'boss') {
    kind = M.boss;
    rules = (s.map.bossRules ?? BOSS_RULES[kind]).map(id => makeRule(tune, s, id));
    // The Crown of Rules charm: every boss loses the first rule on its list (round 26).
    if (charmIs(s, 'crownrules') && rules.length > 1) rules = rules.slice(1);
  } else if (node.type === 'elite') {
    kind = pick(s.streams, 'combat', M.elites);
    rules = node.rules ? node.rules.map(id => makeRule(tune, s, id)) : [makeRule(tune, s, pick(s.streams, 'combat', POOL_MED.concat(POOL_HARSH))), makeRule(tune, s, pick(s.streams, 'combat', POOL_MILD))];
  } else {
    kind = mi === 0 && node.r === 0 ? M.kinds[0] : pick(s.streams, 'combat', M.kinds);
    const extra = M.rules ?? [];
    const pool = mi === 0 && node.r < 2 ? POOL_MILD : mi === 0 ? POOL_MILD.concat(POOL_MED, extra) : POOL_MILD.concat(POOL_MED, POOL_HARSH, extra);
    rules = [makeRule(tune, s, pick(s.streams, 'combat', pool))];
  }
  const boss = node.type === 'boss';
  // Bosses have no phases since round 28: they hold every rule from the start and have bossHpPct more HP.
  const hpMul = (boss ? tune.bossHpPct / 100 : mapMul(tune, mi, 'Hp') * (1 + node.r * tune.rowHpGrowth / 100)) * depthHpMul(tune, mi);
  const atkMul = boss ? 1 : mapMul(tune, mi, 'Atk') * (1 + node.r * tune.rowAtkGrowth / 100);
  const mode = s.mode ?? 'normal';
  const oathHp = node.type === 'elite' && (s.oath ?? 0) >= 4 ? tune.oathEliteHp / 100 : 1;
  // Every monster on a hard map (round 31) has hardMonHpPct of its HP, to pay for the Artifact room.
  const hardHp = M.hard ? tune.hardMonHpPct / 100 : 1;
  const hp = Math.round(tune[`${kind}_hp`] * hpMul * oathHp * hardHp * tune[`${mode}_hp`] / 100), atk = Math.max(1, Math.round(tune[`${kind}_atk`] * atkMul * tune[`${mode}_atk`] / 100));
  // The Hourglass slows the reset only; in Hell the first countdown is always hellFirstCd.
  const cdMax = tune[`${kind}_cd`] + (has(s, 'hourglass') ? 1 : 0);
  const cd = mode === 'hell' ? Math.min(cdMax, tune.hellFirstCd) : cdMax;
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
  if (charmIs(s, 'patient')) mon.cd += 1;
  // The Overflow Cup: overkill from the last kill comes off a non-boss monster before the fight.
  if (has(s, 'overflow') && !mon.boss && counter(s, 'overflow') > 0) {
    const cut = Math.min(counter(s, 'overflow'), Math.floor(mon.maxHp * tune.it_overflowPct / 100));
    mon.hp -= cut; ev.push({ t: 'msg', text: `Overflow Cup: -${cut} HP` });
  }
  s.counters.overflow = 0;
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
  // Chance effects: the Clover rolls twice and keeps the better result (round 26). good(p) is a p% chance.
  const roll = () => next(s.streams, 'combat') * 100;
  const good = (p: number) => roll() < p || (has(s, 'clover') && roll() < p);
  const prism = has(s, 'prism'), bell = has(s, 'bell');
  const rings = SUITS.filter(x => has(s, 'ring' + x)).length;
  const lastFace = scoring.filter(c => isFace(c)).pop();
  let heal = 0;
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
    if (has(s, 'understudy') && c === lastFace) times++;
    if (bell) times++;
    if (times >= 4 && !preview) did(s, 'quad');
    first = false;
    for (let t = 0; t < times; t++) {
      const who: StepWho = { t: 'card', i }, pre = t ? 'Again ' : '';
      const dead = (rule('deadSuit') && c.s === ruleObj('deadSuit').suit) || (rule('faceless') && isFace(c));
      if (dead) { push(who, pre + '0', 'bad'); continue; }
      // Inverted (round 31): 2s score as Aces and Aces as 2s. Hollow: cards with no upgrade score half.
      let p = cardPts(rule('inverted') && (c.r === 2 || c.r === 14) ? 16 - c.r : c.r);
      if (rule('hollow') && !c.enh) p = Math.floor(p / 2);
      if (c.enh === 'serrated') p += tune.enh_serrated;
      if (has(s, 'facepaint') && isFace(c)) p += tune.it_face;
      if (has(s, 'ace') && c.r === 14) p += tune.it_acePts;
      pts += p; push(who, `${pre}+${p}`, 'pts');
      let m = 0;
      if (c.enh === 'runed') m += tune.enh_runed;
      if (has(s, 'ace') && c.r === 14) m += tune.it_aceMult;
      if (prism) m += tune.it_ring * rings; else if (has(s, 'ring' + c.s)) m += tune.it_ring;
      if (has(s, 'journeyman') && c.r >= 6 && c.r <= 10) m += tune.it_journey;
      if (has(s, 'ember') && c.enh === 'serrated') m += tune.it_ember;
      if (has(s, 'crownedace') && (c.r === 14 || isFace(c))) m += tune.it_crown;
      if (has(s, 'lowtide') && ev.contains.flush && c.r <= 5) m += tune.it_lowtide;
      if (m) { mult += m; push(who, `+${m} Mult`, 'mult'); }
      // The Echoing Bell's extra scoring adds points and Mult but not Crystal's xMult (round 26).
      const last = bell ? times - 2 : times - 1;
      if (c.enh === 'crystal' && t <= last) {
        mult *= tune.enh_crystal; push(who, `x${tune.enh_crystal} Mult`, 'xmult');
        const safe = has(s, 'glassladder') && ev.contains.straight;
        // A Crystal card breaks at enh_crystalBreak %; with the Clover both rolls must break it.
        // Brittle (round 31): every Crystal card breaks, unless the Glass Ladder keeps it.
        if (!preview && !safe && t === last && (rule('brittle') || (roll() < tune.enh_crystalBreak && (!has(s, 'clover') || roll() < tune.enh_crystalBreak)))) shatter.push(c);
      }
      if (c.enh === 'gilded') { gold += tune.enh_gilded; push(who, `+$${tune.enh_gilded}`, 'gold');
        if (has(s, 'midas')) { mult *= tune.it_midas; push(who, `x${f1(tune.it_midas)} Mult`, 'xmult'); } }
    }
  });
  const hid = s.heroId, H: StepWho = { t: 'hero' };
  if (hid === 'witch' && F.hex > 0) { pts += F.hex; push(H, `Hex +${F.hex}`, 'pts'); const hm = Math.round(F.hex / tune.witch_hex) * tune.witch_hexMult; if (hm) { mult += hm; push(H, `Hex +${hm} Mult`, 'mult'); } }
  if (hid === 'brute') { const m = Math.floor((s.maxHp - s.hp) / tune.brute_rage); if (m > 0) { mult += m; push(H, `Rage +${m} Mult`, 'mult'); } }
  if (charmIs(s, 'banner') && s.hp < s.maxHp / 2) { mult += tune.ch_banner; push(H, `Banner +${tune.ch_banner} Mult`, 'mult'); }
  if (charmIs(s, 'gambit') && F.throws === 0) { mult += tune.ch_gambit; push(H, `Opening Gambit +${tune.ch_gambit} Mult`, 'mult'); }
  const suits = new Set(scoring.map(c => c.s)).size;
  const left = F.slots.filter((id, i) => id !== null && !slots.includes(i)).length;
  const crownN = CROWN_RULES.filter(id => rule(id)).length;
  // Items act left to right (round 26: the player can move them). Mimic repeats the item to its right,
  // and the Echo Stone charm repeats the rightmost item, when that item acts in this pass (COPYABLE).
  const rightmost = s.items.length - 1;
  const itemAct = (id: string, slot: number, depth: number): void => {
    const who: StepWho = { t: 'item', slot }, C = ev.contains;
    const add = (v: number, cond = true) => { if (cond && v) { mult += v; push(who, `+${f1(v)} Mult`, 'mult'); } };
    const times = (v: number, cond = true) => { if (cond) { mult *= v; push(who, `x${f1(v)} Mult`, 'xmult'); } };
    const addPts = (v: number, cond = true) => { if (cond && v) { pts += v; push(who, `+${v}`, 'pts'); } };
    const addGold = (v: number, cond = true) => { if (cond && v) { gold += v; push(who, `+$${v}`, 'gold'); } };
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
      case 'die': if (!preview && good(tune.it_dieChance)) { times(tune.it_dieX); s.counters.dieWins = counter(s, 'dieWins') + 1; } break;
      case 'royalseal': times(tune.it_royal, (C.pair || C.twopair) && scoring.length > 0 && scoring.every(c => isFace(c))); break;
      case 'spikedpurse': add(Math.floor(s.gold / tune.it_spikedPer), s.hp < s.maxHp / 2); break;
      case 'glassladder': times(tune.it_glassladder, C.straight && scoring.some(c => c.enh === 'crystal')); break;
      case 'gildedladder': addGold(tune.it_gildedladder, C.straight); break;
      case 'bonesaw': add(counter(s, 'bonesaw') * tune.it_bonesaw); break;
      case 'ritecandle': add((s.stats.rites ?? 0) * tune.it_candle); break;
      // Round 26
      case 'flint': addPts(tune.it_flint); break;
      case 'waxseal': add(tune.it_wax, slots.length === 5); break;
      case 'leftovers': add(left * tune.it_leftovers); break;
      case 'tally': add(F.throws * tune.it_tally); break;
      case 'bonedice': if (!preview) { const a = intIn(s.streams, 'combat', 0, tune.it_diceMax); add(has(s, 'clover') ? Math.max(a, intIn(s.streams, 'combat', 0, tune.it_diceMax)) : a); } break;
      case 'fourwinds': add(tune.it_winds, prism ? scoring.length > 0 : suits >= 3); break;
      case 'silvertide': addGold(tune.it_silvertide, C.flush); break;
      case 'wardrum': times(tune.it_wardrum, F.mon.cd <= 1); break;
      case 'pairfang': if (C.pair) { add(tune.it_pairfangMult); heal += tune.it_pairfangHeal; } break;
      case 'quill': add(lv * tune.it_quill); break;
      case 'vanguard': times(1 + slot * tune.it_vanguard, slot > 0); break;
      case 'headsman': times(tune.it_headsman, F.mon.hp < F.mon.maxHp / 2); break;
      case 'bloodpact': times(tune.it_bloodpact); break;
      case 'martyr': times(Math.min(tune.it_martyrMax, 1 + counter(s, 'martyr') * tune.it_martyr), counter(s, 'martyr') > 0); break;
      case 'worldeater': times(Math.min(tune.it_worldeaterMax, 1 + counter(s, 'worldeater') * tune.it_worldeater), counter(s, 'worldeater') > 0); break;
      case 'brokencrown': times(Math.pow(tune.it_bcrown, Math.min(tune.it_bcrownMax, crownN)), crownN > 0); break;
      case 'mimic': { const tgt = s.items[slot + 1]; if (depth === 0 && tgt && tgt !== 'mimic' && COPYABLE.includes(tgt)) itemAct(tgt, slot, 1); break; }
    }
  };
  s.items.forEach((id, slot) => {
    // Shackled (round 31): the leftmost item does nothing.
    if (slot === 0 && rule('shackled')) { push({ t: 'rule' }, 'Shackled: leftmost item does nothing', 'bad'); return; }
    itemAct(id, slot, 0);
    // The Echo Stone charm: the rightmost item acts twice (never a Mimic).
    if (slot === rightmost && charmIs(s, 'echostone') && COPYABLE.includes(id)) itemAct(id, slot, 1);
  });
  if (hid === 'gambler' && !preview && good(tune.gambler_chance)) { mult *= tune.gambler_x; push(H, `Lucky! x${f1(tune.gambler_x)} Mult`, 'xmult'); s.counters.luckies = counter(s, 'luckies') + 1; }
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
  return { ev, steps, dmg, gold, shatter, scoring, cards, heal };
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
  if (has(s, 'martyr')) s.counters.martyr = counter(s, 'martyr') + 1;
}

/**
 * Charms that save a hero at 0 HP (round 26), once a run: Second Wind leaves 1 HP; the Phoenix
 * Feather revives with full HP and puts the monster's next attack 1 throw later. True when alive.
 */
function survive(s: RunState, ev: GameEvent[]): boolean {
  if (s.hp > 0) return true;
  if (counter(s, 'saved') > 0) return false;
  if (charmIs(s, 'secondwind')) { s.hp = 1; s.counters.saved = 1; ev.push({ t: 'charm', charm: 'secondwind', text: 'Second Wind: you hold on at 1 HP' }); return true; }
  if (charmIs(s, 'phoenix')) { s.hp = s.maxHp; s.counters.saved = 1; if (s.fight) s.fight.mon.cd += 1; ev.push({ t: 'charm', charm: 'phoenix', text: 'Phoenix Feather: you rise again' }); return true; }
  return false;
}

/** Heals the hero and counts it for the run (round 26). Returns how much was healed. */
function healHero(s: RunState, amount: number): number {
  const before = s.hp; s.hp = Math.min(s.maxHp, s.hp + Math.max(0, amount));
  const h = s.hp - before; s.stats.healed = (s.stats.healed ?? 0) + h; return h;
}

/** Takes HP from the monster, never below 0. (Boss phases were removed in round 28.) */
function hitMonster(_tune: Tune, s: RunState, amount: number, _ev: GameEvent[]): void {
  const m = s.fight!.mon;
  m.hp = Math.max(0, m.hp - amount);
}

function doThrow(tune: Tune, s: RunState, slots: number[], ev: GameEvent[]): void {
  const F = s.fight!, m = F.mon;
  const cdBefore = m.cd, hpBefore = m.hp;
  const firstFree = has(s, 'nullstone') && F.throws === 0;
  const res = scoreThrow(tune, s, slots, false);
  // Taxman (round 31): each throw costs gold, or HP (never below 1) when the gold runs out.
  if (hasRule(s, 'taxman') && !firstFree) {
    if (s.gold >= tune.taxGold) { s.gold -= tune.taxGold; ev.push({ t: 'msg', text: `Taxman: -$${tune.taxGold}` }); }
    else { s.hp = Math.max(1, s.hp - tune.taxHp); ev.push({ t: 'msg', text: `Taxman: no gold, -${tune.taxHp} HP` }); }
  }
  res.cards.forEach(c => { c.fog = false; });
  slots.forEach(i => { F.slots[i] = null; });
  F.throws++; F.lastType = res.ev.type; F.hex = 0; F.surge = 0; s.stats.throws++;
  const phaseEv: GameEvent[] = [];
  hitMonster(tune, s, res.dmg, phaseEv); s.stats.score += res.dmg; s.stats.best = Math.max(s.stats.best, res.dmg);
  if (res.gold) s.gold += res.gold;
  res.cards.forEach(c => { if (!res.shatter.includes(c)) F.pile.push(c.id); });
  if (res.shatter.length) s.deck = s.deck.filter(c => !res.shatter.includes(c));
  let heal = 0;
  if (has(s, 'vamp') && res.dmg > 0) heal += healHero(s, Math.min(tune.it_vampMax, Math.floor(res.dmg * tune.it_vamp / 100)));
  if (res.heal) heal += healHero(s, res.heal);
  // The Blood Pact costs HP each throw but never below 1, and it is not a hit.
  if (has(s, 'bloodpact')) s.hp = Math.max(1, s.hp - tune.it_bloodpactCost);
  // Round 26 feats and counters, for achievements.
  const type = res.ev.type;
  if (type === 'full') did(s, 'fullhouse');
  if (type === 'flush' || type === 'sflush') s.counters.flushes = counter(s, 'flushes') + 1;
  if (type === 'twopair' && new Set(res.scoring.map(c => c.s)).size === 4) did(s, 'mixed');
  if (res.dmg >= 3 * m.maxHp) did(s, 'overkill');
  ev.push({ t: 'throw', slots, cardIds: res.cards.map(c => c.id), scoringIds: res.scoring.map(c => c.id), steps: res.steps, hand: res.ev.type, dmg: res.dmg, gold: res.gold, shatterIds: res.shatter.map(c => c.id), monHpAfter: m.hp, heal, hpAfter: s.hp });
  ev.push(...phaseEv);
  if (m.hp <= 0) {
    if (res.scoring.length && res.scoring.every(c => c.r >= 6 && c.r <= 10)) did(s, 'middle');
    if (cdBefore <= 1) did(s, 'jit');
    if (F.throws === 1) { did(s, 'oneshot'); if (m.elite) did(s, 'cleancut'); }
    if (has(s, 'overflow')) s.counters.overflow = Math.max(0, res.dmg - hpBefore);
    return kill(tune, s, ev);
  }
  // The Rule Key: after the first throw, a non-boss monster loses the first rule it lists.
  if (has(s, 'rulekey') && F.throws === 1 && !m.boss && m.rules.length) {
    const gone = m.rules.shift()!; ev.push({ t: 'msg', text: 'Rule Key: a rule is broken' });
    if (gone.id === 'cramped') refill(tune, s);
  }
  // Shuffle (round 31): the items change places after every throw.
  if (hasRule(s, 'shuffle') && s.items.length > 1) { s.items = shuffle(s.streams, 'combat', s.items); ev.push({ t: 'msg', text: 'Shuffle: your items change places' }); }
  monsterTurn(tune, s, ev);
}

function monsterTurn(tune: Tune, s: RunState, ev: GameEvent[]): void {
  const F = s.fight!, m = F.mon;
  if (hasRule(s, 'spite')) { const g = tune.spiteGain * (s.mapIndex + 1); m.atk += g; ev.push({ t: 'spite', gain: g }); }
  m.cd--;
  if (m.cd <= 0) {
    let d = hitDamage(tune, s, m.atk, m.boss);
    // The Bulwark halves the first hit each fight (round 26).
    if (has(s, 'bulwark') && (F.hits ?? 0) === 0) d = Math.max(1, Math.round(d * tune.it_bulwarkPct / 100));
    hurt(s, d); F.hits = (F.hits ?? 0) + 1;
    if ((F.hits ?? 0) >= 5) did(s, 'fivehits');
    let leech = 0, thorns = 0;
    const top = m.maxHp;
    if (hasRule(s, 'leech')) { const before = m.hp; m.hp = Math.max(m.hp, Math.min(top, m.hp + Math.round(m.atk * tune.leechPct / 100))); leech = m.hp - before; }
    const after: GameEvent[] = [];
    if (has(s, 'thornmail')) { thorns = tune.it_thorn * (s.mapIndex + 1); hitMonster(tune, s, thorns, after); }
    // Enrage (round 31): after each attack the next comes 1 throw sooner, down to every throw.
    if (hasRule(s, 'enrage') && m.cdMax > 1) { m.cdMax--; after.push({ t: 'msg', text: 'Enrage: it attacks sooner' }); }
    // Light Fingers (round 31): a hit steals gold.
    if (hasRule(s, 'thief') && s.gold > 0) { const g = Math.min(s.gold, tune.thiefGold); s.gold -= g; after.push({ t: 'msg', text: `Light Fingers: -$${g}` }); }
    m.cd = m.cdMax;
    const hpHit = s.hp, saved: GameEvent[] = [];
    survive(s, saved);
    ev.push({ t: 'attack', dmg: d, hpAfter: hpHit, leech, thorns, monHpAfter: m.hp }, ...after, ...saved);
    if (s.hp > 0 && hpHit <= 0) ev.push({ t: 'heal', amount: s.hp, hpAfter: s.hp });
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
  if (has(s, 'worldeater')) s.counters.worldeater = counter(s, 'worldeater') + 1;
  const Fk = s.fight!;
  if ((m.allRules ?? m.rules).length) s.counters.ruleKills = counter(s, 'ruleKills') + 1;
  if (s.hp <= 5) did(s, 'close');
  if ((Fk.discs ?? 0) === 0) did(s, 'steady');
  if (m.boss && Fk.throws >= 6) did(s, 'long');
  ev.push({ t: 'kill', kind: m.kind, boss: m.boss });
  // The Boss Trophy: every boss kill levels every hand.
  if (m.boss && has(s, 'trophy')) LEVELABLE.forEach(h => levelHand(s, h, ev, false));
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
  const interest = (s.oath ?? 0) >= 3 ? 0 : Math.min(tune.interestMax + (charmIs(s, 'tithe') ? tune.ch_tithe : 0), Math.floor(s.gold / tune.interestPer));
  const purse = has(s, 'purse') ? tune.it_purse : 0;
  s.gold += base + interest + purse;
  s.deck.forEach(c => { c.fog = false; });
  s.reward = { kind: m.kind, base, interest, purse, hands: rollHands(s, charmIs(s, 'lens') ? 4 : 3), boss: m.boss };
  s.fight = null;
  s.screen = 'reward';
  ev.push({ t: 'reward', base, interest, purse }, { t: 'screen', to: 'reward' });
}

function rollHands(s: RunState, n: number): HandId[] {
  return shuffle(s.streams, 'loot', LEVELABLE.slice()).slice(0, n);
}

// ---- Shop and rooms ----------------------------------------------------------------------

/** The share of rare rolls that turn Legendary, in shops and in relic rooms, set from the tuning by step(). */
let legendShop = 25, legendRelic = 60;

function rollItems(s: RunState, n: number, boost: number, stream: 'shop' | 'loot'): string[] {
  const pool = ITEM_IDS.filter(id => !has(s, id) && !(s.locked ?? []).includes(id));
  const out: string[] = [];
  while (out.length < n && pool.length) {
    const roll = next(s.streams, stream) * 100 - boost * 15;
    let rar = roll < 10 ? 2 : roll < 40 ? 1 : 0;
    // Legendary (round 26): a rare roll turns Legendary, so legendChance % of shop offers are Legendary.
    if (rar === 2 && next(s.streams, stream) * 100 < (stream === 'loot' ? legendRelic : legendShop)) rar = 3;
    let cands = pool.filter(id => ITEM_RARITY[id] === rar);
    if (!cands.length) cands = pool;
    const id = pick(s.streams, stream, cands);
    out.push(id); pool.splice(pool.indexOf(id), 1);
  }
  return out;
}

function gainItem(s: RunState, id: string): void {
  s.items.push(id);
  if (id === 'hunter' || id === 'grudge' || id === 'bonesaw' || id === 'martyr' || id === 'worldeater') s.counters[id] = 0;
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

function heal(s: RunState, amount: number): number { return healHero(s, amount); }

/** Levels a hand. The Lodestone charm doubles the first level on each map (round 26). */
function levelHand(s: RunState, id: HandId, ev: GameEvent[], lode = true): void {
  let n = 1;
  if (lode && charmIs(s, 'lodestone') && counter(s, 'lode') !== s.mapIndex + 1) { n = 2; s.counters.lode = s.mapIndex + 1; }
  s.levels[id] += n; s.stats.levels = (s.stats.levels ?? 0) + n;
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

/** The Lucky Coin charm: at ch_luckycoin %, the middle offer becomes a Legendary item (round 26). */
function luckyCoin(tune: Tune, s: RunState, out: (string | null)[]): (string | null)[] {
  if (!charmIs(s, 'luckycoin') || next(s.streams, 'shop') * 100 >= tune.ch_luckycoin) return out;
  const pool = ITEM_IDS.filter(id => ITEM_RARITY[id] === 3 && !has(s, id) && !(s.locked ?? []).includes(id) && !out.includes(id));
  if (pool.length) out[1] = pick(s.streams, 'shop', pool);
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
  legendShop = (tune.legendChance ?? 0) * 10; legendRelic = (tune.legendRelicChance ?? 0) * 4;
  const spend = (g: number) => { s.gold -= g; s.stats.spent = (s.stats.spent ?? 0) + g; };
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
      else if (node.type === 'artifact') { s.screen = 'relic'; s.relic = { offers: rollItems(s, 3, curMap(s).hard ? tune.hardRelicBoost : 1, 'loot') }; ev.push({ t: 'room', type: 'artifact' }); }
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
      if (has(s, 'pickpocket') && (F.picked ?? 0) < tune.it_pickpocketMax) { const g = Math.min(tune.it_pickpocket, tune.it_pickpocketMax - (F.picked ?? 0)); s.gold += g; F.picked = (F.picked ?? 0) + g; }
      let hex = 0, thorns = 0;
      if (s.heroId === 'witch') { F.hex += tune.witch_hex; hex = tune.witch_hex; }
      if (hasRule(s, 'thorns')) { thorns = tune.thornsCost; hurt(s, thorns); }
      ev.push({ t: 'discard', slots: action.slots, cardIds: ids, hex, thorns, hpAfter: s.hp });
      if (!survive(s, ev)) { lose(s, ev); break; }
      refill(tune, s);
      ev.push({ t: 'turn' });
      break;
    }
    case 'rite': {
      if (s.screen !== 'fight') bad();
      const F = s.fight!, rites = s.rites ?? [], id = rites[action.i], R = id ? RITES[id] : null;
      if (!R) bad();
      if (hasRule(s, 'silence')) return msg('Silence: no Rites this fight');
      if (action.slots.some(i => F.slots[i] == null) || new Set(action.slots).size !== action.slots.length) bad();
      const n = action.slots.length;
      if (n < R!.min || n > R!.max) return msg(R!.max === 0 ? 'Lower your cards to cast this Rite' : R!.min === R!.max ? `Raise exactly ${R!.min} card${R!.min > 1 ? 's' : ''}` : `Raise ${R!.min} to ${R!.max} cards`);
      const ids = action.slots.map(i => F.slots[i]!);
      let copy: Card | null = null;
      switch (id) {
        case 'sunder':
          if (s.deck.length - n < tune.minDeck) return msg(`Your deck can't go below ${tune.minDeck} cards`);
          s.deck = s.deck.filter(c => !ids.includes(c.id)); action.slots.forEach(i => { F.slots[i] = null; });
          if (has(s, 'bonesaw')) s.counters.bonesaw = counter(s, 'bonesaw') + n;
          if (has(s, 'gravedigger')) s.gold += n * tune.it_gravedigger;
          s.counters.sundered = counter(s, 'sundered') + n; break;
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
      if ((s.rites ?? []).length >= riteSlots(tune, s)) return msg(`You can hold ${riteSlots(tune, s)} Rites`);
      spend(R!.cost); R!.sold = true; s.rites = (s.rites ?? []).concat(R!.id);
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
      s.shop = { offers: luckyCoin(tune, s, shopOffers(tune, s)), reroll: charmIs(s, 'luckythread') ? 0 : tune.rerollCost, heal: tune.healCost, nextMap: s.reward!.boss, pack: { cost: tune.packCost + oathPrice(tune, s), sold: false }, rite: { id: rollRite(tune, s), cost: tune.riteCost + oathPrice(tune, s), sold: false } };
      s.reward = null; s.screen = 'shop';
      ev.push({ t: 'screen', to: 'shop' });
      break;
    }
    case 'buy': {
      if (s.screen !== 'shop') bad();
      const S = s.shop!, id = S.offers[action.i];
      if (!id) bad();
      const cost = shopPrice(tune, s, id!);
      if (s.gold < cost) return msg('Not enough gold');
      if (s.items.length >= itemSlots(tune, s)) return msg('Item slots full: tap one of your items, then Sell');
      spend(cost); gainItem(s, id!); S.offers[action.i] = null;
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
      spend(S.reroll); S.reroll = S.reroll === 0 ? tune.rerollCost : S.reroll + tune.rerollStep; S.offers = luckyCoin(tune, s, shopOffers(tune, s));
      s.stats.rerolls = (s.stats.rerolls ?? 0) + 1;
      ev.push({ t: 'reroll' });
      break;
    }
    case 'heal': {
      if (s.screen !== 'shop') bad();
      const S = s.shop!;
      if (s.hp >= s.maxHp) return msg('Already at full HP');
      if (s.gold < S.heal) return msg('Not enough gold');
      spend(S.heal); S.heal += tune.healStep;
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
      if (s.items.length >= itemSlots(tune, s)) return msg('Item slots full: tap one of your items, then Sell');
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
      spend(o.cost); o.done = true;
      if (o.kind === 'add') s.deck.push(o.card!);
      else { target!.enh = o.enh!; s.stats.upgrades = (s.stats.upgrades ?? 0) + 1; }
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
      spend(o.cost); o.done = true;
      s.deck = s.deck.filter(c => c.id !== action.cardId);
      ev.push({ t: 'altar', kind: 'remove' });
      break;
    }
    case 'buyPack': {
      if (s.screen !== 'shop') bad();
      const P = s.shop!.pack;
      if (P.sold) bad();
      if (s.gold < P.cost) return msg('Not enough gold');
      spend(P.cost); P.sold = true;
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
          s.mapIndex++;
          const healed = heal(s, Math.round(s.maxHp * tune.mapHealPct / 100));
          // Ritual Ash: each map starts with a random Rite, if there is room.
          if (charmIs(s, 'ash') && (s.rites ?? []).length < riteSlots(tune, s)) s.rites = (s.rites ?? []).concat(pick(s.streams, 'loot', COMMON_RITES));
          s.camp = null; s.relic = null; s.cache = null; s.altar = null; s.shop = null; s.reward = null; s.pack = null;
          openRoute(tune, s);
          ev.push({ t: 'newMap', mapIndex: s.mapIndex, healed }, { t: 'screen', to: s.screen });
          break;
        }
        toMap(s, ev);
      } else if (s.screen === 'relic' || s.screen === 'cache' || s.screen === 'altar') toMap(s, ev);
      else bad();
      break;
    }
    case 'route': {
      // Picking the next map (round 31).
      if (s.screen !== 'route' || !s.route) bad();
      const R = s.route!, id = R.opts[action.i];
      if (id === undefined) bad();
      s.mapId = id; s.map = R.maps[action.i]; s.nodeId = null; s.route = null;
      ev.push({ t: 'route', mapId: id });
      toMap(s, ev);
      break;
    }
    case 'moveItem': {
      // Moving items (round 26; a swap since round 27): free, any time but the end of a run; the order is the scoring order.
      if (s.screen === 'won' || s.screen === 'lost') bad();
      const { from, to } = action, n = s.items.length;
      if (!Number.isInteger(from) || !Number.isInteger(to) || from < 0 || from >= n || to < 0 || to >= n) bad();
      if (from === to) break;
      [s.items[from], s.items[to]] = [s.items[to], s.items[from]];
      ev.push({ t: 'move', from, to });
      break;
    }
  }
  s.stats.maxGold = Math.max(s.stats.maxGold ?? 0, s.gold);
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
    case 'route': s.route!.opts.forEach((_, i) => out.push({ t: 'route', i })); break;
    case 'map': reachable(s).forEach(n => out.push({ t: 'enter', node: n.id })); break;
    case 'fight': {
      const F = s.fight!;
      const held = F.slots.map((c, i) => (c === null ? -1 : i)).filter(i => i >= 0);
      for (const sub of subsets(held, Math.min(5, tune.throwMax))) {
        if (!throwBlocked(s, sub)) out.push({ t: 'throw', slots: sub });
        if (F.disc > 0) out.push({ t: 'discard', slots: sub });
      }
      if (!hasRule(s, 'silence')) (s.rites ?? []).forEach((id, i) => {
        const R = RITES[id];
        for (const sub of R.max === 0 ? [[]] : subsets(held, R.max)) if (sub.length >= R.min) out.push({ t: 'rite', i, slots: sub });
      });
      break;
    }
    case 'reward': s.reward!.hands.forEach((_, i) => out.push({ t: 'reward', i })); break;
    case 'shop': {
      const S = s.shop!;
      S.offers.forEach((id, i) => { if (id && s.gold >= shopPrice(tune, s, id) && s.items.length < itemSlots(tune, s)) out.push({ t: 'buy', i }); });
      s.items.forEach((_, slot) => out.push({ t: 'sell', slot }));
      if (s.gold >= S.reroll) out.push({ t: 'reroll' });
      if (!S.pack.sold && s.gold >= S.pack.cost) out.push({ t: 'buyPack' });
      if (S.rite && !S.rite.sold && s.gold >= S.rite.cost && (s.rites ?? []).length < riteSlots(tune, s)) out.push({ t: 'buyRite' });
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
