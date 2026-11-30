// Seeded random streams. Each system draws from its own stream, so adding a draw in one
// (a pack, a shop reroll) never shifts the map or the shuffles of another.
// Design: docs/designs/rulebreaker-phone-overhaul.md (round 1, seeds and random streams).

/** The independent streams a run draws from. */
export type StreamName = 'map' | 'deck' | 'shop' | 'combat' | 'loot' | 'pack';

/** The position of every stream: plain numbers, so a run saves as JSON. */
export type Streams = Record<StreamName, number>;

const NAMES: StreamName[] = ['map', 'deck', 'shop', 'combat', 'loot', 'pack'];

/** Mixes two integers into one 32-bit seed (a murmur-style finaliser). */
export function hashSeed(a: number, b: number): number {
  let h = (Math.imul(a | 0, 0x9e3779b1) ^ Math.imul(b | 0, 0x85ebca6b)) | 0;
  h ^= h >>> 16; h = Math.imul(h, 0x7feb352d);
  h ^= h >>> 15; h = Math.imul(h, 0x846ca68b);
  h ^= h >>> 16;
  return h >>> 0;
}

/** The six streams for a run seed. */
export function makeStreams(seed: number): Streams {
  const s = {} as Streams;
  NAMES.forEach((n, i) => { s[n] = hashSeed(seed, i + 1); });
  return s;
}

/** The next number in [0, 1) from a stream (mulberry32), advancing it. */
export function next(st: Streams, name: StreamName): number {
  st[name] = (st[name] + 0x6d2b79f5) | 0;
  let t = Math.imul(st[name] ^ (st[name] >>> 15), st[name] | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** A random element of a non-empty list. */
export function pick<T>(st: Streams, name: StreamName, list: readonly T[]): T {
  return list[Math.floor(next(st, name) * list.length)];
}

/** Shuffles a list in place (Fisher-Yates) and returns it. */
export function shuffle<T>(st: Streams, name: StreamName, list: T[]): T[] {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(next(st, name) * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

/** An integer in [lo, hi], both included. */
export function intIn(st: Streams, name: StreamName, lo: number, hi: number): number {
  return lo + Math.floor(next(st, name) * (hi - lo + 1));
}
