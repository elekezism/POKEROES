// Round 31: the five new bosses and five new map monsters, drawn with the pixel rasteriser.
// Each draw reads the monster pose fields (bob, raise, swing, open, hurt, ko) for its idle, attack and
// death frames. Approved concepts: design/concepts/round31-bosses.png, round31-monsters.png.
// Design: docs/designs/content-expansion.md (section 3).
import { OUTLINE, type Pix, type Ramp } from './pixel';
import type { Pose, View } from './cast';

const K = OUTLINE;
const CARD: Ramp = ['#3a2a40', '#c4bcd8', '#f4f0ff', '#ffffff'];
const BACK: Ramp = ['#22103a', '#5a2a8a', '#8a4ac0', '#c08af0'];
const GOLD: Ramp = ['#5a3008', '#b87010', '#f0ae28', '#fff080'];
const BRASS: Ramp = ['#3a2208', '#8a5a18', '#c89030', '#f4d070'];
const COPPER: Ramp = ['#3a1408', '#7a3418', '#b05a30', '#e08a58'];
const IRON: Ramp = ['#121420', '#2a2e42', '#454a64', '#6a7090'];
const SKIN: Ramp = ['#4a2a1a', '#a8684a', '#d89a70', '#f8c8a0'];
const SHIRT: Ramp = ['#3a3440', '#a8a4b8', '#e4e0ec', '#ffffff'];
const RED: Ramp = ['#3a0a10', '#8a1a24', '#c8303a', '#f06a6a'];
const BLACK: Ramp = ['#08060c', '#1a1624', '#2e2a3c', '#4a4660'];
const FELT: Ramp = ['#06200e', '#0e5a26', '#1e8a3c', '#4ac060'];
const PURP: Ramp = ['#1a0a2a', '#4a2278', '#7a44b4', '#b080ec'];
const BONE: Ramp = ['#3a3024', '#a8987a', '#e8e0c4', '#fffbea'];
const ROBE: Ramp = ['#060c08', '#142418', '#24402a', '#3a6040'];
const ROT: Ramp = ['#0e1a06', '#3a5a14', '#6a8a24', '#a8c048'];
const VOID: Ramp = ['#02020a', '#0a0a24', '#161a44', '#2a3070'];
const WOOD: Ramp = ['#24120a', '#5a321c', '#8a5630', '#bc8850'];

/** A small playing card, rotated by a, with a suit pip of colour pip. */
function card(P: Pix, x: number, y: number, a: number, pip = '#e03c3c', back = false, w = 4, h = 6) {
  P.save().translate(x, y).rotate(a);
  P.p(back ? BACK : CARD, { flat: true }).r(-w / 2, -h / 2, w, h, 0.1);
  P.dot(-0.5, -1, back ? '#f0b030' : pip, 1, 2);
  P.restore();
}
/** A stack of n casino chips. */
function chips(P: Pix, x: number, y: number, n: number, col: string, rx = 4) {
  for (let k = 0; k < n; k++) { P.p([K, '#1a1424', col, '#ffffff'] as Ramp, { flat: true }).e(x, y - k * 2, rx, 1.6); P.dot(x - 1, y - k * 2 - 1, '#ffffff'); }
}
/** Eyes: open dots, or crosses when knocked out. */
function eyes(P: Pix, pts: [number, number][], col: string, ko?: number) {
  for (const [x, y] of pts) {
    if (ko) P.dot(x - 1, y - 1, col).dot(x + 1, y - 1, col).dot(x, y, col).dot(x - 1, y + 1, col).dot(x + 1, y + 1, col);
    else P.dot(x - 1, y - 1, col, 2, 2);
  }
}

// ---- Bosses ---------------------------------------------------------------------------------
/** The Pit Boss, Keeper of the Cut: a bouncer in a red waistcoat and dealer's eyeshade. He raises a fist of chips and brings it down. */
export function pitBoss(P: Pix, _v: View, p: Pose) {
  const up = p.bob || 0, r = p.raise || 0, sw = p.swing || 0;
  P.p(BLACK).c(-9, -16, -10, -3, 4.5).c(9, -16, 10, -3, 4.5);
  P.p(BLACK, { tone: 1 }).e(-11, -1.5, 6, 2.5).e(11, -1.5, 6, 2.5);
  // the fist of chips (screen left) rises on raise and slams forward on swing
  const fx = -28 - sw * 4, fy = -24 + up - r * 22 + sw * 8;
  P.p(SHIRT).c(-20, -46 + up, fx + 2, fy - 2, 5.5);
  P.p(SHIRT).c(20, -46 + up, 27, -28 + up, 5.5);
  P.p(SHIRT).e(0, -36 + up, 22, 21);
  P.p(RED, { tex: 0.06 }).poly([-21, -42 + up, -6, -54 + up, 0, -30 + up, 6, -54 + up, 21, -42 + up, 19, -18, -19, -18]);
  P.p(BLACK).r(-20, -20, 40, 5, 0.2);
  for (const y of [-40, -33, -26]) P.dot(-1, y + up, '#f0b030', 2, 2);
  P.p(GOLD, { flat: true }).arc(6, -34 + up, 7, 0.2, 1.9, 0.5);
  P.p(BLACK).poly([-6, -56 + up, 0, -53 + up, 6, -56 + up, 6, -50 + up, 0, -53 + up, -6, -50 + up]);
  const hy = up + (p.hurt ? 1 : 0);
  P.p(SKIN).e(0, -61 + hy, 11, 11);
  P.p(['#06301a', '#1e8a4a', '#3ac070', '#9af0b0'] as Ramp, { soft: true }).poly([-13, -68 + hy, 13, -68 + hy, 15, -64 + hy, -15, -64 + hy]);
  P.p(FELT).r(-10, -73 + hy, 20, 5, 0.3);
  P.dot(-7, -62 + hy, '#1a0e08', 4, 1).dot(3, -62 + hy, '#1a0e08', 4, 1);
  if (p.ko) eyes(P, [[-5, -59 + hy], [5, -59 + hy]], '#1a0e08', 1);
  else P.dot(-6, -60 + hy, '#ffffff', 2, 2).dot(4, -60 + hy, '#ffffff', 2, 2).dot(-5, -60 + hy, '#1a0e08').dot(5, -60 + hy, '#1a0e08');
  P.p(['#2a1a14', '#5a3a2a', '#6a4a36', '#7a5a44'] as Ramp, { flat: true }).r(-8, -55 + hy, 16, 4, 0.4);
  if (!p.ko) {
    P.p(['#2a1408', '#6a3a18', '#9a5a28', '#c88a48'] as Ramp).c(4, -55 + hy, 13, -53 + hy, 1.1);
    P.dot(14, -54 + hy, r || sw ? '#ffd050' : '#ff6020', 2, 2);
    for (const [x, y] of [[16, -58], [18, -62], [17, -66]]) P.dot(x, y + hy - (p.bob ? 1 : 0), '#c8c4d8');
  }
  P.p(SKIN).e(fx, fy, 5, 4);
  chips(P, fx, fy - 4, 5, '#e03c3c', 5);
  P.p(SKIN).e(28, -26 + up, 4.5, 4);
  for (const [a, pip] of [[-0.6, '#e03c3c'], [-0.2, '#1a1424'], [0.2, '#e03c3c'], [0.6, '#1a1424']] as [number, string][]) card(P, 29 + Math.sin(a) * 6, -34 + up - Math.cos(a) * 4, a, pip, false, 5, 8);
}

/** The Hanged Jester, Lord of Misrule: a puppet on strings. It sways, kicks on attack, and its strings snap when it dies. */
export function jester(P: Pix, _v: View, p: Pose) {
  const sway = (p.bob ? 1.5 : 0) + (p.raise || 0) * 3 - (p.swing || 0) * 4, cut = !!p.hurt || !!p.ko;
  const y0 = -10 + (p.raise || 0) * -3;
  if (!cut) {
    P.p(WOOD).c(-22, -92, 22, -92, 1.6).c(0, -98, 0, -86, 1.4);
    const STR: Ramp = ['#7a7488', '#a8a4b8', '#d0ccdc', '#ffffff'];
    for (const [x0, x1, y1] of [[-22, -22 + sway, y0 - 34], [22, 20 + sway, y0 - 28], [0, sway, y0 - 68], [-10, -8 + sway, y0 - 6], [10, 9 + sway, y0 - 4]]) P.p(STR, { flat: true }).c(x0, -92, x1, y1, 0.3);
  }
  P.save().translate(sway, 0);
  const kick = (p.swing || 0) * 6;
  P.p(PURP).c(-5, y0 - 26, -8 - kick, y0 - 6 - kick, 3);
  P.p(GOLD).c(5, y0 - 26, 9, y0 - 4, 3);
  P.p(PURP, { tone: 1 }).poly([-11 - kick, y0 - 7 - kick, -4 - kick, y0 - 7 - kick, -4 - kick, y0 - 3 - kick, -14 - kick, y0 - 4 - kick, -15 - kick, y0 - 8 - kick]);
  P.p(GOLD, { tone: 1 }).poly([6, y0 - 5, 13, y0 - 5, 16, y0 - 7, 15, y0 - 2, 6, y0 - 1]);
  P.dot(-15 - kick, y0 - 9 - kick, '#ffe070', 2, 2).dot(16, y0 - 8, '#ffe070', 2, 2);
  P.p(PURP).poly([-11, y0 - 50, 11, y0 - 50, 9, y0 - 24, -9, y0 - 24]);
  for (const [x, y, c] of [[-6, -46, GOLD], [4, -40, GOLD], [-4, -34, GOLD], [5, -28, RED], [-7, -40, RED]] as [number, number, Ramp][]) P.p(c, { flat: true }).poly([x, y0 + y + 3, x + 3, y0 + y + 7, x, y0 + y + 11, x - 3, y0 + y + 7]);
  for (let i = -3; i <= 3; i++) P.p(SHIRT).e(i * 4, y0 - 52, 3, 2.5);
  const armUp = cut ? 14 : 0;
  P.p(GOLD).c(-10, y0 - 48, -21, y0 - 36 + armUp, 2.6);
  P.p(PURP).c(10, y0 - 48, 19, y0 - 30 + armUp, 2.6);
  P.p(SHIRT).e(-22, y0 - 34 + armUp, 2.5, 2.5).e(20, y0 - 28 + armUp, 2.5, 2.5);
  P.p(SHIRT).poly([-8, y0 - 70, 0, y0 - 71, 0, y0 - 54, -6, y0 - 55, -9, y0 - 62]);
  P.p(BLACK).poly([0, y0 - 71, 8, y0 - 70, 9, y0 - 62, 6, y0 - 55, 0, y0 - 54]);
  if (p.ko) eyes(P, [[-4, -64 + y0], [4, -64 + y0]], '#1a1424', 1);
  else P.dot(-5, y0 - 65, '#1a1424', 2, 2).dot(3, y0 - 65, p.raise || p.swing ? '#ffffff' : '#ff4060', 2, 2);
  P.p(RED, { flat: true }).arc(-3, y0 - 62, 3, 0.4, 2.6, 0.5);
  P.p(['#0a0a10', '#c8c4d8', '#e4e0ec', '#ffffff'] as Ramp, { flat: true }).arc(4, y0 - 57, 3, 3.6, 5.8, 0.5);
  P.dot(-6, y0 - 60, '#e0405a').dot(5, y0 - 63, '#a8c8ff').dot(5, y0 - 61, '#a8c8ff');
  P.p(RED).poly([-9, y0 - 70, -20, y0 - 82, -4, y0 - 75]);
  P.p(PURP).poly([-4, y0 - 72, 0, y0 - 88, 4, y0 - 72]);
  P.p(GOLD).poly([4, y0 - 75, 20, y0 - 80, 9, y0 - 70]);
  for (const [x, y] of [[-21, -83], [0, -89], [21, -81]]) { P.p(GOLD).e(x, y0 + y + 10, 2.2, 2.2); P.dot(x - 1, y0 + y + 9, '#fff8c0'); }
  P.restore();
}

/** The Clockwork Croupier, Dealer of the Hours: four brass arms; it raises them and flings cards on attack. Its clock hands turn. */
export function croupier(P: Pix, _v: View, p: Pose, f: number) {
  const up = p.bob || 0, r = p.raise || 0, sw = p.swing || 0;
  P.p(IRON).c(-8, -22, -9, -5, 2.4).c(8, -22, 9, -5, 2.4);
  P.p(BRASS).e(-9, -3, 5, 3).e(9, -3, 5, 3);
  P.p(IRON, { tone: 1 }).e(-9, -3, 2, 2).e(9, -3, 2, 2);
  const ua = r * 6 - sw * 8;
  P.p(BRASS).c(-14, -48 + up, -26 - sw * 3, -58 + up - ua, 2).c(14, -48 + up, 27, -60 + up - ua, 2);
  P.p(COPPER).e(-27 - sw * 3, -60 + up - ua, 3, 3).e(28, -62 + up - ua, 3, 3);
  card(P, -29 - sw * 3, -66 + up - ua, -0.4, '#e03c3c', false, 5, 7); card(P, 30, -68 + up - ua, 0.5, '#1a1424', true, 5, 7);
  P.p(BRASS, { tex: 0.05 }).r(-15, -52 + up, 30, 32, 0.35);
  P.p(FELT).poly([-13, -50 + up, -3, -50 + up, 0, -32 + up, 3, -50 + up, 13, -50 + up, 13, -24 + up, -13, -24 + up]);
  P.p(GOLD).e(0, -38 + up, 6, 6); P.p(BRASS, { tone: 1 }).e(0, -38 + up, 2.5, 2.5);
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + f * 0.4; P.dot(Math.round(Math.cos(a) * 7.5) - 0.5, -38 + up + Math.round(Math.sin(a) * 7.5) - 0.5, '#b87010', 2, 2); }
  for (const y of [-48, -28]) P.p(COPPER, { tone: 2 }).r(-15, y + up, 30, 2, 0);
  P.p(IRON).c(10, -52 + up, 12, -62 + up, 1.5);
  if (!p.ko) for (const [x, y, rr] of [[13, -66, 3], [16, -72, 4], [12, -79, 3]]) P.p(['#6a6a7a', '#b0b0c0', '#dcdce8', '#ffffff'] as Ramp, { soft: true }).e(x + (p.bob ? 1 : 0), y + up - (r ? 3 : 0), rr, rr);
  // lower arms deal from the shoe; on swing a card flies out to the left
  P.p(BRASS).c(-14, -32 + up, -22 - sw * 6, -24 + up - sw * 2, 2).c(14, -32 + up, 22, -26 + up, 2);
  P.p(['#20140a', '#4a2a14', '#6a4220', '#8a5a30'] as Ramp).r(16, -30 + up, 12, 7, 0.2);
  card(P, 24, -32 + up, 0.15, '#e03c3c', false, 4, 5);
  card(P, -23 - sw * 10, -22 + up - sw * 4, -0.9 - sw * 1.4, '#1a1424', false, 4, 6);
  P.p(IRON).r(-3, -58 + up, 6, 6, 0.2);
  P.p(BRASS).e(0, -68 + up, 12, 12);
  P.p(['#5a5040', '#d8ccb0', '#f4ecd4', '#fffaf0'] as Ramp).e(0, -68 + up, 9, 9);
  for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; P.dot(Math.round(Math.sin(a) * 7) - 0.5, -68 + up - Math.round(Math.cos(a) * 7) - 0.5, '#3a2a1a'); }
  const ha = p.ko ? Math.PI : f * 0.8 + r * 2 + sw * 3, ma = p.ko ? Math.PI : f * 1.6;
  P.p(['#1a0a0a', '#3a1a1a', '#5a2020', '#7a3030'] as Ramp, { flat: true }).c(0, -68 + up, Math.sin(ma) * 6, -68 + up - Math.cos(ma) * 6, 0.6).c(0, -68 + up, Math.sin(ha) * 4, -68 + up - Math.cos(ha) * 4, 0.6);
  P.dot(-1, -69 + up, r || sw ? '#ff7060' : '#e03c3c', 2, 2);
  P.p(BRASS).r(-2, -84 + up, 4, 4, 0.3);
  P.p(BRASS, { tone: 3 }).poly([-6, -88 + up, -2, -84 + up, 2, -84 + up, 6, -88 + up, 2, -86 + up, -2, -86 + up]);
}

/** The Plague Abbess, Mother of Rot: she swings her censer of green smoke at you on attack. */
export function abbess(P: Pix, _v: View, p: Pose) {
  const up = p.bob || 0, r = p.raise || 0, sw = p.swing || 0;
  P.p(ROBE, { tex: 0.08 }).poly([-8, -62 + up, 8, -62 + up, 20, -4, 14, 0, 8, -3, 2, 0, -4, -3, -10, 0, -16, -3, -20, -4]);
  P.p(ROBE, { tone: 1 }).c(0, -56 + up, 0, -6, 0.6);
  P.p(SHIRT).e(0, -64 + up, 11, 10);
  P.p(ROBE).poly([-12, -70 + up, 0, -82 + up, 12, -70 + up, 13, -58 + up, 10, -64 + up, -10, -64 + up, -13, -58 + up]);
  P.p(BONE).e(-1, -66 + up, 7, 7);
  P.p(BONE).poly([-4, -64 + up, -22, -56 + up, -20, -54 + up, -3, -59 + up]);
  P.p(BONE, { tone: 1 }).c(-4, -60 + up, -19, -55 + up, 0.4);
  if (p.ko) eyes(P, [[-3, -68 + up], [3, -67 + up]], '#a01020', 1);
  else { P.p(['#3a0408', '#a01020', '#e03040', '#ff9090'] as Ramp).e(-3, -68 + up, 2.6, 2.6).e(3, -67 + up, 2.2, 2.2); P.dot(-4, -69 + up, '#ffffff').dot(2, -68 + up, '#ffffff'); }
  // the censer arm: raised back on raise, swung out on swing
  const hx = -19 - sw * 6 + r * 4, hy = -36 + up - r * 14 - sw * 4;
  P.p(ROBE).c(-9, -54 + up, hx, hy, 3.2).c(9, -54 + up, 14, -36 + up, 3.2);
  P.p(BONE).e(hx, hy, 2.5, 2.5).e(14, -34 + up, 2.5, 2.5);
  const cx = hx - 5 - sw * 10, cy = hy + 18 - sw * 10;
  P.p(IRON, { flat: true }).c(hx, hy, cx, cy - 4, 0.4);
  P.p(BRASS).e(cx, cy, 5, 5); P.p(BRASS, { tone: 1 }).r(cx - 4, cy - 1, 8, 1, 0);
  const SMOKE: Ramp = ['#2a4a10', '#5a8a24', '#8ac040', '#c8f080'];
  const puff = 1 + sw * 1.5;
  P.p(SMOKE, { soft: true }).c(cx, cy - 5, cx - 4, cy - 13 * puff, 1.3 * puff).c(cx - 4, cy - 13 * puff, cx, cy - 21 * puff, 1.1 * puff).c(cx, cy - 21 * puff, cx - 5, cy - 30 * puff, 0.9 * puff);
  P.p(SMOKE, { soft: true }).c(cx + 2, cy - 6, cx + 4, cy - 14, 0.8).c(cx + 4, cy - 14, cx + 1, cy - 20, 0.7);
  for (const [x, y] of [[-6, -34], [3, -25], [-8, -20]]) P.dot(cx + x + (p.bob ? 1 : 0), cy + y * puff, '#d0ff70');
  for (let i = 0; i < 5; i++) card(P, 13 - i * 1.5, -30 + up + i * 3.2, 0.3 - i * 0.12, i % 2 ? '#1a1424' : '#3a8a3a', false, 3, 4);
  P.p(GOLD, { soft: true }).r(-10, -46 + up, 20, 2, 0.1);
  P.p(GOLD).r(-2, -44 + up, 3, 9, 0).r(-4, -41 + up, 7, 2, 0);
}

/** The Seraph of Eyes, Watcher of the Empty Table: a hooded, masked figure in a void halo with three pairs
 *  of eye-covered wings. Drawn at one unit per pixel. It lifts its wings on raise, spreads them and throws
 *  its cards on swing, and its eyes close when it falls. Replaces the first look of this boss, the Void Dealer (id voiddealer is kept). */
export function seraph(P: Pix, _v: View, p: Pose, f: number) {
  const y0 = -4 + (p.bob ? -1 : 0), r = p.raise || 0, sw = p.swing || 0, op = p.open || 0, ko = p.ko || 0;
  const WING: Ramp = ['#3a3a6a', '#9aa0d8', '#d8dcf8', '#ffffff'];
  const sx = 4, sy = y0 - 27;
  // Three wings a side, upper to lower: angle up from level, length, width.
  const wings: [number, number, number][] = [[0.66 + r * 0.25 + (p.flap ? 0.06 : 0), 38, 13], [0.14 + r * 0.1 + op * 0.08, 36, 12], [-0.42 + op * 0.1 - (p.flap ? 0.05 : 0), 29, 10]];
  if (ko) wings.forEach(w => { w[0] = w[0] * 0.4 - 0.5; });
  const fold = 1 + op * 0.12 + sw * 0.08;
  let ei = 0;
  for (const side of [-1, 1]) for (const [a, len0, w] of wings) {
    const len = len0 * fold, bx = side * sx, by = sy, dx = side * Math.cos(a), dy = -Math.sin(a), nx = side * Math.sin(a), ny = Math.cos(a);
    const at = (t: number, o: number) => [bx + dx * t * len + nx * o * w, by + dy * t * len + ny * o * w];
    const shape: [number, number][] = [[0, -0.35], [0.3, -0.5], [0.7, -0.35], [1, 0], [0.94, 0.38], [0.84, 0.28], [0.74, 0.72], [0.62, 0.48], [0.5, 0.92], [0.38, 0.62], [0.25, 1], [0.12, 0.7], [0, 0.45]];
    P.p(WING).poly(shape.flatMap(([t, o]) => at(t, o)));
    const [f0x, f0y] = at(0.08, 0.05), [f1x, f1y] = at(0.9, 0.05);
    P.p(WING, { tone: 1 }).c(f0x, f0y, f1x, f1y, 0.4);
    for (const t of len0 > 32 ? [0.4, 0.74] : [0.58]) {
      const [ex, ey] = at(t, 0.38); ei++;
      if (ko || (ei + f) % 5 === 0) { P.dot(ex - 2, ey, '#5a1028', 4, 1); continue; }
      P.p(['#5a1028', '#e8d8e8', '#ffffff', '#ffffff'] as Ramp, { flat: true }).e(ex, ey, 3.4 + op * 0.5, 2.3 + op * 0.4);
      P.dot(ex - 1, ey - 1, r || sw ? '#ff3050' : '#c81838', 2, 2);
    }
  }
  // The halo: a gold rim round a disc of void with stars, and two thin inner rings.
  const hy = y0 - 38, hr = 14 + (p.bob ? 1 : 0) + r * 1.5 - ko * 3;
  P.p(['#02020a', '#0a0a24', '#161a44', '#2a3070'] as Ramp, { flat: true }).e(0, hy, hr, hr);
  P.p(GOLD, { flat: true }).arc(0, hy, hr, 0, Math.PI * 2, 1.6);
  if (!ko) {
    P.p(['#2a1050', '#7a3ae0', '#a070f0', '#e0c8ff'] as Ramp, { flat: true }).arc(0, hy, hr - 4, 0, Math.PI * 2, 1.1);
    [[-7, -6], [6, -7], [8, 2], [-8, 3]].forEach(([x, y], i) => { if ((i + f) % 4) P.dot(x, hy + y, '#ffffff', 2, 2); });
  }
  // The robe: a long hooded robe in deep indigo with a gold seam and a torn hem.
  const ROBE2: Ramp = ['#0a0820', '#24205a', '#3a3a8a', '#5a64b8'];
  P.p(ROBE2, { tex: 0.06 }).poly([-6, y0 - 30, 6, y0 - 30, 9, y0 - 14, 11, y0 - 2, 8, y0 + 1, 5, y0 - 2, 2, y0 + 2, -1, y0 - 1, -4, y0 + 2, -7, y0 - 1, -11, y0 - 1, -9, y0 - 14]);
  P.p(GOLD, { flat: true }).r(-0.5, y0 - 26, 1, 24, 0);
  for (const [x, y] of [[-6, -11], [5, -6]]) if (!ko) P.dot(x - 1, y0 + y, '#ffffff', 4, 2).dot(x, y0 + y, '#c81838', 2, 2);
  P.p(ROBE2).e(0, y0 - 35, 10, 11);
  P.p(ROBE2, { tone: 0 }).e(0, y0 - 33, 7.5, 8.5);
  // The mask: white, with two eyes and a third above them.
  P.p(BONE).e(0, y0 - 33, 6, 7);
  if (ko) eyes(P, [[-4, -32 + y0], [4, -32 + y0]], '#5a1028', 1);
  else { const e = r || sw ? '#ff3050' : '#c81838'; P.dot(-5, y0 - 33, e, 3, 2).dot(2, y0 - 33, e, 3, 2).dot(-1, y0 - 38, e, 2, 2); }
  P.p(BONE, { tone: 1 }).r(-1.5, y0 - 29, 3, 1, 0);
  // Hands at the chest holding a fan of cards; on swing the cards fly out at you.
  const hx = -2 - sw * 7, hy2 = y0 - 20 - r * 3;
  P.p(ROBE2).c(-5, y0 - 27, hx, hy2, 2).c(5, y0 - 27, 3, y0 - 20, 2);
  P.p(BONE).e(hx, hy2, 1.4, 1.4).e(3, y0 - 20, 1.4, 1.4);
  for (let i = 0; i < 3; i++) {
    const a = -0.5 + i * 0.5 - sw * 0.6;
    card(P, hx - 1 + Math.sin(a) * 4 - sw * (8 + i * 5), hy2 - 3 - Math.cos(a) * 3 + sw * i * 2, a, ['#e03c3c', '#1a1424', '#f0b030'][i], false, 3, 5);
  }
}

// ---- Monsters -------------------------------------------------------------------------------
/** Card Imp (the Velvet Pit): hides behind a playing card and jabs with its trident tail. */
export function cardImp(P: Pix, _v: View, p: Pose) {
  const up = p.bob || 0, sw = p.swing || 0, r = p.raise || 0;
  P.p(RED, { flat: true }).c(8, -6, 15 + r * 2, -12 - r * 4, 0.8); P.p(RED).poly([14 + r * 2, -15 - r * 4, 18 + r * 2, -12 - r * 4, 14 + r * 2, -10 - r * 4]);
  P.p(RED).c(-3, -8, -4, -1, 1.6).c(3, -8, 4, -1, 1.6);
  P.p(RED).e(0, -13 + up, 7, 6);
  P.p(RED).e(0, -24 + up, 7, 6);
  P.p(BONE).poly([-6, -28 + up, -9, -35 + up, -3, -29 + up]).poly([6, -28 + up, 9, -35 + up, 3, -29 + up]);
  if (p.ko) eyes(P, [[-3, -25 + up], [3, -25 + up]], '#ffe070', 1);
  else P.dot(-4, -25 + up, '#ffe070', 2, 2).dot(2, -25 + up, '#ffe070', 2, 2).dot(-3, -25 + up, '#1a0a0a').dot(3, -25 + up, '#1a0a0a');
  P.p(SHIRT, { flat: true }).c(-2, -20 + up, 2, -20 + up, 0.4);
  const cx = -6 - sw * 5, cy = -12 + up - r * 3;
  P.save().translate(cx, cy).rotate(-0.15 - sw * 0.4); P.p(CARD, { flat: true }).r(-6, -8, 12, 16, 0.08);
  P.dot(-2, -3, '#e03c3c', 3, 3).dot(-1, 0, '#e03c3c').dot(-5, -6, '#e03c3c').dot(3, 5, '#e03c3c'); P.restore();
  P.p(RED).e(cx - 5, cy - 3, 2, 2).e(cx + 6, cy + 1, 2, 2);
}

/** Mask Moth (the Hall of Masks): wings of the comedy and tragedy masks, flapping. */
export function maskMoth(P: Pix, _v: View, p: Pose) {
  const y0 = -14 + (p.bob ? -2 : 0), fl = p.flap ? 0.75 : 1, w = 10 * fl + (p.open || 0) * 2;
  P.p(SHIRT).e(-11 * fl, y0 - 8, w, 9);
  P.p(BLACK).e(11 * fl, y0 - 8, w, 9);
  if (p.ko) { eyes(P, [[-13 * fl, y0 - 10], [-8 * fl, y0 - 10]], '#1a1424', 1); eyes(P, [[8 * fl, y0 - 10], [13 * fl, y0 - 10]], '#ff4060', 1); }
  else P.dot(-14 * fl, y0 - 11, '#1a1424', 2, 2).dot(-9 * fl, y0 - 11, '#1a1424', 2, 2).dot(8 * fl, y0 - 11, '#ff4060', 2, 2).dot(13 * fl, y0 - 11, '#ff4060', 2, 2);
  P.p(RED, { flat: true }).arc(-11 * fl, y0 - 7, 3, 0.4, 2.7, 0.5);
  P.p(SHIRT, { flat: true }).arc(11 * fl, y0 - 3, 3, 3.6, 5.8, 0.5);
  P.p(PURP).e(-8 * fl, y0 + 4, 6 * fl, 4).e(8 * fl, y0 + 4, 6 * fl, 4);
  const BODY: Ramp = ['#2a1a10', '#6a4a2a', '#9a7040', '#c8a060'];
  P.p(BODY).c(0, y0 - 16, 0, y0 + 8, 2.4);
  P.p(BODY, { flat: true }).c(-1, y0 - 16, -5, y0 - 22, 0.4).c(1, y0 - 16, 5, y0 - 22, 0.4);
  P.dot(-6, y0 - 23, '#ffe070').dot(5, y0 - 23, '#ffe070');
}

/** Brass Beetle (the Gearworks): a wind-up beetle; its key turns and it charges with its mandibles. */
export function brassBeetle(P: Pix, _v: View, p: Pose, f: number) {
  const up = p.bob || 0, sw = p.swing || 0;
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) P.p(IRON, { flat: true }).c(s * 6, -7 - i * 3, s * 13, 2 - i * 3 + ((i + f) % 2), 0.6);
  P.p(BRASS, { tex: 0.06 }).e(0, -10 + up, 13, 8);
  P.p(BRASS, { tone: 0 }).c(0, -17 + up, 0, -3 + up, 0.4);
  P.p(COPPER).e(-14, -9 + up, 5, 4);
  P.dot(-17, -10 + up, p.ko ? '#3a4a5a' : '#60e0ff', 2, 2);
  const jaw = 2 + sw * 3 + (p.open || 0) * 2;
  P.p(IRON, { flat: true }).c(-17, -12 + up, -22 - sw * 2, -12 - jaw + up, 0.5).c(-17, -8 + up, -22 - sw * 2, -8 + jaw - 2 + up, 0.5);
  P.p(GOLD).e(-4, -12 + up, 3, 3).e(5, -10 + up, 2.5, 2.5);
  P.p(BRASS).c(2, -17 + up, 2, -22 + up, 0.8);
  const k = p.ko ? 0 : (f % 2) * 3;
  P.p(BRASS).poly([-4 + k, -26 + up, 2, -22 + up, 8 - k, -26 + up, 8 - k, -21 + up, 2, -22 + up, -4 + k, -21 + up]);
}

/** Rot Toad (the Rot Chapel): a fat toad that puffs its throat and lunges with its tongue. */
export function rotToad(P: Pix, _v: View, p: Pose) {
  const up = p.bob || 0, sw = p.swing || 0, puff = (p.raise || 0) * 2;
  P.p(ROT).e(-12, -3, 5, 3).e(12, -3, 5, 3);
  P.p(ROT, { tex: 0.1 }).e(0, -11 + up, 15, 10);
  P.p(['#3a3010', '#a89040', '#d8c070', '#f4e8a8'] as Ramp).e(0, -7 + up, 10 + puff, 5 + puff);
  P.p(ROT).e(-9, -19 + up, 4, 4).e(4, -19 + up, 4, 4);
  if (p.ko) eyes(P, [[-9, -19 + up], [4, -19 + up]], '#1a1a0a', 1);
  else P.dot(-10, -20 + up, '#ffd040', 2, 2).dot(3, -20 + up, '#ffd040', 2, 2).dot(-10, -20 + up, '#1a1a0a').dot(3, -20 + up, '#1a1a0a');
  P.p(['#1a0a0a', '#3a1414', '#5a2020', '#7a3030'] as Ramp, { flat: true }).c(-11, -13 + up, 3, -13 + up, 0.4);
  if (sw) { P.p(['#4a0a1a', '#a02040', '#e05070', '#ff90a0'] as Ramp).c(-10, -13 + up, -10 - sw * 18, -12 + up, 1.1); P.p(['#4a0a1a', '#a02040', '#e05070', '#ff90a0'] as Ramp).e(-11 - sw * 18, -12 + up, 2, 2); }
  for (const [x, y] of [[-12, -10], [10, -14], [6, -8]]) P.dot(x, y + up, '#2a4a10', 2, 1);
  P.p(SHIRT).c(9, -20 + up, 9, -25 + up, 1); P.p(RED).e(9, -26 + up, 4, 2.5); P.dot(8, -27 + up, '#ffffff');
  P.p(SHIRT).c(14, -16 + up, 15, -20 + up, 0.8); P.p(PURP).e(15, -21 + up, 3, 2);
  P.p(['#4a4030', '#a89870', '#d8ccb0', '#f8f0dc'] as Ramp).r(-3, -28 + up, 3, 7, 0.2);
  if (!p.ko) P.dot(-2, -30 + up - (p.bob ? 1 : 0), '#9aff60', 1, 2);
}

/** Star Wisp (the Empty Table): a floating blue flame with a star at its core; it flares on attack. */
export function starWisp(P: Pix, _v: View, p: Pose) {
  const y0 = -10 + (p.bob ? -2 : 0), fl = 1 + (p.raise || 0) * 0.3 + (p.swing || 0) * 0.2;
  for (const [x, y, c] of [[-2, 4, '#4a6aff'], [3, 8, '#8aa0ff'], [-1, 12, '#c8d4ff']] as [number, number, string][]) P.dot(x + (p.bob ? 1 : 0), y0 + y, c);
  P.p(['#0a0a40', '#2a3aaa', '#5a7aff', '#a8c0ff'] as Ramp, { soft: true }).poly([0, y0 - 30 * fl, 9 * fl, y0 - 12, 8, y0 - 2, 0, y0 + 2, -8, y0 - 2, -9 * fl, y0 - 12, -4, y0 - 22 * fl, -1, y0 - 18 * fl]);
  P.p(['#2a3aaa', '#8aa0ff', '#d0dcff', '#ffffff'] as Ramp, { soft: true }).e(0, y0 - 8, 5, 6);
  P.dot(0, y0 - 12, '#ffffff', 1, 7).dot(-3, y0 - 9, '#ffffff', 7, 1).dot(-1, y0 - 10, '#ffffff', 3, 3);
  if (p.ko) eyes(P, [[-2, y0 - 5], [3, y0 - 5]], '#1a1a4a', 1);
  else P.dot(-3, y0 - 6, '#1a1a4a', 2, 2).dot(2, y0 - 6, '#1a1a4a', 2, 2);
}
