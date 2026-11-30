// Shared types for the game's rules. Rules in src/game/ never touch the browser.

/** A suit: Spades, Hearts, Diamonds, Clubs. */
export type Suit = 'S' | 'H' | 'D' | 'C';

/** A card upgrade from the Card Altar. */
export type Upgrade = 'serrated' | 'runed' | 'crystal' | 'gilded';

/** A playing card. Rank 2 to 14 (Ace high). x, y and rot are where the card is drawn. */
export interface Card {
  id: number;
  r: number;
  s: Suit;
  enh: Upgrade | null;
  x: number;
  y: number;
  rot: number;
  fog: boolean;
}

/** The poker hands, weakest first. */
export type HandId = 'high' | 'pair' | 'twopair' | 'three' | 'straight' | 'flush' | 'full' | 'four' | 'sflush' | 'five';

/** What a set of thrown cards makes: the hand, the cards that score, and what it contains. */
export interface Evaluation {
  type: HandId;
  scoring: Card[];
  contains: { pair: boolean; twopair: boolean; three: boolean; straight: boolean; flush: boolean };
}

/** A tuning value: value, range and step, as data/config.json holds them. */
export interface Tunable {
  value: number;
  min: number;
  max: number;
  step: number;
}

/**
 * Typing still to do: the run state, monsters, map nodes and shop are built field by field in
 * src/main.ts and get real types when round 1 moves them into the rules engine.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Loose = any;
