// The game's tables, by id: heroes, monsters, maps, monster rules, items, upgrades.
// Names, descriptions and art live in the view; numbers live in data/config.json.
// Design: docs/designs/rulebreaker-phone-overhaul.md (round 1).
import type { HandId, Suit, Upgrade } from './types';

/** The four suits. */
export const SUITS: Suit[] = ['S', 'H', 'D', 'C'];

/** The four card upgrades sold at the Card Altar. */
export const UPGRADES: Upgrade[] = ['serrated', 'runed', 'crystal', 'gilded'];

/** Upgrades a Card pack can roll: the altar's four, and Resonant (the card scores twice), which only packs give. */
export const PACK_UPGRADES: Upgrade[] = ['serrated', 'runed', 'crystal', 'gilded', 'resonant'];

/**
 * Rites (round 8): one-use charms cast in a fight on the raised cards, which change the deck for
 * the rest of the run. min and max are how many raised cards a Rite needs. Surge needs none.
 */
export const RITES: Record<string, { min: number; max: number }> = {
  sunder: { min: 1, max: 2 },  // destroy the cards
  echo: { min: 1, max: 1 },    // add a copy of the card to the deck, drawn next
  shift: { min: 2, max: 3 },   // the cards take the suit of the first one raised
  raise: { min: 1, max: 2 },   // +1 rank, up to Ace
  gild: { min: 1, max: 1 },    // the card becomes Gilded
  rune: { min: 1, max: 1 },    // the card becomes Runed
  surge: { min: 0, max: 0 },   // the next throw this fight has extra xMult
};
/**
 * Items a new player has not unlocked yet (round 9, the Codex), in the order they unlock: one per
 * Codex point. A point comes from each build family put together for the first time, and each win.
 */
export const CODEX_LOCKED = ['die', 'mirror', 'scatter', 'hourglass', 'purse', 'twin', 'lastbreath', 'glasseye', 'bighands', 'nullstone'];

/** Every Rite but Surge, which is rarer. */
export const COMMON_RITES = ['sunder', 'echo', 'shift', 'raise', 'gild', 'rune'];

/** A hero: its id, and which hands get a Mult bonus from which config key. */
export interface HeroData { id: HeroId; bonus: Partial<Record<HandId, string>> }

/** The heroes, in unlock order (round 35 adds five: docs/designs/content-expansion.md section 4). */
export type HeroId = 'knight' | 'rogue' | 'witch' | 'brute' | 'gambler' | 'grim' | 'pell' | 'odile' | 'nyx' | 'sable';

/** Hero data in unlock order. */
export const HEROES: HeroData[] = [
  { id: 'knight', bonus: { pair: 'knight_pair', twopair: 'knight_twopair' } },
  { id: 'rogue', bonus: { straight: 'rogue_straight' } },
  { id: 'witch', bonus: { flush: 'witch_flush' } },
  { id: 'brute', bonus: { three: 'brute_three', four: 'brute_four' } },
  { id: 'gambler', bonus: { high: 'gambler_high', full: 'gambler_full' } },
  // Round 35
  { id: 'grim', bonus: { four: 'grim_four' } },
  { id: 'pell', bonus: { twopair: 'pell_twopair' } },
  { id: 'odile', bonus: { sflush: 'odile_sflush', flush: 'odile_flush' } },
  { id: 'nyx', bonus: { three: 'nyx_three' } },
  { id: 'sable', bonus: { pair: 'sable_pair' } },
];

/** A monster rule's id. Spite, Leech, Fog and the rest are rules a monster carries against you. */
export type RuleId = 'deadSuit' | 'thorns' | 'leech' | 'armor' | 'faceless' | 'fog' | 'cramped' | 'clumsy'
  | 'spite' | 'weary' | 'greedy' | 'noRepeat' | 'chaos'
  // Round 31 (docs/designs/content-expansion.md): the new bosses' rules, and two for their maps' monsters.
  | 'taxman' | 'inverted' | 'enrage' | 'hollow' | 'silence' | 'shackled' | 'shuffle' | 'thief' | 'brittle';

/**
 * Each boss's three rule sets (round 11). A map draws one when it is made, so the map shows its
 * boss's rules from the start and runs differ. Every rule is readable in advance: no Chaos.
 */
export const BOSS_VARIANTS: Record<string, RuleId[][]> = {
  warden: [['armor', 'fog'], ['thorns', 'cramped'], ['deadSuit', 'clumsy']],
  matron: [['noRepeat', 'leech'], ['faceless', 'spite'], ['greedy', 'thorns']],
  drowned: [['leech', 'fog', 'clumsy'], ['armor', 'weary', 'spite'], ['thorns', 'noRepeat', 'cramped']],
  colossus: [['greedy', 'armor', 'thorns'], ['faceless', 'leech', 'weary'], ['deadSuit', 'spite', 'fog']],
  wyrm: [['spite', 'weary', 'fog'], ['noRepeat', 'armor', 'cramped'], ['greedy', 'leech', 'faceless']],
  // Round 31: each new boss always carries its own rule.
  pitboss: [['taxman', 'armor'], ['taxman', 'thorns'], ['taxman', 'deadSuit']],
  jester: [['inverted', 'fog'], ['inverted', 'faceless'], ['inverted', 'cramped']],
  croupier: [['enrage', 'greedy'], ['enrage', 'fog', 'thorns'], ['enrage', 'noRepeat', 'armor']],
  abbess: [['hollow', 'leech'], ['hollow', 'weary', 'thorns'], ['hollow', 'spite', 'fog']],
  voiddealer: [['silence', 'shackled', 'shuffle'], ['silence', 'shuffle', 'weary'], ['shackled', 'shuffle', 'greedy']],
};

/**
 * Fight bounties (round 14): a side goal each fight draws, paid when the monster dies. hand is
 * filled in when the bounty names a hand. Gold comes from bountyGold (plus bountyHardGold on
 * Brutal and Hell); the finisher bounty levels its hand instead.
 */
export const BOUNTIES = ['swift', 'finisher', 'unhurt', 'nodisc'] as const;
export type BountyId = typeof BOUNTIES[number];
/** The hands a finisher bounty can ask for. */
export const BOUNTY_HANDS: HandId[] = ['pair', 'twopair', 'three', 'straight', 'flush', 'full'];

/** Rules by how hard they bite. */
export const POOL_MILD: RuleId[] = ['deadSuit', 'thorns', 'leech', 'armor'];
export const POOL_MED: RuleId[] = ['faceless', 'fog', 'cramped', 'clumsy', 'spite'];
export const POOL_HARSH: RuleId[] = ['weary', 'greedy', 'noRepeat'];

/**
 * A map: the depth it sits at (0 to 4), its monster kinds (the first one is the very first fight on
 * depth 0), its big monsters and its boss. rules are extra rules its monsters can carry; a hard map
 * has an Artifact room that offers rarer items (round 31).
 */
export interface MapData { depth: number; kinds: string[]; elites: string[]; boss: string; rules?: RuleId[]; hard?: boolean }

/**
 * Every map. Indexes 0 to 4 are the five original maps, one per depth (round 25 added the Drowned
 * Vault and the Bone Court); 5 to 9 are round 31's, one more per depth. After each boss the player
 * picks the next depth's map from the two (design: docs/designs/content-expansion.md, section 2).
 */
export const MAPS: MapData[] = [
  { depth: 0, kinds: ['gnawer', 'bat', 'slime', 'skeleton'], elites: ['ogre'], boss: 'warden' },
  { depth: 1, kinds: ['spider', 'ghoul', 'skeleton', 'bat'], elites: ['ogre', 'golem'], boss: 'matron' },
  { depth: 2, kinds: ['slime', 'wraith', 'spider', 'ghoul'], elites: ['golem', 'ogre'], boss: 'drowned' },
  { depth: 3, kinds: ['skeleton', 'hound', 'wraith', 'ghoul'], elites: ['ogre', 'golem'], boss: 'colossus' },
  { depth: 4, kinds: ['wraith', 'hound', 'spider', 'ghoul'], elites: ['golem', 'ogre'], boss: 'wyrm' },
  { depth: 0, kinds: ['imp', 'bat', 'slime', 'skeleton'], elites: ['ogre'], boss: 'pitboss', rules: ['thief'], hard: true },
  { depth: 1, kinds: ['moth', 'ghoul', 'skeleton', 'bat'], elites: ['ogre', 'golem'], boss: 'jester', rules: ['inverted'], hard: true },
  { depth: 2, kinds: ['beetle', 'wraith', 'spider', 'ghoul'], elites: ['golem', 'ogre'], boss: 'croupier', rules: ['brittle'], hard: true },
  { depth: 3, kinds: ['toad', 'hound', 'wraith', 'ghoul'], elites: ['ogre', 'golem'], boss: 'abbess', rules: ['hollow'], hard: true },
  { depth: 4, kinds: ['wisp', 'hound', 'spider', 'ghoul'], elites: ['golem', 'ogre'], boss: 'voiddealer', rules: ['shackled', 'silence'], hard: true },
];

/**
 * The world tree (round 36): every map is an area on a grid of 3 columns and 5 rows (row = depth,
 * row 0 at the bottom). The original maps run up the middle; each hard map sits beside its row,
 * left and right in turn. A run starts on any row-0 area, may then enter any area not yet cleared
 * that is linked to a cleared one, and is won by beating the boss of a top-row area.
 * Design: docs/designs/content-expansion.md, section 11.
 */
export const WORLD: { areas: { map: number; col: number; row: number }[]; links: [number, number][] } = {
  areas: [
    { map: 0, col: 1, row: 0 }, { map: 1, col: 1, row: 1 }, { map: 2, col: 1, row: 2 }, { map: 3, col: 1, row: 3 }, { map: 4, col: 1, row: 4 },
    { map: 5, col: 0, row: 0 }, { map: 6, col: 2, row: 1 }, { map: 7, col: 0, row: 2 }, { map: 8, col: 2, row: 3 }, { map: 9, col: 0, row: 4 },
  ],
  links: [[0, 1], [1, 2], [2, 3], [3, 4], [5, 0], [5, 1], [6, 1], [6, 2], [7, 2], [7, 3], [8, 3], [8, 4], [9, 3], [9, 4]],
};
/** The areas linked to this one. */
export const worldLinks = (map: number): number[] => WORLD.links.flatMap(([a, b]) => (a === map ? [b] : b === map ? [a] : []));
/** The top row: beating one of these bosses wins the run. */
export const worldTop = (): number[] => WORLD.areas.filter(a => a.row === Math.max(...WORLD.areas.map(x => x.row))).map(a => a.map);

/** The rules each boss always carries. */
export const BOSS_RULES: Record<string, RuleId[]> = { warden: ['armor', 'fog'], matron: ['noRepeat', 'leech'], drowned: ['leech', 'fog', 'clumsy'], colossus: ['greedy', 'armor', 'thorns'], wyrm: ['chaos', 'spite'],
  pitboss: ['taxman', 'armor'], jester: ['inverted', 'fog'], croupier: ['enrage', 'greedy'], abbess: ['hollow', 'leech'], voiddealer: ['silence', 'shackled', 'shuffle'] };

/** An item's or charm's rarity: 0 Common, 1 Uncommon, 2 Rare, 3 Legendary (round 26). */
export type Rarity = 0 | 1 | 2 | 3;

/** Every item id with its rarity. Effects are applied in the engine by id. */
export const ITEM_RARITY: Record<string, Rarity> = {
  whetstone: 0, fangs: 0, twin: 0, trinity: 1, ladder: 1, tide: 1, facepaint: 0, ace: 1, ringH: 0, ringD: 0,
  ringS: 0, ringC: 0, scatter: 2, glove: 1, lowblow: 1, mirror: 1, purse: 0, hoard: 1, vamp: 1, ironskin: 0,
  hourglass: 1, lastbreath: 1, glasseye: 1, hunter: 1, grudge: 1, die: 0, pocket: 1, bighands: 2, thornmail: 0,
  nullstone: 2,
  royalseal: 1, lowtide: 1, spikedpurse: 1, glassladder: 1, crownedace: 1, gildedladder: 1, bonesaw: 1, ritecandle: 1,
  // Round 26: thirty items, each unlocked by its achievement (ACH_ITEMS).
  flint: 0, journeyman: 0, pickpocket: 0, bulwark: 0, waxseal: 0, leftovers: 0, tally: 0, bonedice: 0, fourwinds: 0,
  ember: 1, silvertide: 1, wardrum: 1, pairfang: 1, gravedigger: 1, quill: 1, understudy: 1, overflow: 1, vanguard: 1, clover: 1,
  mimic: 2, prism: 2, headsman: 2, bloodpact: 2, rulekey: 2, trophy: 2, midas: 2,
  martyr: 3, bell: 3, worldeater: 3, brokencrown: 3,
  // Round 32 (docs/designs/content-expansion.md, section 5): Graveyard, Armory, Jeweller, Rulebreaker.
  ossuary: 1, tombstone: 0, graverobber: 0, barebones: 2, exhume: 1, bonetithe: 0,
  toolbelt: 1, weaponrack: 2, collcase: 1, pawnticket: 0, magpie: 0,
  loupe: 0, runelantern: 1, crystalheart: 2, masterwork: 1, tuningfork: 2, gemcutter: 0,
  contract: 0, fineprint: 1, echochamber: 1, shackles: 1, ruleeater: 3,
  // Round 33: High Roller, Tempo and the bridges.
  quadcrown: 1, royalroad: 2, loadeddeck: 1, fivefingers: 3, kicker: 0, bigscore: 0,
  sleight: 0, cardcounter: 1, shuffleup: 0, burnpile: 2, quickhands: 1,
  weddingring: 1, courtladder: 1, gildedfang: 1, thornedheart: 0, lowcourt: 0, tidalladder: 2, anteup: 0,
};

/**
 * The achievement that unlocks each round 26 item (design: docs/designs/charms-legendaries-achievements.md).
 * Achievement tests live in the view; an item stays out of shops until its achievement is earned.
 */
export const ACH_ITEMS: Record<string, string> = {
  spark: 'flint', middle: 'journeyman', saver: 'pickpocket', close: 'bulwark', fullhouse: 'waxseal', steady: 'leftovers',
  long: 'tally', roller: 'bonedice', mixed: 'fourwinds', sharp: 'ember', tidecaller: 'silvertide', jit: 'wardrum',
  bloodletter: 'pairfang', thin: 'gravedigger', studied: 'quill', quad: 'understudy', overkill: 'overflow', planner: 'vanguard',
  lucky: 'clover', collector: 'mimic', ringmaster: 'prism', cleancut: 'headsman', berserker: 'bloodpact', rulebender: 'rulekey',
  hattrick: 'trophy', golden: 'midas', unbroken: 'martyr', thunder: 'bell', devourer: 'worldeater', hellwalker: 'brokencrown',
  // Rounds 32 and 33: one achievement per new item that starts locked (content-expansion.md, section 7).
  lean: 'ossuary', skeleton: 'barebones', gravework: 'exhume', treasure: 'toolbelt', drill: 'weaponrack', curator: 'collcase',
  pawnbroker: 'pawnticket', shopaholic: 'magpie', gems: 'loupe', runesmith: 'runelantern', glassbreaker: 'crystalheart',
  crafter: 'masterwork', resonance: 'tuningfork', altars: 'gemcutter', bountyboard: 'contract', deadweight: 'fineprint',
  record: 'echochamber', rulecollector: 'shackles', offpath: 'ruleeater', fourscore: 'quadcrown', royalflush: 'royalroad',
  stacked: 'loadeddeck', highfive: 'fivefingers', kickit: 'kicker', triple: 'bigscore', cardshark: 'cardcounter',
  burnout: 'burnpile', quickdraw: 'quickhands',
};

/** Every item a player can have locked: the Codex ten and the thirty achievement items. */
export const LOCKABLE_ITEMS: string[] = CODEX_LOCKED.concat(Object.values(ACH_ITEMS));

/**
 * Items that act in the left-to-right item pass of a throw, so Mimic and the Echo Stone can repeat
 * them (round 26). Card-loop and passive items are not here.
 */
export const COPYABLE: string[] = ['whetstone', 'fangs', 'twin', 'trinity', 'ladder', 'tide', 'hoard', 'lastbreath', 'glasseye',
  'hunter', 'grudge', 'die', 'royalseal', 'spikedpurse', 'glassladder', 'gildedladder', 'bonesaw', 'ritecandle',
  'flint', 'waxseal', 'leftovers', 'tally', 'bonedice', 'fourwinds', 'silvertide', 'wardrum', 'quill', 'vanguard',
  'headsman', 'bloodpact', 'martyr', 'worldeater', 'brokencrown',
  // Rounds 32 and 33
  'ossuary', 'graverobber', 'barebones', 'toolbelt', 'collcase', 'magpie', 'loupe', 'crystalheart', 'echochamber', 'ruleeater',
  'quadcrown', 'fivefingers', 'kicker', 'bigscore', 'cardcounter', 'burnpile', 'courtladder', 'thornedheart', 'anteup'];

/** Rules Broken Crown counts: the ones that weaken a throw. */
export const CROWN_RULES: RuleId[] = ['deadSuit', 'faceless', 'weary', 'armor', 'noRepeat', 'clumsy', 'fog', 'cramped',
  'inverted', 'hollow', 'shackled', 'silence', 'brittle'];

/**
 * Charms (round 26): one is picked before a run and lasts all of it. It takes no item slot.
 * Unlock conditions live in the view, read from the profile's lifetime counts.
 */
export const CHARM_RARITY: Record<string, Rarity> = {
  thickhide: 0, sparecoin: 0, haggler: 0, luckythread: 0, bandolier: 0, lens: 0, tithe: 0,
  secondwind: 1, gambit: 1, banner: 1, forge: 1, patient: 1, ash: 1,
  pockets: 2, bigfan: 2, lodestone: 2, luckycoin: 2,
  phoenix: 3, crownrules: 3, echostone: 3,
  // Round 33 (content-expansion.md, section 6)
  gravelantern: 0, weighteddeck: 0, compass: 0, toolkit: 1, fifthace: 1, wildcard: 1,
  debtmarker: 2, glasspact: 2, twofaced: 2, oldfriend: 3,
};

/** Every charm id, in list order. */
export const CHARM_IDS: string[] = Object.keys(CHARM_RARITY);

/** Every item id, in catalogue order. */
export const ITEM_IDS: string[] = Object.keys(ITEM_RARITY);

/** Every hand a reward can offer to level (Five of a Kind needs duplicate cards, so it is left out; Five Fingers adds it). */
export const LEVELABLE: HandId[] = ['high', 'pair', 'twopair', 'three', 'straight', 'flush', 'full', 'four', 'sflush'];
