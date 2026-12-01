// The cast: five heroes and thirteen monsters, drawn with src/art/pixel.ts.
//
// Heroes: a front view (hero select), a back view (map), and, from behind at 45 degrees on the
// left, an idle, a card throw and a death. Monsters: from the front at 45 degrees on the right
// (facing the hero at the lower left), an idle, an attack and a death.
//
// Every character is drawn by code in its own space (feet at 0, 0; up is negative y), so the same
// rig poses a body for any frame. Original art in a chunky chibi style: big heads, short bodies,
// three-tone materials and dark outlines.
import { flat, OUTLINE, Pix, type Frame, type Ramp } from './pixel';
import { BRUTE, COLOSSUS, DROWNED, GAMBLER, GHOUL, KNIGHT, maker, OGRE, ROGUE, SKELETON, WARDEN, WITCH, type Maker } from './maker';

/** The views a figure is drawn from. bk3 = from behind at 45 degrees; fr3 = from the front at 45 degrees. */
export type View = 'front' | 'back' | 'bk3' | 'fr3';

/** One frame's pose. Every field is optional; a rig reads the ones it understands. */
export interface Pose {
  armR?: number; armL?: number; // arm angles: 0 hangs down, PI/2 points out to the side, PI points up
  lean?: number; dx?: number; drop?: number; crouch?: number; bob?: number; sx?: number; sy?: number;
  cards?: number; streak?: number; spill?: number; // hero throw
  raise?: number; swing?: number; open?: number; flap?: number; // monster attack
  hurt?: number; ko?: number; dissolve?: number; dy?: number; spin?: number;
}

// ---- Palette: bright, saturated materials, each a ramp [line, shadow, base, light] -------------
const R = {
  skin: ['#6e3828', '#c87a58', '#f0b48c', '#ffdcbc'],
  pale: ['#4e3448', '#a88498', '#e2c4cc', '#fff0f0'],
  tan: ['#5a2a14', '#a4602e', '#d8904e', '#f6bc7c'],
  steel: ['#262c48', '#56628a', '#98a6c6', '#e4ecfa'],
  dsteel: ['#16182a', '#33374f', '#545a78', '#868ca8'],
  red: ['#4a0e1e', '#9c1e32', '#d63c44', '#ff7864'],
  gold: ['#5a3008', '#b87010', '#f0ae28', '#fff080'],
  green: ['#102a20', '#1e5a3c', '#36905a', '#78c86e'],
  leather: ['#2a160e', '#5a321c', '#8a5630', '#bc8850'],
  purple: ['#22103a', '#4e2678', '#7e44b4', '#b880ec'],
  white: ['#363a58', '#8890b4', '#d2d8ee', '#ffffff'],
  black: ['#0e0a16', '#201a2e', '#383050', '#585074'],
  brown: ['#24120c', '#4e2a18', '#7a4628', '#a8683a'],
  dhair: ['#140c1e', '#2a1c3e', '#463462', '#6a5890'],
  fur: ['#24160e', '#5a3e2a', '#8e6a48', '#c09a6a'],
  rat: ['#22141a', '#5e3e4a', '#94707a', '#c8a8a8'],
  pink: ['#5a2030', '#c05a6a', '#f090a0', '#ffc8d0'],
  bat: ['#1a0e26', '#3e2458', '#6a4290', '#9a70c4'],
  wing: ['#1a0e26', '#3a1e5a', '#5e3490', '#8a5ac0'],
  slime: ['#0c2e1c', '#1c7a3a', '#46c058', '#a4f088'],
  bone: ['#4a3e2e', '#a8987a', '#e4dcc0', '#fffbea'],
  wood: ['#2a160c', '#5e3418', '#8e5426', '#b87a3a'],
  spider: ['#140c1e', '#4a3466', '#7656a6', '#a888d8'],
  ghoul: ['#1a2614', '#445a32', '#76924e', '#aec67c'],
  rag: ['#1a1414', '#3a2e2a', '#5a4a40', '#7e6a5a'],
  wraith: ['#08080e', '#1a1a2e', '#30304c', '#4e4e74'],
  hound: ['#160808', '#4a1e18', '#7a3826', '#b0603a'],
  ember: ['#5a1000', '#c84010', '#ff8a20', '#ffe060'],
  ogre: ['#1a2c12', '#46722a', '#76aa40', '#b4de6e'],
  stone: ['#1c1c28', '#4e5266', '#80869e', '#b8bed2'],
  moss: ['#122410', '#2a5222', '#4a8236', '#7ab45a'],
  rune: ['#0a3a5a', '#2a8ac0', '#60d8ff', '#d8faff'],
  blue: ['#0e1630', '#22346a', '#3a5aa8', '#6a90e0'],
  robe: ['#140a20', '#2e1844', '#4c2c6a', '#704a92'],
  dragon: ['#1e0808', '#6a1a1e', '#a8303a', '#e0605a'],
  belly: ['#4a2410', '#b8702e', '#f0aa50', '#ffd890'],
  card: ['#3a2a40', '#c4bcd8', '#f4f0ff', '#ffffff'],
} as const satisfies Record<string, Ramp>;
const DARK = '#1a1220', SHINE = '#ffffff';

// ---- Shared bits ---------------------------------------------------------------------------
/** A pair of eyes, or squints when hurt, or crosses when knocked out. */
function eye(P: Pix, x: number, y: number, col: string, p: Pose, w = 2, h = 3) {
  if (p.ko) { P.dot(x, y, DARK).dot(x + 1, y + 1, DARK).dot(x + 2, y + 2, DARK).dot(x + 2, y, DARK).dot(x, y + 2, DARK); return; }
  if (p.hurt) { P.dot(x - 0.5, y + 1, DARK, w + 1, 1); return; }
  P.dot(x, y, col, w, h); if (w > 1 && h > 1 && col === DARK) P.dot(x, y, SHINE);
}
/** A fan of three cards in a hand, turned with the arm. */
function cardFan(P: Pix, x: number, y: number, tilt: number) {
  for (const k of [-1, 0, 1]) {
    P.save().translate(x, y).rotate(tilt + k * 0.42);
    P.p(R.card).r(-1.7, -8, 3.6, 6, 0.1); P.dot(-0.4, -6.6, k === 0 ? '#d63c44' : '#2a2040');
    P.restore();
  }
}

// ---- Monster bits ---------------------------------------------------------------------------
/** A quadruped's leg: hip to foot, bending at the knee. */
function leg4(P: Pix, r: Ramp, x: number, y: number, fx: number, w: number) { P.p(r).c(x, y, x + fx * 0.4, y + (0 - y) * 0.55, w).c(x + fx * 0.4, y + (0 - y) * 0.55, x + fx, -0.8, w * 0.85); }

/** Weapons held at a hand: a shaft along an angle, measured like an arm angle on that side. */
function shaft(P: Pix, r: Ramp, x: number, y: number, ang: number, side: number, back: number, fwd: number, w: number) {
  const dx = side * Math.sin(ang), dy = Math.cos(ang);
  P.p(r).c(x - dx * back, y - dy * back, x + dx * fwd, y + dy * fwd, w);
  return { x: x + dx * fwd, y: y + dy * fwd, dx, dy };
}

/** The skeleton's bow in its far hand: drawn back on the wind-up, an arrow streak on the shot. */
function bow(P: Pix, hand: 'R' | 'L', x: number, y: number, ang: number, side: number, v: View, p: Pose) {
  if (hand !== 'R') return;
  const drawn = (p.raise || 0) > 0.3, shot = (p.swing || 0) > 0.5;
  P.grid(x - 2, y - 5, ['.w', 'w.', 'w.', 'w.', 'w.', 'w.', 'w.', 'w.', '.w'], { w: '#8e5426' });
  const sx = drawn ? x + 3 : x;
  for (let t = -4; t <= 4; t++) P.dot(Math.round(x - 1 + (sx - x + 1) * (1 - Math.abs(t) / 4)), y + t, '#e8e0c4');
  if (drawn && !shot) { P.p(R.wood, { flat: true }).r(x - 3, y, 7, 1); P.dot(x - 4, y, '#a8b4cc'); }
  if (shot) for (let i = 1; i <= 3; i++) P.dot(x - 3 - i * 3, y, '#fff4c0', 2, 1);
}
/** Three bone claws on a ghoul's hand. */
function claws(P: Pix, hand: 'R' | 'L', x: number, y: number, ang: number, side: number) {
  for (let i = -1; i <= 1; i++) P.dot(x + side * Math.sin(ang + i * 0.5) * 2.5, y + Math.cos(ang + i * 0.5) * 2.5, '#fffbea');
}
/** The ogre's club. */
function club(P: Pix, hand: 'R' | 'L', x: number, y: number, ang: number, side: number, v: View, p: Pose) {
  if (hand !== 'L') return;
  const k = shaft(P, R.wood, x, y, p.swing ? ang + 0.2 : ang + 2.2, side, 1, 10, 1.2);
  P.p(R.wood, { tex: 0.2 }).e(k.x, k.y, 3.4, 3.4); P.dot(k.x - 1, k.y - 2, '#b2b6c8').dot(k.x + 1, k.y, '#b2b6c8');
}
/** The Gatewarden's tower shield in the far hand and halberd in the near one. */
function halberd(P: Pix, hand: 'R' | 'L', x: number, y: number, ang: number, side: number, v: View, p: Pose) {
  if (hand === 'R') { P.grid(x - 7, y - 8, ['GggggggG', 'guUuuuug', 'guUgguug', 'guggggug', 'guuggvug', 'guuggvug', 'guuuuvug', '.guuuvg.', '..gvvg..', '...gg...'], { g: '#f0b030', G: '#fff080', u: '#3460c0', U: '#6a98f0', v: '#1e3a7a' }); return; }
  const k = shaft(P, R.wood, x, y, p.swing ? ang + 0.15 : ang + 2.4, side, 4, 20, 0.8);
  P.p(R.steel).poly([k.x, k.y, k.x - k.dy * 6 + k.dx * 2, k.y + k.dx * 6 + k.dy * 2, k.x + k.dx * 6, k.y + k.dy * 6]);
}

// ---- The cast -------------------------------------------------------------------------------
interface Anim { view: View; poses: Pose[] }
/** A character: its canvas, where its feet go on it, how it is drawn, and its animations. */
export interface CastMember {
  name: string; kind: 'hero' | 'monster'; cw: number; ch: number; ax: number; ay: number; scale?: number;
  draw: (P: Pix, v: View, p: Pose, f: number) => void;
  /** Adjusts a pose for this character (a slime squashes instead of leaning). */
  pose?: (anim: string, f: number, p: Pose) => void;
  ground?: (P: Pix, p: Pose) => void;
  anims: Record<string, Anim>;
}

const HERO_IDLE: Pose[] = [{ armR: 0.3, armL: 0.3 }, { armR: 0.36, armL: 0.36, bob: 1 }];
const HERO_THROW: Pose[] = [
  { armR: 0.4, armL: 0.3, cards: 1 },
  { armR: 1.6, armL: 0.5, lean: -0.06, cards: 1 },
  { armR: 2.9, armL: 0.9, lean: -0.14, cards: 1, crouch: 0.3 },
  { armR: 2.2, armL: 0.2, lean: 0.12, streak: 1 },
  { armR: 1.2, armL: 0.1, lean: 0.16 },
  { armR: 0.6, armL: 0.25, lean: 0.05 },
];
const HERO_DIE: Pose[] = [
  { armR: 2.1, armL: 2.1, lean: -0.15, hurt: 1 },
  { armR: 1.2, armL: 1.4, lean: -0.25, crouch: 0.5, hurt: 1 },
  { armR: 0.4, armL: 0.6, lean: 0.1, crouch: 1, hurt: 1 },
  { armR: 0.9, armL: 0.5, lean: 0.75, crouch: 1, hurt: 1 },
  { armR: 1.6, armL: 1.2, lean: 1.35, crouch: 0.6, drop: -5, ko: 1 },
  { armR: 1.7, armL: 1.4, lean: 1.52, crouch: 0.3, drop: -7, ko: 1, spill: 1 },
];
const MON_IDLE: Pose[] = [{}, { bob: 1, flap: 1 }];
const MON_ATTACK: Pose[] = [
  {},
  { lean: 0.1, raise: 0.6, dx: 1, flap: 1 },
  { lean: 0.18, raise: 1, dx: 2, crouch: 0.3 },
  { lean: -0.22, swing: 1, open: 1, dx: -5, flap: 1 },
  { lean: -0.16, swing: 0.8, open: 0.7, dx: -4 },
  { lean: -0.05, swing: 0.2, dx: -1, flap: 1 },
];
const MON_DIE: Pose[] = [
  { lean: 0.16, hurt: 1, dx: 2, open: 1 },
  { lean: 0.3, hurt: 1, dx: 3, crouch: 0.4, open: 1 },
  { lean: 0.6, hurt: 1, dx: 3, crouch: 0.8, drop: 1 },
  { lean: 1.0, hurt: 1, dx: 3, crouch: 1, drop: -2 },
  { lean: 1.4, ko: 1, dx: 3, crouch: 1, drop: -5 },
  { lean: 1.52, ko: 1, dx: 3, crouch: 1, drop: -6, dissolve: 0.3 },
];
const heroAnims = (): Record<string, Anim> => ({
  front: { view: 'front', poses: HERO_IDLE }, back: { view: 'back', poses: [HERO_IDLE[0]] },
  idle: { view: 'bk3', poses: HERO_IDLE }, throw: { view: 'bk3', poses: HERO_THROW }, die: { view: 'bk3', poses: HERO_DIE },
});
const monAnims = (): Record<string, Anim> => ({ idle: { view: 'fr3', poses: MON_IDLE }, attack: { view: 'fr3', poses: MON_ATTACK }, die: { view: 'fr3', poses: MON_DIE } });

const spill = (P: Pix, p: Pose) => {
  if (!p.spill) return;
  [[6, -2, 0.3], [11, -1.5, -0.5], [16, -2, 1.2]].forEach(([x, y, a]) => { P.save().translate(x, y).rotate(a); P.p(R.card, { flat: true }).r(-1, -1.5, 2, 3); P.dot(-0.5, -1, '#d63c44'); P.restore(); });
};
const hero = (name: string, M: Maker): CastMember => ({
  name, kind: 'hero', cw: 40, ch: 34, ax: 14, ay: 28, ground: spill, pose: makerFall(M),
  draw: (P, v, p) => maker(P, M, v, p), anims: heroAnims(),
});
/** A maker figure lies flat on its back for the last death frames, resting on the floor. */
function makerFall(M: Maker) {
  const d = M.dims || { hw: 10, bw: 8 }, half = Math.ceil(Math.max(d.hw, d.bw) / 2);
  return (anim: string, f: number, p: Pose) => {
    if (anim !== 'die') return;
    if (f === 3) { p.lean = 0.8; p.drop = -2; }
    if (f >= 4) { p.lean = Math.PI / 2; p.drop = -half; p.crouch = 0; }
  };
}
/** A human-shaped monster, drawn with the maker and armed by `arms`. */
const brute = (name: string, M: Maker, arms: (p: Pose) => Pose, size: [number, number, number, number]): CastMember => ({
  name, kind: 'monster', cw: size[0], ch: size[1], ax: size[2], ay: size[3], anims: monAnims(), pose: makerFall(M),
  draw: (P, v, p) => maker(P, M, v, { ...p, ...arms(p) }),
});
/** Quadrupeds and blobs fall onto their side instead of their back. */
const lowFall = (anim: string, f: number, p: Pose) => { if (anim === 'die') { p.lean = Math.min(p.lean || 0, 0.25 + f * 0.05); p.sy = 1 - f * 0.07; p.crouch = 0; p.drop = -(p.lean || 0) * 14; } };
/** Big bodies need lifting further when they lie down, so they rest on the floor. */
const heavyFall = (anim: string, f: number, p: Pose) => { if (anim === 'die' && f >= 3) p.drop = (p.drop || 0) - (f - 2) * 3; };
/** Fliers and ghosts: no lean when they die; they drop or fade. */
const floatDie = (fade: boolean) => (anim: string, f: number, p: Pose) => {
  if (anim !== 'die') return;
  p.lean = fade ? 0 : f * 0.5; p.crouch = 0;
  if (fade) { p.dissolve = Math.min(0.92, 0.12 + f * 0.16); p.dy = -f * 2; } else { p.dy = Math.min(16, f * 3.4); p.lean = 0; p.spin = f * 0.55; }
};

/** The heroes and monsters by id. */
export const CAST: Record<string, CastMember> = {
  knight: hero('Ser Brannoc', KNIGHT),
  rogue: hero('Vexa', ROGUE),
  witch: hero('Morwen', WITCH),
  brute: hero('Gorr', BRUTE),
  gambler: hero('Lucky Sal', GAMBLER),

  gnawer: { name: 'Gnawer', kind: 'monster', cw: 76, ch: 44, ax: 36, ay: 40, scale: 0.9, anims: monAnims(), pose: lowFall,
    draw(P, v, p) {
      const rise = p.raise || 0, sw = p.swing || 0, up = p.bob || 0;
      P.p(R.pink).c(13, -6, 20, -8, 1.3).c(20, -8, 24, -15, 1.1).c(24, -15, 22, -20, 0.9);
      leg4(P, R.rat, -6, -6, -1, 2); leg4(P, R.rat, 9, -6, 1, 2);
      P.save().rotate(-0.22 * rise, 8, -4);
      P.p(R.rat, { tex: 0.14 }).e(3, -10 + up, 12, 8.5);
      P.p(R.rat, { soft: true, tone: 3 }).e(-2, -5.5 + up, 6, 2.6);
      for (let i = 0; i < 4; i++) P.p(R.rat, { tone: 1 }).poly([0 + i * 4, -17 + up, 2 + i * 4, -21 + up, 4 + i * 4, -17 + up]);
      const hx = -12 - sw * 4, hy = -12 + up - rise * 2;
      P.p(R.rat).e(hx + 4, hy - 7, 3.6, 4.2); P.p(R.pink, { soft: true }).e(hx + 4, hy - 6.4, 1.8, 2.6);
      P.p(R.rat).e(hx, hy, 7.5, 6.5); P.p(R.rat).e(hx - 6.5, hy + 2, 4.2, 3);
      if (p.open) { P.p(flat('#4a1020')).e(hx - 6, hy + 5, 3.4, 1.8); P.dot(hx - 8, hy + 4, '#fffbea', 1, 2).dot(hx - 5, hy + 4, '#fffbea', 1, 2); }
      else P.dot(hx - 8, hy + 5, '#fffbea', 1, 2).dot(hx - 6, hy + 5, '#fffbea', 1, 2);
      P.dot(hx - 11, hy + 1, '#ff8aa0', 2, 2);
      eye(P, hx - 4, hy - 2, '#ff3a2a', p, 2, 2);
      P.dot(hx - 13, hy + 3, '#c8b0a8', 3, 1);
      P.restore();
      leg4(P, R.rat, -3, -5, -1.5, 2.3); leg4(P, R.rat, 12, -5, 1.2, 2.3);
    } },

  bat: { name: 'Cave Bat', kind: 'monster', scale: 0.62, cw: 64, ch: 60, ax: 32, ay: 56, anims: monAnims(), pose: floatDie(false),
    draw(P, v, p) {
      const by = -28 + (p.bob ? 2 : 0) + (p.swing ? 4 : 0) - (p.raise ? 3 : 0), f = p.flap ? -9 : 5;
      const wing = (s: number) => {
        P.p(R.wing).poly([s * 3, by - 3, s * 23, by - 9 + f, s * 20, by + 3 + f * 0.3, s * 15, by - 1 + f * 0.2, s * 11, by + 5, s * 6, by + 3]);
        P.p(R.bat, { soft: true }).c(s * 3, by - 3, s * 23, by - 9 + f, 0.7).c(s * 9, by - 4 + f * 0.3, s * 15, by - 1 + f * 0.2, 0.5);
      };
      wing(1); wing(-1);
      P.p(R.bat).e(0, by, 6, 7.5); P.p(R.bat, { soft: true, tone: 3 }).e(-1, by + 1, 3.4, 4.6);
      P.p(R.bat).c(-2, by + 7, -3, by + 10, 1).c(2, by + 7, 3, by + 10, 1);
      const hx = -2 - (p.swing ? 3 : 0), hy = by - 10;
      P.p(R.bat).poly([hx - 6, hy - 2, hx - 5, hy - 10, hx - 1, hy - 3]).poly([hx + 2, hy - 3, hx + 5, hy - 10, hx + 6, hy - 1]);
      P.p(R.bat).e(hx, hy, 6.5, 5.6);
      eye(P, hx - 5, hy - 1, '#ffd040', p, 2, 2); eye(P, hx - 1, hy - 1, '#ffd040', p, 2, 2);
      if (p.open) P.dot(hx - 4, hy + 3, '#4a1020', 4, 2);
      P.dot(hx - 4, hy + 3, '#fffbea', 1, 2).dot(hx - 1, hy + 3, '#fffbea', 1, 2);
    } },

  slime: { name: 'Bog Slime', kind: 'monster', scale: 0.78, cw: 60, ch: 42, ax: 28, ay: 38, anims: monAnims(),
    pose(anim, f, p) {
      p.lean = 0;
      if (anim === 'idle' && f) { p.sx = 1.05; p.sy = 0.95; }
      if (anim === 'attack') { const k = [[1, 1], [1.12, 0.86], [1.2, 0.78], [0.86, 1.16], [0.92, 1.08], [1, 1]][f]; p.sx = k[0]; p.sy = k[1]; }
      if (anim === 'die') { p.sx = 1 + f * 0.12; p.sy = Math.max(0.2, 1 - f * 0.16); p.dx = 0; p.crouch = 0; p.drop = 0; p.dissolve = f >= 4 ? (f - 3) * 0.2 : 0; }
    },
    draw(P, v, p) {
      P.p(R.slime).e(0, -9, 14.5, 9.5); P.p(R.slime).e(-1, -15, 9, 7);
      P.p(R.slime, { soft: true, tone: 1 }).e(11, -1.5, 2.2, 1.6).e(-12, -1.2, 1.8, 1.4);
      P.p(R.slime, { soft: true, tone: 3 }).e(-6, -18, 2.6, 1.6); P.dot(-9, -16, SHINE);
      P.p(R.white).e(-7, -11, 3, 3.6); P.p(R.white).e(1, -11, 3, 3.6);
      if (p.ko || p.hurt) { eye(P, -9, -12, DARK, p, 3, 1); eye(P, -1, -12, DARK, p, 3, 1); }
      else { P.dot(-9, -11, DARK, 2, 2).dot(-1, -11, DARK, 2, 2); }
      P.p(flat('#0c2e1c')).e(-3, -4.5, 4, p.open ? 2.4 : 1);
      P.dot(14, -16, '#a4f088').dot(-14, -10, '#a4f088');
    } },

  skeleton: brute('Bone Archer', { ...SKELETON, item: bow }, p => {
    const drawn = (p.raise || 0) > 0.3, shot = (p.swing || 0) > 0.5;
    return { armR: drawn || shot ? 1.55 : 0.5, armL: drawn ? 1.6 : shot ? 1.2 : 0.3 };
  }, [52, 36, 24, 30]),
  ghoul: brute('Ghoul', { ...GHOUL, item: claws }, p => ({ armL: p.swing ? 1.3 : 0.5 + (p.raise || 0) * 2.2, armR: p.swing ? 2 * Math.PI - 1.4 : 0.4 + (p.raise || 0) * 2.6 }), [52, 36, 24, 30]),
  ogre: brute('Crypt Ogre', { ...OGRE, item: club }, p => ({ armL: p.swing ? 2 * Math.PI - 1.1 : p.raise ? Math.PI + 0.5 * p.raise : 0.5, armR: 0.4 + (p.raise || 0) * 0.6 }), [96, 62, 38, 54]),
  warden: brute('The Gatewarden', { ...WARDEN, item: halberd }, p => ({ armL: p.swing ? 2 * Math.PI - 1.2 : p.raise ? Math.PI + 0.4 * p.raise : 0.6, armR: 1.0 + (p.raise || 0) * 0.3 }), [120, 76, 44, 66]),
  drowned: brute('The Drowned Knight', { ...DROWNED, item: halberd }, p => ({ armL: p.swing ? 2 * Math.PI - 1.2 : p.raise ? Math.PI + 0.4 * p.raise : 0.6, armR: 1.0 + (p.raise || 0) * 0.3 }), [120, 76, 44, 66]),
  colossus: brute('The Bone Colossus', { ...COLOSSUS, item: club }, p => ({ armL: p.swing ? 2 * Math.PI - 1.1 : p.raise ? Math.PI + 0.5 * p.raise : 0.5, armR: 0.4 + (p.raise || 0) * 0.6 }), [120, 76, 44, 66]),
  spider: { name: 'Web Mother', kind: 'monster', scale: 0.82, cw: 76, ch: 46, ax: 34, ay: 42, anims: monAnims(), pose: lowFall,
    draw(P, v, p) {
      const rise = p.raise || 0, sw = p.swing || 0, up = p.bob || 0;
      const legs = (side: number, r: Ramp) => {
        for (let i = 0; i < 4; i++) {
          const hx = -4 + i * 3, hy = -10 + up, lift = i === 0 ? rise * 10 - sw * 2 : 0, reach = i === 0 ? -sw * 6 : 0;
          const kx = hx + (i < 2 ? -6 : 6) + side * 2, ky = hy - 9 - lift, fx = hx + (i < 2 ? -14 + i * 4 : 6 + i * 3) + side * 3 + reach, fy = -0.8 - lift * 1.2;
          P.p(r).c(hx, hy, kx, ky, 1.5).c(kx, ky, fx, fy, 1.2);
        }
      };
      legs(1, R.spider);
      P.p(R.spider, { tex: 0.1 }).e(12, -13 + up, 12, 9.5);
      P.p(R.red, { soft: true }).poly([10, -20 + up, 15, -20 + up, 12.5, -15 + up]).poly([12.5, -15 + up, 10, -10 + up, 15, -10 + up]);
      P.p(R.spider).e(-5, -10 + up - rise * 2, 7.4, 6.4);
      const ex = -9, ey = -13 + up - rise * 2;
      if (p.ko || p.hurt) { eye(P, ex, ey, DARK, p, 2, 1); eye(P, ex + 4, ey, DARK, p, 2, 1); }
      else { P.dot(ex, ey, '#ff3030', 2, 2).dot(ex + 4, ey, '#ff3030', 2, 2).dot(ex + 1, ey - 3, '#ff3030').dot(ex + 4, ey - 3, '#ff3030'); P.dot(ex, ey, SHINE); }
      P.p(R.bone).poly([ex - 1, ey + 5, ex + 1, ey + 5, ex - 1 - (p.open ? 2 : 0), ey + 9]).poly([ex + 3, ey + 5, ex + 5, ey + 5, ex + 4 + (p.open ? 1 : 0), ey + 9]);
      legs(-1, R.spider);
    } },

  wraith: { name: 'Wraith', kind: 'monster', scale: 0.62, cw: 64, ch: 62, ax: 30, ay: 58, anims: monAnims(), pose: floatDie(true),
    draw(P, v, p) {
      const y0 = -6 - (p.bob ? 2 : 0), r = p.raise || 0, s = p.swing || 0;
      const claw = (x: number, y: number, a: number) => { P.p(R.pale).c(x, y, x + Math.cos(a) * 9, y + Math.sin(a) * 9, 1.4); for (let i = -1; i <= 1; i++) P.p(R.pale).c(x + Math.cos(a) * 9, y + Math.sin(a) * 9, x + Math.cos(a + i * 0.4) * 13, y + Math.sin(a + i * 0.4) * 13, 0.5); };
      claw(7, y0 - 24, s ? Math.PI * 0.9 : -0.6 - r * 1.6);
      P.p(R.wraith).poly([0, y0 - 40, 10, y0 - 30, 13, y0 - 10, 16, y0, 11, y0 - 4, 8, y0 + 3, 4, y0 - 3, 0, y0 + 4, -4, y0 - 3, -8, y0 + 3, -11, y0 - 4, -14, y0, -12, y0 - 14, -10, y0 - 30]);
      P.p(R.wraith, { soft: true, tone: 3 }).c(-6, y0 - 28, -9, y0 - 8, 0.8);
      P.p(R.wraith).e(-1, y0 - 31, 9.5, 9);
      P.p(flat('#06060a')).e(-4, y0 - 29, 6.4, 6.6);
      if (p.ko) eye(P, -7, y0 - 31, '#8ae8ff', p); else { P.dot(-8, y0 - 31, '#8ae8ff', 2, 2).dot(-3, y0 - 31, '#8ae8ff', 2, 2); if (p.open) P.dot(-6, y0 - 26, '#30304c', 3, 2); }
      claw(-9, y0 - 22, s ? Math.PI * 0.85 : Math.PI + 0.5 + r * 1.2);
    } },

  hound: { name: 'Ash Hound', kind: 'monster', cw: 90, ch: 54, ax: 44, ay: 50, scale: 0.82, anims: monAnims(), pose: lowFall,
    draw(P, v, p) {
      const rise = p.raise || 0, sw = p.swing || 0, up = p.bob || 0;
      P.p(R.hound).c(15, -14 + up, 22, -20, 2.2).e(23, -22, 3, 3.6);
      P.p(R.ember, { soft: true }).e(24, -24, 1.4, 1.6);
      leg4(P, R.black, -8, -9, -1, 2); leg4(P, R.black, 10, -9, 1, 2);
      P.save().rotate(-0.2 * rise, 10, -6);
      P.p(R.hound, { tex: 0.14 }).e(3, -14 + up, 13, 7.5);
      for (let i = 0; i < 5; i++) P.p(R.black).poly([-6 + i * 4, -19 + up, -4 + i * 4, -25 + up - (i % 2), -2 + i * 4, -19 + up]);
      for (let i = 0; i < 3; i++) P.p(R.ember, { soft: true }).r(-1 + i * 5, -14 + up, 1.5, 4, 0.1);
      const hx = -12 - sw * 5, hy = -18 + up - rise * 2;
      P.p(R.hound).poly([hx + 1, hy - 4, hx + 3, hy - 12, hx + 6, hy - 3]);
      P.p(R.hound).e(hx, hy, 7, 6);
      P.p(R.hound).poly([hx - 4, hy - 1, hx - 13, hy + 1, hx - 12, hy + 4, hx - 3, hy + 4]);
      if (p.open) { P.p(R.hound).poly([hx - 3, hy + 4, hx - 12, hy + 7, hx - 3, hy + 7]); P.p(flat('#4a0a08')).r(hx - 11, hy + 4, 8, 2, 0.1); }
      P.dot(hx - 13, hy + 1, DARK, 2, 2);
      P.dot(hx - 10, hy + 4, '#fffbea').dot(hx - 7, hy + 4, '#fffbea');
      eye(P, hx - 4, hy - 2, '#ffb030', p, 2, 2);
      P.restore();
      leg4(P, R.hound, -5, -8, -2 - sw * 3, 2.3); leg4(P, R.hound, 13, -8, 1.5, 2.3);
    } },

  golem: { name: 'Rune Golem', kind: 'monster', cw: 116, ch: 80, ax: 40, ay: 68, scale: 0.6, anims: monAnims(), pose: heavyFall,
    draw(P, v, p) {
      const r = p.raise || 0, s = p.swing || 0, up = (p.bob || 0) + (p.crouch || 0) * 3;
      const arm = (side: number, shade: Ramp) => {
        const sx = side * 15, sy = -38 + up, a = s ? (side < 0 ? -0.9 : -0.6) : r ? Math.PI * 0.85 * side : side * 0.12;
        P.save().translate(sx, sy).rotate(side < 0 ? -a * (s ? -1 : 1) : a);
        P.p(shade).r(-4.5, -3, 9, 14, 0.5); P.p(shade).r(-6, 10, 12, 10, 0.5);
        if (side > 0) P.p(R.rune, { soft: true }).r(-1, 4, 2, 4, 0.1);
        P.restore();
      };
      arm(-1, R.stone);
      P.p(R.stone).r(-11, -14, 9, 14, 0.5).r(3, -14, 9, 14, 0.5);
      P.p(R.stone, { tex: 0.12 }).r(-15, -44 + up, 30, 30, 0.45);
      P.p(R.moss, { soft: true }).e(-9, -42 + up, 5, 2.4).e(10, -20 + up, 3, 1.6);
      P.p(R.rune, { soft: true }).r(-1.5, -38 + up, 3, 14, 0.1).r(-6, -33 + up, 12, 3, 0.1);
      P.p(R.stone).r(-10, -56 + up, 18, 14, 0.45);
      if (p.ko) eye(P, -8, -51 + up, '#60d8ff', p); else P.dot(-8, -51 + up, '#60d8ff', 4, 2).dot(-1, -51 + up, '#60d8ff', 3, 2);
      if (p.open) P.dot(-6, -46 + up, '#0a3a5a', 6, 1);
      arm(1, R.stone);
    } },

  matron: { name: 'The Hollow Matron', kind: 'monster', cw: 104, ch: 92, ax: 50, ay: 86, scale: 0.54, anims: monAnims(), pose: floatDie(true),
    draw(P, v, p) {
      const r = p.raise || 0, s = p.swing || 0, y0 = -4 - (p.bob ? 2 : 0);
      const arms = (side: number) => {
        for (let i = 0; i < 3; i++) {
          const sx = side * 6, sy = y0 - 46 + i * 7, a = (side < 0 ? Math.PI : 0) + side * (-0.5 + i * 0.5) - (r ? side * 0.8 : 0) + (s && side < 0 ? 0.6 : 0) + (s && side > 0 ? 2.2 : 0);
          const ex = sx + Math.cos(a) * 14, ey = sy + Math.sin(a) * 14;
          P.p(R.pale).c(sx, sy, ex, ey, 1.2);
          for (let k = -1; k <= 1; k++) P.p(R.pale).c(ex, ey, ex + Math.cos(a + k * 0.5) * 4, ey + Math.sin(a + k * 0.5) * 4, 0.5);
        }
      };
      arms(1);
      P.p(R.robe).poly([-6, y0 - 50, 6, y0 - 50, 20, y0 - 2, 14, y0 - 5, 10, y0 + 1, 4, y0 - 4, -2, y0 + 1, -8, y0 - 4, -13, y0 + 1, -18, y0 - 3]);
      P.p(R.purple, { soft: true }).poly([-3, y0 - 44, 3, y0 - 44, 8, y0 - 6, -8, y0 - 6]);
      P.p(R.gold, { soft: true }).r(-7, y0 - 40, 14, 1.6, 0.1);
      P.p(R.pale).e(-1, y0 - 56, 7.5, 9);
      if (p.ko) P.dot(-5, y0 - 57, OUTLINE).dot(1, y0 - 57, OUTLINE);
      else P.dot(-5, y0 - 59, '#c080ff').dot(-5, y0 - 57, '#c080ff').dot(1, y0 - 59, '#c080ff').dot(1, y0 - 57, '#c080ff');
      P.dot(-2, y0 - 51, '#0a0610').dot(0, y0 - 51, '#0a0610');
      P.p(R.gold).poly([-8, y0 - 63, -7, y0 - 71, -4, y0 - 66, -1, y0 - 74, 2, y0 - 66, 5, y0 - 71, 6, y0 - 63]);
      P.dot(-2, y0 - 68, '#d63c44', 2, 2);
      arms(-1);
    } },

  wyrm: { name: 'The Ashen Wyrm', kind: 'monster', cw: 140, ch: 90, ax: 78, ay: 84, scale: 0.66, anims: monAnims(), pose: lowFall,
    draw(P, v, p) {
      const r = p.raise || 0, s = p.swing || 0, up = p.bob || 0, fl = p.flap ? -4 : 0;
      P.p(R.wing).poly([8, -40 + up, 40, -64 + fl, 44, -40, 36, -46, 32, -34, 26, -40, 20, -28]);
      P.p(R.dragon).c(18, -12, 32, -10, 4).c(32, -10, 42, -18, 3).c(42, -18, 46, -28, 2);
      P.p(R.bone).poly([45, -27, 50, -36, 49, -25]);
      P.p(R.dragon).c(10, -16, 12, -1, 3.5);
      P.p(R.dragon, { tex: 0.12 }).e(6, -24 + up, 17, 13);
      P.p(R.belly, { soft: true }).e(0, -18 + up, 10, 7);
      for (let i = 0; i < 4; i++) P.p(R.belly, { soft: true, tone: 1 }).r(-8 + i * 4, -22 + up, 0.8, 9, 0.1);
      for (let i = 0; i < 5; i++) P.p(R.bone).poly([-2 + i * 6, -36 + up, 1 + i * 6, -42 + up, 4 + i * 6, -36 + up]);
      const hx = -20 - s * 6, hy = -44 + up - r * 4;
      P.p(R.dragon).c(-4, -30 + up, hx + 4, hy + 4, 5);
      P.p(R.bone).poly([hx + 2, hy - 5, hx + 12, hy - 16, hx + 7, hy - 3]).poly([hx - 3, hy - 6, hx, hy - 15, hx + 2, hy - 5]);
      P.p(R.dragon).e(hx, hy, 8, 7);
      P.p(R.dragon).poly([hx - 4, hy - 3, hx - 17, hy, hx - 16, hy + 3, hx - 3, hy + 3]);
      const jaw = p.open ? 5 : 1.5;
      P.p(R.dragon).poly([hx - 3, hy + 3, hx - 15, hy + 3 + jaw, hx - 3, hy + 6 + jaw]);
      if (p.open) { P.p(R.ember, { soft: true }).r(hx - 14, hy + 3, 11, jaw, 0.2); }
      for (let i = 0; i < 4; i++) P.dot(hx - 14 + i * 3, hy + 3, '#fffbea', 1, 2);
      P.dot(hx - 16, hy, DARK, 2, 1);
      eye(P, hx - 3, hy - 3, '#ffcc30', p, 3, 2);
      if (s > 0.5 && !p.hurt) {
        P.p(R.ember).poly([hx - 16, hy + 4, hx - 38, hy + 1, hx - 46, hy + 10, hx - 36, hy + 18, hx - 14, hy + 9]);
        P.p(R.ember, { soft: true, tone: 3 }).poly([hx - 16, hy + 5, hx - 32, hy + 6, hx - 36, hy + 11, hx - 16, hy + 8]);
      }
      P.p(R.dragon).c(-6, -14 + up, -9 - s * 3, -1, 3.2); P.p(R.bone).dot(-13 - s * 3, -2, '#fffbea', 2, 1);
      P.p(R.wing).poly([2, -36 + up, 22, -60 + fl, 26, -38, 18, -42, 14, -30, 8, -34]);
      P.p(R.dragon, { soft: true }).c(2, -36 + up, 22, -60 + fl, 0.8);
    } },
};

/** The ids of the heroes and of the monsters, in the game's order. */
export const HERO_IDS = ['knight', 'rogue', 'witch', 'brute', 'gambler'];
export const MONSTER_IDS = ['gnawer', 'bat', 'slime', 'skeleton', 'spider', 'ghoul', 'wraith', 'hound', 'ogre', 'golem', 'warden', 'matron', 'drowned', 'colossus', 'wyrm'];

/** Empty space around every frame, so a pose never pushes the figure off its canvas. */
const MARGIN = 6;

/** Renders one frame of one animation of a character. */
export function renderFrame(id: string, anim: string, f: number): Frame {
  const d = CAST[id], a = d.anims[anim], p: Pose = { ...a.poses[f] };
  d.pose?.(anim, f, p);
  const ax = d.ax + MARGIN, ay = d.ay + MARGIN, P = new Pix(d.cw + MARGIN * 2, d.ch + MARGIN * 2).translate(ax, ay);
  d.ground?.(P, p);
  const k = d.scale || 1;
  P.translate(p.dx || 0, (p.drop || 0) * k + (p.dy || 0)).rotate(p.lean || 0).rotate(p.spin || 0, 0, -28 * k).scale((p.sx || 1) * k, (p.sy || 1) * k);
  d.draw(P, a.view, p, f);
  return P.finish(ax, ay, p.dissolve || 0);
}

/** How many frames an animation has. */
export const frameCount = (id: string, anim: string) => CAST[id].anims[anim].poses.length;
export { OUTLINE };
