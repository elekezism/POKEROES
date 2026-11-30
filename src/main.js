// The game: the one-shot's script, carried over as it was. The grow step splits it
// by what the code does and moves it to TypeScript.
import '../assets/heroes.js';
import '../assets/monsters.js';
import '../assets/backdrop.js';
import './config.js';

'use strict';
// Rulebreaker Bosses: throw poker hands at dungeon monsters; each monster breaks one poker rule.
// Art is drawn in code at half resolution (one art pixel = 2 logical pixels), CRT scanlines on top.

// ---- Built to be checked ----------------------------------------------------------------
const params = new URLSearchParams(location.search);
const tune = new Proxy({}, { get: (_, k) => CONFIG[k].value }); // live: tune.speed is CONFIG.speed.value
const STEP = 1 / 60;
const W = 640, H = 360;          // logical size; art pixels are 2x2 logical pixels
const PIXEL = true;
const FONT = "'Palatino Linotype','Book Antiqua',Georgia,serif";
const TITLE = 'Rulebreaker Bosses';
const CONTROLS = ['Mouse: pick cards, rooms and buttons', '1-8: raise a card   D: discard   Space: throw',
  'L: hand levels   M: mute'];
const clock = window.GAME_CLOCK || { now: () => performance.now() / 1000 };
const CHEAP = params.get('render') === 'cheap';
let seed;
function rng() { // mulberry32; every gameplay random call reads this, never Math.random
  seed = (seed + 0x6D2B79F5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), seed | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
let vseed = 7; // visual-only randomness (sparks, shake, brick texture), never gameplay
function vr() { vseed = (Math.imul(vseed, 1664525) + 1013904223) >>> 0; return vseed / 4294967296; }
const events = [];

// ---- Screen ---------------------------------------------------------------------------
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
let SCALE = 1, crt = null;
function fit() {
  const k = Math.min(innerWidth / W, innerHeight / H);
  const s = k >= 1 ? Math.floor(k) : k;
  const r = s * (devicePixelRatio || 1);
  SCALE = r;
  canvas.width = Math.round(W * r); canvas.height = Math.round(H * r);
  canvas.style.width = Math.round(W * s) + 'px'; canvas.style.height = Math.round(H * s) + 'px';
  canvas.style.marginTop = Math.max(0, Math.floor((innerHeight - H * s) / 2)) + 'px';
  canvas.style.imageRendering = 'pixelated';
  ctx.setTransform(r, 0, 0, r, 0, 0); ctx.imageSmoothingEnabled = false;
  crt = makeCrt(canvas.width, canvas.height, r);
}
function makeCrt(w, h, r) { // scanlines on every art-pixel row, and a vignette
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d');
  g.fillStyle = 'rgba(0,0,0,0.16)';
  const pitch = 2 * r, th = Math.max(1, Math.round(r * 0.6));
  for (let y = 0; y < h; y += pitch) g.fillRect(0, Math.round(y + pitch - th), w, th);
  const v = g.createRadialGradient(w / 2, h / 2, h * 0.35, w / 2, h / 2, h * 0.95);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.55)');
  g.fillStyle = v; g.fillRect(0, 0, w, h);
  return c;
}
addEventListener('resize', fit);
function clear(c) { ctx.fillStyle = c; ctx.fillRect(0, 0, W, H); }
// UI type: Bahnschrift (a Windows system face, condensed DIN) for numbers and labels; the serif stays for names and headers
const UIF = "Bahnschrift, 'DIN Alternate', 'Segoe UI', 'Helvetica Neue', Arial, sans-serif";
const T = { ink: '#15111b', edge: '#3d3040', bone: '#efe4cc', muted: '#a8988a', ember: '#ff8a3d', blood: '#e0394a', life: '#4fcf6a', mana: '#6cc6ff', gold: '#ffc94a' };
let FAMILY = UIF;
function setFont(size, bold = true) { ctx.font = `${bold ? '600 ' : ''}${size}px ${FAMILY}`; }
function dtext(...a) { FAMILY = FONT; try { text(...a); } finally { FAMILY = UIF; } }
function text(s, x, y, size, c, align = 'center', shadow = true, bold = true) {
  setFont(size, bold); ctx.textAlign = align; ctx.textBaseline = 'middle';
  if (shadow) { ctx.fillStyle = 'rgba(6,3,9,0.75)'; ctx.fillText(s, x, y + 1); }
  ctx.fillStyle = c; ctx.fillText(s, x, y);
}
function wrap(s, maxW, size) {
  setFont(size, false); const words = String(s).split(' '); const lines = []; let line = '';
  for (const w of words) { const t = line ? line + ' ' + w : w; if (ctx.measureText(t).width > maxW && line) { lines.push(line); line = w; } else line = t; }
  if (line) lines.push(line); return lines;
}
function para(s, x, y, maxW, size, c, lh = size + 3, align = 'left') {
  const ls = wrap(s, maxW, size); ls.forEach((l, i) => text(l, x, y + i * lh, size, c, align, true, false)); return ls.length * lh;
}
function rect(x, y, w, h, c) { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); }

// ---- Input: keys by position (event.code), pointer in logical pixels --------------------
const down = new Set(), hit = new Set();
const pressed = code => hit.has(code);
addEventListener('keydown', e => {
  startAudio();
  if (!e.repeat) { down.add(e.code); hit.add(e.code); }
  if (e.code === 'Space' || e.code.startsWith('Arrow') || e.code === 'Tab') e.preventDefault();
});
addEventListener('keyup', e => down.delete(e.code));
const mouse = { x: -99, y: -99 }, clicks = [];
function toLogical(e) { const b = canvas.getBoundingClientRect(); return { x: (e.clientX - b.left) * W / b.width, y: (e.clientY - b.top) * H / b.height }; }
canvas.addEventListener('pointerdown', e => { startAudio(); const p = toLogical(e); mouse.x = p.x; mouse.y = p.y; clicks.push(p); });
canvas.addEventListener('pointermove', e => { const p = toLogical(e); mouse.x = p.x; mouse.y = p.y; });
addEventListener('blur', () => down.clear());

// ---- Audio: Web Audio, started on first input, mute on M ----------------------------------
let audio = null, muted = false, noiseBuf = null;
function startAudio() {
  if (!audio) {
    const ac = window.GAME_AUDIO || new (window.AudioContext || window.webkitAudioContext)();
    const out = ac.createGain(); out.gain.value = muted ? 0 : tune.volume;
    out.connect(ac.destination); audio = { ac, out };
    noiseBuf = ac.createBuffer(1, ac.sampleRate * 0.5, ac.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = vr() * 2 - 1;
  }
  if (audio.ac.state === 'suspended') audio.ac.resume();
}
function setMuted(m) { muted = m; if (audio) audio.out.gain.value = m ? 0 : tune.volume; }
addEventListener('tune', () => setMuted(muted));
function tone(freq, dur, type = 'square', vol = 0.2, slide = 1, delay = 0) {
  if (!audio || muted) return;
  const t = audio.ac.currentTime + delay, o = audio.ac.createOscillator(), g = audio.ac.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slide !== 1) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq * slide), t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(audio.out); o.start(t); o.stop(t + dur + 0.02);
}
function noise(dur, vol = 0.2, freq = 1200, delay = 0) {
  if (!audio || muted) return;
  const t = audio.ac.currentTime + delay, s = audio.ac.createBufferSource(), f = audio.ac.createBiquadFilter(), g = audio.ac.createGain();
  s.buffer = noiseBuf; f.type = 'lowpass'; f.frequency.value = freq;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  s.connect(f).connect(g).connect(audio.out); s.start(t); s.stop(t + dur + 0.02);
}
const sfx = {
  pick() { tone(660, 0.05, 'square', 0.07); },
  drop() { tone(420, 0.05, 'square', 0.06); },
  click() { tone(520, 0.04, 'triangle', 0.1); },
  burn() { noise(0.3, 0.18, 900); tone(220, 0.25, 'sawtooth', 0.05, 0.5); },
  throw() { noise(0.18, 0.14, 2500); tone(300, 0.15, 'triangle', 0.08, 2.2); },
  pts(k) { tone(330 * Math.pow(1.07, k), 0.08, 'square', 0.09); },
  mult(k) { tone(260 * Math.pow(1.07, k), 0.12, 'sawtooth', 0.08); tone(520 * Math.pow(1.07, k), 0.1, 'square', 0.04); },
  bad() { tone(160, 0.2, 'sawtooth', 0.1, 0.6); },
  hit(big) { tone(big ? 70 : 110, 0.25, 'sine', 0.35, 0.5); noise(0.2, big ? 0.3 : 0.15, 600); },
  hurt() { tone(180, 0.3, 'sawtooth', 0.15, 0.4); noise(0.2, 0.2, 400); },
  kill() { [523, 392, 262, 196].forEach((f, i) => tone(f, 0.18, 'square', 0.1, 1, i * 0.07)); noise(0.5, 0.25, 700); },
  coin() { tone(988, 0.07, 'square', 0.08); tone(1319, 0.12, 'square', 0.08, 1, 0.07); },
  level() { [392, 494, 587, 784].forEach((f, i) => tone(f, 0.14, 'triangle', 0.12, 1, i * 0.06)); },
  boss() { tone(55, 1.0, 'sawtooth', 0.15, 0.8); tone(82, 1.0, 'square', 0.06, 0.8); },
  win() { [262, 330, 392, 523, 659, 784].forEach((f, i) => tone(f, 0.25, 'triangle', 0.12, 1, i * 0.1)); },
  lose() { [392, 330, 262, 196, 131].forEach((f, i) => tone(f, 0.3, 'sawtooth', 0.1, 1, i * 0.15)); },
};

// ---- Pixel art: figures drawn in code, hardened to whole pixels, one dark outline, one shading model ----
function mk(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function painter(g) {
  return {
    g,
    r(x, y, w, h, c) { g.fillStyle = c; g.fillRect(x, y, w, h); },
    e(x, y, rx, ry, c) { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); g.fill(); },
    p(pts, c) { g.fillStyle = c; g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.closePath(); g.fill(); },
    l(x1, y1, x2, y2, w, c) { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); },
    a(x, y, rad, a0, a1, w, c) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(x, y, rad, a0, a1); g.stroke(); },
  };
}
function harden(c) {
  const g = c.getContext('2d'); const im = g.getImageData(0, 0, c.width, c.height); const a = im.data;
  for (let i = 3; i < a.length; i += 4) a[i] = a[i] < 120 ? 0 : 255;
  g.putImageData(im, 0, 0);
}
function shadeModel(c) { // light from the torches at upper left: warm tint, then a Bayer-dithered cool shadow toward lower right
  const g = c.getContext('2d'); g.save(); g.globalCompositeOperation = 'source-atop';
  const w = c.width, h = c.height;
  g.fillStyle = 'rgba(255,170,90,0.10)'; g.fillRect(0, 0, Math.floor(w * 0.45), h);
  g.fillStyle = 'rgba(18,16,48,0.5)';
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const s = (x / w) * 0.85 + (y / h) * 0.45 - 0.62;
    if (s > 0 && BAYER[y & 3][x & 3] / 16 < s * 3.2) g.fillRect(x, y, 1, 1);
  }
  g.restore();
}
function silhouette(c, col) { const s = mk(c.width, c.height); const g = s.getContext('2d'); g.drawImage(c, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, s.width, s.height); return s; }
function outlined(c, col) {
  const o = mk(c.width + 2, c.height + 2); const g = o.getContext('2d'); const s = silhouette(c, col);
  for (const [dx, dy] of [[0, 1], [2, 1], [1, 0], [1, 2]]) g.drawImage(s, dx, dy);
  g.drawImage(c, 1, 1); return o;
}
const ART = {};
// Heroes and monsters drawn in Pixelwright (assets/heroes.js, assets/monsters.js): already outlined and shaded, placed 1 px in so sizes match the code art
const HERO_IMG = {};
for (const [k, src] of Object.entries({ ...(window.HERO_ART || {}), ...(window.MONSTER_ART || {}) })) { const im = new Image(); im.src = src; HERO_IMG[k] = im; }
function sprite(key) {
  if (ART[key]) return ART[key];
  const im = HERO_IMG[key];
  if (im && im.complete && im.naturalWidth) {
    const c = mk(im.naturalWidth + 2, im.naturalHeight + 2); c.getContext('2d').drawImage(im, 1, 1);
    return ART[key] = { img: c, white: silhouette(c, '#ffffff'), red: silhouette(c, '#ff3030'), w: c.width, h: c.height };
  }
  if (im) return codeSprite(key); // not loaded yet: draw the code version this frame, never cache it under the key
  return ART[key] = codeSprite(key);
}
const CODE_ART = {};
function codeSprite(key) {
  if (CODE_ART[key]) return CODE_ART[key];
  const def = FIG[key]; const c = mk(def.w, def.h); const P = painter(c.getContext('2d'));
  def.draw(P); harden(c); shadeModel(c);
  const img = outlined(c, '#0a060c');
  return CODE_ART[key] = { img, white: silhouette(img, '#ffffff'), red: silhouette(img, '#ff3030'), w: img.width, h: img.height };
}
function drawSprite(key, x, y, opts = {}) { // x,y: top-left in logical pixels; art pixel = 2
  const s = sprite(key); const k = 2;
  const X = Math.round(x / 2) * 2, Y = Math.round(y / 2) * 2;
  ctx.drawImage(s.img, X, Y, s.w * k, s.h * k);
  if (opts.flash) { ctx.globalAlpha = Math.min(1, opts.flash); ctx.drawImage(opts.red ? s.red : s.white, X, Y, s.w * k, s.h * k); ctx.globalAlpha = 1; }
}

// Figures: heroes from behind (60x80 art), monsters facing left (64x64), bosses (80x80)
const SK = '#e0b088';
function hand(P, x, y, col, dark) { P.e(x, y, 5, 5, col); P.r(x - 4, y - 11, 9, 9, col); P.p([x + 3, y - 1, x + 8, y - 6, x + 7, y + 2], col); P.r(x - 2, y - 11, 1, 5, dark); P.r(x, y - 11, 1, 5, dark); P.r(x + 2, y - 11, 1, 5, dark); }
const FIG = {
  knight: { w: 60, h: 80, name: 'Ser Brannoc', draw(P) {
    P.p([12, 80, 15, 50, 45, 50, 48, 80], '#4a5262');
    P.p([17, 80, 19, 54, 41, 54, 43, 80], '#9a2a24'); P.r(19, 54, 22, 3, '#c8a040');
    P.r(9, 54, 8, 26, '#6a7282'); P.r(9, 66, 8, 3, '#4a5262');
    P.l(45, 52, 51, 24, 8, '#6a7282'); hand(P, 52, 18, '#a8b4c4', '#5a6272');
    P.e(13, 50, 10, 7, '#8a96a8'); P.e(47, 50, 10, 7, '#8a96a8'); P.e(12, 48, 6, 3, '#c4ccd8'); P.e(46, 48, 6, 3, '#c4ccd8');
    P.e(30, 36, 10, 12, '#8a96a8'); P.r(20, 38, 20, 9, '#6a7282'); P.e(27, 31, 4, 5, '#c4ccd8');
    P.p([28, 25, 32, 25, 36, 10, 30, 6, 25, 12], '#b8302a'); P.p([30, 6, 36, 10, 40, 22, 35, 14], '#8a2018');
  } },
  rogue: { w: 60, h: 80, name: 'Vexa', draw(P) {
    P.p([13, 80, 17, 46, 43, 46, 47, 80], '#24382a');
    P.p([16, 80, 18, 52, 42, 52, 44, 80], '#1c2e20');
    P.l(19, 74, 39, 52, 3, '#c8ccd4'); P.l(39, 74, 19, 52, 3, '#c8ccd4');
    P.r(36, 50, 6, 3, '#5a3e2a'); P.r(18, 50, 6, 3, '#5a3e2a');
    P.r(11, 52, 6, 28, '#2e4a32');
    P.l(43, 50, 50, 22, 5, '#2e4a32'); hand(P, 50, 18, SK, '#a07050');
    P.p([18, 48, 21, 30, 30, 10, 39, 30, 42, 48], '#2e4a32'); P.p([30, 10, 33, 20, 30, 34, 26, 22], '#3e5e42');
    P.r(20, 46, 20, 4, '#1c2e20');
  } },
  witch: { w: 60, h: 80, name: 'Morwen', draw(P) {
    P.p([9, 80, 16, 48, 44, 48, 51, 80], '#4a2a5e'); P.p([24, 80, 28, 52, 32, 52, 36, 80], '#3a1e4a');
    P.p([19, 40, 41, 40, 44, 66, 16, 66], '#b8c0d0'); P.r(22, 50, 2, 14, '#8a92a8'); P.r(36, 50, 2, 14, '#8a92a8');
    P.r(9, 52, 7, 28, '#4a2a5e');
    P.l(44, 52, 50, 24, 6, '#4a2a5e'); hand(P, 51, 19, '#d8c0b0', '#987868');
    P.e(30, 40, 24, 5, '#2a1a3a'); P.p([20, 39, 40, 39, 35, 22, 46, 4, 30, 16], '#3a2450');
    P.r(21, 34, 18, 3, '#c89a3a'); P.r(28, 34, 3, 3, '#e8d070');
  } },
  brute: { w: 60, h: 80, name: 'Gorr', draw(P) {
    P.l(12, 78, 46, 20, 3, '#5a3a22'); P.p([40, 14, 54, 8, 58, 26, 46, 30], '#8a96a8'); P.p([54, 8, 58, 26, 56, 14], '#c4ccd8');
    P.p([2, 80, 4, 46, 20, 38, 40, 38, 56, 46, 58, 80], '#b07a52');
    P.p([6, 46, 20, 40, 40, 40, 54, 46, 50, 52, 10, 52], '#6a4a2e');
    P.r(4, 62, 52, 4, '#3a2416'); P.r(26, 62, 6, 4, '#c8a040');
    P.r(0, 50, 9, 30, '#b07a52'); P.r(0, 60, 9, 3, '#6a4a2e');
    P.l(51, 50, 54, 24, 10, '#b07a52'); hand(P, 54, 18, '#c08a60', '#7a4a2a');
    P.r(29, 44, 2, 18, '#8a5a3a'); P.e(20, 50, 7, 5, '#c08a60'); P.e(40, 50, 7, 5, '#c08a60'); P.e(30, 32, 8, 9, '#a06e48'); P.r(28, 20, 4, 5, '#3a2416'); P.r(29, 16, 2, 5, '#3a2416');
  } },
  gambler: { w: 60, h: 80, name: 'Lucky Sal', draw(P) {
    P.p([13, 80, 17, 48, 43, 48, 47, 80], '#2c2838'); P.r(29, 64, 2, 16, '#14121a');
    P.r(17, 48, 26, 4, '#a02a3a'); P.l(17, 54, 15, 80, 1, '#c8a040'); P.l(43, 54, 45, 80, 1, '#c8a040');
    P.r(10, 52, 7, 28, '#2c2838');
    P.l(43, 52, 50, 24, 6, '#2c2838'); P.r(46, 26, 8, 3, '#e8e0d0'); hand(P, 51, 20, SK, '#a07050');
    P.e(30, 40, 9, 9, '#3a2a1a');
    P.r(17, 30, 26, 4, '#16141c'); P.r(21, 8, 18, 23, '#1e1c26'); P.r(21, 25, 18, 4, '#a02a3a'); P.r(22, 9, 3, 15, '#34303e');
  } },
  // ---- Monsters
  gnawer: { w: 64, h: 64, name: 'Gnawer', draw(P) {
    P.l(46, 46, 58, 40, 3, '#9a7a72'); P.l(58, 40, 61, 26, 2, '#9a7a72');
    P.e(36, 46, 20, 12, '#7a6658'); for (let i = 0; i < 5; i++) P.p([24 + i * 6, 37, 27 + i * 6, 29, 30 + i * 6, 37], '#5a4a40');
    P.e(17, 42, 11, 9, '#8a7464'); P.p([9, 40, 0, 47, 10, 48], '#8a7464');
    P.p([12, 35, 9, 20, 19, 33], '#8a7464'); P.p([19, 34, 23, 20, 26, 35], '#8a7464'); P.p([13, 33, 12, 25, 17, 32], '#c07a7a');
    P.r(10, 38, 4, 3, '#ff3a2a'); P.r(2, 47, 2, 4, '#f0e8d0'); P.r(5, 47, 2, 4, '#f0e8d0');
    P.r(22, 55, 4, 8, '#5a4a40'); P.r(44, 55, 4, 8, '#5a4a40'); P.r(30, 56, 4, 7, '#5a4a40');
  } },
  bat: { w: 64, h: 64, name: 'Cave Bat', draw(P) {
    P.p([32, 28, 2, 10, 6, 22, 0, 32, 10, 30, 8, 42, 18, 34, 30, 40], '#5a3a5a');
    P.p([32, 28, 62, 10, 58, 22, 64, 32, 54, 30, 56, 42, 46, 34, 34, 40], '#5a3a5a');
    P.l(30, 30, 4, 12, 1, '#2a1a2a'); P.l(34, 30, 60, 12, 1, '#2a1a2a');
    P.e(32, 34, 7, 11, '#3a2a40'); P.e(32, 22, 7, 6, '#3a2a40');
    P.p([26, 19, 25, 8, 30, 17], '#3a2a40'); P.p([38, 19, 39, 8, 34, 17], '#3a2a40');
    P.r(28, 21, 3, 2, '#ffd040'); P.r(34, 21, 3, 2, '#ffd040'); P.r(29, 26, 1, 3, '#f0e8d0'); P.r(34, 26, 1, 3, '#f0e8d0');
    P.l(28, 44, 26, 52, 2, '#3a2a40'); P.l(36, 44, 38, 52, 2, '#3a2a40');
  } },
  slime: { w: 64, h: 64, name: 'Bog Slime', draw(P) {
    P.e(32, 58, 29, 6, '#2e6a2e'); P.e(32, 42, 25, 20, '#4a9a4a'); P.e(30, 26, 12, 10, '#4a9a4a');
    P.r(10, 56, 3, 7, '#2e6a2e'); P.r(48, 57, 4, 6, '#2e6a2e'); P.r(30, 58, 3, 5, '#2e6a2e');
    P.e(22, 38, 5, 6, '#f0f0e0'); P.e(36, 38, 5, 6, '#f0f0e0'); P.r(20, 38, 3, 4, '#101810'); P.r(34, 38, 3, 4, '#101810');
    P.e(29, 51, 9, 3, '#1a3a1a'); P.r(24, 49, 2, 2, '#d8f0c8');
    P.e(22, 26, 4, 3, '#a8e098'); P.e(44, 44, 2, 2, '#8ad07a'); P.e(14, 46, 2, 2, '#8ad07a');
  } },
  skeleton: { w: 64, h: 64, name: 'Bone Archer', draw(P) {
    P.a(14, 32, 16, -1.15, 1.15, 2, '#7a5a32'); P.l(21, 18, 21, 46, 1, '#d8d0b8');
    P.e(32, 12, 8, 8, '#d8d0b8'); P.r(28, 18, 9, 5, '#d8d0b8'); P.r(28, 10, 3, 3, '#1a1010'); P.r(34, 10, 3, 3, '#1a1010');
    P.r(29, 11, 1, 1, '#ff4030'); P.r(35, 11, 1, 1, '#ff4030'); P.r(30, 20, 1, 2, '#1a1010'); P.r(33, 20, 1, 2, '#1a1010');
    P.r(31, 23, 3, 20, '#d8d0b8'); for (let i = 0; i < 4; i++) P.r(24, 25 + i * 4, 17, 2, '#d8d0b8');
    P.p([24, 42, 40, 42, 37, 48, 27, 48], '#d8d0b8');
    P.l(28, 48, 24, 63, 3, '#d8d0b8'); P.l(36, 48, 41, 63, 3, '#d8d0b8');
    P.l(25, 26, 18, 30, 2, '#d8d0b8'); P.l(40, 26, 46, 36, 2, '#d8d0b8'); P.l(46, 36, 22, 32, 2, '#d8d0b8');
    P.r(46, 22, 3, 16, '#6a4a2a'); P.r(45, 20, 5, 3, '#a8a8b8');
  } },
  spider: { w: 64, h: 64, name: 'Web Mother', draw(P) {
    for (let i = 0; i < 4; i++) {
      P.l(26, 40, 12 - i * 2, 26 + i * 6, 3, '#2a2228'); P.l(12 - i * 2, 26 + i * 6, 3 + i, 50 + i * 3, 2, '#2a2228');
      P.l(36, 40, 50 + i * 2, 24 + i * 6, 3, '#2a2228'); P.l(50 + i * 2, 24 + i * 6, 60 - i, 50 + i * 3, 2, '#2a2228');
    }
    P.e(44, 32, 15, 13, '#3a2a3a'); P.p([42, 25, 48, 25, 45, 31], '#c02020'); P.p([45, 31, 42, 37, 48, 37], '#c02020');
    P.e(25, 40, 11, 9, '#2a2a30'); for (let i = 0; i < 4; i++) P.r(16 + (i % 2) * 4, 36 + Math.floor(i / 2) * 3, 2, 2, '#ff3030');
    P.p([16, 46, 14, 52, 19, 47], '#d8d0b8'); P.p([22, 47, 21, 53, 25, 47], '#d8d0b8');
  } },
  ghoul: { w: 64, h: 64, name: 'Ghoul', draw(P) {
    P.l(30, 48, 26, 63, 4, '#5a6a4a'); P.l(42, 48, 46, 63, 4, '#5a6a4a');
    P.p([20, 22, 44, 14, 54, 28, 48, 50, 24, 48], '#6a7a5a');
    for (let i = 0; i < 3; i++) P.r(32, 26 + i * 6, 12, 1, '#3a4a32');
    P.l(24, 32, 10, 52, 4, '#7a8a6a'); P.l(42, 34, 36, 56, 4, '#7a8a6a');
    P.p([6, 50, 8, 58, 10, 51, 12, 58, 14, 50], '#d8d0b8'); P.p([32, 54, 34, 62, 36, 55, 38, 62, 40, 54], '#d8d0b8');
    P.e(17, 26, 9, 8, '#7a8a6a'); P.r(10, 24, 4, 3, '#e0f040'); P.r(16, 24, 3, 3, '#e0f040');
    P.p([9, 30, 20, 30, 17, 35, 11, 35], '#2a1a1a'); P.r(11, 30, 1, 2, '#f0e8d0'); P.r(14, 30, 1, 2, '#f0e8d0'); P.r(17, 30, 1, 2, '#f0e8d0');
  } },
  wraith: { w: 64, h: 64, name: 'Wraith', draw(P) {
    P.p([32, 4, 44, 14, 50, 40, 58, 62, 49, 55, 42, 63, 36, 54, 30, 63, 24, 54, 17, 62, 11, 55, 16, 38, 21, 14], '#2a2838');
    P.p([26, 22, 38, 22, 42, 52, 22, 52], '#201e2c');
    P.e(31, 20, 8, 9, '#0e0c14'); P.r(26, 18, 3, 2, '#8ae8ff'); P.r(33, 18, 3, 2, '#8ae8ff');
    P.l(20, 34, 8, 40, 3, '#3a3848'); P.l(8, 40, 2, 37, 1, '#c0c8d0'); P.l(8, 40, 3, 44, 1, '#c0c8d0'); P.l(8, 40, 5, 46, 1, '#c0c8d0');
    P.l(44, 34, 54, 42, 3, '#3a3848'); P.l(54, 42, 60, 40, 1, '#c0c8d0'); P.l(54, 42, 58, 47, 1, '#c0c8d0');
  } },
  hound: { w: 64, h: 64, name: 'Ash Hound', draw(P) {
    P.l(54, 34, 62, 22, 3, '#4a2a22');
    P.l(24, 44, 22, 60, 4, '#3a201a'); P.l(31, 44, 33, 60, 4, '#3a201a'); P.l(44, 44, 42, 60, 4, '#3a201a'); P.l(51, 44, 55, 60, 4, '#3a201a');
    P.e(38, 38, 18, 10, '#4a2a22'); for (let i = 0; i < 5; i++) P.p([24 + i * 7, 31, 27 + i * 7, 21, 30 + i * 7, 31], '#2a1a16');
    P.e(15, 34, 9, 8, '#4a2a22'); P.p([8, 30, 0, 36, 8, 39], '#4a2a22'); P.p([2, 40, 13, 42, 10, 48], '#3a201a');
    P.r(3, 39, 1, 2, '#f0e8d0'); P.r(6, 39, 1, 2, '#f0e8d0'); P.r(6, 42, 1, 2, '#f0e8d0');
    P.p([16, 27, 21, 16, 23, 28], '#4a2a22'); P.r(10, 31, 4, 2, '#ffb030'); P.r(36, 36, 10, 2, '#ff6020');
  } },
  ogre: { w: 64, h: 64, name: 'Crypt Ogre', draw(P) {
    P.l(53, 42, 60, 10, 5, '#6a4a2a'); P.e(60, 9, 5, 7, '#5a3a20'); P.r(55, 4, 2, 2, '#c8c8d0'); P.r(62, 2, 2, 2, '#c8c8d0');
    P.r(22, 50, 8, 14, '#6a7a4a'); P.r(36, 50, 8, 14, '#6a7a4a');
    P.e(33, 40, 21, 17, '#8a9a5a'); P.e(33, 46, 13, 9, '#9aaa6a'); P.p([18, 50, 48, 50, 44, 58, 22, 58], '#5a3a22');
    P.l(15, 30, 6, 50, 8, '#8a9a5a'); P.l(51, 30, 56, 42, 8, '#8a9a5a');
    P.e(33, 18, 9, 8, '#8a9a5a'); P.r(28, 16, 3, 2, '#ff4030'); P.r(35, 16, 3, 2, '#ff4030');
    P.r(28, 22, 2, 4, '#f0e8d0'); P.r(36, 22, 2, 4, '#f0e8d0'); P.r(27, 10, 12, 2, '#6a7a4a');
  } },
  golem: { w: 64, h: 64, name: 'Rune Golem', draw(P) {
    P.r(18, 48, 10, 16, '#5a5a62'); P.r(36, 48, 10, 16, '#5a5a62');
    P.r(10, 24, 44, 26, '#6a6a72'); P.r(14, 28, 36, 2, '#7a7a84');
    P.r(1, 24, 12, 26, '#62626a'); P.r(51, 24, 12, 26, '#62626a'); P.r(0, 48, 15, 13, '#72727c'); P.r(49, 48, 15, 13, '#72727c');
    P.r(21, 6, 22, 18, '#72727c'); P.r(25, 13, 5, 3, '#60d0ff'); P.r(34, 13, 5, 3, '#60d0ff');
    P.r(30, 30, 4, 12, '#60d0ff'); P.r(26, 34, 12, 3, '#60d0ff'); P.r(4, 30, 4, 3, '#60d0ff'); P.r(55, 34, 4, 3, '#60d0ff');
    P.r(10, 40, 6, 3, '#4a6a3a'); P.r(44, 26, 5, 2, '#4a6a3a');
  } },
  warden: { w: 80, h: 80, name: 'The Gatewarden', draw(P) {
    P.l(70, 46, 77, 6, 4, '#c8ccd4'); P.r(65, 44, 10, 3, '#c8a040');
    P.p([18, 80, 22, 34, 58, 34, 62, 80], '#5a5048'); P.r(24, 52, 32, 4, '#3a302a'); P.r(37, 52, 6, 4, '#c8a040');
    P.e(21, 35, 13, 9, '#7a7068'); P.e(59, 35, 13, 9, '#7a7068');
    P.r(29, 8, 22, 26, '#7a7068'); P.r(29, 8, 22, 4, '#8a8078');
    P.p([29, 13, 15, 0, 26, 20], '#d8cca8'); P.p([51, 13, 65, 0, 54, 20], '#d8cca8');
    P.r(32, 19, 16, 3, '#ff6020'); P.r(39, 23, 2, 8, '#3a302a');
    P.p([1, 30, 27, 30, 27, 72, 14, 80, 1, 72], '#3a4a6a'); P.r(3, 32, 22, 3, '#5a6a8a');
    P.r(12, 42, 4, 20, '#d0a040'); P.r(6, 48, 16, 4, '#d0a040');
  } },
  matron: { w: 80, h: 80, name: 'The Hollow Matron', draw(P) {
    for (let i = 0; i < 4; i++) P.l(22 + i * 12, 70, 12 + i * 18, 80, 2, '#1a1220');
    P.p([40, 18, 68, 78, 12, 78], '#3a2a4a'); P.p([40, 30, 52, 78, 28, 78], '#2a1e38');
    P.p([28, 14, 52, 14, 58, 52, 22, 52], '#5a4a6a');
    P.l(30, 32, 10, 28, 3, '#c8c0d8'); P.l(30, 40, 6, 46, 3, '#c8c0d8'); P.l(32, 48, 14, 60, 3, '#c8c0d8');
    P.l(50, 32, 70, 28, 3, '#c8c0d8'); P.l(50, 40, 74, 46, 3, '#c8c0d8'); P.l(48, 48, 66, 60, 3, '#c8c0d8');
    P.e(40, 22, 7, 9, '#c8c0d8'); P.r(35, 19, 3, 4, '#0a0610'); P.r(42, 19, 3, 4, '#0a0610'); P.r(36, 20, 1, 1, '#b080ff'); P.r(43, 20, 1, 1, '#b080ff');
    P.r(38, 27, 4, 1, '#0a0610');
    P.p([31, 13, 33, 4, 36, 10, 40, 1, 44, 10, 47, 4, 49, 13], '#d0a040');
  } },
  wyrm: { w: 80, h: 80, name: 'The Ashen Wyrm', draw(P) {
    P.p([54, 30, 80, 0, 79, 34, 66, 40], '#3a2a2a'); P.l(56, 30, 79, 2, 1, '#5a4040');
    P.p([42, 46, 66, 28, 80, 42, 80, 80, 58, 80], '#4a3a3a');
    for (let i = 0; i < 4; i++) P.p([60 + i * 5, 32 + i * 3, 66 + i * 5, 22 + i * 4, 66 + i * 5, 36 + i * 3], '#2a1a1a');
    P.p([4, 34, 20, 22, 44, 20, 56, 30, 52, 44, 30, 46], '#5a4040');
    P.p([6, 52, 40, 50, 46, 56, 30, 62, 10, 60], '#4a3030');
    P.r(8, 46, 30, 5, '#ff6020'); P.r(10, 48, 26, 2, '#ffc040');
    for (let i = 0; i < 6; i++) { P.p([8 + i * 5, 44, 10 + i * 5, 49, 12 + i * 5, 44], '#e8e0c8'); P.p([9 + i * 5, 52, 11 + i * 5, 47, 13 + i * 5, 52], '#e8e0c8'); }
    P.p([36, 22, 62, 2, 48, 26], '#d8cca8'); P.p([26, 21, 34, 2, 34, 22], '#d8cca8');
    P.r(28, 28, 5, 3, '#ffcc30'); P.r(30, 28, 1, 3, '#1a0a0a'); P.r(8, 34, 3, 2, '#1a0a0a');
  } },
};
const HERO_KEYS = ['knight', 'rogue', 'witch', 'brute', 'gambler'];
const MONSTER_KEYS = ['gnawer', 'bat', 'slime', 'skeleton', 'spider', 'ghoul', 'wraith', 'hound', 'ogre', 'golem', 'warden', 'matron', 'wyrm'];

// Masks: '#' first colour, '+' second, 'o' highlight. Drawn at 2 logical px per art pixel.
const MASK = {
  S: ['...#...', '..###..', '.#####.', '#######', '#######', '...#...', '..###..'],
  H: ['.##.##.', '#######', '#######', '.#####.', '..###..', '...#...', '.......'],
  D: ['...#...', '..###..', '.#####.', '#######', '.#####.', '..###..', '...#...'],
  C: ['..###..', '..###..', '##.#.##', '#######', '##.#.##', '...#...', '..###..'],
  fight: ['#.....#', '.#...#.', '..#.#..', '...#...', '..#.#..', '##...##', '#.....#'],
  elite: ['#.....#', '#.###.#', '.#####.', '.#.#.#.', '.#####.', '..#.#..', '.......'],
  heal: ['...#...', '..##...', '..###..', '.####..', '.#####.', '.##+##.', '..###..'],
  artifact: ['.......', '.#####.', '#######', '###+###', '#######', '#######', '.......'],
  gold: ['..###..', '.#####.', '##+++##', '##+++##', '.#####.', '..###..', '.......'],
  altar: ['.#####.', '.#+++#.', '.#+#+#.', '.#+++#.', '.#+#+#.', '.#+++#.', '.#####.'],
  boss: ['#..#..#', '##.#.##', '#######', '#+#+#+#', '#######', '.#####.', '.......'],
  claw: ['#..#..#', '#..#..#', '#..#..#', '##.#.##', '.#####.', '..###..', '.......'],
  coin: ['.###.', '#+++#', '#+#+#', '#+++#', '.###.'],
  ring: ['..+o+...', '...+....', '.######.', '##....##', '#......#', '##....##', '.######.', '........'],
  blade: ['.......o', '......#o', '.....##.', '....##..', '.+.##...', '..+#....', '.+.+....', '+.......'],
  fang: ['.######.', '.######.', '.##..##.', '.#....#.', '.#....#.', '..#..#..', '..#..#..', '........'],
  skull: ['..####..', '.######.', '##.##.##', '##.##.##', '.######.', '..#++#..', '..####..', '........'],
  ladder: ['.#....#.', '.######.', '.#....#.', '.######.', '.#....#.', '.######.', '.#....#.', '........'],
  drop: ['...#....', '..###...', '.#####..', '.##o##..', '#######.', '#######.', '.#####..', '..###...'],
  mask: ['.######.', '########', '#..##..#', '#o.##.o#', '########', '.#+##+#.', '..####..', '........'],
  pendant: ['#......#', '.#....#.', '..#..#..', '...##...', '..####..', '.##++##.', '..####..', '...##...'],
  arrow: ['#..#..#.', '.#.#.#..', '..###...', '########', '..###...', '.#.#.#..', '#..#..#.', '........'],
  glove: ['.#.#.#..', '.#.#.#..', '.#####.#', '.######.', '.#####..', '..####..', '..#++#..', '..####..'],
  fist: ['........', '.######.', '########', '########', '.######.', '..#####.', '..#++#..', '..####..'],
  shard: ['....#...', '...##o..', '..###...', '.####...', '..####..', '...###..', '....##..', '.....#..'],
  purse: ['..+..+..', '...++...', '..####..', '.######.', '########', '###oo###', '.######.', '........'],
  idol: ['..####..', '.#o##o#.', '.######.', '..####..', '.######.', '########', '.######.', '.#....#.'],
  tooth: ['.######.', '########', '########', '.##..##.', '.##..##.', '.#....#.', '.#....#.', '........'],
  shield: ['########', '#++++++#', '#+####+#', '#+####+#', '#+####+#', '.#+##+#.', '..#++#..', '...##...'],
  hourglass: ['########', '.#oooo#.', '..#oo#..', '...##...', '..#..#..', '.#.oo.#.', '#oooooo#', '########'],
  heart: ['.##..##.', '########', '########', '###o####', '.######.', '..####..', '...##...', '........'],
  eye: ['........', '..####..', '.#++++#.', '#++##++#', '#++##++#', '.#++++#.', '..####..', '........'],
  mark: ['...##...', '.######.', '.#....#.', '##.##.##', '##.##.##', '.#....#.', '.######.', '...##...'],
  stone: ['........', '..####..', '.##++##.', '###++###', '####++##', '.######.', '..####..', '........'],
  die: ['########', '#o....o#', '#......#', '#..o...#', '#......#', '#o....o#', '########', '........'],
  bag: ['...##...', '..#..#..', '.######.', '########', '###++###', '########', '.######.', '........'],
  thorn: ['.#....#.', '..#..#..', '#.####.#', '.##..##.', '.##..##.', '#.####.#', '..#..#..', '.#....#.'],
};
function drawMask(name, x, y, s, c1, c2 = c1, c3 = '#ffffff') {
  const m = MASK[name]; const X = Math.round(x), Y = Math.round(y);
  for (let j = 0; j < m.length; j++) for (let i = 0; i < m[j].length; i++) {
    const ch = m[j][i]; if (ch === '.') continue;
    ctx.fillStyle = ch === '#' ? c1 : ch === '+' ? c2 : c3; ctx.fillRect(X + i * s, Y + j * s, s, s);
  }
}

// ---- Backgrounds: bricks at half resolution, torch light with ordered dither ----------------
const BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
const TORCHES = [{ x: 106, y: 50 }, { x: 306, y: 40 }]; // half-res coordinates
function makeDungeon(tint, lights, floorY, art) {
  const w = 320, h = 180, c = mk(w, h), g = c.getContext('2d'); vseed = 99;
  g.fillStyle = '#16121c'; g.fillRect(0, 0, w, h);
  if (art) g.drawImage(art, 0, 0, w, h); // the Pixelwright backdrop; the torch light below is applied to it
  else for (let row = 0; row * 9 < floorY; row++) {
    const off = (row % 2) * 9;
    for (let x = -off; x < w; x += 18) {
      const v = 34 + Math.floor(vr() * 16);
      g.fillStyle = `rgb(${v + tint[0]},${v - 4 + tint[1]},${v + 6 + tint[2]})`; g.fillRect(x + 1, row * 9 + 1, 17, 8);
      g.fillStyle = `rgba(255,240,220,0.06)`; g.fillRect(x + 1, row * 9 + 1, 17, 1);
      if (vr() < 0.12) { g.fillStyle = '#2a3a22'; g.fillRect(x + 3 + Math.floor(vr() * 10), row * 9 + 7, 4, 2); }
      if (vr() < 0.1) { g.fillStyle = '#0e0a12'; g.fillRect(x + 6, row * 9 + 2, 1, 5); g.fillRect(x + 7, row * 9 + 5, 3, 1); }
    }
  }
  if (!art) for (let y = floorY; y < h; y++) { const v = 26 + Math.floor((y - floorY) * 0.35); g.fillStyle = `rgb(${v + tint[0]},${v - 3 + tint[1]},${v + tint[2]})`; g.fillRect(0, y, w, 1); }
  if (!art) { g.fillStyle = '#0e0a12'; g.fillRect(0, floorY, w, 2); }
  if (!art) for (let i = -8; i < 9; i++) { g.fillStyle = 'rgba(10,6,14,0.5)'; g.beginPath(); g.moveTo(160 + i * 14, floorY); g.lineTo(160 + i * 40, h); g.lineTo(161 + i * 40, h); g.lineTo(161 + i * 14, floorY); g.fill(); }
  if (!art) for (let y = floorY + 10; y < h; y += 12) { g.fillStyle = 'rgba(10,6,14,0.5)'; g.fillRect(0, y, w, 1); }
  if (!art) for (const t of lights) { g.fillStyle = '#2a2224'; g.fillRect(t.x - 3, t.y + 4, 6, 3); g.fillRect(t.x - 1, t.y + 7, 2, 6); g.fillStyle = '#4a3a30'; g.fillRect(t.x - 4, t.y + 2, 8, 2); }
  const im = g.getImageData(0, 0, w, h), a = im.data;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let L = art ? 0.3 : 0.22;
    for (const t of lights) { const d = Math.hypot(x - t.x, (y - t.y) * 1.3); L += 0.95 * Math.max(0, 1 - d / 120); }
    L = Math.min(1.1, L);
    const q = Math.min(4, Math.floor(L * 4 + BAYER[y & 3][x & 3] / 16)) / 4;
    const i = (y * w + x) * 4; a[i] = Math.min(255, a[i] * q * 1.35); a[i + 1] = Math.min(255, a[i + 1] * q * 1.05); a[i + 2] = Math.min(255, a[i + 2] * q * 0.85);
  }
  g.putImageData(im, 0, 0);
  return c;
}
const BACKDROP_IMG = window.BACKDROP_ART ? Object.assign(new Image(), { src: window.BACKDROP_ART }) : null;
let BG = null, BG_ART = false;
function bg(kind) {
  const ready = !!(BACKDROP_IMG && BACKDROP_IMG.complete && BACKDROP_IMG.naturalWidth);
  if (!BG || (ready && !BG_ART)) { // rebuilt once the Pixelwright backdrop has loaded
    const art = ready ? BACKDROP_IMG : null; BG_ART = ready;
    BG = { fight: makeDungeon([0, 0, 0], TORCHES, 118, art), map: makeDungeon([-8, -6, 6], [{ x: 30, y: 30 }, { x: 290, y: 30 }], 170, art) };
  }
  ctx.drawImage(BG[kind], 0, 0, W, H);
}
function drawTorches(t, list = TORCHES) {
  for (const [i, tc] of list.entries()) {
    const x = tc.x * 2, y = tc.y * 2, f = Math.sin(t * 13 + i * 2) * 0.5 + Math.sin(t * 7.3 + i) * 0.5;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const gr = ctx.createRadialGradient(x, y, 4, x, y, 110 + f * 8);
    gr.addColorStop(0, `rgba(255,150,60,${0.2 + f * 0.04})`); gr.addColorStop(1, 'rgba(255,120,40,0)');
    ctx.fillStyle = gr; ctx.fillRect(x - 130, y - 130, 260, 260); ctx.restore();
    const hgt = 7 + Math.round(f * 2);
    rect(x - 4, y - 2, 8, 6, '#c0401a'); rect(x - 4, y - hgt * 2 + 6, 8, hgt * 2 - 4, '#ff8a20');
    rect(x - 2, y - hgt * 2, 4, hgt * 2, '#ffd050'); rect(x - 2, y - 4, 4, 4, '#fff0b0');
  }
}

// ---- Game data -------------------------------------------------------------------------
const SUITS = ['S', 'H', 'D', 'C'];
const SUIT_NAME = { S: 'Spades', H: 'Hearts', D: 'Diamonds', C: 'Clubs' };
const SUIT_COL = { S: '#2a2438', H: '#b02028', D: '#c8401c', C: '#24403a' };
const rankLabel = r => r <= 10 ? String(r) : 'JQKA'[r - 11];
const cardPts = r => r === 14 ? 11 : r > 10 ? 10 : r;
const isFace = c => c.r >= 11 && c.r <= 13;
const HAND_IDS = ['high', 'pair', 'twopair', 'three', 'straight', 'flush', 'full', 'four', 'sflush', 'five'];
const HAND_NAME = { high: 'High Card', pair: 'Pair', twopair: 'Two Pair', three: 'Three of a Kind', straight: 'Straight', flush: 'Flush', full: 'Full House', four: 'Four of a Kind', sflush: 'Straight Flush', five: 'Five of a Kind' };
const handMult = (id, lv) => tune[`h_${id}_mult`] + (lv - 1) * tune[`h_${id}_lvmult`];
const handPts = (id, lv) => (lv - 1) * tune[`h_${id}_lvpts`];
const ENH = {
  serrated: { name: 'Serrated', col: '#c83a2a', desc: () => `+${tune.enh_serrated} points when scored` },
  runed: { name: 'Runed', col: '#3a8ae0', desc: () => `+${tune.enh_runed} Mult when scored` },
  crystal: { name: 'Crystal', col: '#9ad8f0', desc: () => `x${tune.enh_crystal} Mult when scored, ${tune.enh_crystalBreak}% to shatter` },
  gilded: { name: 'Gilded', col: '#e0b030', desc: () => `+$${tune.enh_gilded} when scored` },
};
const ENH_IDS = Object.keys(ENH);

const HEROES = [
  { id: 'knight', title: 'The Knight', bonus: { pair: 'knight_pair', twopair: 'knight_twopair' }, ability: 'Bulwark', desc: () => `Monster hits deal ${tune.knight_block}% less damage.` },
  { id: 'rogue', title: 'The Rogue', bonus: { straight: 'rogue_straight' }, ability: 'Ambush', desc: () => `First throw of each fight deals x${tune.rogue_ambush} damage.` },
  { id: 'witch', title: 'The Witch', bonus: { flush: 'witch_flush' }, ability: 'Hexcraft', desc: () => `Each discard adds +${tune.witch_hex} points to your next throw.` },
  { id: 'brute', title: 'The Brute', bonus: { three: 'brute_three', four: 'brute_four' }, ability: 'Bloodrage', desc: () => `+1 Mult for every ${tune.brute_rage} HP missing.` },
  { id: 'gambler', title: 'The Gambler', bonus: { high: 'gambler_high', full: 'gambler_full' }, ability: 'Loaded Dice', desc: () => `${tune.gambler_chance}% chance a throw's Mult is x${tune.gambler_x}.` },
];
const heroBonus = type => { const k = state.hero.bonus[type]; return k ? tune[k] : 0; };

const RULES = {
  deadSuit: { name: 'Dead Suit', desc: r => `${SUIT_NAME[r.suit]} score 0 points` },
  thorns: { name: 'Thorned', desc: () => `Each discard costs you ${tune.thornsCost} HP` },
  leech: { name: 'Leech', desc: () => 'Heals itself when it hits you' },
  armor: { name: 'Armored', desc: r => `Ignores the first ${r.v} damage of each throw` },
  faceless: { name: 'Faceless', desc: () => 'Face cards score 0 points' },
  fog: { name: 'Fog', desc: () => `${tune.fogCount} cards each draw are dealt face down` },
  cramped: { name: 'Cramped', desc: () => '-1 hand size' },
  clumsy: { name: 'Clumsy', desc: () => 'Only 1 discard per turn' },
  spite: { name: 'Spite', desc: () => `+${tune.spiteGain} attack after each throw that fails to kill` },
  weary: { name: 'Weary', desc: () => 'Your hand Mult is halved' },
  greedy: { name: 'Greedy', desc: () => 'You must throw exactly 5 cards' },
  noRepeat: { name: 'Echo', desc: () => 'Repeating your last hand type deals 0' },
  chaos: { name: 'Rulebreaker', desc: () => 'Takes a new rule every turn' },
};
const POOL_MILD = ['deadSuit', 'thorns', 'leech', 'armor'];
const POOL_MED = ['faceless', 'fog', 'cramped', 'clumsy', 'spite'];
const POOL_HARSH = ['weary', 'greedy', 'noRepeat'];
const MAPS = [
  { name: 'The Gnawing Crypt', kinds: ['gnawer', 'bat', 'slime', 'skeleton'], elites: ['ogre'], boss: 'warden' },
  { name: 'The Webbed Deep', kinds: ['spider', 'ghoul', 'skeleton', 'bat'], elites: ['ogre', 'golem'], boss: 'matron' },
  { name: 'The Ashen Throne', kinds: ['wraith', 'hound', 'spider', 'ghoul'], elites: ['golem', 'ogre'], boss: 'wyrm' },
];
const BOSS_RULES = { warden: ['armor', 'fog'], matron: ['noRepeat', 'leech'], wyrm: ['chaos', 'spite'] };

const RAR = ['Common', 'Uncommon', 'Rare'];
const RAR_COL = ['#a8a090', '#5ab0e0', '#e0a030'];
const ITEMS = [
  { id: 'whetstone', name: 'Whetstone', sh: 'blade', c: ['#a8b0c0', '#6a4a2a'], rar: 0, desc: () => `+${tune.it_whetstone} Mult` },
  { id: 'fangs', name: 'Pair of Fangs', sh: 'fang', c: ['#e8e0c8', '#a02020'], rar: 0, desc: () => `+${tune.it_fangs} Mult if the hand contains a Pair` },
  { id: 'twin', name: 'Twin Daggers', sh: 'blade', c: ['#d0d4e0', '#3a6a9a'], rar: 0, desc: () => `+${tune.it_twin} Mult if the hand contains Two Pair` },
  { id: 'trinity', name: 'Trinity Skull', sh: 'skull', c: ['#e8e0c8', '#a02020'], rar: 1, desc: () => `x${tune.it_trinity} Mult if the hand contains Three of a Kind` },
  { id: 'ladder', name: 'Bone Ladder', sh: 'ladder', c: ['#e8e0c8', '#8a8270'], rar: 1, desc: () => `x${tune.it_ladder} Mult if the hand contains a Straight` },
  { id: 'tide', name: 'Tide Charm', sh: 'drop', c: ['#3a8ad0', '#a8e0ff'], rar: 1, desc: () => `x${tune.it_tide} Mult if the hand contains a Flush` },
  { id: 'facepaint', name: 'War Paint', sh: 'mask', c: ['#d0c0a0', '#a02020'], rar: 0, desc: () => `Face cards score +${tune.it_face} points` },
  { id: 'ace', name: 'Ace Pendant', sh: 'pendant', c: ['#d0a040', '#a02030'], rar: 1, desc: () => `Aces score +${tune.it_acePts} points and +${tune.it_aceMult} Mult` },
  { id: 'ringH', name: 'Blood Ring', sh: 'ring', c: ['#c8a040', '#d02030'], rar: 0, desc: () => `Scored Hearts give +${tune.it_ring} Mult` },
  { id: 'ringD', name: 'Ember Ring', sh: 'ring', c: ['#c8a040', '#e08020'], rar: 0, desc: () => `Scored Diamonds give +${tune.it_ring} Mult` },
  { id: 'ringS', name: 'Night Ring', sh: 'ring', c: ['#c8a040', '#6a70a8'], rar: 0, desc: () => `Scored Spades give +${tune.it_ring} Mult` },
  { id: 'ringC', name: 'Moss Ring', sh: 'ring', c: ['#c8a040', '#3a9a4a'], rar: 0, desc: () => `Scored Clubs give +${tune.it_ring} Mult` },
  { id: 'scatter', name: 'Scattershot', sh: 'arrow', c: ['#c8ccd4', '#a02020'], rar: 2, desc: () => 'Every thrown card scores, not only the hand' },
  { id: 'glove', name: 'Four-Fingered Glove', sh: 'glove', c: ['#8a5a3a', '#d0a040'], rar: 1, desc: () => 'Straights and Flushes need only 4 cards' },
  { id: 'lowblow', name: 'Low Blow', sh: 'fist', c: ['#b07a52', '#5a3a22'], rar: 1, desc: () => 'Scored 2s, 3s, 4s and 5s score twice' },
  { id: 'mirror', name: 'Mirror Shard', sh: 'shard', c: ['#b8d8f0', '#ffffff'], rar: 1, desc: () => 'The first scored card scores 3 times' },
  { id: 'purse', name: 'Coin Purse', sh: 'purse', c: ['#8a5a3a', '#d0a040'], rar: 0, desc: () => `+$${tune.it_purse} after each kill` },
  { id: 'hoard', name: 'Hoard Idol', sh: 'idol', c: ['#d0a040', '#ff4030'], rar: 1, desc: () => `+1 Mult for every $${tune.it_hoard} you hold` },
  { id: 'vamp', name: 'Vampire Tooth', sh: 'tooth', c: ['#e8e0c8', '#a02020'], rar: 1, desc: () => `Heal ${tune.it_vamp}% of damage dealt (up to ${tune.it_vampMax})` },
  { id: 'ironskin', name: 'Iron Skin', sh: 'shield', c: ['#8a96a8', '#4a5262'], rar: 0, desc: () => `Monster hits deal ${tune.it_iron} less damage` },
  { id: 'hourglass', name: 'Hourglass', sh: 'hourglass', c: ['#6a4a2a', '#e0c070'], rar: 1, desc: () => 'Monsters attack 1 turn later' },
  { id: 'lastbreath', name: 'Last Breath', sh: 'heart', c: ['#a02030', '#ff8080'], rar: 1, desc: () => `x${tune.it_last} Mult while below ${tune.it_lastPct}% HP` },
  { id: 'glasseye', name: 'Glass Eye', sh: 'eye', c: ['#e8e8f0', '#3a8ad0'], rar: 1, desc: () => `x${tune.it_eye} Mult` },
  { id: 'hunter', name: "Hunter's Mark", sh: 'mark', c: ['#a02020', '#e8e0c8'], rar: 1, desc: () => `+${tune.it_hunter} Mult per kill since you took it (now +${counter('hunter')})` },
  { id: 'grudge', name: 'Grudge Stone', sh: 'stone', c: ['#5a5a6a', '#ff4030'], rar: 1, desc: () => `+${tune.it_grudge} Mult per hit you take (now +${counter('grudge')})` },
  { id: 'die', name: "Gambler's Die", sh: 'die', c: ['#e8e0c8', '#1a1a1a'], rar: 0, desc: () => `${tune.it_dieChance}% chance: x${tune.it_dieX} Mult` },
  { id: 'pocket', name: 'Extra Pocket', sh: 'bag', c: ['#6a4a2a', '#d0a040'], rar: 1, desc: () => '+1 discard each turn' },
  { id: 'bighands', name: 'Big Hands', sh: 'glove', c: ['#b07a52', '#e0b088'], rar: 2, desc: () => '+1 hand size' },
  { id: 'thornmail', name: 'Thorn Mail', sh: 'thorn', c: ['#3a6a3a', '#8ad07a'], rar: 0, desc: () => `When hit, deal ${tune.it_thorn} x map number damage back` },
  { id: 'nullstone', name: 'Nullstone', sh: 'stone', c: ['#2a2a3a', '#8ae8ff'], rar: 2, desc: () => 'Monster rules are ignored on your first throw each fight' },
];
const ITEM = Object.fromEntries(ITEMS.map(i => [i.id, i]));
const itemCost = it => [tune.costCommon, tune.costUncommon, tune.costRare][it.rar];
const has = id => state.items && state.items.some(i => i.id === id);
const counter = id => (state && state.counters && state.counters[id]) || 0;

// ---- Cards and hands -------------------------------------------------------------------
let cardId = 0;
function newCard(r, s, enh = null) { return { id: ++cardId, r, s, enh, x: 0, y: 0, rot: 0, fog: false }; }
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function pick(a) { return a[Math.floor(rng() * a.length)]; }
function evaluate(cards, four) {
  const need = four ? 4 : 5;
  const byRank = {}; cards.forEach(c => (byRank[c.r] = byRank[c.r] || []).push(c));
  const groups = Object.values(byRank).sort((a, b) => b.length - a.length || b[0].r - a[0].r);
  const bySuit = {}; cards.forEach(c => (bySuit[c.s] = bySuit[c.s] || []).push(c));
  let flush = null; for (const s in bySuit) if (bySuit[s].length >= need) flush = bySuit[s];
  const straightOf = list => {
    if (list.length < need) return null; const m = {};
    list.forEach(c => { m[c.r] = m[c.r] || c; if (c.r === 14) m[1] = m[1] || c; });
    for (let top = 14; top >= need; top--) { const run = []; for (let k = 0; k < need; k++) { const c = m[top - k]; if (!c) break; run.push(c); } if (run.length === need) return run; }
    return null;
  };
  const straight = straightOf(cards), sflush = flush ? straightOf(flush) : null;
  const top = groups[0] || [], second = groups[1] || [];
  const contains = { pair: top.length >= 2, twopair: top.length >= 2 && second.length >= 2, three: top.length >= 3, straight: !!straight, flush: !!flush };
  let type, scoring;
  if (top.length >= 5) { type = 'five'; scoring = top.slice(0, 5); }
  else if (sflush) { type = 'sflush'; scoring = sflush; }
  else if (top.length === 4) { type = 'four'; scoring = top; }
  else if (top.length === 3 && second.length >= 2) { type = 'full'; scoring = [...top, ...second.slice(0, 2)]; }
  else if (flush) { type = 'flush'; scoring = flush; }
  else if (straight) { type = 'straight'; scoring = straight; }
  else if (top.length === 3) { type = 'three'; scoring = top; }
  else if (top.length === 2 && second.length === 2) { type = 'twopair'; scoring = [...top, ...second]; }
  else if (top.length === 2) { type = 'pair'; scoring = top; }
  else { type = 'high'; scoring = cards.length ? [cards.reduce((a, b) => b.r > a.r ? b : a)] : []; }
  return { type, scoring, contains };
}
const fmt = m => Number.isInteger(m) ? String(m) : m.toFixed(1);

// ---- Run state -------------------------------------------------------------------------
let scene, state;
let tasks = [], animT = 0;
function after(sec, fn) { tasks.push({ at: animT + sec, fn }); tasks.sort((a, b) => a.at - b.at); }
const busy = () => tasks.length > 0;
function reset() {
  seed = Number(params.get('seed')) || CONFIG.seed;
  tasks = []; animT = 0;
  state = { t: 0, score: 0, gained: '', mode: 'title', items: [], counters: {}, popups: [], parts: [], shake: 0, sel: 0, levelsOpen: false, banner: null };
}
function newRun(hi) {
  const h = HEROES[hi];
  const deck = []; for (const s of SUITS) for (let r = 2; r <= 14; r++) deck.push(newCard(r, s));
  const levels = {}; HAND_IDS.forEach(id => levels[id] = 1);
  Object.assign(state, {
    hero: h, maxHp: tune[`${h.id}_hp`], hp: tune[`${h.id}_hp`], gold: tune.startGold, items: [], counters: {}, deck, levels,
    mapIndex: 0, kills: 0, best: 0, score: 0, tut: true, fight: null, shop: null, node: null,
  });
  state.map = genMap(0); state.mode = 'map'; state.sel = 0;
  banner(MAPS[0].name, 'Map 1 of ' + tune.mapCount + ': choose a room');
  scene = 'play';
}
function banner(text, sub = '') { state.banner = { text, sub, t: 0 }; }
function popup(x, y, s, col = '#fff', size = 12, life = 0.9) { state.popups.push({ x, y, s, col, size, t: 0, life }); }
function burst(x, y, n, cols, spd = 120, size = 2) {
  for (let i = 0; i < n; i++) { const a = vr() * Math.PI * 2, v = spd * (0.3 + vr()); state.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, t: 0, life: 0.5 + vr() * 0.6, c: cols[i % cols.length], s: size }); }
}
function shake(n) { state.shake = Math.min(tune.shakeMax, Math.max(state.shake, n)); }

// ---- Map: a branching web of rooms, boss at the top ------------------------------------
function roomType(r, rows) {
  if (r <= 1) return 'fight';
  if (r === rows - 1) return rng() < 0.6 ? 'heal' : 'altar';
  const roll = rng() * 100; let acc = 0;
  for (const [t, p] of [['elite', tune.pElite], ['heal', tune.pHeal], ['artifact', tune.pArtifact], ['gold', tune.pGold], ['altar', tune.pAltar]]) { acc += p; if (roll < acc) return t; }
  return 'fight';
}
function genMap(mi) {
  const rows = tune.mapRows, nodes = [], byRow = [];
  for (let r = 0; r < rows; r++) {
    const count = r === 0 ? 3 : 2 + Math.floor(rng() * 3);
    const cols = shuffle([0, 1, 2, 3, 4]).slice(0, count).sort((a, b) => a - b);
    byRow[r] = cols.map(c => { const n = { id: nodes.length, r, c, type: roomType(r, rows), next: [], visited: false, x: 222 + c * 49 + Math.round((rng() - 0.5) * 12), y: 336 - r * 31 }; nodes.push(n); return n; });
  }
  if (!byRow.slice(2).some(row => row.some(n => n.type === 'elite'))) { const row = byRow[3] || byRow[2]; if (row) row[0].type = 'elite'; }
  const boss = { id: nodes.length, r: rows, c: 2, type: 'boss', next: [], visited: false, x: 320, y: 336 - rows * 31 }; nodes.push(boss);
  for (let r = 0; r < rows - 1; r++) {
    const A = byRow[r], B = byRow[r + 1];
    A.forEach(a => {
      const sorted = B.slice().sort((p, q) => Math.abs(p.c - a.c) - Math.abs(q.c - a.c));
      a.next.push(sorted[0].id);
      if (sorted[1] && Math.abs(sorted[1].c - a.c) <= 1 && rng() < 0.55) a.next.push(sorted[1].id);
    });
    B.forEach(b => { if (!A.some(a => a.next.includes(b.id))) { const a = A.slice().sort((p, q) => Math.abs(p.c - b.c) - Math.abs(q.c - b.c))[0]; a.next.push(b.id); } });
  }
  byRow[rows - 1].forEach(a => a.next.push(boss.id));
  return { nodes, rows, mi };
}
function reachable() {
  const m = state.map;
  if (!state.node) return m.nodes.filter(n => n.r === 0);
  return state.node.next.map(id => m.nodes[id]);
}
function enterNode(n) {
  if (busy()) return;
  sfx.click(); n.visited = true; state.node = n; state.sel = 0;
  if (n.type === 'fight' || n.type === 'elite' || n.type === 'boss') startFight(n);
  else if (n.type === 'heal') { state.mode = 'camp'; state.camp = { choices: null }; }
  else if (n.type === 'artifact') { state.mode = 'relic'; state.relic = { offers: rollItems(3, 1) }; }
  else if (n.type === 'gold') { const g = tune.goldRoomMin + Math.floor(rng() * (tune.goldRoomMax - tune.goldRoomMin + 1)); state.gold += g; state.mode = 'cache'; state.cache = { g }; sfx.coin(); }
  else if (n.type === 'altar') { state.mode = 'altar'; state.altar = genAltar(); }
}
const ROOM_INFO = {
  fight: { name: 'Monster', col: '#c8642a', icon: 'fight' }, elite: { name: 'Big Monster', col: '#d03030', icon: 'elite' },
  heal: { name: 'Campfire', col: '#e0a030', icon: 'heal' }, artifact: { name: 'Reliquary', col: '#9a6ae0', icon: 'artifact' },
  gold: { name: 'Treasure', col: '#e0c040', icon: 'gold' }, altar: { name: 'Card Altar', col: '#4aa0d0', icon: 'altar' },
  boss: { name: 'Boss', col: '#ff3030', icon: 'boss' },
};

// ---- Monsters --------------------------------------------------------------------------
function makeRule(id) {
  const r = { id };
  if (id === 'deadSuit') r.suit = pick(SUITS);
  if (id === 'armor') r.v = tune.armorBase + tune.armorPerMap * state.mapIndex;
  return r;
}
function makeMonster(node) {
  const mi = state.mapIndex, M = MAPS[mi];
  let kind, rules = [];
  if (node.type === 'boss') { kind = M.boss; rules = BOSS_RULES[kind].map(makeRule); if (kind === 'wyrm') rules.push(makeRule(pick(POOL_MED.concat(POOL_HARSH).filter(x => x !== 'spite')))); }
  else if (node.type === 'elite') { kind = pick(M.elites); rules = [makeRule(pick(POOL_MED.concat(POOL_HARSH))), makeRule(pick(POOL_MILD))]; }
  else {
    kind = mi === 0 && node.r === 0 ? 'gnawer' : pick(M.kinds);
    const pool = mi === 0 && node.r < 2 ? POOL_MILD : mi === 0 ? POOL_MILD.concat(POOL_MED) : POOL_MILD.concat(POOL_MED, POOL_HARSH);
    rules = [makeRule(pick(pool))];
  }
  const boss = node.type === 'boss';
  const hpMul = boss ? 1 : [1, tune.map2Hp / 100, tune.map3Hp / 100][mi] * (1 + node.r * tune.rowHpGrowth / 100);
  const atkMul = boss ? 1 : [1, tune.map2Atk / 100, tune.map3Atk / 100][mi] * (1 + node.r * tune.rowAtkGrowth / 100);
  const hp = Math.round(tune[`${kind}_hp`] * hpMul), atk = Math.max(1, Math.round(tune[`${kind}_atk`] * atkMul));
  const cdMax = tune[`${kind}_cd`] + (has('hourglass') ? 1 : 0);
  return { kind, name: FIG[kind].name, hp, maxHp: hp, shownHp: hp, atk, cdMax, cd: cdMax, rules, boss, elite: node.type === 'elite', flash: 0, lunge: 0, dying: 0 };
}
function hasRule(id) { const F = state.fight; return !!(F && F.mon.rules.some(r => r.id === id)); }

// ---- Fight -----------------------------------------------------------------------------
const HX0 = 172, HY = 306, CW = 34, CH = 48, MON_X = 500, MON_Y = 120, DECK_X = 592, DECK_Y = 304;
function handSize() { return tune.handSize + (has('bighands') ? 1 : 0) - (hasRule('cramped') ? 1 : 0); }
function discardsPerTurn() { const base = Math.max(0, tune.discardsPerTurn + tune[`${state.hero.id}_disc`] + (has('pocket') ? 1 : 0)); return hasRule('clumsy') ? Math.min(1, base) : base; }
function slotPos(i, n) { const sp = n > 1 ? Math.min(36, (288 - CW) / (n - 1)) : 0; return { x: HX0 + i * sp, y: HY }; }
function arcPos(k, n) { const o = k - (n - 1) / 2; return { x: 108 + o * 30, y: 124 + o * o * 4, rot: o * 0.13 }; }
function startFight(node) {
  const mon = makeMonster(node);
  state.fight = { mon, draw: shuffle(state.deck.slice()), pile: [], slots: [], sel: [], air: [], throws: 0, lastType: null, hex: 0, disc: 0, phase: 'choose', disp: null, tip: '', tipT: 0 };
  const F = state.fight; F.disc = discardsPerTurn(); F.slots = new Array(handSize()).fill(null);
  state.deck.forEach(c => { c.fog = false; c.x = DECK_X; c.y = DECK_Y; c.rot = 0; });
  refill();
  state.mode = 'fight'; state.banner = null;
  if (mon.boss) { banner(mon.name, mon.rules.map(r => RULES[r.id].name).join('  +  ')); sfx.boss(); }
  else if (mon.elite) banner('Big Monster', mon.name);
  events.push({ type: 'fight', kind: mon.kind });
}
function refill() {
  const F = state.fight, size = handSize();
  if (F.slots.length !== size) { const cs = F.slots.filter(Boolean); F.slots = new Array(size).fill(null); cs.forEach((c, i) => { if (i < size) F.slots[i] = c; else F.draw.push(c); }); F.sel = []; }
  const fresh = [];
  for (let i = 0; i < F.slots.length; i++) if (!F.slots[i]) {
    if (!F.draw.length) { F.draw = shuffle(F.pile); F.pile = []; }
    if (!F.draw.length) break;
    const c = F.draw.pop(); c.x = DECK_X; c.y = DECK_Y; c.rot = 0; c.fog = false; F.slots[i] = c; fresh.push(c);
  }
  if (hasRule('fog')) shuffle(fresh).slice(0, tune.fogCount).forEach(c => c.fog = true);
}
function tip(s) { if (state.fight) { state.fight.tip = s; state.fight.tipT = 2.2; } sfx.bad(); }
function toggleCard(i) {
  const F = state.fight; if (!F || F.phase !== 'choose' || busy()) return;
  const c = F.slots[i]; if (!c) return;
  const k = F.sel.indexOf(i);
  if (k >= 0) { F.sel.splice(k, 1); sfx.drop(); }
  else if (F.sel.length < tune.throwMax) { F.sel.push(i); sfx.pick(); }
  else tip(`Up to ${tune.throwMax} cards`);
}
function doDiscard() {
  const F = state.fight; if (!F || F.phase !== 'choose' || busy()) return;
  if (!F.sel.length) return tip('Raise the cards you want to discard first');
  if (F.disc <= 0) return tip('No discards left this turn');
  const cs = F.sel.map(i => F.slots[i]); F.sel.forEach(i => F.slots[i] = null); F.sel = [];
  cs.forEach(c => { F.air.push({ c, mode: 'burn', t: 0 }); F.pile.push(c); c.fog = false; });
  F.disc--; sfx.burn();
  if (state.hero.id === 'witch') { F.hex += tune.witch_hex; popup(70, 200, `Hex +${tune.witch_hex}`, '#c890ff', 10); }
  if (hasRule('thorns')) { hurtHero(tune.thornsCost, 'Thorned'); if (state.hp <= 0) { after(0.4, die); return; } }
  after(0.25, refill);
}
function scoreThrow(cards, preview) {
  const F = state.fight;
  const ev = evaluate(cards, has('glove'));
  const nul = has('nullstone') && F.throws === 0;
  const rule = id => !nul && F.mon.rules.some(r => r.id === id);
  const ruleObj = id => F.mon.rules.find(r => r.id === id);
  const scoring = has('scatter') ? cards.slice() : ev.scoring;
  const lv = state.levels[ev.type];
  let pts = handPts(ev.type, lv), mult = handMult(ev.type, lv) + heroBonus(ev.type);
  const steps = []; let gold = 0; const shatter = [];
  const push = (who, text, kind) => steps.push({ who, text, kind, pts, mult });
  push({ t: 'hand' }, `${HAND_NAME[ev.type]} Lv${lv}`, 'hand');
  let first = true;
  cards.forEach((c, i) => {
    if (!scoring.includes(c)) return;
    let times = 1;
    if (has('lowblow') && c.r >= 2 && c.r <= 5) times++;
    if (has('mirror') && first) times += 2;
    first = false;
    for (let t = 0; t < times; t++) {
      const who = { t: 'card', i }, pre = t ? 'Again ' : '';
      const dead = (rule('deadSuit') && c.s === ruleObj('deadSuit').suit) || (rule('faceless') && isFace(c));
      if (dead) { push(who, pre + '0', 'bad'); continue; }
      let p = cardPts(c.r);
      if (c.enh === 'serrated') p += tune.enh_serrated;
      if (has('facepaint') && isFace(c)) p += tune.it_face;
      if (has('ace') && c.r === 14) p += tune.it_acePts;
      pts += p; push(who, `${pre}+${p}`, 'pts');
      let m = 0;
      if (c.enh === 'runed') m += tune.enh_runed;
      if (has('ace') && c.r === 14) m += tune.it_aceMult;
      if (has('ring' + c.s)) m += tune.it_ring;
      if (m) { mult += m; push(who, `+${m} Mult`, 'mult'); }
      if (c.enh === 'crystal') { mult *= tune.enh_crystal; push(who, `x${tune.enh_crystal} Mult`, 'xmult'); if (!preview && t === times - 1 && rng() * 100 < tune.enh_crystalBreak) shatter.push(c); }
      if (c.enh === 'gilded') { gold += tune.enh_gilded; push(who, `+$${tune.enh_gilded}`, 'gold'); }
    }
  });
  const hid = state.hero.id, hero = { t: 'hero' };
  if (hid === 'witch' && F.hex > 0) { pts += F.hex; push(hero, `Hex +${F.hex}`, 'pts'); }
  if (hid === 'brute') { const m = Math.floor((state.maxHp - state.hp) / tune.brute_rage); if (m > 0) { mult += m; push(hero, `Rage +${m} Mult`, 'mult'); } }
  state.items.forEach((it, slot) => {
    const who = { t: 'item', slot }, C = ev.contains;
    const add = (v, cond = true) => { if (cond && v) { mult += v; push(who, `+${fmt(v)} Mult`, 'mult'); } };
    const times = (v, cond = true) => { if (cond) { mult *= v; push(who, `x${fmt(v)} Mult`, 'xmult'); } };
    switch (it.id) {
      case 'whetstone': add(tune.it_whetstone); break;
      case 'fangs': add(tune.it_fangs, C.pair); break;
      case 'twin': add(tune.it_twin, C.twopair); break;
      case 'trinity': times(tune.it_trinity, C.three); break;
      case 'ladder': times(tune.it_ladder, C.straight); break;
      case 'tide': times(tune.it_tide, C.flush); break;
      case 'hoard': add(Math.floor(state.gold / tune.it_hoard)); break;
      case 'lastbreath': times(tune.it_last, state.hp < state.maxHp * tune.it_lastPct / 100); break;
      case 'glasseye': times(tune.it_eye); break;
      case 'hunter': add(counter('hunter') * tune.it_hunter); break;
      case 'grudge': add(counter('grudge') * tune.it_grudge); break;
      case 'die': if (!preview && rng() * 100 < tune.it_dieChance) times(tune.it_dieX); break;
    }
  });
  if (hid === 'gambler' && !preview && rng() * 100 < tune.gambler_chance) { mult *= tune.gambler_x; push(hero, `Lucky! x${fmt(tune.gambler_x)} Mult`, 'xmult'); }
  if (rule('weary')) { mult /= 2; push({ t: 'rule' }, 'Weary: Mult halved', 'bad'); }
  let dmg = Math.floor(pts * mult);
  if (hid === 'rogue' && F.throws === 0) { dmg = Math.floor(dmg * tune.rogue_ambush); push(hero, `Ambush x${fmt(tune.rogue_ambush)} damage`, 'xmult'); }
  if (rule('noRepeat') && ev.type === F.lastType) { dmg = 0; push({ t: 'rule' }, 'Echo: repeated hand deals 0', 'bad'); }
  if (rule('armor')) { const a = ruleObj('armor').v; push({ t: 'rule' }, `Armor -${a}`, 'bad'); dmg = Math.max(0, dmg - a); }
  return { ev, steps, dmg, gold, shatter, scoring, nul };
}
function stepPos(s) {
  if (s.who.t === 'item') { const p = itemSlotPos(s.who.slot); return { x: p.x + 15, y: p.y - 6 }; }
  if (s.who.t === 'hero') return { x: 80, y: 196 };
  if (s.who.t === 'rule') return { x: 150, y: 70 };
  return { x: MON_X - 40 + vr() * 80, y: MON_Y - 30 + vr() * 40 };
}
function doThrow() {
  const F = state.fight; if (!F || F.phase !== 'choose' || busy()) return;
  const n = F.sel.length;
  if (!n) return tip('Raise 1 to 5 cards above your hand first');
  const nulFirst = has('nullstone') && F.throws === 0;
  if (hasRule('greedy') && !nulFirst && n !== 5) return tip('Greedy: you must throw exactly 5 cards');
  const cards = F.sel.map(i => F.slots[i]);
  cards.forEach(c => c.fog = false);
  const res = scoreThrow(cards, false); res.cards = cards;
  F.phase = 'resolve'; F.sel.forEach(i => F.slots[i] = null); F.sel = [];
  const airs = cards.map((c, k) => { const a = { c, mode: 'hang', t: 0, k, scoring: res.scoring.includes(c) }; F.air.push(a); return a; });
  F.disp = { pts: res.steps[0].pts, mult: res.steps[0].mult, name: res.steps[0].text, dmg: null };
  let T = tune.arcHang, k = 0;
  airs.forEach((a, i) => {
    after(T, () => { a.mode = 'fly'; a.t = 0; a.fx = a.c.x; a.fy = a.c.y; sfx.throw(); });
    T += tune.cardFly;
    if (!a.scoring) { T += 0.04; return; }
    res.steps.filter(s => s.who.t === 'card' && s.who.i === i).forEach(s => { const kk = k++; after(T, () => applyStep(s, kk)); T += tune.stepTime; });
  });
  res.steps.filter(s => s.who.t !== 'card' && s.who.t !== 'hand').forEach(s => { const kk = k++; after(T, () => applyStep(s, kk)); T += tune.stepTime; });
  after(T + 0.12, () => finishThrow(res));
  if (state.tut) state.tut = false;
}
function applyStep(s, k) {
  const F = state.fight; F.disp.pts = s.pts; F.disp.mult = s.mult;
  const p = stepPos(s);
  const col = s.kind === 'pts' ? '#7ac8ff' : s.kind === 'mult' || s.kind === 'xmult' ? '#ff5a4a' : s.kind === 'gold' ? '#ffd040' : s.kind === 'bad' ? '#a0a0a0' : '#fff';
  popup(p.x, p.y, s.text, col, s.kind === 'xmult' ? 14 : 11);
  if (s.who.t === 'item') state.itemFlash = { slot: s.who.slot, t: 0.25 };
  if (s.kind === 'bad') sfx.bad(); else if (s.kind === 'pts' || s.kind === 'gold') sfx.pts(k); else sfx.mult(k);
  if (s.who.t === 'card') { F.mon.flash = 0.15; shake(1.5); }
}
function finishThrow(res) {
  const F = state.fight, m = F.mon;
  F.throws++; F.lastType = res.ev.type; F.hex = 0;
  F.disp.dmg = res.dmg; F.disp.pts = res.steps[res.steps.length - 1].pts; F.disp.mult = res.steps[res.steps.length - 1].mult;
  m.hp -= res.dmg; state.score += res.dmg; state.best = Math.max(state.best, res.dmg);
  m.flash = res.dmg > 0 ? 0.35 : 0;
  popup(MON_X, MON_Y - 10, res.dmg > 0 ? String(res.dmg) : 'No damage', res.dmg > 0 ? '#ffe070' : '#a0a0a0', res.dmg > 0 ? Math.min(34, 18 + Math.log10(res.dmg + 1) * 5) : 14, 1.3);
  if (res.dmg > 0) { shake(3 + Math.log10(res.dmg + 1) * 2.5); sfx.hit(res.dmg > m.maxHp * 0.3); burst(MON_X, MON_Y, 14, ['#ffe070', '#ff8a30', '#ffffff'], 140); }
  events.push({ type: 'throw', hand: res.ev.type, dmg: res.dmg });
  if (res.gold) { state.gold += res.gold; sfx.coin(); }
  res.cards.forEach(c => { if (!res.shatter.includes(c)) F.pile.push(c); });
  res.shatter.forEach(c => { state.deck = state.deck.filter(d => d !== c); popup(MON_X - 60, MON_Y + 50, 'Crystal shattered', '#9ad8f0', 10); });
  if (has('vamp') && res.dmg > 0) { const h = Math.min(tune.it_vampMax, Math.floor(res.dmg * tune.it_vamp / 100)); if (h > 0) healHero(h); }
  if (m.hp <= 0) { m.hp = 0; after(0.55, killMonster); }
  else after(0.55, monsterTurn);
}
function healHero(h) { const before = state.hp; state.hp = Math.min(state.maxHp, state.hp + h); if (state.hp > before) popup(560, 206, `+${state.hp - before} HP`, '#70e070', 11); }
function hurtHero(d, why = '') {
  state.hp -= d; state.hurt = 0.3; shake(4 + d / 4); sfx.hurt();
  popup(80, 220, `-${d}${why ? ' ' + why : ''}`, '#ff4040', 16, 1.1);
  burst(80, 240, 10, ['#ff3030', '#a01818'], 90);
  if (has('grudge')) state.counters.grudge = counter('grudge') + 1;
}
function monsterTurn() {
  const F = state.fight, m = F.mon;
  let T = 0.1;
  if (hasRule('spite')) { const g = tune.spiteGain * (state.mapIndex + 1); m.atk += g; popup(MON_X, MON_Y - 70, `Spite +${g} attack`, '#ff7040', 10); }
  m.cd--;
  if (m.cd <= 0) {
    m.lunge = 0.45;
    after(0.22, () => {
      let d = m.atk - (has('ironskin') ? tune.it_iron : 0);
      if (state.hero.id === 'knight') d = Math.round(d * (1 - tune.knight_block / 100));
      d = Math.max(1, d); hurtHero(d);
      if (hasRule('leech')) { const h = Math.round(m.atk * tune.leechPct / 100); m.hp = Math.min(m.maxHp, m.hp + h); popup(MON_X + 30, MON_Y - 40, `Leech +${h}`, '#70e070', 10); }
      if (has('thornmail')) { const t = tune.it_thorn * (state.mapIndex + 1); m.hp -= t; popup(MON_X, MON_Y + 20, `Thorns ${t}`, '#8ad07a', 11); if (m.hp <= 0) m.hp = 0; }
    });
    m.cd = m.cdMax; T = 0.8;
  }
  if (hasRule('chaos')) {
    after(T * 0.6, () => {
      const pool = POOL_MED.concat(POOL_HARSH).filter(x => x !== 'spite' && !m.rules.some(r => r.id === x));
      m.rules[2] = makeRule(pick(pool)); popup(MON_X, MON_Y - 80, `New rule: ${RULES[m.rules[2].id].name}`, '#ff9a40', 11, 1.4); sfx.boss();
    });
    T += 0.3;
  }
  after(T, () => {
    if (state.hp <= 0) return die();
    if (m.hp <= 0) return killMonster();
    F.phase = 'choose'; F.disc = discardsPerTurn(); refill();
  });
}
function killMonster() {
  const F = state.fight, m = F.mon;
  F.phase = 'dead'; m.dying = 0.001; state.kills++; sfx.kill(); shake(tune.shakeMax);
  burst(MON_X, MON_Y, 50, ['#ffe070', '#ff8a30', '#ff3030', '#ffffff', '#6a5a50'], 220, 3);
  if (has('hunter')) state.counters.hunter = counter('hunter') + 1;
  events.push({ type: 'kill', kind: m.kind });
  after(1.0, () => {
    if (m.boss && state.mapIndex >= tune.mapCount - 1) return win();
    openReward(m);
  });
}
function rollHands(n) { return shuffle(HAND_IDS.filter(h => h !== 'five')).slice(0, n); }
function openReward(m) {
  const base = m.boss ? tune.goldBoss : m.elite ? tune.goldElite : tune.goldFight;
  const interest = Math.min(tune.interestMax, Math.floor(state.gold / tune.interestPer));
  const purse = has('purse') ? tune.it_purse : 0;
  const lines = [[`Kill: ${m.name}`, base], ['Interest', interest]]; if (purse) lines.push(['Coin Purse', purse]);
  state.gold += base + interest + purse; sfx.coin();
  state.deck.forEach(c => c.fog = false);
  state.reward = { lines, hands: rollHands(3), boss: m.boss };
  state.mode = 'reward'; state.sel = 0; state.fight = null;
}
function levelHand(id) { state.levels[id]++; sfx.level(); popup(320, 200, `${HAND_NAME[id]} is now Lv${state.levels[id]}`, '#ffe070', 14, 1.4); }
function chooseReward(i) {
  if (busy()) return; const id = state.reward.hands[i]; if (!id) return;
  levelHand(id); openShop(state.reward.boss);
}

// ---- Shop, rooms -----------------------------------------------------------------------
function rollItems(n, boost = 0) {
  const pool = ITEMS.filter(it => !has(it.id)); const out = [];
  while (out.length < n && pool.length) {
    const roll = rng() * 100 - boost * 15; const rar = roll < 10 ? 2 : roll < 40 ? 1 : 0;
    let cands = pool.filter(it => it.rar === rar); if (!cands.length) cands = pool;
    const it = pick(cands); out.push(it); pool.splice(pool.indexOf(it), 1);
  }
  return out;
}
function openShop(nextMap) { state.shop = { offers: rollItems(3), reroll: tune.rerollCost, heal: tune.healCost, nextMap }; state.mode = 'shop'; state.sel = 0; }
function shopMsg(s) { state.msg = { s, t: 2 }; sfx.bad(); }
function buyItem(i) {
  const S = state.shop, it = S.offers[i]; if (!it) return;
  const cost = itemCost(it);
  if (state.gold < cost) return shopMsg('Not enough gold');
  if (state.items.length >= tune.itemSlots) return shopMsg('Item slots full: click one of your items to sell it');
  state.gold -= cost; state.items.push({ id: it.id }); S.offers[i] = null; sfx.coin();
  if (it.id === 'hunter') state.counters.hunter = 0; if (it.id === 'grudge') state.counters.grudge = 0;
}
function sellItem(slot) {
  const it = state.items[slot]; if (!it) return;
  const v = Math.floor(itemCost(ITEM[it.id]) * tune.sellPct / 100);
  state.items.splice(slot, 1); state.gold += v; sfx.coin(); popup(mouse.x, mouse.y - 10, `+$${v}`, '#ffd040', 11);
}
function reroll() { const S = state.shop; if (state.gold < S.reroll) return shopMsg('Not enough gold'); state.gold -= S.reroll; S.reroll += tune.rerollStep; S.offers = rollItems(3); sfx.click(); }
function buyHeal() {
  const S = state.shop; if (state.hp >= state.maxHp) return shopMsg('Already at full HP');
  if (state.gold < S.heal) return shopMsg('Not enough gold');
  state.gold -= S.heal; S.heal += tune.healStep; healHero(tune.healAmount); sfx.level();
}
function leaveShop() {
  if (state.shop && state.shop.nextMap) {
    state.mapIndex++; state.map = genMap(state.mapIndex); state.node = null;
    healHero(Math.round(state.maxHp * tune.mapHealPct / 100));
    banner(MAPS[state.mapIndex].name, `Map ${state.mapIndex + 1} of ${tune.mapCount}: monsters grow stronger`);
  }
  state.shop = null; state.mode = 'map'; state.sel = 0; sfx.click();
}
function toMap() { state.mode = 'map'; state.sel = 0; sfx.click(); }
function campRest() { healHero(Math.round(state.maxHp * tune.restHealPct / 100)); sfx.level(); toMap(); }
function campTrain() { state.camp.choices = rollHands(3); sfx.click(); }
function campPick(i) { const id = state.camp.choices[i]; if (!id) return; levelHand(id); toMap(); }
function relicPick(i) {
  const it = state.relic.offers[i]; if (!it) return;
  if (state.items.length >= tune.itemSlots) return shopMsg('Item slots full: click one of your items to sell it');
  state.items.push({ id: it.id }); if (it.id === 'hunter' || it.id === 'grudge') state.counters[it.id] = 0;
  sfx.level(); toMap();
}
function genAltar() {
  const enh = rng() * 100 < tune.altarEnhChance ? pick(ENH_IDS) : null;
  const offers = [{ kind: 'add', card: newCard(2 + Math.floor(rng() * 13), pick(SUITS), enh), cost: tune.altarAddCost }];
  for (let i = 0; i < 2; i++) { const plain = state.deck.filter(c => !c.enh); const c = pick(plain.length ? plain : state.deck); offers.push({ kind: 'enh', card: c, enh: pick(ENH_IDS), cost: tune.altarEnhanceCost }); }
  offers.push({ kind: 'remove', cost: tune.altarRemoveCost });
  return { offers, picking: false };
}
function altarBuy(i) {
  const A = state.altar, o = A.offers[i]; if (!o || o.done) return;
  if (state.gold < o.cost) return shopMsg('Not enough gold');
  if (o.kind === 'remove') { if (state.deck.length <= tune.minDeck) return shopMsg(`Your deck can't go below ${tune.minDeck} cards`); A.picking = true; sfx.click(); return; }
  if (o.kind === 'enh' && o.card.enh) return shopMsg('That card is already enhanced');
  state.gold -= o.cost; o.done = true; sfx.level();
  if (o.kind === 'add') state.deck.push(o.card); else o.card.enh = o.enh;
}
function altarRemove(c) {
  const A = state.altar, o = A.offers.find(x => x.kind === 'remove');
  state.gold -= o.cost; o.done = true; A.picking = false;
  state.deck = state.deck.filter(d => d !== c); sfx.burn();
}
function die() { state.gained = `${HEROES_NAME()} fell in ${MAPS[state.mapIndex].name}`; scene = 'over'; sfx.lose(); events.push({ type: 'over' }); }
function win() { state.gained = `${FIG.wyrm.name} is slain. The dungeon is yours.`; scene = 'results'; sfx.win(); events.push({ type: 'win' }); }
const HEROES_NAME = () => FIG[state.hero.id].name;

// ---- UI widgets: drawn each frame, clicked in the next step ----------------------------
let ui = [];
const hot = (x, y, w, h) => mouse.x >= x && mouse.x < x + w && mouse.y >= y && mouse.y < y + h;
function reg(x, y, w, h, act, tipText) { ui.push({ x, y, w, h, act, tip: tipText }); }
function chamfer(x, y, w, h, c) { ctx.beginPath(); ctx.moveTo(x + c, y); ctx.lineTo(x + w, y); ctx.lineTo(x + w, y + h - c); ctx.lineTo(x + w - c, y + h); ctx.lineTo(x, y + h); ctx.lineTo(x, y + c); ctx.closePath(); }
function panel(x, y, w, h, fill = 'rgba(21,17,27,0.94)', edge = T.edge) {
  chamfer(x, y, w, h, 7); ctx.fillStyle = fill; ctx.fill(); ctx.strokeStyle = edge; ctx.lineWidth = 1; ctx.stroke();
  ctx.save(); chamfer(x, y, w, h, 7); ctx.clip(); rect(x, y, w, 1, 'rgba(255,236,210,0.10)'); ctx.restore();
}
function keyChip(k, xr, cy) {
  setFont(7, true); const kw = Math.max(12, ctx.measureText(k).width + 8);
  ctx.beginPath(); ctx.roundRect(xr - kw, cy - 6, kw, 12, 3); ctx.fillStyle = 'rgba(0,0,0,0.38)'; ctx.fill();
  ctx.strokeStyle = 'rgba(239,228,204,0.22)'; ctx.lineWidth = 1; ctx.stroke();
  text(k, xr - kw / 2, cy + 0.5, 7, '#d8c8b0', 'center', false, true); return kw;
}
function button(x, y, w, h, label, act, o = {}) {
  const on = !o.disabled && hot(x, y, w, h), base = o.col || '#5a2e2a';
  if (o.disabled) { chamfer(x, y, w, h, 6); ctx.fillStyle = 'rgba(30,24,38,0.75)'; ctx.fill(); ctx.strokeStyle = '#3a3040'; ctx.lineWidth = 1; ctx.stroke(); }
  else {
    chamfer(x, y + 2, w, h, 6); ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fill();
    chamfer(x, y, w, h, 6); const g = ctx.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, lighten(base, on ? 60 : 34)); g.addColorStop(1, on ? lighten(base, 18) : base); ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = on ? T.ember : 'rgba(255,230,200,0.2)'; ctx.lineWidth = 1; ctx.stroke();
  }
  const kw = o.key ? keyChip(o.key, x + w - 6, y + h / 2) + 6 : 0;
  text(label, x + (w - kw) / 2 + (kw ? 3 : 0), y + h / 2 + 1, o.size || 11, o.disabled ? '#6e6470' : T.bone, 'center', !o.disabled, true);
  if (!o.disabled) reg(x, y, w, h, act, o.tip); else if (o.tip) reg(x, y, w, h, null, o.tip);
}
function lighten(hex, amt = 34) { const n = parseInt(hex.slice(1), 16); const f = v => Math.min(255, v + amt); return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`; }
function shadeHex(hex, k = 0.6) { const n = parseInt(hex.slice(1), 16); const f = v => Math.round(v * k); return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`; }
function bar(x, y, w, h, frac, fg, ghost = 0) {
  chamfer(x - 1, y - 1, w + 2, h + 2, 3); ctx.fillStyle = '#0c0910'; ctx.fill();
  ctx.save(); chamfer(x, y, w, h, 3); ctx.clip(); rect(x, y, w, h, '#2a2030');
  if (ghost > frac) rect(x, y, Math.round(w * Math.max(0, ghost)), h, '#f3e6c8');
  const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, lighten(fg, 50)); g.addColorStop(0.45, fg); g.addColorStop(1, shadeHex(fg));
  ctx.fillStyle = g; ctx.fillRect(x, y, Math.round(w * Math.max(0, frac)), h);
  for (let i = 1; i < 10; i++) rect(x + Math.round(w * i / 10), y, 1, h, 'rgba(0,0,0,0.22)');
  ctx.restore();
}
function pill(x, y, w, h, col, s, ink = '#fff', size = 12) { ctx.beginPath(); ctx.roundRect(x, y, w, h, 4); ctx.fillStyle = col; ctx.fill(); text(s, x + w / 2, y + h / 2 + 1, size, ink, 'center', false, true); }
function drawTooltip() {
  for (let i = ui.length - 1; i >= 0; i--) { const b = ui[i]; if (b.tip && hot(b.x, b.y, b.w, b.h)) {
    const lines = wrap(b.tip, 180, 9); const w = 196, h = lines.length * 12 + 10;
    let x = Math.min(W - w - 4, mouse.x + 10), y = mouse.y - h - 8; if (y < 4) y = mouse.y + 16;
    panel(x, y, w, h, 'rgba(10,8,14,0.97)', '#8a6a40'); lines.forEach((l, k) => text(l, x + 8, y + 11 + k * 12, 9, '#f0e2c8', 'left', false, false)); return; } }
}

// ---- Cards on screen -------------------------------------------------------------------
const CARD = {};
function cardImg(c) {
  const key = c.fog ? 'back' : `${c.r}${c.s}${c.enh || ''}`;
  if (CARD[key]) return CARD[key];
  const cv = mk(CW, CH), g = cv.getContext('2d'); const R = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  if (c.fog) {
    R(0, 0, CW, CH, '#1a0a10'); R(2, 2, CW - 4, CH - 4, '#6a1a26'); R(4, 4, CW - 8, CH - 8, '#4a1018');
    for (let y = 6; y < CH - 6; y += 4) for (let x = 6 + (y % 8 ? 2 : 0); x < CW - 6; x += 4) R(x, y, 2, 2, '#8a2a34');
    R(12, 18, 10, 12, '#c8a040'); R(14, 20, 6, 8, '#4a1018');
  } else {
    const face = c.enh === 'crystal' ? '#cfe6f0' : c.enh === 'gilded' ? '#f0d890' : '#ece0c4';
    R(0, 0, CW, CH, '#1a0e12'); R(2, 2, CW - 4, CH - 4, face);
    if (c.enh) { const ec = ENH[c.enh].col; R(2, 2, CW - 4, 2, ec); R(2, CH - 4, CW - 4, 2, ec); R(2, 2, 2, CH - 4, ec); R(CW - 4, 2, 2, CH - 4, ec); }
    R(4, CH - 6, CW - 8, 2, 'rgba(0,0,0,0.12)');
    const col = SUIT_COL[c.s]; g.fillStyle = col; g.font = `bold 11px ${FONT}`; g.textAlign = 'left'; g.textBaseline = 'top';
    g.fillText(rankLabel(c.r), 5, 4); g.textAlign = 'right'; g.textBaseline = 'bottom'; g.fillText(rankLabel(c.r), CW - 5, CH - 3);
    const m = MASK[c.s]; for (let j = 0; j < 7; j++) for (let i = 0; i < 7; i++) if (m[j][i] === '#') R(10 + i * 2, 17 + j * 2, 2, 2, col);
    if (c.enh === 'runed') { R(6, 36, 2, 2, '#3a8ae0'); R(10, 38, 2, 2, '#3a8ae0'); }
    if (c.enh === 'serrated') for (let i = 0; i < 4; i++) R(6 + i * 6, 40, 3, 2, '#c83a2a');
  }
  return CARD[key] = cv;
}
function drawCard(c, x, y, o = {}) {
  const img = cardImg(c);
  ctx.save(); ctx.translate(Math.round(x + CW / 2), Math.round(y + CH / 2)); if (o.rot) ctx.rotate(o.rot);
  if (o.alpha !== undefined) ctx.globalAlpha = Math.max(0, o.alpha);
  rect(-CW / 2 + 2, -CH / 2 + 3, CW, CH, 'rgba(0,0,0,0.4)');
  if (o.glow) { ctx.shadowColor = o.glowCol || '#ffb040'; ctx.shadowBlur = 7 * SCALE; }
  ctx.drawImage(img, -CW / 2, -CH / 2, CW, CH); ctx.shadowBlur = 0;
  if (o.dim) rect(-CW / 2, -CH / 2, CW, CH, 'rgba(10,8,14,0.55)');
  if (o.tint) rect(-CW / 2, -CH / 2, CW, CH, o.tint);
  ctx.restore();
}
function cardTip(c) { if (c.fog) return 'Face down (Fog). It turns over when thrown or discarded.'; const n = `${rankLabel(c.r)} of ${SUIT_NAME[c.s]}: ${cardPts(c.r)} points`; return c.enh ? `${n}. ${ENH[c.enh].name}: ${ENH[c.enh].desc()}` : n; }
function itemSlotPos(i) { return { x: 470 + i * 40, y: 246 }; }
function drawItemIcon(it, x, y, s = 3) { const d = ITEM[it.id]; drawMask(d.sh, x, y, s, d.c[0], d.c[1], '#ffffff'); }
function drawItemSlots(sellable) {
  for (let i = 0; i < tune.itemSlots && i < 4; i++) {
    const p = itemSlotPos(i), it = state.items[i];
    const fl = state.itemFlash && state.itemFlash.slot === i && state.itemFlash.t > 0;
    rect(p.x, p.y, 34, 34, '#0a060c'); rect(p.x + 2, p.y + 2, 30, 30, fl ? '#7a5a2a' : '#22181e');
    if (it) { const d = ITEM[it.id]; rect(p.x + 2, p.y + 2, 30, 2, RAR_COL[d.rar]); drawItemIcon(it, p.x + 5, p.y + 5);
      const v = Math.floor(itemCost(d) * tune.sellPct / 100);
      reg(p.x, p.y, 34, 34, sellable ? () => sellItem(i) : null, `${d.name} (${RAR[d.rar]}): ${d.desc()}${sellable ? `. Click to sell for $${v}` : ''}`); }
    else { rect(p.x + 14, p.y + 16, 6, 2, '#3a2a30'); }
  }
}

// ---- Scenes ----------------------------------------------------------------------------
function commonUpdate(dt) {
  state.t += dt; animT += dt;
  while (tasks.length && tasks[0].at <= animT) tasks.shift().fn();
  state.popups = state.popups.filter(p => (p.t += dt) < p.life);
  state.parts = state.parts.filter(p => { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 260 * dt; return p.t < p.life; });
  state.shake = Math.max(0, state.shake - dt * 30);
  if (state.banner && (state.banner.t += dt) > 2.4) state.banner = null;
  if (state.msg && (state.msg.t -= dt) <= 0) state.msg = null;
  if (state.itemFlash) state.itemFlash.t -= dt;
  if (state.hurt) state.hurt = Math.max(0, state.hurt - dt);
  if (pressed('KeyL') && state.hero) state.levelsOpen = !state.levelsOpen;
}
function fightUpdate(dt) {
  const F = state.fight, m = F.mon;
  const n = F.slots.length;
  F.slots.forEach((c, i) => { if (!c) return; const k = F.sel.indexOf(i);
    const tgt = k >= 0 ? arcPos(k, F.sel.length) : { ...slotPos(i, n), rot: 0 };
    const lift = k < 0 && F.phase === 'choose' && hot(c.x, c.y - 6, CW, CH + 6) ? -6 : 0;
    const e = Math.min(1, dt * 14); c.x += (tgt.x - c.x) * e; c.y += (tgt.y + lift - c.y) * e; c.rot += (tgt.rot - c.rot) * e; });
  F.air = F.air.filter(a => {
    a.t += dt;
    if (a.mode === 'hang') { a.c.y += Math.sin(state.t * 8 + a.k) * 0.15; return true; }
    if (a.mode === 'fly') { const p = Math.min(1, a.t / tune.cardFly); a.c.x = a.fx + (MON_X - CW / 2 - a.fx) * p; a.c.y = a.fy + (MON_Y - CH / 2 - a.fy) * p - Math.sin(p * Math.PI) * 40; a.c.rot += dt * 14;
      if (p >= 1) { if (a.scoring) { a.mode = 'gone'; burst(MON_X + (vr() - 0.5) * 40, MON_Y, 8, ['#ffe070', '#ffffff'], 90); return false; } a.mode = 'fizzle'; a.t = 0; } return true; }
    if (a.mode === 'fizzle') { a.c.y += 60 * dt; a.c.x += 30 * dt; return a.t < 0.45; }
    if (a.mode === 'burn') { a.c.y -= 30 * dt; if (vr() < 0.5) burst(a.c.x + CW / 2, a.c.y + CH / 2, 1, ['#ff8a30', '#ffd050'], 30); return a.t < 0.45; }
    return false;
  });
  m.shownHp += (m.hp - m.shownHp) * Math.min(1, dt * 4);
  m.flash = Math.max(0, m.flash - dt * 2.5); m.lunge = Math.max(0, m.lunge - dt);
  if (m.dying) m.dying += dt;
  if (F.tipT > 0) F.tipT -= dt;
  if (F.phase === 'choose' && !busy()) {
    for (let i = 0; i < 9; i++) if (pressed('Digit' + (i + 1))) toggleCard(i);
    if (pressed('KeyD')) doDiscard();
    if (pressed('Space') || pressed('Enter')) doThrow();
  }
}
function navKeys(count) {
  if (pressed('ArrowRight') || pressed('ArrowDown')) { state.sel = (state.sel + 1) % count; sfx.click(); }
  if (pressed('ArrowLeft') || pressed('ArrowUp')) { state.sel = (state.sel + count - 1) % count; sfx.click(); }
}
const scenes = {
  figures: {
    update(dt) { state.t += dt; },
    draw() {
      bg('fight');
      const all = HERO_KEYS.concat(MONSTER_KEYS);
      all.forEach((k, i) => { const col = i % 6, row = Math.floor(i / 6); const x = 10 + col * 105, y = 6 + row * 118;
        const s = sprite(k); const sc = s.h > 70 ? 1 : 1; ctx.drawImage(s.img, x + 4, y, s.w * sc, s.h * sc);
        text(FIG[k].name, x + 44, y + 104, 9, '#f0e2c8'); });
    },
  },
  title: {
    update(dt) {
      state.t += dt; state.parts = state.parts.filter(p => { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; return p.t < p.life; });
      if (vr() < 0.3) state.parts.push({ x: 100 + vr() * 440, y: 362, vx: (vr() - 0.5) * 10, vy: -20 - vr() * 30, t: 0, life: 4, c: vr() < 0.5 ? '#ff8a30' : '#ffd050', s: 2 });
      if (pressed('Enter') || pressed('Space')) { scene = 'select'; state.sel = 0; sfx.click(); }
    },
    draw() {
      bg('fight'); drawTorches(state.t); rect(0, 0, W, H, 'rgba(8,4,12,0.45)');
      state.parts.forEach(p => rect(Math.round(p.x / 2) * 2, Math.round(p.y / 2) * 2, 2, 2, p.c));
      const demo = [[14, 'S'], [14, 'H'], [14, 'D'], [13, 'C'], [13, 'S']];
      demo.forEach(([r, s], k) => { const o = k - 2; drawCard({ r, s, enh: null, fog: false }, 320 - 17 + o * 38, 70 + o * o * 6 + Math.sin(state.t * 2 + k) * 3, { rot: o * 0.12, glow: true }); });
      dtext(TITLE, 320, 170, 40, '#ffcf70');
      text('Throw poker hands. Break the monsters who break the rules.', 320, 200, 12, '#e8d0b0', 'center', true, false);
      CONTROLS.forEach((c, i) => text(c, 320, 238 + i * 16, 10, '#c8b498', 'center', true, false));
      button(250, 300, 140, 30, 'Begin  (Enter)', () => { scene = 'select'; state.sel = 0; sfx.click(); }, { size: 13 });
    },
  },
  select: {
    update(dt) {
      state.t += dt; navKeys(HEROES.length);
      if (pressed('Enter') || pressed('Space')) { sfx.level(); newRun(state.sel); }
    },
    draw() {
      bg('fight'); drawTorches(state.t); rect(0, 0, W, H, 'rgba(8,4,12,0.5)');
      dtext('Choose your hero', 320, 18, 18, '#ffcf70');
      HEROES.forEach((h, i) => {
        const x = 8 + i * 126, y = 32, w = 122, sel = state.sel === i;
        panel(x, y, w, 320, sel ? 'rgba(54,30,24,0.95)' : 'rgba(18,13,22,0.9)', sel ? '#e0a040' : '#4a3630');
        ctx.save(); ctx.beginPath(); ctx.rect(x + 2, y + 2, w - 4, 128); ctx.clip(); drawSprite(h.id, x + 2, y + 6 + (sel ? Math.round(Math.sin(state.t * 3)) * 2 : 0)); ctx.restore();
        let yy = y + 142; dtext(FIG[h.id].name, x + w / 2, yy, 13, '#ffe0a0'); yy += 13; text(h.title, x + w / 2, yy, 9, '#c8b498', 'center', true, false); yy += 15;
        text(`HP ${tune[h.id + '_hp']}`, x + 8, yy, 10, '#ff7a6a', 'left'); text(`Discards ${tune.discardsPerTurn + tune[h.id + '_disc']}`, x + w - 8, yy, 10, '#8ac8ff', 'right'); yy += 15;
        Object.entries(h.bonus).forEach(([hand, key]) => { text(`${HAND_NAME[hand]} +${tune[key]} Mult`, x + 8, yy, 9, '#ffb070', 'left', true, false); yy += 12; });
        yy += 4; text(h.ability, x + 8, yy, 10, '#e0c0ff', 'left'); yy += 12;
        para(h.desc(), x + 8, yy, w - 16, 9, '#e0d4c0', 11);
        reg(x, y, w, 290, () => { if (state.sel === i) { sfx.level(); newRun(i); } else { state.sel = i; sfx.click(); } });
        button(x + 10, y + 292, w - 20, 22, sel ? 'Start run' : 'Pick', () => { state.sel = i; sfx.level(); newRun(i); }, { col: sel ? '#8a3a1e' : '#4a2a24' });
      });
    },
  },
  play: {
    update(dt) {
      commonUpdate(dt);
      const md = state.mode;
      if (md === 'fight') fightUpdate(dt);
      else if (md === 'map') { const R = reachable(); navKeys(R.length); if (pressed('Enter') || pressed('Space')) enterNode(R[state.sel] || R[0]); }
      else if (md === 'reward') { for (let i = 0; i < 3; i++) if (pressed('Digit' + (i + 1))) chooseReward(i); navKeys(3); if (pressed('Enter') || pressed('Space')) chooseReward(state.sel); }
      else if (md === 'shop') { for (let i = 0; i < 3; i++) if (pressed('Digit' + (i + 1))) buyItem(i); if (pressed('KeyR')) reroll(); if (pressed('KeyH')) buyHeal(); if (pressed('Enter') || pressed('Space')) leaveShop(); }
      else if (md === 'camp') { const C = state.camp; if (C.choices) { for (let i = 0; i < 3; i++) if (pressed('Digit' + (i + 1))) campPick(i); } else { if (pressed('Digit1')) campRest(); if (pressed('Digit2')) campTrain(); } }
      else if (md === 'relic') { for (let i = 0; i < 3; i++) if (pressed('Digit' + (i + 1))) relicPick(i); if (pressed('Enter')) toMap(); }
      else if (md === 'cache') { if (pressed('Enter') || pressed('Space')) toMap(); }
      else if (md === 'altar') { const A = state.altar; if (A.picking) { if (pressed('Escape')) A.picking = false; } else { for (let i = 0; i < 4; i++) if (pressed('Digit' + (i + 1))) altarBuy(i); if (pressed('Enter')) toMap(); } }
    },
    draw() {
      const md = state.mode;
      ctx.save();
      if (state.shake > 0) ctx.translate(Math.round((vr() - 0.5) * state.shake), Math.round((vr() - 0.5) * state.shake));
      if (md === 'fight') drawFight(); else if (md === 'map') drawMap(); else drawRoom();
      state.parts.forEach(p => rect(Math.round(p.x / 2) * 2, Math.round(p.y / 2) * 2, p.s, p.s, p.c));
      ctx.restore();
      state.popups.forEach(p => { const k = p.t / p.life; ctx.globalAlpha = k > 0.7 ? (1 - k) / 0.3 : 1; text(p.s, p.x, p.y - k * 26 - (p.t < 0.1 ? (0.1 - p.t) * 40 : 0), p.size, p.col); ctx.globalAlpha = 1; });
      if (state.banner) { const b = state.banner, a = Math.min(1, b.t * 4, (2.4 - b.t) * 3);
        ctx.globalAlpha = Math.max(0, a); rect(0, 126, W, 58, 'rgba(8,4,10,0.85)'); rect(0, 126, W, 2, '#c08030'); rect(0, 182, W, 2, '#c08030');
        dtext(b.text, 320, 148, 22, '#ffcf70'); text(b.sub, 320, 170, 11, '#e8d0b0', 'center', true, false); ctx.globalAlpha = 1; }
      if (state.msg) { const w = 300; panel(170, 8, w, 22, 'rgba(60,14,14,0.95)', '#c04030'); text(state.msg.s, 320, 19, 10, '#ffe0d0'); }
      if (state.levelsOpen) drawLevels();
      text(muted ? 'Muted (M)' : '', 634, 352, 8, '#a09080', 'right', true, false);
    },
  },
  over: {
    update(dt) { state.t += dt; if (pressed('Enter') || pressed('KeyR')) { reset(); scene = 'title'; } },
    draw() { scenes.play.draw(); endPanel('You have fallen', '#ff6a5a', 'Enter: try again with any hero'); },
  },
  results: {
    update(dt) { state.t += dt; if (pressed('Enter')) { reset(); scene = 'title'; } },
    draw() { scenes.play.draw(); endPanel('Victory', '#ffd060', 'Enter: play another run'); },
  },
};
function endPanel(title, col, foot) {
  rect(0, 0, W, H, 'rgba(6,2,8,0.72)'); panel(150, 70, 340, 220, 'rgba(18,10,16,0.96)', col);
  dtext(title, 320, 102, 26, col); text(state.gained, 320, 130, 11, '#f0e0c8', 'center', true, false);
  const rows = [['Hero', HEROES_NAME()], ['Maps cleared', String(state.mapIndex + (scene === 'results' ? 1 : 0)) + ' of ' + tune.mapCount], ['Monsters slain', String(state.kills)], ['Best throw', String(state.best)], ['Total damage', String(state.score)]];
  rows.forEach(([a, b], i) => { text(a, 200, 160 + i * 18, 11, '#c8b498', 'left', true, false); text(b, 440, 160 + i * 18, 11, '#ffe0a0', 'right'); });
  button(240, 256, 160, 24, foot.split(':')[1].trim(), () => { reset(); scene = 'title'; }, { key: 'Enter' });
}

// ---- Drawing: fight --------------------------------------------------------------------
function drawHeroFigure(x, y) {
  const br = Math.round(Math.sin(state.t * 2.2)) * 2;
  drawSprite(state.hero.id, x, y + br, { flash: state.hurt ? state.hurt * 3 : 0, red: true });
}
function drawMonster(m) {
  const s = sprite(m.kind);
  const fly = m.kind === 'bat' || m.kind === 'wraith';
  const bob = Math.round(Math.sin(state.t * (fly ? 4 : 2)) * (fly ? 3 : 1)) * 2;
  const lx = m.lunge > 0 ? -Math.sin((0.45 - m.lunge) / 0.45 * Math.PI) * 60 : 0;
  const x = MON_X - s.w + lx, y = MON_Y - s.h + bob;
  for (let i = -s.w + 8; i < s.w - 8; i += 2) rect(MON_X + i, MON_Y + s.h - 4 + (fly ? 16 : 0), 2, 4, 'rgba(0,0,0,0.35)');
  if (m.dying) { const k = Math.min(1, m.dying / 0.7); ctx.globalAlpha = 1 - k; drawSprite(m.kind, x, y + k * 20, { flash: 1 }); ctx.globalAlpha = 1; return; }
  drawSprite(m.kind, x, y, { flash: m.flash * 3 });
  // countdown badge above its head
  const bx = MON_X + s.w - 24, by = MON_Y - s.h - 4, urgent = m.cd === 1;
  const pulse = urgent ? Math.round(Math.sin(state.t * 10)) * 2 : 0;
  chamfer(bx - 1 - pulse, by - 1 - pulse, 28 + pulse * 2, 28 + pulse * 2, 6); ctx.fillStyle = urgent ? '#b0242e' : '#3a2230'; ctx.fill();
  ctx.strokeStyle = urgent ? '#ff8a7a' : T.edge; ctx.lineWidth = 1; ctx.stroke();
  drawMask('claw', bx + 2, by + 3, 2, '#f0d0b0'); text(String(m.cd), bx + 21, by + 18, 13, '#fff', 'center', true, true);
  reg(bx, by, 26, 26, null, `Attacks in ${m.cd} throw${m.cd > 1 ? 's' : ''} for ${m.atk} damage. It attacks every ${m.cdMax} throws.`);
}
function drawFight() {
  const F = state.fight, m = F.mon;
  bg('fight'); drawTorches(state.t);
  drawMonster(m);
  drawHeroFigure(4, 196);
  // monster HP and rules: top left
  const rh = m.rules.length * 15;
  panel(10, 8, 300, 62 + rh);
  dtext(m.name, 20, 22, 15, m.boss ? '#ff8a6a' : m.elite ? '#ffb070' : T.bone, 'left');
  if (m.boss || m.elite) { const tag = m.boss ? 'Boss' : 'Big monster'; setFont(9, true); const tw = ctx.measureText(tag).width + 12; pill(300 - tw, 15, tw, 14, m.boss ? '#8a1f2a' : '#6a3a1e', tag, '#ffe0d0', 9); }
  bar(20, 34, 280, 12, m.hp / m.maxHp, '#d0303e', m.shownHp / m.maxHp);
  text(`${Math.max(0, Math.ceil(m.hp))} / ${m.maxHp}`, 294, 40.5, 9, '#fff', 'right', true, true);
  const urgent = m.cd === 1;
  text(urgent ? `Attacks after your next throw for ${m.atk}` : `Attacks in ${m.cd} throws for ${m.atk}`, 20, 58, 10, urgent ? '#ff7a6a' : '#e0c8a8', 'left', true, urgent);
  const nulOn = has('nullstone') && F.throws === 0;
  m.rules.forEach((r, i) => {
    const y = 70 + i * 15;
    ctx.beginPath(); ctx.roundRect(20, y - 6, 280, 13, 3); ctx.fillStyle = nulOn ? 'rgba(120,120,140,0.12)' : 'rgba(255,138,61,0.12)'; ctx.fill();
    rect(20, y - 6, 2, 13, nulOn ? '#6a6a7a' : T.ember);
    text(RULES[r.id].name, 28, y + 0.5, 9, nulOn ? '#8a8a9a' : '#ffb27a', 'left', false, true);
    setFont(9, true); const nw = ctx.measureText(RULES[r.id].name).width;
    text(`${RULES[r.id].desc(r)}${nulOn ? ' (Nullstone)' : ''}`, 34 + nw, y + 0.5, 9, nulOn ? '#8a8a9a' : '#e8d8c0', 'left', false, false);
    reg(20, y - 6, 280, 13, null, `Monster rule. ${RULES[r.id].desc(r)}.`);
  });
  text(`${MAPS[state.mapIndex].name}  ·  room ${state.node.r + 1}`, 632, 12, 9, '#a89880', 'right', true, false);
  // preview: hand name left, points x Mult as pills, damage in gold
  panel(172, 226, 288, 34);
  const selCards = F.sel.map(i => F.slots[i]);
  const scoreLine = (pts, mult, right, rc) => {
    let xr = 452; if (right) { text(right, xr, 243, 12, rc, 'right', true, true); setFont(12, true); xr -= ctx.measureText(right).width + 10; }
    setFont(12, true); const mt = fmt(mult), pt = String(Math.round(pts));
    const mw = ctx.measureText(mt).width + 12, pw = ctx.measureText(pt).width + 12;
    pill(xr - mw, 235, mw, 16, '#c42f3d', mt); text('×', xr - mw - 7, 243.5, 11, T.muted, 'center', false, true);
    pill(xr - mw - 14 - pw, 235, pw, 16, T.mana, pt, '#0b1a26');
  };
  if (F.phase === 'resolve' || F.phase === 'dead') {
    const d = F.disp; dtext(d.name, 182, 243, 12, T.bone, 'left');
    scoreLine(d.pts, d.mult, d.dmg !== null ? `= ${d.dmg}` : '', T.gold);
  } else if (selCards.length) {
    const p = scoreThrow(selCards, true); const lv = state.levels[p.ev.type];
    const hidden = selCards.some(c => c.fog);
    dtext(HAND_NAME[p.ev.type], 182, 237, 12, '#ffe0a0', 'left');
    text(`Lv${lv}, ${p.scoring.length} card${p.scoring.length > 1 ? 's' : ''} score`, 182, 251, 8, T.muted, 'left', false, false);
    const last = p.steps[p.steps.length - 1];
    scoreLine(last.pts, last.mult, hidden ? '≈ ?' : `≈ ${p.dmg}`, T.gold);
  } else text(state.tut ? 'Click cards (or 1-8) to raise up to 5 above your hand. Only cards that make the hand deal damage.' : 'Raise up to 5 cards. Throw them, or discard and draw new ones.', 316, 243, 9, '#c8b498', 'center', true, false);
  if (F.tipT > 0) text(F.tip, 316, 218, 10, '#ff9a80', 'center', true, true);
  const can = F.phase === 'choose' && !busy();
  button(172, 266, 112, 30, `Discard (${F.disc})`, doDiscard, { key: 'D', disabled: !can || !F.disc || !F.sel.length, col: '#3a3f66', tip: `Throw away the raised cards and draw new ones. ${F.disc} left this turn; the monster does not act.` });
  const greedyBad = hasRule('greedy') && !(has('nullstone') && F.throws === 0) && F.sel.length && F.sel.length !== 5;
  button(292, 266, 168, 30, greedyBad ? 'Greedy: throw 5' : 'Throw', doThrow, { key: 'Space', disabled: !can || !F.sel.length || greedyBad, col: '#c4562a', size: 13, tip: 'Throw the raised cards at the monster. Its countdown ticks after every throw.' });
  // hand row: one recessed tray, dashed ghosts where a card has been raised or thrown
  const n = F.slots.length;
  chamfer(166, 300, 296, 58, 6); ctx.fillStyle = 'rgba(10,7,14,0.72)'; ctx.fill(); ctx.strokeStyle = '#2c2330'; ctx.lineWidth = 1; ctx.stroke();
  ctx.save(); ctx.setLineDash([2, 2]); ctx.strokeStyle = 'rgba(239,228,204,0.2)';
  for (let i = 0; i < n; i++) if (!F.slots[i] || F.sel.includes(i)) { const p = slotPos(i, n); ctx.beginPath(); ctx.roundRect(p.x + 0.5, p.y + 0.5, CW - 1, CH - 1, 2); ctx.stroke(); }
  ctx.restore();
  F.slots.forEach((c, i) => { if (!c || F.sel.includes(i)) return; drawCard(c, c.x, c.y, { rot: c.rot }); reg(c.x, c.y, CW, CH, () => toggleCard(i), cardTip(c)); });
  // raised arc above the hero's hand: the signature
  if (F.sel.length) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(110, 150, 4, 110, 150, 90); g.addColorStop(0, 'rgba(255,170,70,0.25)'); g.addColorStop(1, 'rgba(255,120,40,0)'); ctx.fillStyle = g; ctx.fillRect(10, 60, 200, 180); ctx.restore(); }
  F.sel.forEach((i, k) => { const c = F.slots[i]; if (!c) return; const bobY = Math.sin(state.t * 3 + k) * 1.5; drawCard(c, c.x, c.y + bobY, { rot: c.rot, glow: true }); reg(c.x, c.y, CW, CH, () => toggleCard(i), cardTip(c)); });
  F.air.forEach(a => {
    if (a.mode === 'hang' || a.mode === 'fly') drawCard(a.c, a.c.x, a.c.y, { rot: a.c.rot, glow: true, glowCol: a.scoring ? '#ffd060' : '#8a8a9a', dim: a.mode === 'fly' && !a.scoring });
    else if (a.mode === 'fizzle') drawCard(a.c, a.c.x, a.c.y, { rot: a.c.rot, alpha: 1 - a.t / 0.45, dim: true });
    else if (a.mode === 'burn') drawCard(a.c, a.c.x, a.c.y, { alpha: 1 - a.t / 0.45, tint: `rgba(255,110,30,${Math.min(0.8, a.t * 2)})` });
  });
  drawRightPanel(F);
}
function drawRightPanel(F) {
  panel(464, 198, 172, 158);
  text('HP', 472, 208, 10, '#ff8a7a', 'left'); text(`${Math.max(0, state.hp)} / ${state.maxHp}`, 628, 208, 10, '#fff', 'right');
  bar(472, 216, 156, 10, state.hp / state.maxHp, state.hp < state.maxHp * 0.3 ? '#e04030' : '#30a040');
  text('Items', 472, 237, 10, '#e0c890', 'left'); text(`${state.items.length}/${tune.itemSlots}`, 628, 237, 9, '#a89880', 'right', true, false);
  drawItemSlots(false);
  drawMask('coin', 472, 287, 2, '#c8901a', '#ffd050'); text(`$${state.gold}`, 486, 292, 11, '#ffd050', 'left');
  if (F) {
    text(`Discards ${F.disc}`, 540, 292, 9, '#8ac8ff', 'left', true, false);
    text(`Deck ${F.draw.length}`, 472, 312, 9, '#c8b498', 'left', true, false);
    text(`Used ${F.pile.length}`, 472, 326, 9, '#c8b498', 'left', true, false);
    text('L: hand levels', 472, 342, 8, '#8a7a6a', 'left', true, false);
    drawCard({ fog: true }, DECK_X, DECK_Y);
    reg(DECK_X, DECK_Y, CW, CH, null, `${F.draw.length} cards left to draw. Used cards are shuffled back in when it runs out.`);
  }
}
function drawLevels() {
  panel(180, 40, 280, 196, 'rgba(10,8,14,0.97)', '#c08030');
  dtext('Hand levels', 320, 54, 14, '#ffcf70');
  HAND_IDS.forEach((id, i) => { const y = 72 + i * 15, lv = state.levels[id], hb = heroBonus(id);
    text(HAND_NAME[id], 192, y, 10, '#f0e0c8', 'left', true, false); text(`Lv${lv}`, 330, y, 10, '#ffe0a0', 'right');
    text(`${handPts(id, lv)} + cards  x  ${handMult(id, lv) + hb}${hb ? '*' : ''}`, 448, y, 9, '#c8b498', 'right', true, false); });
  text('* includes your hero bonus.  L to close', 320, 226, 8, '#a89880', 'center', true, false);
  reg(180, 40, 280, 196, () => { state.levelsOpen = false; });
}

// ---- Drawing: map ----------------------------------------------------------------------
function drawMap() {
  const M = state.map; bg('map'); drawTorches(state.t, [{ x: 30, y: 30 }, { x: 290, y: 30 }]);
  panel(196, 8, 248, 344, 'rgba(26,24,32,0.9)', '#3a3440');
  const R = reachable(); const pulse = (Math.sin(state.t * 5) + 1) / 2;
  ctx.save(); ctx.setLineDash([2, 4]); ctx.lineWidth = 2;
  M.nodes.forEach(n => n.next.forEach(id => { const b = M.nodes[id]; const lit = n.visited && (b.visited || (state.node === n));
    ctx.strokeStyle = lit ? '#e0a050' : 'rgba(200,170,140,0.35)'; ctx.beginPath(); ctx.moveTo(n.x, n.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }));
  ctx.restore();
  M.nodes.forEach(n => {
    const info = ROOM_INFO[n.type], can = R.includes(n), sel = can && R[state.sel] === n;
    const rad = n.type === 'boss' ? 16 : 11;
    if (can) { rect(n.x - rad - 3, n.y - rad - 3, (rad + 3) * 2, (rad + 3) * 2, `rgba(255,190,80,${0.2 + pulse * 0.35})`); }
    ctx.fillStyle = '#0a060c'; ctx.beginPath(); ctx.arc(n.x, n.y, rad + 2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = n.visited ? '#3a3238' : info.col; ctx.beginPath(); ctx.arc(n.x, n.y, rad, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#1a1418'; ctx.beginPath(); ctx.arc(n.x, n.y, rad - 3, 0, Math.PI * 2); ctx.fill();
    const s = n.type === 'boss' ? 3 : 2; drawMask(info.icon, n.x - 3.5 * s, n.y - 3.5 * s, s, n.visited ? '#6a6068' : info.col, n.visited ? '#4a4048' : '#fff0c0');
    if (sel) { rect(n.x - rad - 4, n.y + rad + 4, (rad + 4) * 2, 2, '#ffe070'); }
    if (state.node === n) { rect(n.x - 3, n.y - rad - 10, 6, 6, '#ffe070'); rect(n.x - 1, n.y - rad - 4, 2, 2, '#ffe070'); }
    reg(n.x - rad, n.y - rad, rad * 2, rad * 2, can ? () => enterNode(n) : null, `${info.name}${can ? ': click to enter' : n.visited ? ' (visited)' : ''}`);
  });
  // left: hero and hands
  panel(6, 8, 184, 344);
  ctx.save(); ctx.beginPath(); ctx.rect(8, 10, 180, 96); ctx.clip(); drawSprite(state.hero.id, 36, 14); ctx.restore();
  dtext(HEROES_NAME(), 98, 116, 13, '#ffe0a0'); text(`${state.hero.ability}: ${state.hero.desc()}`, 98, 130, 8, '#d8c0e8', 'center', true, false);
  text('HP', 14, 148, 10, '#ff8a7a', 'left'); text(`${state.hp} / ${state.maxHp}`, 182, 148, 10, '#fff', 'right'); bar(14, 156, 168, 8, state.hp / state.maxHp, '#30a040');
  drawMask('coin', 14, 172, 2, '#c8901a', '#ffd050'); text(`$${state.gold}`, 28, 177, 11, '#ffd050', 'left');
  text(`Deck ${state.deck.length}`, 182, 177, 10, '#c8b498', 'right', true, false);
  text('Hand levels', 14, 196, 10, '#e0c890', 'left');
  HAND_IDS.forEach((id, i) => { const y = 210 + i * 13, lv = state.levels[id];
    text(HAND_NAME[id], 14, y, 9, lv > 1 ? '#ffe0a0' : '#c8b498', 'left', true, false); text(`Lv${lv}  x${handMult(id, lv) + heroBonus(id)}`, 182, y, 9, lv > 1 ? '#ffe0a0' : '#a89880', 'right', true, false); });
  // right: map, items, legend
  panel(450, 8, 184, 344);
  dtext(MAPS[state.mapIndex].name, 542, 22, 13, '#ffcf70'); text(`Map ${state.mapIndex + 1} of ${tune.mapCount}`, 542, 36, 9, '#c8b498', 'center', true, false);
  text('Choose a lit room', 542, 54, 10, '#f0e0c8'); text('Click it, or arrows + Enter', 542, 67, 8, '#a89880', 'center', true, false);
  const types = ['fight', 'elite', 'heal', 'artifact', 'gold', 'altar', 'boss'];
  types.forEach((t, i) => { const y = 86 + i * 18, info = ROOM_INFO[t]; drawMask(info.icon, 462, y - 7, 2, info.col, '#fff0c0'); text(info.name, 484, y, 9, '#e0d0b8', 'left', true, false); });
  text('Items', 462, 222, 10, '#e0c890', 'left');
  for (let i = 0; i < tune.itemSlots && i < 4; i++) { const x = 462 + i * 42, y = 232, it = state.items[i]; rect(x, y, 36, 36, '#0a060c'); rect(x + 2, y + 2, 32, 32, '#22181e');
    if (it) { const d = ITEM[it.id]; rect(x + 2, y + 2, 32, 2, RAR_COL[d.rar]); drawItemIcon(it, x + 6, y + 6); reg(x, y, 36, 36, null, `${d.name}: ${d.desc()}`); } }
  text('Monsters grow stronger', 542, 290, 9, '#c8b498', 'center', true, false); text('the deeper you go.', 542, 302, 9, '#c8b498', 'center', true, false);
  text('L: hand levels   M: mute', 542, 336, 8, '#8a7a6a', 'center', true, false);
}

// ---- Drawing: reward, shop and rooms ---------------------------------------------------
function optionPanel(i, x, y, w, h, title, draw, act, key, o = {}) {
  const on = !o.disabled && (hot(x, y, w, h) || state.sel === i && o.kb);
  panel(x, y, w, h, on ? 'rgba(58,34,26,0.96)' : 'rgba(18,13,22,0.94)', on ? '#e0a040' : o.edge || '#4a3630');
  dtext(title, x + w / 2, y + 15, 12, o.disabled ? '#7a7070' : '#ffe0a0'); if (key) keyChip(key, x + w - 6, y + 13);
  draw(x, y, w, h);
  if (!o.disabled) reg(x, y, w, h, act, o.tip);
}
function roomHeader(t, sub) { dtext(t, 320, 26, 20, '#ffcf70'); if (sub) text(sub, 320, 46, 10, '#e0d0b8', 'center', true, false); }
function drawRoom() {
  bg('fight'); drawTorches(state.t); rect(0, 0, W, H, 'rgba(8,4,12,0.55)');
  const md = state.mode;
  if (md === 'reward') {
    const Rw = state.reward;
    roomHeader('Victory', 'Gold earned, and one hand grows stronger');
    let gy = 64; Rw.lines.forEach(([a, v]) => { text(a, 250, gy, 10, '#e0d0b8', 'left', true, false); text(`+$${v}`, 390, gy, 10, '#ffd050', 'right'); gy += 13; });
    text('Level up a hand:', 320, gy + 12, 12, '#f0e0c8');
    Rw.hands.forEach((id, i) => { const x = 86 + i * 160, y = gy + 26, lv = state.levels[id];
      optionPanel(i, x, y, 148, 120, HAND_NAME[id], (X, Y) => {
        text(`Lv${lv}  >  Lv${lv + 1}`, X + 74, Y + 36, 12, '#fff');
        text(`Points +${tune[`h_${id}_lvpts`]}`, X + 74, Y + 60, 11, '#7ac8ff'); text(`Mult +${tune[`h_${id}_lvmult`]}`, X + 74, Y + 76, 11, '#ff6a5a');
        text(`now ${handPts(id, lv)} + cards x ${handMult(id, lv) + heroBonus(id)}`, X + 74, Y + 100, 8, '#a89880', 'center', true, false);
      }, () => chooseReward(i), String(i + 1), { kb: true, tip: `Level ${HAND_NAME[id]} up` });
    });
    drawItemsBottom(false);
  } else if (md === 'shop') {
    const S = state.shop;
    roomHeader('Bone Market', 'Spend gold on items, a reroll or healing');
    S.offers.forEach((it, i) => { const x = 60 + i * 176, y = 60;
      if (!it) { panel(x, y, 164, 150, 'rgba(18,13,22,0.6)'); text('Sold', x + 82, y + 75, 12, '#6a6060'); return; }
      const cost = itemCost(it), afford = state.gold >= cost;
      optionPanel(i, x, y, 164, 150, it.name, (X, Y) => {
        drawMask(it.sh, X + 70, Y + 26, 3, it.c[0], it.c[1]); text(RAR[it.rar], X + 82, Y + 60, 8, RAR_COL[it.rar], 'center', true, false);
        para(it.desc(), X + 82, Y + 76, 148, 9, '#e8dcc4', 11, 'center');
        text(`$${cost}`, X + 82, Y + 136, 13, afford ? '#ffd050' : '#a05040');
      }, () => buyItem(i), String(i + 1), { edge: RAR_COL[it.rar] });
    });
    button(60, 220, 160, 28, `Reroll  $${S.reroll}`, reroll, { key: 'R', col: '#3a3f66', tip: 'New items. The price rises each time in this shop.' });
    button(240, 220, 160, 28, `Heal +${tune.healAmount}  $${S.heal}`, buyHeal, { key: 'H', col: '#2f6a3a', tip: `Restore ${tune.healAmount} HP` });
    button(420, 220, 160, 28, S.nextMap ? 'Descend deeper' : 'Back to the map', leaveShop, { key: 'Enter' });
    drawItemsBottom(true);
  } else if (md === 'camp') {
    const C = state.camp;
    roomHeader('Campfire', C.choices ? 'Train: pick a hand to level up' : 'Rest, or train a hand');
    if (!C.choices) {
      optionPanel(0, 150, 80, 160, 130, 'Rest', (X, Y) => { drawMask('heal', X + 66, Y + 30, 4, '#e0a030', '#fff0c0'); text(`Heal ${tune.restHealPct}% HP`, X + 80, Y + 100, 11, '#70e070'); }, campRest, '1');
      optionPanel(1, 330, 80, 160, 130, 'Train', (X, Y) => { drawMask('fight', X + 66, Y + 30, 4, '#c8642a', '#fff0c0'); text('Level up a hand', X + 80, Y + 100, 11, '#ffe0a0'); }, campTrain, '2');
    } else C.choices.forEach((id, i) => { const lv = state.levels[id];
      optionPanel(i, 86 + i * 160, 80, 148, 110, HAND_NAME[id], (X, Y) => { text(`Lv${lv}  >  Lv${lv + 1}`, X + 74, Y + 40, 12, '#fff'); text(`+${tune[`h_${id}_lvpts`]} points  +${tune[`h_${id}_lvmult`]} Mult`, X + 74, Y + 66, 10, '#ffb070'); }, () => campPick(i), String(i + 1)); });
    drawItemsBottom(false);
  } else if (md === 'relic') {
    roomHeader('Reliquary', 'Take one artifact for free');
    state.relic.offers.forEach((it, i) => { const x = 60 + i * 176;
      optionPanel(i, x, 60, 164, 150, it.name, (X, Y) => { drawMask(it.sh, X + 70, Y + 26, 3, it.c[0], it.c[1]); text(RAR[it.rar], X + 82, Y + 60, 8, RAR_COL[it.rar], 'center', true, false); para(it.desc(), X + 82, Y + 76, 148, 9, '#e8dcc4', 11, 'center'); text('Free', X + 82, Y + 136, 12, '#70e070'); }, () => relicPick(i), String(i + 1), { edge: RAR_COL[it.rar] });
    });
    button(240, 222, 160, 26, 'Leave it', toMap, { key: 'Enter', col: '#4a3038' });
    drawItemsBottom(true);
  } else if (md === 'cache') {
    roomHeader('Treasure', 'A forgotten hoard');
    drawMask('gold', 292, 90, 8, '#c8901a', '#ffd050'); text(`+$${state.cache.g}`, 320, 170, 22, '#ffd050');
    button(240, 210, 160, 28, 'Take it', toMap, { key: 'Enter' });
    drawItemsBottom(false);
  } else if (md === 'altar') {
    const A = state.altar;
    if (A.picking) {
      roomHeader('Card Altar', `Remove a card for $${tune.altarRemoveCost}  (Esc to go back)`);
      const sorted = state.deck.slice().sort((a, b) => SUITS.indexOf(a.s) - SUITS.indexOf(b.s) || a.r - b.r);
      sorted.forEach((c, i) => { const col = i % 15, row = Math.floor(i / 15); const x = 22 + col * 40, y = 60 + row * 54; if (y > 300) return;
        drawCard(c, x, y - (hot(x, y, CW, CH) ? 3 : 0)); reg(x, y, CW, CH, () => altarRemove(c), cardTip(c) + '. Click to remove it.'); });
      button(250, 322, 140, 24, 'Back', () => { A.picking = false; }, { key: 'Esc', col: '#4a3038' });
    } else {
      roomHeader('Card Altar', `Change your deck for gold   ·   Deck: ${state.deck.length} cards`);
      A.offers.forEach((o, i) => { const x = 22 + i * 152, y = 64;
        const title = o.kind === 'add' ? 'Add a card' : o.kind === 'enh' ? `${ENH[o.enh].name}` : 'Remove a card';
        optionPanel(i, x, y, 142, 170, o.done ? 'Done' : title, (X, Y) => {
          if (o.kind === 'add') { drawCard(o.card, X + 54, Y + 28); text(o.card.enh ? ENH[o.card.enh].name : 'Plain', X + 71, Y + 92, 9, o.card.enh ? ENH[o.card.enh].col : '#c8b498'); para(o.card.enh ? ENH[o.card.enh].desc() : 'A new card for your deck', X + 71, Y + 108, 128, 8, '#e0d4c0', 10, 'center'); }
          else if (o.kind === 'enh') { drawCard(o.card, X + 30, Y + 28); text('>', X + 71, Y + 52, 12, '#fff'); drawCard({ ...o.card, enh: o.enh, fog: false }, X + 78, Y + 28); para(ENH[o.enh].desc(), X + 71, Y + 96, 128, 8, '#e0d4c0', 10, 'center'); }
          else { drawMask('altar', X + 57, Y + 32, 4, '#4aa0d0', '#e8dcc4'); para('Pick any card to remove. A leaner deck draws your best hands more often.', X + 71, Y + 96, 128, 8, '#e0d4c0', 10, 'center'); }
          text(o.done ? '' : `$${o.cost}`, X + 71, Y + 156, 12, state.gold >= o.cost ? '#ffd050' : '#a05040');
        }, () => altarBuy(i), String(i + 1), { disabled: o.done });
      });
      button(240, 246, 160, 26, 'Leave', toMap, { key: 'Enter', col: '#4a3038' });
    }
    if (!A.picking) drawItemsBottom(false);
  }
}
function drawItemsBottom(sellable) {
  panel(150, 282, 340, 72);
  text('HP', 160, 294, 9, '#ff8a7a', 'left'); text(`${state.hp}/${state.maxHp}`, 296, 294, 9, '#fff', 'right'); bar(160, 302, 136, 7, state.hp / state.maxHp, '#30a040');
  drawMask('coin', 160, 318, 2, '#c8901a', '#ffd050'); text(`$${state.gold}`, 174, 323, 12, '#ffd050', 'left');
  text(sellable ? 'Click an item to sell it' : 'Your items', 160, 342, 8, '#a89880', 'left', true, false);
  for (let i = 0; i < tune.itemSlots && i < 4; i++) { const x = 312 + i * 42, y = 290, it = state.items[i];
    rect(x, y, 36, 36, '#0a060c'); rect(x + 2, y + 2, 32, 32, '#22181e');
    if (it) { const d = ITEM[it.id], v = Math.floor(itemCost(d) * tune.sellPct / 100); rect(x + 2, y + 2, 32, 2, RAR_COL[d.rar]); drawItemIcon(it, x + 6, y + 6);
      reg(x, y, 36, 36, sellable ? () => sellItem(i) : null, `${d.name}: ${d.desc()}${sellable ? `. Click to sell for $${v}` : ''}`); } }
}

// ---- Loop: fixed step, frame time clamped ---------------------------------------------
function step() {
  if (pressed('KeyM')) { setMuted(!muted); hit.delete('KeyM'); }
  if (clicks.length) { const c = clicks.shift(); clicks.length = 0;
    for (let i = ui.length - 1; i >= 0; i--) { const b = ui[i]; if (c.x >= b.x && c.x < b.x + b.w && c.y >= b.y && c.y < b.y + b.h) { if (b.act) { b.act(); ui = []; } break; } } }
  scenes[scene].update(STEP); hit.clear();
}
let last, acc = 0, ALPHA = 1;
function tick() {
  const now = clock.now();
  acc += Math.min(now - last, 0.25); last = now;
  while (acc >= STEP) { step(); acc -= STEP; }
  ALPHA = acc / STEP;
  drawFrame();
}
function drawFrame() {
  ui = []; ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0); ctx.imageSmoothingEnabled = false;
  clear('#07050a'); scenes[scene].draw(); drawTooltip();
  if (crt) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(crt, 0, 0); ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0); }
}
function frame() { tick(); requestAnimationFrame(frame); }
function timer() { if (document.visibilityState === 'visible' && clock.now() - last > 0.1) tick(); }

// ---- What a check can read and drive (?manual=1 stops the loop; players never see it) ----
window.game = {
  get scene() { return scene; },
  get state() { return state; },
  press(code) { hit.add(code); },
  hold(code, on) { on ? down.add(code) : down.delete(code); },
  get events() { return events; },
  step(n = 1, draw = true, alpha = 1) {
    for (let i = 0; i < n; i++) step();
    if (draw) { ALPHA = alpha; drawFrame(); }
  },
};

fit();
reset();
scene = params.get('scene') || 'title';
last = clock.now();
if (params.get('manual') === '1') drawFrame();
else { requestAnimationFrame(frame); setInterval(timer, 50); }
