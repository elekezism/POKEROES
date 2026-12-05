// The "hero maker" rig: small chibi humanoids built from a square head, a short body and two
// legs, dressed with hand-drawn pixel grids (helmets, hats, hair, outfits). Heroes and the
// human-shaped monsters (skeleton, ghoul, ogre, Gatewarden) are all made with it.
//
// Space: feet at (0, 0), up is negative y, one unit is one art pixel. Original designs.
import { OUTLINE, Pix, type Ramp } from './pixel';
import type { Pose, View } from './cast';

/** A hand-drawn layer: rows of palette letters ('.' empty), placed at (x, y) from its anchor. */
export interface Grid { x: number; y: number; rows: readonly string[] }
/** A layer drawn from the front and from behind. */
export interface Layer { front?: Grid; back?: Grid }

/** One humanoid: body sizes, materials, and its dressing. */
export interface Maker {
  /** Head width and height, body width and height, leg height. */
  dims?: { hw: number; hh: number; bw: number; bh: number; lh: number };
  pal: Record<string, string>;
  skin: Ramp; legs: Ramp; boots: Ramp; arm: Ramp; hand?: Ramp;
  /** Over the head, from its top-left. */
  head?: Layer;
  /** The torso, from its top-left. */
  torso?: Layer;
  /** Behind everything, from the torso's top-left (capes seen from the front). */
  behind?: Layer;
  eyes?: string; noFace?: boolean;
  /** Something held: called for each hand after it is drawn. */
  item?: (P: Pix, hand: 'R' | 'L', x: number, y: number, ang: number, side: number, v: View, p: Pose) => void;
}

const DEF = { hw: 10, hh: 9, bw: 8, bh: 5, lh: 3 };

/** Draws a maker humanoid from a view, in a pose. */
export function maker(P: Pix, M: Maker, v: View, p: Pose) {
  const { hw, hh, bw, bh, lh } = M.dims || DEF;
  const up = Math.round((p.crouch || 0) * 2) + (p.bob || 0);
  const q = v === 'bk3' || v === 'fr3', backOf = v === 'back' || v === 'bk3';
  const rSide = v === 'front' || v === 'fr3' ? -1 : 1;
  const turn = v === 'bk3' ? 1 : v === 'fr3' ? -1 : 0;
  const bx = -bw / 2, by = -(lh + bh) + up, hx = -hw / 2 + turn, hy = by - hh + 1;
  const lay = (L: Layer | undefined, ax: number, ay: number, soft = false) => { const g = L && (backOf ? L.back || L.front : L.front); if (g) P.grid(ax + g.x, ay + g.y, g.rows, M.pal, { soft }); };
  const arm = (side: number) => {
    const hand = side === rSide ? 'R' : 'L', ang = (hand === 'R' ? p.armR : p.armL) ?? 0.2;
    const far = q && side < 0;
    const sx = side * (bw / 2 + 0.5) - (far ? side * 2 : 0), sy = by + 1.5, len = bh - 1.5;
    const x = sx + side * Math.sin(ang) * len, y = sy + Math.cos(ang) * len;
    P.p(M.arm, { flat: true }).c(sx, sy, x, y, 0.9);
    if (hand === 'R' && p.cards && v === 'bk3') cards(P, x, y, side * (ang - 0.4));
    P.p(M.hand || M.skin, { flat: true }).r(x - 1, y - 1, 2, 2);
    M.item?.(P, hand, x, y, ang, side, v, p);
    if (hand === 'R' && p.streak) for (let i = 1; i <= 3; i++) P.dot(x + side * (1 + i * 2), y - 1 - i * 2, '#fff4c0');
  };
  lay(M.behind, bx, by);
  if (q) arm(-1);
  const lw = Math.max(2, Math.round(bw / 3));
  for (const lx of [bx, bx + bw - lw]) {
    P.p(M.legs, { flat: true }).r(lx, -lh + up, lw, Math.max(1, lh - up) - 1);
    P.p(M.boots, { flat: true }).r(lx, -1, lw, 1);
  }
  P.p(M.arm, { flat: true }).box(bx, by, bw, bh);
  lay(M.torso, bx, by);
  if (!q) { arm(-1); arm(1); }
  P.p(M.skin, { flat: true }).box(hx, hy, hw, hh);
  if (v === 'bk3') P.p(M.skin, { flat: true }).r(hx + hw - 1, hy + hh - 5, 1, 2);
  if (!backOf && !M.noFace) face(P, M, v, p, hx, hy, hw, hh);
  lay(M.head, hx, hy, true); // hair and hats meet the face without a line, as in the reference style
  if (q) arm(1);
}

/** Two eyes as in the reference: a white pixel beside a dark pupil, two rows tall. Squint when hurt, shut when out. */
function face(P: Pix, M: Maker, v: View, p: Pose, hx: number, hy: number, hw: number, hh: number) {
  const e = Math.round(hw * 0.2), o = v === 'fr3' ? -1 : 0, y = hy + hh - 4, col = M.eyes || OUTLINE;
  for (const x of [hx + e + o, hx + hw - 2 - e + o]) {
    if (p.ko) P.dot(x, y + 1, col, 2, 1);
    else if (p.hurt) P.dot(x, y + 1, col, 2, 1);
    else if (v === 'fr3') P.dot(x, y, col, 1, 2).dot(x + 1, y, '#ffffff', 1, 2);
    else P.dot(x, y, '#ffffff', 1, 2).dot(x + 1, y, col, 1, 2);
  }
  if (p.hurt || p.open) P.dot(hx + hw / 2 - 1 + o, y + 3, '#6a1a2a', 2, 1);
}

/** A fan of three small cards in the throwing hand. */
function cards(P: Pix, x: number, y: number, tilt: number) {
  for (const k of [-1, 0, 1]) {
    P.save().translate(x, y).rotate(tilt + k * 0.5);
    P.p(['#3a2a40', '#c4bcd8', '#f4f0ff', '#ffffff'], { flat: true }).r(-1, -4, 2, 3); P.dot(-0.5, -3.5, k ? '#2a2040' : '#e03c3c');
    P.restore();
  }
}

/** A playing card's face and its purple back (round 30 looks). */
const CARD_FACE: Ramp = ['#3a2a40', '#c4bcd8', '#f4f0ff', '#ffffff'];
const CARD_BACK: Ramp = ['#22103a', '#5a2a8a', '#8a4ac0', '#c08af0'];
const SPADE = ['...#...', '..###..', '.#####.', '#######', '#######', '...#...', '..###..'];

// ---- Materials ------------------------------------------------------------------------------
export const RAMP = {
  skin: ['#4a2418', '#d98a5f', '#f6be8e', '#ffe0c0'],
  pale: ['#3e2a3a', '#c69aa8', '#f0d4d8', '#fff4f4'],
  tan: ['#4a2010', '#b86a38', '#e09a5a', '#f8c088'],
  steel: ['#1e2236', '#6a7490', '#a8b4cc', '#e0e8f4'],
  dsteel: ['#121420', '#363c58', '#545c7e', '#7e86a8'],
  leather: ['#24120a', '#5a321c', '#8a5630', '#bc8850'],
  black: ['#0e0a16', '#241e34', '#3a3252', '#5a5276'],
  purple: ['#22103a', '#5a2a8a', '#8a4ac0', '#c08af0'],
  green: ['#0e2a1c', '#1e6a3c', '#3aa05a', '#7ad07a'],
  brown: ['#1e0e08', '#4e2a18', '#6a3e22', '#94603a'],
  bone: ['#3a3024', '#a8987a', '#e8e0c4', '#fffbea'],
  ghoul: ['#14200e', '#4a6a2e', '#7aa04a', '#b0d078'],
  rag: ['#141010', '#3a2e2a', '#5a4a40', '#7e6a5a'],
  ogre: ['#14240c', '#3e7a26', '#6ab43e', '#a8e070'],
  blue: ['#0a1430', '#1e3a7a', '#3460c0', '#6a98f0'],
  sea: ['#06201e', '#14524a', '#2a8a78', '#6ad0b8'],
} as const satisfies Record<string, Ramp>;

// ---- The heroes -----------------------------------------------------------------------------
const K = OUTLINE;
export const KNIGHT: Maker = {
  skin: RAMP.skin, legs: RAMP.dsteel, boots: RAMP.leather, arm: RAMP.steel, hand: RAMP.steel, noFace: true,
  pal: { k: K, s: '#a8b4cc', S: '#e0e8f4', d: '#6a7490', r: '#e03c3c', R: '#ff7a6a', o: '#9a2030', g: '#f0b030', y: '#fff080', e: '#ffe9a0', w: '#f4f0ff', b: '#1a1424' },
  head: {
    front: { x: 0, y: -4, rows: [
      '..g.y.g...', '..gggggg..', '....rR....',
      '..sSSSsd..', '.sSSssssd.', 'sSsssssssd', 'skkkkkkkkd', 'skekkkkekd', 'ssssdssssd', 'dsssdsssdd', '.dsdsdsdd.', '..dddddd..'] },
    back: { x: 0, y: -4, rows: [
      '..g.y.g...', '..gggggg..', '....orr...',
      '..sSSSsd..', '.sSSssssd.', 'sSssrsssssd'.slice(0, 10), 'sssssssssd', 'ssssssssdd', 'dsssssssdd', 'dddddddddd', '.dsdsdsdd.', '..dddddd..'] },
  },
  torso: {
    front: { x: 0, y: 0, rows: ['sSwwwwsd', 'sswbbwsd', 'sdbbbbdd', 'ggggbggg', 'dswwwwsd'] },
    back: { x: 0, y: 0, rows: ['sSrrrrsd', 'ssrrrrsd', 'sdrrrrdd', 'gggggggg', 'dsrrrrsd'] },
  },
  /** Round 30: the shield is a giant Ace of Spades; from behind, a card's purple back. */
  item(P, hand, x, y, ang, side, v) {
    if (hand !== 'L') return;
    const backOf = v === 'back' || v === 'bk3', X = Math.round(x - 3 + side * 2), Y = Math.round(y - 9);
    P.p(backOf ? CARD_BACK : CARD_FACE, { flat: true }).r(X, Y, 11, 14, 0.05);
    if (backOf) { P.dot(X + 2, Y + 2, '#f0b030', 7, 1).dot(X + 2, Y + 11, '#f0b030', 7, 1).dot(X + 4, Y + 5, '#f0b030', 3, 4); return; }
    P.dot(X + 1, Y + 1, '#e03c3c', 1, 3).dot(X + 2, Y + 1, '#e03c3c').dot(X + 9, Y + 10, '#e03c3c', 1, 3).dot(X + 8, Y + 12, '#e03c3c');
    SPADE.forEach((row, j) => [...row].forEach((c, i) => { if (c === '#') P.dot(X + 2 + i, Y + 3 + j, '#1a1424'); }));
  },
};

export const ROGUE: Maker = {
  skin: RAMP.skin, legs: RAMP.black, boots: RAMP.leather, arm: RAMP.green, eyes: '#14301e',
  pal: { g: '#3aa05a', G: '#7ad07a', h: '#1e6a3c', m: '#2a2436', l: '#8a5630', L: '#bc8850', b: '#4e2a18', y: '#f0b030', t: '#c8d0e0', r: '#e03c3c', w: '#f4f0ff' },
  head: {
    front: { x: 0, y: -2, rows: ['....gG....', '...gGgh...', '..gGGggh..', '.gGgggggh.', 'gGg....ggh', 'gg......hh', 'gg......hh', 'gg......hh', 'gg......hh', 'ggmmmmmmhh', '.gmmmmmmh.'] },
    back: { x: 0, y: -2, rows: ['....gG....', '...gGgh...', '..gGGggh..', '.gGgggggh.', 'gGgggggghh', 'gggggggghh', 'gggggggghh', 'ggggggghhh', 'hggggghhhh', '.hhhhhhhh.', '..hhhhhh..'] },
  },
  torso: {
    front: { x: 0, y: 0, rows: ['gllLllgh', 'gwlllwlh', 'gbbybbbh', 'gtrrrrth', 'glllllgh'] },
    back: { x: 0, y: 0, rows: ['gGgggggh', 'gggggggh', 'gbbbbbbh', 'gggggghh', 'hghghghh'] },
  },
  /** Round 30: a fan of red-tipped card blades in each hand. */
  item(P, hand, x, y, ang, side, v, p) {
    if (hand === 'R' && p.cards && v === 'bk3') return; // the throwing hand holds the hand of cards instead
    for (const a of [0.45, 0.95, 1.45]) {
      const dx = side * Math.sin(a), dy = -Math.cos(a), ex = x + dx * 7, ey = y - 1 + dy * 7;
      P.p(CARD_FACE, { flat: true }).c(x + dx * 1.5, y - 1 + dy * 1.5, ex, ey, 0.7);
      P.dot(Math.round(ex - 0.5), Math.round(ey - 0.5), '#e03c3c');
    }
  },
};

export const WITCH: Maker = {
  skin: RAMP.pale, legs: RAMP.purple, boots: RAMP.black, arm: RAMP.purple, eyes: '#2a1040',
  pal: { p: '#8a4ac0', P: '#c08af0', q: '#4e2678', y: '#f0b030', Y: '#fff080', n: '#3a2a5a', N: '#5a4688', w: '#e8ecf8', c: '#f4f0ff', r: '#e03c3c' },
  head: {
    front: { x: -1, y: -6, rows: [
      '........p...', '.......pq...', '......pPq.cc', '.....pPpq.cr', '....pPppqqcc', '....yYyyyqcc', 'pPPPpppppppq',
      '.nnNnnnnnnn.', '.nn......nn.', '.nn......nn.', '.nn......nn.', '.nn......nn.', '.nn......nn.', '.nn......nn.', '..n......n..'] },
    back: { x: -1, y: -6, rows: [
      '........p...', '.......pq...', '......pPq...', '.....pPpq...', '....pPppqq..', '....yYyyyq..', 'pPPPpppppppq',
      '.nnNnnnnnnn.', '.nNnnnnnnnn.', '.nnnnnnnnnn.', '.nnnnnnnnnn.', '.nnnnnnnnnn.', '.nnnnnnnnnn.', '..nnnnnnnn..', '..nnnnnnnn..', '...nnnnnn...'] },
  },
  torso: {
    front: { x: 0, y: 0, rows: ['pwwwwwwq', 'ppPppppq', 'yyyyyyyy', 'pPppppqq', 'pppppqqq'] },
    back: { x: 0, y: 0, rows: ['pPppppqq', 'ppppppqq', 'yyyyyyyy', 'pPppppqq', 'pppppqqq'] },
  },
  item(P, hand, x, y) { if (hand === 'L') P.dot(x - 0.5, y - 2.5, '#60d8ff').dot(x - 0.5, y - 3.5, '#d8faff'); },
};

export const BRUTE: Maker = {
  dims: { hw: 10, hh: 8, bw: 10, bh: 6, lh: 3 },
  skin: RAMP.tan, legs: RAMP.leather, boots: RAMP.brown, arm: RAMP.tan, eyes: '#1e0e08',
  pal: { n: '#1e1428', N: '#463462', b: '#3a2010', B: '#5a3418', T: '#e09a5a', U: '#f8c088', V: '#b86a38', l: '#5a321c', L: '#8a5630', f: '#8e6a48', F: '#c09a6a', y: '#f0b030', w: '#f0e8d8', W: '#c8b8a0', o: '#ff8a20', O: '#ffd060' },
  head: {
    front: { x: 0, y: -3, rows: ['....nn....', '....nN....', '...nnnn...', 'wwwwwwwwww', 'WwWwwWwwWw', '......wW..', '..bb..bb..', '..........', '.b......b.', '.bbbbbbbb.', '..bbBbbb..', '...bbbb...'] },
    back: { x: 0, y: -3, rows: ['....nn....', '....nN....', '...nnnn...', 'wwwwwwwwww', 'WwWwwWwwWw', '.Ww.......'] },
  },
  torso: {
    front: { x: 0, y: 0, rows: ['TTTTTTTTTV', 'ToToTTTOTV', 'TooOTTOOOV', 'TToTTTTOTV', 'llllyylllL', 'LlLlLlLlLl'] },
    back: { x: 0, y: 0, rows: ['TTTTTTTTfF', 'TTlTTTTTfF', 'TTTlTTTTTV', 'TTTTlTTTTV', 'llllllllll', 'LlLlLlLlLl'] },
  },
  /** Round 30: broken chain cuffs on both wrists. */
  item(P, hand, x, y) { P.dot(x - 1.5, y - 2, '#8890b4', 3, 1).dot(x + 1.5, y - 1, '#d2d8ee').dot(x + 2.5, y, '#8890b4'); },
};

export const GAMBLER: Maker = {
  skin: RAMP.skin, legs: RAMP.black, boots: RAMP.brown, arm: RAMP.black, eyes: '#1e0e08',
  pal: { h: '#2a2238', H: '#4a4060', r: '#e03c3c', c: '#f4f0ff', n: '#7a4628', N: '#a8683a', m: '#4e2a18', x: '#383050', X: '#585074', z: '#201a2e', w: '#f4f0ff', y: '#f0b030', d: '#f4f0ff', D: '#1a1424', g: '#f0b030' },
  head: {
    front: { x: -1, y: -6, rows: ['..hhhhhhh...', '..hHhhhhh...', '..hHhhhhh...', '..hHhhhhh...', '..rdDrdDr...', '..hhhhhhh...', 'hhhhhhhhhhhh', '.nn......nn.', '.nN......Nn.', '.n........n.', '..ddd.......', '..dDd.......', '..ddd.......', '...g.mmmmm..', '...g........'] },
    back: { x: -1, y: -6, rows: ['..hhhhhhh...', '..hHhhhhh...', '..hHhhhhh...', '..hHhhhhh...', '..rrrrrrr...', '..hhhhhhh...', 'hhhhhhhhhhhh', '.nnnnnnnnnn.', '.nNnnnnnnnn.', '.nnnnnnnnnn.', '.nnnnnnnnnn.', '.nnnnnnnnnn.', '..nnnnnnnn..', '...nnnnnn...'] },
  },
  torso: {
    front: { x: 0, y: 0, rows: ['xXrwwrxz', 'xxrwwrxz', 'xxrryrxz', 'xxrryrxz', 'xzxxxxzz'] },
    back: { x: 0, y: 0, rows: ['xXxxxxxz', 'xxxxxxxz', 'xxxxxxxz', 'xxxzxxxz', 'xzxzxxzz'] },
  },
  /** Round 30: a lucky gold coin flips over the off hand. */
  item(P, hand, x, y, ang, side, v, p) {
    if (hand !== 'L') return;
    const cx = Math.round(x), cy = Math.round(y - 8 - (p.bob ? 1 : 0));
    P.dot(cx - 1, cy - 1, '#b87010', 3, 3).dot(cx, cy - 2, '#b87010').dot(cx, cy + 2, '#b87010').dot(cx - 2, cy, '#b87010').dot(cx + 2, cy, '#b87010');
    P.dot(cx - 1, cy - 1, '#f0ae28', 2, 2).dot(cx, cy, '#fff080');
    P.dot(cx, cy + 4, '#fff4c0').dot(cx, cy + 6, '#fff4c0');
  },
};

// ---- Human-shaped monsters (drawn from the front at 45 degrees) --------------------------------
export const SKELETON: Maker = {
  dims: { hw: 10, hh: 9, bw: 6, bh: 5, lh: 3 },
  skin: RAMP.bone, legs: RAMP.bone, boots: RAMP.bone, arm: RAMP.bone, noFace: true,
  pal: { b: '#e8e0c4', d: '#a8987a', k: K, e: '#ff4030' },
  head: { front: { x: 0, y: 0, rows: ['..........', '..........', '..........', '.kk..kk...', '.ke..ek...', '....k.....', '.dkdkdd...', '..dddd....'] } },
  torso: { front: { x: 0, y: 0, rows: ['bbbbbd', 'kkbkkd', 'bbbbbd', 'kkbkkd', 'dbbbdd'] } },
};

export const GHOUL: Maker = {
  dims: { hw: 10, hh: 8, bw: 8, bh: 5, lh: 3 },
  skin: RAMP.ghoul, legs: RAMP.rag, boots: RAMP.ghoul, arm: RAMP.ghoul, noFace: true,
  pal: { k: K, e: '#e8f040', E: '#fffaa0', r: '#5a4a40', R: '#7e6a5a', t: '#fffbea', m: '#2a1010', g: '#4a6a2e' },
  head: { front: { x: 0, y: -2, rows: ['...r..r...', '..r.rr.r..', '..........', '..........', '..........', '.ee..ee...', '.eE..eE...', '..........', 'mtmtmtm...', '.mmmmm....'] } },
  torso: { front: { x: 0, y: 0, rows: ['.gg.....', '..g..g..', 'rrRrrrRr', 'rRrr.rrr', 'r.rr.r.r'] } },
};

export const OGRE: Maker = {
  dims: { hw: 12, hh: 10, bw: 18, bh: 11, lh: 5 },
  skin: RAMP.ogre, legs: RAMP.ogre, boots: RAMP.ogre, arm: RAMP.ogre, noFace: true,
  pal: { k: K, e: '#ff3a2a', E: '#ffb090', t: '#fffbea', m: '#2a1010', l: '#5a321c', L: '#8a5630', g: '#a8e070', G: '#d0f4a0', d: '#3e7a26' },
  head: { front: { x: 0, y: 0, rows: ['..gggg......', '.gGGg.......', '............', '.dddd..dddd.', '..ee....ee..', '..eE....eE..', '............', '.tmmmmmmmt..', '.tmtmtmtmt..', '..mmmmmmm...'] } },
  torso: { front: { x: 0, y: 0, rows: [
    '..................', '....gGGg..........', '...gGGGGg.........', '...gGGGGg.....d...', '....gGGg.....d....', '..............dd..',
    'llllllllllllllllll', 'lLLlllLLllllLLllll', 'llLlllllLlllllLlll', 'lLllLlllllLlllllLl', 'll.lll..lll..ll.ll'] } },
};

export const WARDEN: Maker = {
  dims: { hw: 14, hh: 12, bw: 18, bh: 12, lh: 6 },
  skin: RAMP.dsteel, legs: RAMP.dsteel, boots: RAMP.steel, arm: RAMP.dsteel, hand: RAMP.steel, noFace: true,
  pal: { k: K, b: '#e8e0c4', B: '#fffbea', o: '#ff7020', O: '#ffd070', s: '#545c7e', S: '#7e86a8', T: '#aab2d4', d: '#363c58', g: '#f0b030', G: '#fff080', u: '#3460c0', U: '#6a98f0', v: '#1e3a7a' },
  head: { front: { x: 0, y: -6, rows: [
    'b............b', 'bB..........Bb', '.bB........Bb.', '..bB......Bb..', '...bb....bb...', '....b....b....',
    '...TTSSSSSss..', '..TSSSSsgsssd.', '.TSSssssgssssd', '.SSsssssgssssd', 'TSsssssssssssd', 'sddddddddddddd',
    'sdoOodddoOoddd', 'sddddddddddddd', 'ssssssssssssdd', 'dsSsSsSsSsSsdd', '.dddddddddddd.', '..dddddddddd..'] } },
  torso: { front: { x: 0, y: 0, rows: [
    'TSSSssssssssssSSsd', 'SSSssssssssssSSssd', 'sSsssTSSSSSTsssssd', 'ssssTSSssssSSssssd', 'dsssSSsssssssSsssd', 'ddssssssggssssssdd',
    'gGgggggggggggggggg', 'vuuUuuuuuuuuuUuuuv', 'vuUuuuuuuuuuuuUuuv', 'vuuuuuuuguuuuuuuuv', 'vuuuuuuuguuuuuuuuv', 'v.vuuv..vuuv..vuuv'] } },
};

/** The Drowned Knight (round 25, map 3's boss): the Gatewarden's armour, sunk and grown over. */
export const DROWNED: Maker = {
  ...WARDEN,
  skin: RAMP.sea, legs: RAMP.sea, boots: RAMP.dsteel, arm: RAMP.sea, hand: RAMP.steel,
  pal: { ...WARDEN.pal, b: '#6ad0b8', B: '#c8fff0', o: '#40f0ff', O: '#e0ffff', s: '#2a6a62', S: '#3a8a80', T: '#6ab8a8', d: '#16403c', u: '#1e6a5a', U: '#4ab090', v: '#0e3a30', g: '#8a9aa0', G: '#c8d4d8' },
};

/** The Bone Colossus (round 25, map 4's boss): an ogre's frame in bone, wider and taller. */
export const COLOSSUS: Maker = {
  ...OGRE,
  dims: { hw: 14, hh: 11, bw: 20, bh: 12, lh: 6 },
  skin: RAMP.bone, legs: RAMP.bone, boots: RAMP.bone, arm: RAMP.bone,
  pal: { ...OGRE.pal, e: '#c060ff', E: '#f0c0ff', g: '#fffbea', G: '#ffffff', d: '#a8987a', l: '#4e2678', L: '#7e44b4', m: '#2a1838' },
};
