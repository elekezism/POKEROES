// Poker hands: card points, hand names, hand levels and the evaluator. No browser, no randomness.
import type { Card, Evaluation, HandId } from './types';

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
  cards.forEach(c => (bySuit[c.s] = bySuit[c.s] || []).push(c));
  let flush: Card[] | null = null;
  for (const s in bySuit) if (bySuit[s].length >= need) flush = bySuit[s];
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
  const contains = { pair: top.length >= 2, twopair: top.length >= 2 && second.length >= 2, three: top.length >= 3, straight: !!straight, flush: !!flush };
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
