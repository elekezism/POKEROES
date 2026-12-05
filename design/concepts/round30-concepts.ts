// Concept art for round 30: new looks for the five heroes and five bosses, drawn with the game's own
// pixel renderer so they match the in-game style. Writes raw frames as JSON for compose.py.
import { writeFileSync } from 'node:fs';
import { Pix, OUTLINE, type Ramp } from 'E:/game-studio/src/art/pixel';
import { maker, KNIGHT, ROGUE, WITCH, BRUTE, GAMBLER, WARDEN, DROWNED, COLOSSUS, RAMP, type Maker } from 'E:/game-studio/src/art/maker';
import { CAST, renderFrame, type Pose, type View } from 'E:/game-studio/src/art/cast';

const K = OUTLINE;
const CARD: Ramp = ['#3a2a40', '#c4bcd8', '#f4f0ff', '#ffffff'];
const BACK: Ramp = ['#22103a', '#5a2a8a', '#8a4ac0', '#c08af0'];
const GOLD: Ramp = ['#5a3008', '#b87010', '#f0ae28', '#fff080'];
const IRON: Ramp = ['#121420', '#2a2e42', '#454a64', '#6a7090'];
const WOOD: Ramp = ['#24120a', '#5a321c', '#8a5630', '#bc8850'];
const BONE: Ramp = ['#3a3024', '#a8987a', '#e8e0c4', '#fffbea'];
const SEAWEED: Ramp = ['#0a1e10', '#1e5a2a', '#3a8a3a', '#7ac860'];

/** A small playing card, rotated by a, with a suit pip of colour pip. */
function card(P: Pix, x: number, y: number, a: number, pip = '#e03c3c', back = false, w = 3, h = 4) {
  P.save().translate(x, y).rotate(a);
  P.p(back ? BACK : CARD, { flat: true }).r(-w / 2, -h / 2, w, h, 0.1);
  P.dot(-0.5, -0.5, back ? '#f0b030' : pip);
  P.restore();
}

// ---- Heroes ----------------------------------------------------------------------------------
/** Ser Brannoc, the Last Ante: his shield is a giant Ace of Spades. A cracked gold crown sits on his helm. */
const KNIGHT2: Maker = {
  ...KNIGHT,
  pal: { ...KNIGHT.pal, b: '#1a1424', c: '#f0b030', C: '#fff080' },
  head: { front: { x: 0, y: -4, rows: [
    '..c.C.c...', '..cccccc..', '....rR....',
    '..sSSSsd..', '.sSSssssd.', 'sSsssssssd', 'skkkkkkkkd', 'skekkkkekd', 'ssssdssssd', 'dsssdsssdd', '.dsdsdsdd.', '..dddddd..'] } },
  torso: { front: { x: 0, y: 0, rows: ['sSwwwwsd', 'sswbbwsd', 'sdbbbbdd', 'ggggbggg', 'dswwwwsd'] } },
  item(P, hand, x, y, ang, side) {
    if (hand !== 'L') return;
    const X = Math.round(x - 3 + side * 2), Y = Math.round(y - 9);
    P.p(CARD, { flat: true }).r(X, Y, 11, 14, 0.05);
    P.dot(X + 1, Y + 1, '#e03c3c', 1, 3).dot(X + 2, Y + 1, '#e03c3c', 1, 1).dot(X + 9, Y + 10, '#e03c3c', 1, 3).dot(X + 8, Y + 12, '#e03c3c', 1, 1);
    const S = ['...#...', '..###..', '.#####.', '#######', '#######', '...#...', '..###..'];
    S.forEach((row, j) => [...row].forEach((c, i) => { if (c === '#') P.dot(X + 2 + i, Y + 3 + j, '#1a1424'); }));
  },
};
KNIGHT2.pal.w = '#f4f0ff';

/** Vexa Quickdeal: a fan of card-blades in each hand, red-tipped. */
const ROGUE2: Maker = {
  ...ROGUE,
  pal: { ...ROGUE.pal, r: '#e03c3c', w: '#f4f0ff' },
  torso: { front: { x: 0, y: 0, rows: ['gllLllgh', 'gwlllwlh', 'gbbybbbh', 'gtrrrrth', 'glllllgh'] } },
  item(P, hand, x, y, ang, side) {
    for (const a of [0.45, 0.95, 1.45]) {
      const dx = side * Math.sin(a), dy = -Math.cos(a), ex = x + dx * 7, ey = y - 1 + dy * 7;
      P.p(CARD, { flat: true }).c(x + dx * 1.5, y - 1 + dy * 1.5, ex, ey, 0.7);
      P.dot(Math.round(ex - 0.5), Math.round(ey - 0.5), '#e03c3c');
    }
  },
};

/** Morwen of the Discard: a card stuck in her hat band, and three discarded cards circling her. */
const WITCH2: Maker = {
  ...WITCH,
  pal: { ...WITCH.pal, w: '#f4f0ff', r: '#e03c3c' },
  head: { front: { x: -1, y: -6, rows: [
    '........p...', '.......pq...', '......pPq.ww', '.....pPpq.wr', '....pPppqqww', '....yYyyyqww', 'pPPPpppppppq',
    '.nnNnnnnnnn.', '.nn......nn.', '.nn......nn.', '.nn......nn.', '.nn......nn.', '.nn......nn.', '.nn......nn.', '..n......n..'] } },
};
function witchOrbit(P: Pix) {
  for (const [x, y] of [[-13, -22], [10, -27], [11, -11]]) { P.p(BACK, { flat: true }).r(x, y, 4, 5, 0.05); P.dot(x + 1.5, y + 2, '#f0b030'); }
  for (const [x, y] of [[-8, -24], [13, -18], [-12, -12], [6, -28]]) P.dot(x, y, '#e0b0ff');
}

/** Gorr the Busted: a bandaged head and glowing suit tattoos on his chest, broken chains on his wrists. */
const BRUTE2: Maker = {
  ...BRUTE,
  pal: { ...BRUTE.pal, w: '#f0e8d8', W: '#c8b8a0', o: '#ff8a20', O: '#ffd060', c: '#8890b4', C: '#d2d8ee' },
  head: { front: { x: 0, y: -3, rows: ['....nn....', '....nN....', '...nnnn...', 'wwwwwwwwww', 'WwWwwWwwWw', '......wW..', '..bb..bb..', '..........', '.b......b.', '.bbbbbbbb.', '..bbBbbb..', '...bbbb...'] } },
  torso: { front: { x: 0, y: 0, rows: ['TTTTTTTTTV', 'ToToTTTOTV', 'TooOTTOOOV', 'TToTTTTOTV', 'llllyylllL', 'LlLlLlLlLl'] } },
  item(P, hand, x, y) { P.dot(x - 1.5, y - 2, '#8890b4', 3, 1).dot(x + 1.5, y - 1, '#d2d8ee', 1, 1).dot(x + 2.5, y, '#8890b4', 1, 1); },
};

/** Lucky Sal: a die for a monocle, dice in his hat band, a gold coin spinning over his hand. */
const GAMBLER2: Maker = {
  ...GAMBLER,
  pal: { ...GAMBLER.pal, d: '#f4f0ff', D: '#1a1424', g: '#f0b030' },
  head: { front: { x: -1, y: -6, rows: [
    '..hhhhhhh...', '..hHhhhhh...', '..hHhhhhh...', '..hHhhhhh...', '..rdDrdDr...', '..hhhhhhh...', 'hhhhhhhhhhhh',
    '.nn......nn.', '.nN......Nn.', '.n........n.', '..ddd.......', '..dDd.......', '..ddd.......', '...g.mmmmm..', '...g........'] } },
  item(P, hand, x, y) {
    if (hand !== 'L') return;
    const cx = Math.round(x), cy = Math.round(y - 8);
    P.dot(cx - 1, cy - 1, '#b87010', 3, 3).dot(cx, cy - 2, '#b87010').dot(cx, cy + 2, '#b87010').dot(cx - 2, cy, '#b87010').dot(cx + 2, cy, '#b87010');
    P.dot(cx - 1, cy - 1, '#f0ae28', 2, 2).dot(cx, cy, '#fff080');
    P.dot(cx, cy + 4, '#fff4c0').dot(cx, cy + 6, '#fff4c0');
  },
};

// ---- Bosses (seen from the front at 45 degrees, facing left) ----------------------------------
/** The Gatewarden, Keeper of the Ante: a walking iron door with a keyhole for an eye, chained and padlocked. */
function warden2(P: Pix, v: View, p: Pose) {
  const up = p.bob || 0, y0 = -8 + up;
  // legs
  P.p(IRON).r(-9, -8, 6, 8, 0.2).r(4, -8, 6, 8, 0.2);
  P.p(['#1e2236', '#6a7490', '#a8b4cc', '#e0e8f4'] as Ramp).r(-10, -2, 8, 2, 0.2).r(3, -2, 8, 2, 0.2);
  // the door: planks with an arched top
  P.p(WOOD, { tex: 0.1 }).poly([-15, y0, 15, y0, 15, y0 - 34, 10, y0 - 42, 0, y0 - 45, -10, y0 - 42, -15, y0 - 34]);
  for (const x of [-8, 0, 8]) P.p(WOOD, { soft: true, tone: 0 }).r(x, y0 - 42, 0.7, 41, 0);
  // iron bands with rivets
  for (const yy of [y0 - 33, y0 - 14]) { P.p(IRON).r(-15, yy, 30, 4, 0.1); for (let x = -13; x <= 13; x += 4) P.dot(x, yy + 1, '#a8b4cc'); }
  // keyhole eye: dark socket, glowing orange inside
  P.p(IRON).e(0, y0 - 25, 5, 5);
  P.dot(-1.5, y0 - 28, '#ffd070', 3, 3).dot(-1, y0 - 25, '#ff7020', 2, 5).dot(-2, y0 - 21, '#ff7020', 4, 2);
  // the door ring (handle) and a padlock on a chain
  P.p(GOLD).arc(9, y0 - 8, 2.5, 0, Math.PI * 2, 0.6);
  for (let i = 0; i < 6; i++) P.dot(-12 + i * 4, y0 - 10 + (i % 2), '#8890b4', 2, 1);
  P.p(GOLD).r(-3, y0 - 9, 6, 5, 0.2); P.p(IRON, { soft: true }).arc(0, y0 - 9, 2, Math.PI, Math.PI * 2, 0.5); P.dot(-0.5, y0 - 7, K, 1, 2);
  // arms: iron, one holding a key-shaped halberd
  P.p(IRON).c(-15, y0 - 30, -21, y0 - 16, 2.2).c(15, y0 - 30, 20, y0 - 18, 2.2);
  P.p(WOOD).c(-24, y0 - 2, -18, y0 - 52, 0.9);
  P.p(GOLD).e(-18, y0 - 55, 3.5, 3.5); P.p(IRON, { soft: true }).e(-18, y0 - 55, 1.3, 1.3);
  P.p(GOLD).r(-23, y0 - 44, 5, 2, 0.1).r(-23, y0 - 40, 4, 2, 0.1);
}

/** The Hollow Matron: a spider queen whose web holds stolen cards. */
function matron2(P: Pix, v: View, p: Pose) {
  const y0 = -4 - (p.bob ? 2 : 0);
  // web threads with cards hanging in them
  const WEB: Ramp = ['#6a6488', '#8a84a8', '#a8a4c8', '#c8c4e4'];
  for (const a of [-2.6, -2.1, -1.57, -1.05, -0.55]) P.p(WEB, { flat: true }).c(0, y0 - 50, Math.cos(a) * 46, y0 - 50 + Math.sin(a) * 40, 0.55);
  for (const r of [18, 32]) P.p(WEB, { flat: true }).arc(0, y0 - 50, r, -2.7, -0.45, 0.45);
  card(P, -26, y0 - 70, -0.3, '#e03c3c', false, 5, 7); card(P, 27, y0 - 74, 0.25, '#1a1424', false, 5, 7); card(P, 6, y0 - 82, 0.1, '#e03c3c', false, 5, 7);
  // spider abdomen behind, with an hourglass of cards on it
  P.p(BACK, { tex: 0.08 }).e(0, y0 - 18, 20, 15);
  P.dot(-2, y0 - 24, '#e03c3c', 4, 2).dot(-1, y0 - 22, '#e03c3c', 2, 2).dot(-2, y0 - 20, '#e03c3c', 4, 2);
  // eight legs
  for (const side of [-1, 1]) for (let i = 0; i < 4; i++) {
    const sx = side * 10, sy = y0 - 22 + i * 4, kx = side * (26 + i * 2), ky = y0 - 36 + i * 6, fx = side * (30 + i * 3), fy = y0;
    P.p(['#1a0e26', '#2a1a3e', '#3e2a5a', '#5e4a80'] as Ramp).c(sx, sy, kx, ky, 1.1).c(kx, ky, fx, fy, 0.9);
  }
  // pale queen's body and head with a gold crown
  P.p(['#22103a', '#4e2678', '#7e44b4', '#b880ec'] as Ramp).poly([-8, y0 - 50, 8, y0 - 50, 13, y0 - 26, -13, y0 - 26]);
  P.p(['#4e3448', '#a88498', '#e2c4cc', '#fff0f0'] as Ramp).poly([-5, y0 - 50, 5, y0 - 50, 4, y0 - 44, -4, y0 - 44]);
  P.p(GOLD, { soft: true }).r(-7, y0 - 42, 14, 1.6, 0.1);
  P.p(['#4e3448', '#a88498', '#e2c4cc', '#fff0f0'] as Ramp).e(-1, y0 - 57, 7, 8);
  P.dot(-5, y0 - 59, '#c080ff', 1, 2).dot(1, y0 - 59, '#c080ff', 1, 2).dot(-5, y0 - 55, '#c080ff').dot(1, y0 - 55, '#c080ff');
  P.dot(-2, y0 - 52, '#0a0610', 3, 1);
  P.p(GOLD).poly([-8, y0 - 63, -7, y0 - 71, -4, y0 - 66, -1, y0 - 74, 2, y0 - 66, 5, y0 - 71, 6, y0 - 63]);
  P.dot(-2, y0 - 68, '#d63c44', 2, 2);
}

/** The Drowned Knight: sunk armour grown with weed, a croupier's green visor, soaked cards stuck to him. */
const DROWNED2: Maker = { ...DROWNED };
function drowned2(P: Pix, v: View, p: Pose) {
  maker(P, DROWNED2, v, { ...p, armL: 0.6, armR: 1.0 });
  // green dealer's visor over the helmet
  P.p(['#0a2a14', '#1e7a3c', '#3ac060', '#9af0a0'] as Ramp, { soft: true }).poly([-9, -29, 6, -29, 9, -25, -12, -25]);
  // weed hanging off the shoulders and helm
  for (const [x, y, l] of [[-10, -18, 9], [9, -18, 7], [-5, -30, 6], [4, -30, 5]]) P.p(SEAWEED, { soft: true }).c(x, y, x + 1, y + l, 0.6);
  // soaked cards on the chest
  for (const [x, y] of [[-6, -16], [2, -14]]) { P.p(['#203040', '#7a98b0', '#b8d0e0', '#e0f0ff'] as Ramp, { flat: true }).r(x, y, 4, 5, 0.05); P.dot(x + 1.5, y + 2, '#3a6ab0'); }
  // drips
  for (const [x, y] of [[-12, -16], [-6, -6], [10, -10], [2, -2]]) P.dot(x, y, '#6ad0f0').dot(x, y + 2, '#c8f8ff');
}

/** The Bone Colossus, Judge of the Bone Court: a crown of dead kings' cards and a judge's gavel. */
function colossus2(P: Pix, v: View, p: Pose) {
  maker(P, { ...COLOSSUS, item(P2, hand, x, y) {
    if (hand !== 'R') return;
    P2.p(WOOD).c(x, y, x - 8, y - 12, 0.9);
    P2.p(['#2a1408', '#6a3a18', '#9a5a28', '#c88a48'] as Ramp).r(x - 14, y - 18, 12, 7, 0.15);
    P2.p(GOLD, { soft: true }).r(x - 14, y - 16, 12, 1, 0).r(x - 14, y - 13, 12, 1, 0);
  } }, v, { ...p, armL: 0.5, armR: 0.4 });
  // the crown: five king cards standing in a ring on the skull
  for (let i = 0; i < 5; i++) {
    const x = -10 + i * 5, a = (i - 2) * 0.12;
    P.save().translate(x, -29 - (i === 2 ? 2 : i % 2 ? 1 : 0)).rotate(a);
    P.p(CARD, { flat: true }).r(-2, -4, 4, 6, 0.1); P.dot(-1, -3, i % 2 ? '#1a1424' : '#e03c3c', 2, 1); P.dot(-1, -1, '#f0b030', 2, 2);
    P.restore();
  }
  P.p(GOLD, { soft: true }).r(-12, -26, 24, 2, 0.1);
}

/** The Ashen Wyrm, the House itself: lying on a hoard of chips and lost crowns, suit marks on its scales. */
function wyrm2(P: Pix, v: View, p: Pose) {
  // the hoard: stacks of chips and a lost crown
  const chips: [number, number, string][] = [[-30, 0, '#e03c3c'], [-22, 0, '#3460c0'], [-14, 0, '#f0b030'], [22, 0, '#3aa05a'], [30, 0, '#e03c3c'], [38, 0, '#f4f0ff'], [-26, -4, '#f0b030'], [26, -4, '#3460c0']];
  for (const [x, y, c] of chips) for (let k = 0; k < 3; k++) { P.p([K, '#1a1424', c, '#ffffff'] as Ramp, { flat: true }).e(x, y - k * 2, 4, 1.6); P.dot(x - 1, y - k * 2 - 1, '#ffffff'); }
  P.p(GOLD).poly([40, -6, 41, -12, 43, -9, 45, -13, 47, -9, 49, -12, 50, -6]);
  CAST.wyrm.draw(P, v, p, 0);
  // suit marks pressed into the scales
  for (const [x, y, c] of [[2, -30, '#1a1424'], [10, -26, '#ffd060'], [16, -32, '#1a1424'], [6, -34, '#ffd060']] as [number, number, string][]) P.dot(x, y, c, 2, 2);
  // a gold crown on the head, tilted
  const hx = -20, hy = -44 + (p.bob || 0);
  P.p(GOLD).poly([hx - 6, hy - 6, hx - 6, hy - 11, hx - 3, hy - 8, hx, hy - 13, hx + 3, hy - 8, hx + 6, hy - 11, hx + 6, hy - 6]);
  P.dot(hx - 1, hy - 10, '#d63c44', 2, 2);
}

// ---- Rendering --------------------------------------------------------------------------------
interface Out { name: string; w: number; h: number; ax: number; ay: number; data: number[] }
function render(name: string, w: number, h: number, ax: number, ay: number, scale: number, draw: (P: Pix) => void): Out {
  const P = new Pix(w, h).translate(ax, ay).scale(scale, scale);
  draw(P);
  const f = P.finish(ax, ay);
  return { name, w: f.w, h: f.h, ax, ay, data: Array.from(f.data) };
}
const old = (name: string, id: string, anim: string): Out => { const f = renderFrame(id, anim, 0); return { name, w: f.w, h: f.h, ax: f.ax, ay: f.ay, data: Array.from(f.data) }; };
const heroNew = (name: string, M: Maker, extra?: (P: Pix) => void) => render(name, 52, 46, 26, 40, 1, P => { extra?.(P); maker(P, M, 'front', {}); });

const out: Out[] = [
  old('knight-old', 'knight', 'front'), heroNew('knight-new', KNIGHT2),
  old('rogue-old', 'rogue', 'front'), heroNew('rogue-new', ROGUE2),
  old('witch-old', 'witch', 'front'), heroNew('witch-new', WITCH2, witchOrbit),
  old('brute-old', 'brute', 'front'), heroNew('brute-new', BRUTE2),
  old('gambler-old', 'gambler', 'front'), heroNew('gambler-new', GAMBLER2),
  old('warden-old', 'warden', 'idle'), render('warden-new', 80, 80, 40, 72, 1, P => warden2(P, 'fr3', {})),
  old('matron-old', 'matron', 'idle'), render('matron-new', 90, 64, 45, 58, 0.6, P => matron2(P, 'fr3', {})),
  old('drowned-old', 'drowned', 'idle'), render('drowned-new', 70, 70, 35, 64, 1, P => drowned2(P, 'fr3', {})),
  old('colossus-old', 'colossus', 'idle'), render('colossus-new', 80, 80, 40, 72, 1, P => colossus2(P, 'fr3', {})),
  old('wyrm-old', 'wyrm', 'idle'), render('wyrm-new', 150, 76, 82, 70, 0.66, P => wyrm2(P, 'fr3', {})),
];
writeFileSync(process.argv[2], JSON.stringify(out));
console.log(out.map(o => `${o.name} ${o.w}x${o.h}`).join('\n'));
