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

/** The five heroes, in unlock order. */
export type HeroId = 'knight' | 'rogue' | 'witch' | 'brute' | 'gambler';

/** Hero data in unlock order. */
export const HEROES: HeroData[] = [
  { id: 'knight', bonus: { pair: 'knight_pair', twopair: 'knight_twopair' } },
  { id: 'rogue', bonus: { straight: 'rogue_straight' } },
  { id: 'witch', bonus: { flush: 'witch_flush' } },
  { id: 'brute', bonus: { three: 'brute_three', four: 'brute_four' } },
  { id: 'gambler', bonus: { high: 'gambler_high', full: 'gambler_full' } },
];

/** A monster rule's id. Spite, Leech, Fog and the rest are rules a monster carries against you. */
export type RuleId = 'deadSuit' | 'thorns' | 'leech' | 'armor' | 'faceless' | 'fog' | 'cramped' | 'clumsy'
  | 'spite' | 'weary' | 'greedy' | 'noRepeat' | 'chaos';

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

/** A map: its monster kinds, its big monsters and its boss. */
export interface MapData { kinds: string[]; elites: string[]; boss: string }

/** The five maps, in order (round 25 added the Drowned Vault and the Bone Court before the Ashen Throne). */
export const MAPS: MapData[] = [
  { kinds: ['gnawer', 'bat', 'slime', 'skeleton'], elites: ['ogre'], boss: 'warden' },
  { kinds: ['spider', 'ghoul', 'skeleton', 'bat'], elites: ['ogre', 'golem'], boss: 'matron' },
  { kinds: ['slime', 'wraith', 'spider', 'ghoul'], elites: ['golem', 'ogre'], boss: 'drowned' },
  { kinds: ['skeleton', 'hound', 'wraith', 'ghoul'], elites: ['ogre', 'golem'], boss: 'colossus' },
  { kinds: ['wraith', 'hound', 'spider', 'ghoul'], elites: ['golem', 'ogre'], boss: 'wyrm' },
];

/** The rules each boss always carries. */
export const BOSS_RULES: Record<string, RuleId[]> = { warden: ['armor', 'fog'], matron: ['noRepeat', 'leech'], drowned: ['leech', 'fog', 'clumsy'], colossus: ['greedy', 'armor', 'thorns'], wyrm: ['chaos', 'spite'] };

/** An item's rarity: 0 Common, 1 Uncommon, 2 Rare. */
export type Rarity = 0 | 1 | 2;

/** Every item id with its rarity. Effects are applied in the engine by id. */
export const ITEM_RARITY: Record<string, Rarity> = {
  whetstone: 0, fangs: 0, twin: 0, trinity: 1, ladder: 1, tide: 1, facepaint: 0, ace: 1, ringH: 0, ringD: 0,
  ringS: 0, ringC: 0, scatter: 2, glove: 1, lowblow: 1, mirror: 1, purse: 0, hoard: 1, vamp: 1, ironskin: 0,
  hourglass: 1, lastbreath: 1, glasseye: 1, hunter: 1, grudge: 1, die: 0, pocket: 1, bighands: 2, thornmail: 0,
  nullstone: 2,
  royalseal: 1, lowtide: 1, spikedpurse: 1, glassladder: 1, crownedace: 1, gildedladder: 1, bonesaw: 1, ritecandle: 1,
};

/** Every item id, in catalogue order. */
export const ITEM_IDS: string[] = Object.keys(ITEM_RARITY);

/** Every hand a reward can offer to level (Five of a Kind needs duplicate cards, so it is left out). */
export const LEVELABLE: HandId[] = ['high', 'pair', 'twopair', 'three', 'straight', 'flush', 'full', 'four', 'sflush'];
