// Concept art for round 31: five new bosses and five new map monsters, drawn with the game's own
// pixel renderer so they match the in-game style. Writes raw frames as JSON for compose.py.
import { writeFileSync } from 'node:fs';
import { Pix, OUTLINE, type Ramp } from 'E:/game-studio/src/art/pixel';
import { renderFrame } from 'E:/game-studio/src/art/cast';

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

// ---- Bosses ---------------------------------------------------------------------------------
/** The Pit Boss, Keeper of the Cut: a huge bouncer in a red waistcoat and dealer's eyeshade, a cigar,
 *  one fist a stack of chips, the other fanning cards. */
function pitBoss(P: Pix) {
  // legs and shoes
  P.p(BLACK).c(-9, -16, -10, -3, 4.5).c(9, -16, 10, -3, 4.5);
  P.p(BLACK, { tone: 1 }).e(-11, -1.5, 6, 2.5).e(11, -1.5, 6, 2.5);
  // arms behind the body
  P.p(SHIRT).c(-20, -46, -27, -26, 5.5).c(20, -46, 27, -28, 5.5);
  // body: white shirt, red waistcoat, gold buttons and chain
  P.p(SHIRT).e(0, -36, 22, 21);
  P.p(RED, { tex: 0.06 }).poly([-21, -42, -6, -54, 0, -30, 6, -54, 21, -42, 19, -18, -19, -18]);
  P.p(BLACK).r(-20, -20, 40, 5, 0.2);
  for (const y of [-40, -33, -26]) P.dot(-1, y, '#f0b030', 2, 2);
  P.p(GOLD, { flat: true }).arc(6, -34, 7, 0.2, 1.9, 0.5);
  // bow tie
  P.p(BLACK).poly([-6, -56, 0, -53, 6, -56, 6, -50, 0, -53, -6, -50]);
  // head: thick neck, bald, stubble, green eyeshade, cigar
  P.p(SKIN).e(0, -61, 11, 11);
  P.p(['#06301a', '#1e8a4a', '#3ac070', '#9af0b0'] as Ramp, { soft: true }).poly([-13, -68, 13, -68, 15, -64, -15, -64]);
  P.p(FELT).r(-10, -73, 20, 5, 0.3);
  P.dot(-7, -62, '#1a0e08', 4, 1).dot(3, -62, '#1a0e08', 4, 1).dot(-6, -60, '#ffffff', 2, 2).dot(4, -60, '#ffffff', 2, 2).dot(-5, -60, '#1a0e08').dot(5, -60, '#1a0e08');
  P.p(['#2a1a14', '#5a3a2a', '#6a4a36', '#7a5a44'] as Ramp, { flat: true }).r(-8, -55, 16, 4, 0.4);
  P.p(['#2a1408', '#6a3a18', '#9a5a28', '#c88a48'] as Ramp).c(4, -55, 13, -53, 1.1);
  P.dot(14, -54, '#ff6020', 2, 2).dot(15, -54, '#ffd050');
  for (const [x, y] of [[16, -58], [18, -62], [17, -66]]) P.dot(x, y, '#c8c4d8');
  // right fist (screen left): a stack of chips
  P.p(SKIN).e(-28, -24, 5, 4);
  chips(P, -28, -28, 5, '#e03c3c', 5);
  // left hand (screen right): a fan of cards
  P.p(SKIN).e(28, -26, 4.5, 4);
  for (const [a, pip] of [[-0.6, '#e03c3c'], [-0.2, '#1a1424'], [0.2, '#e03c3c'], [0.6, '#1a1424']] as [number, string][]) card(P, 29 + Math.sin(a) * 6, -34 - Math.cos(a) * 4, a, pip, false, 5, 8);
}

/** The Hanged Jester, Lord of Misrule: a jester puppet dangling from strings, a two-faced mask,
 *  a harlequin suit and a three-belled hat. */
function jester(P: Pix) {
  const y0 = -10; // the feet dangle off the floor
  // the puppeteer's cross-bar and strings
  P.p(['#24120a', '#5a321c', '#8a5630', '#bc8850'] as Ramp).c(-22, -92, 22, -92, 1.6).c(0, -98, 0, -86, 1.4);
  const STR: Ramp = ['#7a7488', '#a8a4b8', '#d0ccdc', '#ffffff'];
  for (const [x0, x1, y1] of [[-22, -22, -44], [22, 20, -38], [0, 0, -78], [-10, -8, y0 - 6], [10, 9, y0 - 4]]) P.p(STR, { flat: true }).c(x0, -92, x1, y1, 0.3);
  // limp legs, one longer than the other, curled shoes with bells
  P.p(PURP).c(-5, y0 - 26, -8, y0 - 6, 3);
  P.p(GOLD).c(5, y0 - 26, 9, y0 - 4, 3);
  P.p(PURP, { tone: 1 }).poly([-11, y0 - 7, -4, y0 - 7, -4, y0 - 3, -14, y0 - 4, -15, y0 - 8]);
  P.p(GOLD, { tone: 1 }).poly([6, y0 - 5, 13, y0 - 5, 16, y0 - 7, 15, y0 - 2, 6, y0 - 1]);
  P.dot(-15, y0 - 9, '#ffe070', 2, 2).dot(16, y0 - 8, '#ffe070', 2, 2);
  // harlequin body
  P.p(PURP).poly([-11, y0 - 50, 11, y0 - 50, 9, y0 - 24, -9, y0 - 24]);
  for (const [x, y, c] of [[-6, -46, GOLD], [4, -40, GOLD], [-4, -34, GOLD], [5, -28, RED], [-7, -40, RED]] as [number, number, Ramp][]) P.p(c, { flat: true }).poly([x, y0 + y + 7 - 4, x + 3, y0 + y + 7, x, y0 + y + 7 + 4, x - 3, y0 + y + 7]);
  // ruffled collar
  for (let i = -3; i <= 3; i++) P.p(SHIRT).e(i * 4, y0 - 52, 3, 2.5);
  // arms hanging up on strings, limp hands
  P.p(GOLD).c(-10, y0 - 48, -21, y0 - 36, 2.6);
  P.p(PURP).c(10, y0 - 48, 19, y0 - 30, 2.6);
  P.p(SHIRT).e(-22, y0 - 34, 2.5, 2.5).e(20, y0 - 28, 2.5, 2.5);
  // two-faced mask: white smiling half, black frowning half
  P.p(SHIRT).poly([-8, y0 - 70, 0, y0 - 71, 0, y0 - 54, -6, y0 - 55, -9, y0 - 62]);
  P.p(BLACK).poly([0, y0 - 71, 8, y0 - 70, 9, y0 - 62, 6, y0 - 55, 0, y0 - 54]);
  P.dot(-5, y0 - 65, '#1a1424', 2, 2).dot(3, y0 - 65, '#ff4060', 2, 2);
  P.p(RED, { flat: true }).arc(-3, y0 - 62, 3, 0.4, 2.6, 0.5);
  P.p(['#0a0a10', '#c8c4d8', '#e4e0ec', '#ffffff'] as Ramp, { flat: true }).arc(4, y0 - 57, 3, 3.6, 5.8, 0.5);
  P.dot(-6, y0 - 60, '#e0405a').dot(5, y0 - 63, '#a8c8ff').dot(5, y0 - 61, '#a8c8ff'); // blush and a tear
  // three-pointed hat with bells
  P.p(RED).poly([-9, y0 - 70, -20, y0 - 82, -4, y0 - 75]);
  P.p(PURP).poly([-4, y0 - 72, 0, y0 - 88, 4, y0 - 72]);
  P.p(GOLD).poly([4, y0 - 75, 20, y0 - 80, 9, y0 - 70]);
  for (const [x, y] of [[-21, -83], [0, -89], [21, -81]]) { P.p(GOLD).e(x, y0 + y, 2.2, 2.2); P.dot(x - 1, y0 + y - 1, '#fff8c0'); }
}

/** The Clockwork Croupier, Dealer of the Hours: a brass automaton with a clock-face head, four arms,
 *  dealing cards from a shoe; steam from its back. */
function croupier(P: Pix) {
  // piston legs and wheel feet
  P.p(IRON).c(-8, -22, -9, -5, 2.4).c(8, -22, 9, -5, 2.4);
  P.p(BRASS).e(-9, -3, 5, 3).e(9, -3, 5, 3);
  P.p(IRON, { tone: 1 }).e(-9, -3, 2, 2).e(9, -3, 2, 2);
  // back arms first (upper pair)
  P.p(BRASS).c(-14, -48, -26, -58, 2).c(14, -48, 27, -60, 2);
  P.p(COPPER).e(-27, -60, 3, 3).e(28, -62, 3, 3);
  card(P, -29, -66, -0.4, '#e03c3c', false, 5, 7); card(P, 30, -68, 0.5, '#1a1424', true, 5, 7);
  // body: a brass barrel with a green felt vest and a gear
  P.p(BRASS, { tex: 0.05 }).r(-15, -52, 30, 32, 0.35);
  P.p(FELT).poly([-13, -50, -3, -50, 0, -32, 3, -50, 13, -50, 13, -24, -13, -24]);
  P.p(GOLD).e(0, -38, 6, 6); P.p(BRASS, { tone: 1 }).e(0, -38, 2.5, 2.5);
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; P.dot(Math.round(Math.cos(a) * 7.5) - 0.5, -38 + Math.round(Math.sin(a) * 7.5) - 0.5, '#b87010', 2, 2); }
  for (const y of [-48, -28]) P.p(COPPER, { tone: 2 }).r(-15, y, 30, 2, 0);
  // steam pipe and puffs
  P.p(IRON).c(10, -52, 12, -62, 1.5);
  for (const [x, y, r] of [[13, -66, 3], [16, -72, 4], [12, -79, 3]]) P.p(['#6a6a7a', '#b0b0c0', '#dcdce8', '#ffffff'] as Ramp, { soft: true }).e(x, y, r, r);
  // lower arms dealing from a card shoe
  P.p(BRASS).c(-14, -32, -22, -24, 2).c(14, -32, 22, -26, 2);
  P.p(['#20140a', '#4a2a14', '#6a4220', '#8a5a30'] as Ramp).r(16, -30, 12, 7, 0.2);
  card(P, 24, -32, 0.15, '#e03c3c', false, 4, 5);
  card(P, -23, -22, -0.9, '#1a1424', false, 4, 6);
  // neck and clock head
  P.p(IRON).r(-3, -58, 6, 6, 0.2);
  P.p(BRASS).e(0, -68, 12, 12);
  P.p(['#5a5040', '#d8ccb0', '#f4ecd4', '#fffaf0'] as Ramp).e(0, -68, 9, 9);
  for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; P.dot(Math.round(Math.sin(a) * 7) - 0.5, -68 - Math.round(Math.cos(a) * 7) - 0.5, '#3a2a1a'); }
  P.p(['#1a0a0a', '#3a1a1a', '#5a2020', '#7a3030'] as Ramp, { flat: true }).c(0, -68, 0, -74, 0.6).c(0, -68, 5, -66, 0.6);
  P.dot(-1, -69, '#e03c3c', 2, 2);
  P.p(BRASS).r(-2, -84, 4, 4, 0.3); // winding key
  P.p(BRASS, { tone: 3 }).poly([-6, -88, -2, -84, 2, -84, 6, -88, 2, -86, -2, -86]);
}

/** The Plague Abbess, Mother of Rot: a tall nun in a bird-beaked plague mask, swinging a censer of
 *  green smoke, a rosary of cards at her belt. */
function abbess(P: Pix) {
  // robe: a tall cone to the floor, ragged hem
  P.p(ROBE, { tex: 0.08 }).poly([-8, -62, 8, -62, 20, -4, 14, 0, 8, -3, 2, 0, -4, -3, -10, 0, -16, -3, -20, -4]);
  P.p(ROBE, { tone: 1 }).c(0, -56, 0, -6, 0.6);
  // white wimple framing the mask
  P.p(SHIRT).e(0, -64, 11, 10);
  P.p(ROBE).poly([-12, -70, 0, -82, 12, -70, 13, -58, 10, -64, -10, -64, -13, -58]);
  // bone bird mask with red glass eyes and a long beak
  P.p(BONE).e(-1, -66, 7, 7);
  P.p(BONE).poly([-4, -64, -22, -56, -20, -54, -3, -59]);
  P.p(BONE, { tone: 1 }).c(-4, -60, -19, -55, 0.4);
  P.p(['#3a0408', '#a01020', '#e03040', '#ff9090'] as Ramp).e(-3, -68, 2.6, 2.6).e(3, -67, 2.2, 2.2);
  P.dot(-4, -69, '#ffffff').dot(2, -68, '#ffffff');
  // arms: one holds the censer chain out, one holds a rosary of cards
  P.p(ROBE).c(-9, -54, -18, -38, 3.2).c(9, -54, 14, -36, 3.2);
  P.p(BONE).e(-19, -36, 2.5, 2.5).e(14, -34, 2.5, 2.5);
  P.p(IRON, { flat: true }).c(-19, -36, -24, -20, 0.4);
  P.p(BRASS).e(-25, -16, 5, 5); P.p(BRASS, { tone: 1 }).r(-29, -17, 8, 1, 0);
  const SMOKE: Ramp = ['#2a4a10', '#5a8a24', '#8ac040', '#c8f080'];
  P.p(SMOKE, { soft: true }).c(-25, -21, -29, -29, 1.3).c(-29, -29, -25, -37, 1.1).c(-25, -37, -30, -46, 0.9);
  P.p(SMOKE, { soft: true }).c(-23, -22, -21, -30, 0.8).c(-21, -30, -24, -36, 0.7);
  for (const [x, y] of [[-31, -50], [-22, -41], [-33, -36]]) P.dot(x, y, '#d0ff70');
  for (let i = 0; i < 5; i++) card(P, 13 - i * 1.5, -30 + i * 3.2, 0.3 - i * 0.12, i % 2 ? '#1a1424' : '#3a8a3a', false, 3, 4);
  // gold belt, a cracked holy symbol
  P.p(GOLD, { soft: true }).r(-10, -46, 20, 2, 0.1);
  P.p(GOLD).r(-2, -44, 3, 9, 0).r(-4, -41, 7, 2, 0);
}

/** The Void Dealer, the Last Hand: a faceless figure made of stars, floating, its hands fans of cards,
 *  a single ring of light where a face should be. */
function voidDealer(P: Pix) {
  const y0 = -8;
  // trailing wisps instead of legs
  // cloak: a wide flared shape
  P.p(VOID, { tex: 0.05 }).poly([-10, y0 - 62, 10, y0 - 62, 24, y0 - 24, 12, y0 - 22, 5, y0 - 8, 0, y0 + 2, -5, y0 - 8, -12, y0 - 22, -24, y0 - 24]);
  for (const [x, y, c] of [[-2, 6, '#8aa0ff'], [2, 10, '#ffffff'], [-1, 14, '#4a5aa8'], [9, -4, '#8aa0ff'], [-9, -2, '#ffffff']] as [number, number, string][]) P.dot(x, y0 + y, c);
  // hood and the empty face with a ring of light
  P.p(VOID).e(0, y0 - 68, 11, 12);
  P.p(['#000000', '#000000', '#02020a', '#050514'] as Ramp, { flat: true }).e(0, y0 - 66, 7, 8);
  P.p(['#4a5aa8', '#a8b8ff', '#e0e8ff', '#ffffff'] as Ramp, { flat: true }).arc(0, y0 - 66, 4, 0, Math.PI * 2, 0.6);
  // stars over the body
  const stars: [number, number][] = [[-6, -54], [5, -48], [-12, -36], [10, -32], [-2, -40], [14, -24], [-16, -26], [3, -28], [-5, -22], [8, -58], [-9, -74], [7, -76]];
  for (const [x, y] of stars) P.dot(x, y0 + y, '#ffffff');
  for (const [x, y] of [[-6, -54], [10, -32], [-16, -26]]) P.dot(x - 1, y0 + y, '#8aa0ff').dot(x + 1, y0 + y, '#8aa0ff').dot(x, y0 + y - 1, '#8aa0ff').dot(x, y0 + y + 1, '#8aa0ff');
  // arms of smoke ending in fans of five cards
  P.p(VOID).c(-9, y0 - 54, -24, y0 - 46, 3).c(9, y0 - 54, 24, y0 - 50, 3);
  for (let i = 0; i < 5; i++) {
    const a = -0.9 + i * 0.45;
    card(P, -26 + Math.sin(a) * 7, y0 - 48 - Math.cos(a) * 7, a, ['#e03c3c', '#1a1424', '#e03c3c', '#1a1424', '#f0b030'][i], false, 4, 7);
    card(P, 26 + Math.sin(a) * 7, y0 - 52 - Math.cos(a) * 7, a, '#f0b030', true, 4, 7);
  }
  // a single card hovering before it, face down
  card(P, 0, y0 - 30, 0.08, '#f0b030', true, 6, 9);
}

// ---- Monsters -------------------------------------------------------------------------------
/** Card Imp (Velvet Pit): a small red imp hiding behind a playing card, horns and a pointed tail. */
function cardImp(P: Pix) {
  P.p(RED, { flat: true }).c(8, -6, 15, -12, 0.8); P.p(RED).poly([14, -15, 18, -12, 14, -10]);
  P.p(RED).c(-3, -8, -4, -1, 1.6).c(3, -8, 4, -1, 1.6);
  P.p(RED).e(0, -13, 7, 6);
  P.p(RED).e(0, -24, 7, 6);
  P.p(BONE).poly([-6, -28, -9, -35, -3, -29]).poly([6, -28, 9, -35, 3, -29]);
  P.dot(-4, -25, '#ffe070', 2, 2).dot(2, -25, '#ffe070', 2, 2).dot(-3, -25, '#1a0a0a').dot(3, -25, '#1a0a0a');
  P.p(SHIRT, { flat: true }).c(-2, -20, 2, -20, 0.4);
  // the card it hides behind
  P.save().translate(-6, -12).rotate(-0.15); P.p(CARD, { flat: true }).r(-6, -8, 12, 16, 0.08); P.restore();
  P.dot(-8, -15, '#e03c3c', 3, 3).dot(-7, -12, '#e03c3c').dot(-11, -18, '#e03c3c').dot(-3, -6, '#e03c3c');
  P.p(RED).e(-11, -15, 2, 2).e(0, -11, 2, 2);
}

/** Mask Moth (Hall of Masks): a moth whose wings are the comedy and tragedy masks. */
function maskMoth(P: Pix) {
  const y0 = -14;
  P.p(SHIRT).e(-11, y0 - 8, 10, 9);
  P.p(BLACK).e(11, y0 - 8, 10, 9);
  P.dot(-14, y0 - 11, '#1a1424', 2, 2).dot(-9, y0 - 11, '#1a1424', 2, 2).dot(8, y0 - 11, '#ff4060', 2, 2).dot(13, y0 - 11, '#ff4060', 2, 2);
  P.p(RED, { flat: true }).arc(-11, y0 - 7, 3, 0.4, 2.7, 0.5);
  P.p(SHIRT, { flat: true }).arc(11, y0 - 3, 3, 3.6, 5.8, 0.5);
  P.p(PURP).e(-8, y0 + 4, 6, 4).e(8, y0 + 4, 6, 4);
  P.p(['#2a1a10', '#6a4a2a', '#9a7040', '#c8a060'] as Ramp).c(0, y0 - 16, 0, y0 + 8, 2.4);
  P.p(['#2a1a10', '#6a4a2a', '#9a7040', '#c8a060'] as Ramp, { flat: true }).c(-1, y0 - 16, -5, y0 - 22, 0.4).c(1, y0 - 16, 5, y0 - 22, 0.4);
  P.dot(-6, y0 - 23, '#ffe070').dot(5, y0 - 23, '#ffe070');
}

/** Brass Beetle (Gearworks): a clockwork beetle with a winding key in its back and a gear shell. */
function brassBeetle(P: Pix) {
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) P.p(IRON, { flat: true }).c(s * 6, -7 - i * 3, s * 13, -1 - i * 3 + 3, 0.6);
  P.p(BRASS, { tex: 0.06 }).e(0, -10, 13, 8);
  P.p(BRASS, { tone: 0 }).c(0, -17, 0, -3, 0.4);
  P.p(COPPER).e(-14, -9, 5, 4);
  P.dot(-17, -10, '#60e0ff', 2, 2);
  P.p(IRON, { flat: true }).c(-17, -12, -22, -16, 0.5).c(-16, -12, -19, -18, 0.5);
  P.p(GOLD).e(-4, -12, 3, 3).e(5, -10, 2.5, 2.5);
  P.p(BRASS).c(2, -17, 2, -22, 0.8);
  P.p(BRASS).poly([-4, -26, 2, -22, 8, -26, 8, -21, 2, -22, -4, -21]);
}

/** Rot Toad (Rot Chapel): a fat green toad with mushrooms and candles growing from its back. */
function rotToad(P: Pix) {
  P.p(ROT).e(-12, -3, 5, 3).e(12, -3, 5, 3);
  P.p(ROT, { tex: 0.1 }).e(0, -11, 15, 10);
  P.p(['#3a3010', '#a89040', '#d8c070', '#f4e8a8'] as Ramp).e(0, -7, 10, 5);
  P.p(ROT).e(-9, -19, 4, 4).e(4, -19, 4, 4);
  P.dot(-10, -20, '#ffd040', 2, 2).dot(3, -20, '#ffd040', 2, 2).dot(-10, -20, '#1a1a0a').dot(3, -20, '#1a1a0a');
  P.p(['#1a0a0a', '#3a1414', '#5a2020', '#7a3030'] as Ramp, { flat: true }).c(-11, -13, 3, -13, 0.4);
  for (const [x, y] of [[-12, -10], [10, -14], [6, -8]]) P.dot(x, y, '#2a4a10', 2, 1);
  // mushrooms and a candle on its back
  P.p(SHIRT).c(9, -20, 9, -25, 1); P.p(RED).e(9, -26, 4, 2.5); P.dot(8, -27, '#ffffff');
  P.p(SHIRT).c(14, -16, 15, -20, 0.8); P.p(PURP).e(15, -21, 3, 2);
  P.p(['#4a4030', '#a89870', '#d8ccb0', '#f8f0dc'] as Ramp).r(-3, -28, 3, 7, 0.2); P.dot(-2, -30, '#9aff60', 1, 2);
}

/** Star Wisp (Empty Table): a floating blue flame with a star at its core and a trail of sparks. */
function starWisp(P: Pix) {
  const y0 = -10;
  for (const [x, y, c] of [[-2, 4, '#4a6aff'], [3, 8, '#8aa0ff'], [-1, 12, '#c8d4ff']] as [number, number, string][]) P.dot(x, y0 + y, c);
  P.p(['#0a0a40', '#2a3aaa', '#5a7aff', '#a8c0ff'] as Ramp, { soft: true }).poly([0, y0 - 30, 9, y0 - 12, 8, y0 - 2, 0, y0 + 2, -8, y0 - 2, -9, y0 - 12, -4, y0 - 22, -1, y0 - 18]);
  P.p(['#2a3aaa', '#8aa0ff', '#d0dcff', '#ffffff'] as Ramp, { soft: true }).e(0, y0 - 8, 5, 6);
  P.dot(0, y0 - 12, '#ffffff', 1, 7).dot(-3, y0 - 9, '#ffffff', 7, 1).dot(-1, y0 - 10, '#ffffff', 3, 3);
  P.dot(-3, y0 - 6, '#1a1a4a', 2, 2).dot(2, y0 - 6, '#1a1a4a', 2, 2);
}

// ---- Rendering ------------------------------------------------------------------------------
interface Out { name: string; w: number; h: number; ax: number; ay: number; data: number[] }
function render(name: string, w: number, h: number, ax: number, ay: number, draw: (P: Pix) => void): Out {
  const P = new Pix(w, h).translate(ax, ay);
  draw(P);
  const f = P.finish(ax, ay);
  return { name, w: f.w, h: f.h, ax, ay, data: Array.from(f.data) };
}
const old = (name: string, id: string, anim: string): Out => { const f = renderFrame(id, anim, 0); return { name, w: f.w, h: f.h, ax: f.ax, ay: f.ay, data: Array.from(f.data) }; };

const out: Out[] = [
  render('pitboss', 80, 80, 40, 74, pitBoss),
  render('jester', 70, 110, 35, 104, jester),
  render('croupier', 80, 100, 40, 94, croupier),
  render('abbess', 80, 90, 44, 84, abbess),
  render('void', 80, 100, 40, 94, voidDealer),
  render('imp', 44, 44, 22, 40, cardImp),
  render('moth', 50, 44, 25, 40, maskMoth),
  render('beetle', 54, 40, 30, 36, brassBeetle),
  render('toad', 44, 40, 22, 36, rotToad),
  render('wisp', 30, 50, 15, 46, starWisp),
  old('warden-ref', 'warden', 'idle'), old('ogre-ref', 'ogre', 'idle'), old('gnawer-ref', 'gnawer', 'idle'), old('bat-ref', 'bat', 'idle'),
];
writeFileSync(process.argv[2], JSON.stringify(out));
console.log(out.map(o => `${o.name} ${o.w}x${o.h}`).join('\n'));
