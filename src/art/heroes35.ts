// The five heroes added in round 35 (docs/designs/content-expansion.md section 4), drawn with
// the hero maker rig. Concept sheet: design/concepts/round35-heroes.png. Original designs.
import { OUTLINE, type Ramp } from './pixel';
import { RAMP, type Maker } from './maker';
import type { View } from './cast';

const K = OUTLINE;
const CARD: Ramp = ['#3a2a40', '#c4bcd8', '#f4f0ff', '#ffffff'];
const GOLD: Ramp = ['#5a3008', '#b87010', '#f0ae28', '#fff080'];
const WOOD: Ramp = ['#24120a', '#5a321c', '#8a5630', '#bc8850'];
const back = (v: View) => v === 'back' || v === 'bk3';

/** Mother Grim, the Undertaker: a black veil, a gravedigger's shovel and a lantern. */
export const GRIM: Maker = {
  skin: RAMP.pale, legs: RAMP.black, boots: RAMP.black, arm: RAMP.black, hand: RAMP.pale, eyes: '#3a1020',
  pal: { v: '#241e34', V: '#3a3252', L: '#9a94a8', w: '#e8e0c4', r: '#6a3e22', k: K },
  head: {
    front: { x: -1, y: -3, rows: [
      '....vvvv....', '...vVvvvv...', '..vVvvvvvv..', '.vvvvvvvvvv.', '.vvLLLLLLvv.', '.vv......vv.', '.vv......vv.',
      '.vv......vv.', '.vv......vv.', '.vv......vv.', '.vv......vv.', 'vvv......vvv', 'vv........vv'] },
    back: { x: -1, y: -3, rows: [
      '....vvvv....', '...vVvvvv...', '..vVvvvvvv..', '.vvvvvvvvvv.', '.vvLLLLLLvv.', '.vVvvvvvvvv.', '.vvvvvvvvvv.',
      '.vvvvvvvvvv.', '.vvvvvvvvvv.', '.vvvvvvvvvv.', '.vvvvvvvvvv.', 'vvvvvvvvvvvv', 'vvvvvvvvvvvv'] },
  },
  torso: {
    front: { x: 0, y: 0, rows: ['vVvwwvVv', 'vvvwwvvv', 'vvvvvvvv', 'rrrrrrrr', 'vVvvvvvv'] },
    back: { x: 0, y: 0, rows: ['vVvvvvvv', 'vvvvvvvv', 'vvvvvvvv', 'rrrrrrrr', 'vVvvvvvv'] },
  },
  /** A lantern in the off hand; a shovel planted beside the other. */
  item(P, hand, x, y, ang, side) {
    if (hand === 'L') {
      const X = Math.round(x - 1.5), Y = Math.round(y + 1);
      P.dot(X + 1, Y - 1, '#b87010').p(GOLD, { flat: true }).r(X, Y, 3, 4, 0);
      P.dot(X + 1, Y + 1, '#ffd060', 1, 2).dot(X + 1, Y + 1, '#fff4c0');
      P.dot(X - 1, Y + 1, '#ff9a30').dot(X + 3, Y + 2, '#ff9a30');
    } else {
      const sx = Math.round(x + side);
      P.p(WOOD, { flat: true }).r(sx, y - 9, 1, 11, 0);
      P.p(RAMP.steel, { flat: true }).r(sx - 1, y + 2, 3, 3, 0.2);
      P.dot(sx - 1, y - 10, '#5a321c', 3, 1);
    }
  },
};

/** Pell, the Tinker: goggles on the forehead, a backpack of gears, a wrench. */
export const PELL: Maker = {
  skin: RAMP.skin, legs: RAMP.brown, boots: RAMP.leather, arm: ['#4a2008', '#a85418', '#e07a28', '#ffb060'], eyes: '#1e0e08',
  pal: { h: '#6a3e22', H: '#94603a', g: '#b87010', G: '#f0ae28', b: '#3a8ae0', B: '#9ad8ff', o: '#e07a28', O: '#ffb060', w: '#f4f0ff', l: '#4e2a18', y: '#f0b030', p: '#5a321c', P: '#8a5630', s: '#a8b4cc' },
  head: {
    front: { x: 0, y: -3, rows: ['..........', '..hHhhh...', '.hhHhhhhh.', 'hhhhhhhhhh', 'hgbBggbBgh', 'hgggggggggh'.slice(0, 10), 'h........h', 'h........h'] },
    back: { x: 0, y: -3, rows: ['..........', '..hHhhh...', '.hhHhhhhh.', 'hhhhhhhhhh', 'gggggggggg', 'hhhhhhhhhh', 'hhhhhhhhhh', 'hhhhhhhhhh', 'hhhhhhhhhh', '.hhhhhhhh.'] },
  },
  torso: {
    front: { x: 0, y: 0, rows: ['oOwwwwoo', 'oyoooyoo', 'oooooooo', 'lslllsll', 'oooooooo'] },
    // From behind: a backpack with two gears on it.
    back: { x: -1, y: -2, rows: ['.pPPPPPPp.', 'pPGgppGgpp', 'pGgGppgGgp', 'pPgppppgpp', 'pppppppppp', 'pppppppppp', '.oooooooo.'] },
  },
  item(P, hand, x, y, ang, side, v) {
    if (hand !== 'R') {
      if (back(v)) { // a gear sticking up out of the backpack
        P.p(GOLD, { flat: true }).e(-3, -14, 2.5, 2.5); P.dot(-3.5, -14.5, '#5a3008');
        for (const [dx, dy] of [[0, -3], [3, 0], [0, 3], [-3, 0]]) P.dot(-3.5 + dx, -14.5 + dy, '#b87010');
      }
      return;
    }
    const ex = x + side * 3, ey = y - 7;
    P.p(RAMP.steel, { flat: true }).c(x, y, ex, ey, 0.7);
    P.dot(Math.round(ex - 1.5), Math.round(ey - 1), '#a8b4cc', 1, 2).dot(Math.round(ex + 0.5), Math.round(ey - 1), '#a8b4cc', 1, 2).dot(Math.round(ex - 0.5), Math.round(ey), '#6a7490');
  },
};

/** Odile, the Jeweller: a loupe over one eye, a white bun with a ruby, gem-studded gloves. */
export const ODILE: Maker = {
  skin: RAMP.pale, legs: ['#06201e', '#14524a', '#1e8a8a', '#4ac0b0'], boots: RAMP.black, arm: ['#06201e', '#14524a', '#1e8a8a', '#4ac0b0'], hand: RAMP.purple, eyes: '#14304a',
  pal: { w: '#e8ecf8', W: '#ffffff', r: '#e03c3c', g: '#f0b030', t: '#1e8a8a', T: '#4ac0b0', y: '#f0b030' },
  head: {
    front: { x: -1, y: -5, rows: [
      '....wWw.....', '....wrw.....', '...wwWww....', '..wWwwwwww..', '.wWwwwwwwww.', '.wwwwwwwwww.', '.ww......ww.', '.ww......ww.',
      '.ww......ww.', '.ww...ggggw.', '.ww...g..gw.', '.ww...g..gw.', '.w....gggg..', '.w........w.'] },
    back: { x: -1, y: -5, rows: [
      '....wWw.....', '....wrw.....', '...wwWww....', '..wWwwwwww..', '.wWwwwwwwww.', '.wwwwwwwwww.', '.wwwwwwwwww.', '.wWwwwwwwww.',
      '.wwwwwwwwww.', '.wwwwwwwwww.', '.wwwwwwwwww.', '..wwwwwwww..', '..wwwwwwww..', '...wwwwww...'] },
  },
  torso: {
    front: { x: 0, y: 0, rows: ['tTwwwwtt', 'ttwrrwtt', 'tttttttt', 'yyyyyyyy', 'tTtttttt'] },
    back: { x: 0, y: 0, rows: ['tTtttttt', 'tttttttt', 'tttttttt', 'yyyyyyyy', 'tTtttttt'] },
  },
  /** A gem on each glove; a cut gem glints over the off hand. */
  item(P, hand, x, y) {
    P.dot(x - 0.5, y - 0.5, '#60d8ff');
    if (hand !== 'L') return;
    const cx = Math.round(x), cy = Math.round(y - 7);
    P.dot(cx - 1, cy, '#3a8ae0', 3, 1).dot(cx, cy - 1, '#9ad8ff').dot(cx, cy + 1, '#1e3a7a').dot(cx - 1, cy, '#9ad8ff');
    P.dot(cx + 2, cy - 2, '#ffffff').dot(cx - 2, cy + 2, '#d8faff');
  },
};

/** Nyx, the Rulethief: a hood, a red domino mask, a cloak hung with broken wax seals. */
export const NYX: Maker = {
  skin: RAMP.skin, legs: RAMP.black, boots: RAMP.black, arm: ['#100c18', '#2a2238', '#4a4060', '#6a6088'], eyes: '#1e0e08',
  pal: { h: '#2a2238', H: '#4a4060', m: '#c02030', r: '#d63c44', R: '#ff7a6a', l: '#5a321c', s: '#a8b4cc' },
  head: {
    front: { x: -1, y: -3, rows: [
      '....hhhh....', '...hHhhhh...', '..hHhhhhhh..', '.hHhhhhhhhh.', '.hh......hh.', '.hh......hh.', '.hh......hh.',
      '.hhmmmmmmhh.', '.hm..mm..mh.', '.hm..mm..mh.', '.hhmmmmmmhh.', '.hh......hh.', 'hhh......hhh'] },
    back: { x: -1, y: -3, rows: [
      '....hhhh....', '...hHhhhh...', '..hHhhhhhh..', '.hHhhhhhhhh.', '.hhhhhhhhhh.', '.hhhhhhhhhh.', '.hhhhhhhhhh.',
      '.hhmmmmmmhh.', '.hhhhhhhhhh.', '.hhhhhhhhhh.', '.hhhhhhhhhh.', 'hhhhhhhhhhhh', 'hhhhhhhhhhhh'] },
  },
  torso: {
    front: { x: 0, y: 0, rows: ['hHhhhhhh', 'hrhhhrhh', 'hhhhhhhh', 'llllllll', 'hhRhhhhh'] },
    back: { x: 0, y: 0, rows: ['hHhhhhhh', 'hhrhhhrh', 'hhhhhhhh', 'hhhrhhhh', 'hhhhhRhh'] },
  },
  /** A thin knife in the main hand; a broken red wax seal in the other. */
  item(P, hand, x, y, ang, side) {
    if (hand === 'R') { P.p(RAMP.steel, { flat: true }).c(x, y - 1, x + side * 2, y - 7, 0.5); P.dot(x - 1, y - 1, '#5a321c', 2, 1); return; }
    const cx = Math.round(x - 1), cy = Math.round(y + 1);
    P.dot(cx, cy, '#d63c44', 3, 3).dot(cx + 1, cy, '#ff7a6a').dot(cx + 1, cy + 1, '#7a1020').dot(cx + 2, cy + 2, '#7a1020');
  },
};

/** Sable, the Shuffler: a long coat lined with cards, cards flowing between the hands. */
export const SABLE: Maker = {
  skin: RAMP.tan, legs: RAMP.black, boots: RAMP.brown, arm: ['#06101e', '#123050', '#1e4a78', '#3a72a8'], eyes: '#1e0e08',
  pal: { n: '#14101c', N: '#2e2840', c: '#1e4a78', C: '#3a72a8', w: '#f4f0ff', k: '#f4f0ff', r: '#e03c3c', y: '#f0b030' },
  head: {
    front: { x: 0, y: -3, rows: ['..........', '..nNnnn...', '.nNnnnnnn.', 'nnnnnnnnnn', 'nn......nn', 'n........n', 'n........n', 'n........n', 'n........n', 'n........n', 'n........n'] },
    back: { x: 0, y: -3, rows: ['..........', '..nNnnn...', '.nNnnnnnn.', 'nnnnnnnnnn', 'nnnnnnnnnn', 'nNnnnnnnnn', 'nnnnnnnnnn', 'nnnnnnnnnn', 'nnnnnnnnnn', 'nnnnrnnnnn', '....nn....', '....nn....', '....nN....'] },
  },
  torso: {
    front: { x: 0, y: 0, rows: ['cCcwwccc', 'cycwwcyc', 'ccrwwrcc', 'cccccccc', 'ckckckkc'] },
    back: { x: 0, y: 0, rows: ['cCcccccc', 'cccccccc', 'cccccccc', 'cccccccc', 'ckckckck'] },
  },
  /** The coat's tails hang past the knees. */
  behind: { front: { x: -2, y: 4, rows: ['cc........cc', 'Cc........cC', 'kc........ck'] } },
  /** Cards flow in an arc over the head, from one hand to the other. */
  item(P, hand, x, y, ang, side, v) {
    if (hand !== 'L') return;
    const n = 7;
    for (let k = 0; k < n; k++) {
      const a = 0.25 + (Math.PI - 0.5) * k / (n - 1), px = Math.cos(a) * 12, py = -8 - Math.sin(a) * 12;
      P.save().translate(px, py).rotate(Math.PI / 2 - a);
      P.p(back(v) ? ['#22103a', '#5a2a8a', '#8a4ac0', '#c08af0'] : CARD, { flat: true }).r(-1.5, -2, 3, 4, 0);
      P.dot(-0.5, -0.5, back(v) ? '#f0b030' : k % 2 ? '#e03c3c' : '#1a1424');
      P.restore();
    }
  },
};
