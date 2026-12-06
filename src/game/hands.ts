// Poker hands: card points, hand names, hand levels and the evaluator. No browser, no randomness.
import type { Card, Evaluation, HandId, Upgrade } from './types';

/** A card's upgrades, first then second (round 34: a card holds up to two different ones). */
export const upsOf = (c: Pick<Card, 'enh' | 'enh2'>): Upgrade[] => [c.enh, c.enh2].filter((u): u is Upgrade => !!u);
/** True when the card has that upgrade, as its first or second. */
export const isUp = (c: Pick<Card, 'enh' | 'enh2'>, u: Upgrade): boolean => c.enh === u || c.enh2 === u;
/** True when the card can take this upgrade: it lacks it and has a free slot. */
export const canUp = (c: Pick<Card, 'enh' | 'enh2'>, u: Upgrade): boolean => !isUp(c, u) && !c.enh2;
/**
 * Gives a card an upgrade: the first slot when it is plain, else the second. A card that already
 * has the upgrade is unchanged; a card with two upgrades has its second one replaced.
 */
export function addUp(c: Card, u: Upgrade): void {
  if (isUp(c, u)) return;
  if (!c.enh) c.enh = u; else c.enh2 = u;
}

/** Every hand, weakest first. */
export const HAND_IDS: HandId[] = ['high', 'pair', 'twopair', 'three', 'straight', 'flush', 'full', 'four', 'sflush', 'five'];

/** The name a player sees for each hand. */
export const HAND_NAME: Record<HandId, string> = {
  high: 'High Card', pair: 'Pair', twopair: 'Two Pair', three: 'Three of a Kind', straight: 'Straight',
  flush: 'Flush', full: 'Full House', four: 'Four of a Kind', sflush: 'Straight Flush', five: 'Five of a Kind',
};

/** The rank as printed on the card: 2 to 10, J, Q, K, A. */
export const rankLabel = (r: number): string => (r <= 10 ? String(r) : 'JQKA'[r - 11]);

/** Points a card adds when it scores: Ace 11, faces 10, numbers their value. */
export const cardPts = (r: number): number => (r === 14 ? 11 : r > 10 ? 10 : r);

/** True for Jack, Queen and King. */
export const isFace = (c: Pick<Card, 'r'>): boolean => c.r >= 11 && c.r <= 13;

/** Reads a tuning value by name. */
export type TuneRead = Record<string, number>;

/** A hand's Mult at a level: its base Mult plus what each level adds. */
export const handMult = (tune: TuneRead, id: HandId, lv: number): number =>
  tune[`h_${id}_mult`] + (lv - 1) * tune[`h_${id}_lvmult`];

/** A hand's bonus points at a level (0 at level 1). */
export const handPts = (tune: TuneRead, id: HandId, lv: number): number => (lv - 1) * tune[`h_${id}_lvpts`];

/** Mult as shown: whole numbers plain, others to one decimal. */
export const fmt = (m: number): string => (Number.isInteger(m) ? String(m) : m.toFixed(1));

/**
 * Finds the best poker hand in the thrown cards and which of them score.
 * With `four` (the Four-Fingered Glove) straights and flushes need only 4 cards.
 */
export function evaluate(cards: Card[], four: boolean): Evaluation {
  const need = four ? 4 : 5;
  const byRank: Record<number, Card[]> = {};
  cards.forEach(c => (byRank[c.r] = byRank[c.r] || []).push(c));
  const groups = Object.values(byRank).sort((a, b) => b.length - a.length || b[0].r - a[0].r);
  const bySuit: Record<string, Card[]> = {};
  // A Wild Card (round 33) sits in every suit.
  cards.forEach(c => { for (const s of c.wild ? ['S', 'H', 'D', 'C'] : [c.s]) (bySuit[s] = bySuit[s] || []).push(c); });
  let flush: Card[] | null = null;
  for (const s in bySuit) if (bySuit[s].length >= need && (!flush || bySuit[s].length > flush.length)) flush = bySuit[s];
  const straightOf = (list: Card[]): Card[] | null => {
    if (list.length < need) return null;
    const m: Record<number, Card> = {};
    list.forEach(c => { m[c.r] = m[c.r] || c; if (c.r === 14) m[1] = m[1] || c; });
    for (let top = 14; top >= need; top--) {
      const run: Card[] = [];
      for (let k = 0; k < need; k++) { const c = m[top - k]; if (!c) break; run.push(c); }
      if (run.length === need) return run;
    }
    return null;
  };
  const straight = straightOf(cards), sflush = flush ? straightOf(flush) : null;
  const top = groups[0] || [], second = groups[1] || [];
  const contains = { pair: top.length >= 2, twopair: top.length >= 2 && second.length >= 2, three: top.length >= 3, straight: !!straight, flush: !!flush, four: top.length >= 4 };
  let type: HandId, scoring: Card[];
  if (top.length >= 5) { type = 'five'; scoring = top.slice(0, 5); }
  else if (sflush) { type = 'sflush'; scoring = sflush; }
  else if (top.length === 4) { type = 'four'; scoring = top; }
  else if (top.length === 3 && second.length >= 2) { type = 'full'; scoring = [...top, ...second.slice(0, 2)]; }
  else if (flush) { type = 'flush'; scoring = flush; }
  else if (straight) { type = 'straight'; scoring = straight; }
  else if (top.length === 3) { type = 'three'; scoring = top; }
  else if (top.length === 2 && second.length === 2) { type = 'twopair'; scoring = [...top, ...second]; }
  else if (top.length === 2) { type = 'pair'; scoring = top; }
  else { type = 'high'; scoring = cards.length ? [cards.reduce((a, b) => (b.r > a.r ? b : a))] : []; }
  return { type, scoring, contains };
}
