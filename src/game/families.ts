// Build families: named ways to win, each a set of key items, the hand it plays, and what the deck
// needs. A family counts as put together when the run holds at least 2 of its key items and meets
// its deck condition. The family bots play toward one each; the bot report counts which were built.
// Design: docs/designs/rulebreaker-phone-overhaul.md (round 4, build families).
import type { RunState } from './engine';
import type { HandId, Suit, Upgrade } from './types';

/** A build family. */
export interface Family {
  id: string;
  name: string;
  /** The items the family is built around. */
  items: string[];
  /** The hands the family wants to throw and level. */
  hands: HandId[];
  /** Card upgrades the family buys at the altar and takes from packs. */
  upgrades: Upgrade[];
  /** The deck condition, as a check on the run, with a plain description. */
  deck?: { text: string; ok: (s: RunState) => boolean };
}

const suitShare = (s: RunState): { suit: Suit; share: number } => {
  const n: Record<string, number> = {};
  s.deck.forEach(c => { n[c.s] = (n[c.s] || 0) + 1; });
  const [suit, k] = Object.entries(n).sort((a, b) => b[1] - a[1])[0] as [Suit, number];
  return { suit, share: k / s.deck.length };
};
const lowShare = (s: RunState) => s.deck.filter(c => c.r <= 5).length / s.deck.length;
const upgraded = (s: RunState, ups: Upgrade[]) => s.deck.filter(c => c.enh && ups.includes(c.enh)).length;

/** The build families: seven from round 4, three from round 6. */
export const FAMILIES: Family[] = [
  { id: 'tide', name: 'Tide (flushes)', items: ['tide', 'glove', 'ringH', 'ringD', 'ringS', 'ringC', 'lowtide'], hands: ['flush'], upgrades: ['runed', 'resonant'],
    deck: { text: '40% or more of the deck in one suit', ok: s => suitShare(s).share >= 0.4 } },
  { id: 'ladder', name: 'Ladder (straights)', items: ['ladder', 'glove', 'die', 'glassladder', 'gildedladder'], hands: ['straight'], upgrades: ['serrated', 'runed', 'resonant'] },
  { id: 'fangs', name: 'Fang Pack (pairs)', items: ['fangs', 'twin', 'lowblow', 'royalseal'], hands: ['pair', 'twopair'], upgrades: ['runed', 'resonant'] },
  { id: 'court', name: 'Court (face cards)', items: ['facepaint', 'mirror', 'glasseye', 'royalseal', 'crownedace'], hands: ['pair', 'twopair', 'three'], upgrades: ['serrated', 'runed'] },
  { id: 'crystal', name: 'Crystal (glass cannon)', items: ['glasseye', 'die', 'whetstone', 'glassladder'], hands: ['pair', 'twopair'], upgrades: ['crystal', 'resonant'],
    deck: { text: '4 or more Crystal cards', ok: s => upgraded(s, ['crystal']) >= 4 } },
  { id: 'hoard', name: 'Hoard (gold into Mult)', items: ['hoard', 'purse', 'whetstone', 'spikedpurse', 'gildedladder'], hands: ['pair', 'twopair'], upgrades: ['gilded', 'resonant'],
    deck: { text: '4 or more Gilded cards', ok: s => upgraded(s, ['gilded']) >= 4 } },
  { id: 'trinity', name: 'Trinity (three of a kind)', items: ['trinity', 'mirror', 'hunter', 'ritecandle'], hands: ['three', 'full', 'four'], upgrades: ['runed', 'resonant'] },
  { id: 'aces', name: 'Aces High (aces and stray cards)', items: ['ace', 'scatter', 'whetstone', 'crownedace', 'bonesaw'], hands: ['high', 'pair'], upgrades: ['serrated', 'runed'] },
  { id: 'thorns', name: 'Thornwall (take hits, hit back)', items: ['thornmail', 'grudge', 'lastbreath', 'ironskin', 'vamp', 'spikedpurse'], hands: ['pair', 'twopair'], upgrades: ['runed', 'resonant'] },
  { id: 'gutter', name: 'Gutter (low cards)', items: ['lowblow', 'scatter', 'pocket', 'lowtide', 'bonesaw'], hands: ['pair', 'twopair', 'three'], upgrades: ['runed', 'resonant'],
    deck: { text: '35% or more of the deck is 2s to 5s', ok: s => lowShare(s) >= 0.35 } },
];

/** True when the run has put this family together. */
export function assembled(f: Family, s: RunState): boolean {
  const owned = f.items.filter(id => s.items.includes(id)).length;
  return owned >= 2 && (!f.deck || f.deck.ok(s));
}

/** The suit a flush family should collect: the most common one in the deck, or a ring's suit. */
export function targetSuit(s: RunState): Suit {
  const ring = s.items.find(id => id.startsWith('ring'));
  return ring ? (ring.slice(4) as Suit) : suitShare(s).suit;
}
