// @ts-nocheck -- the scenes, drawing and run state are still untyped (Loose); round 1 of
// docs/designs/rulebreaker-phone-overhaul.md moves the rules into src/game/ with real types.
import '../assets/heroes.js';
import '../assets/monsters.js';
import '../assets/backdrop.js';
import { CONFIG, tune } from './config';
import { params, manual, clock, seedFrom, audioContext, install } from './hook';
import { HAND_IDS, HAND_NAME, rankLabel, cardPts, isFace, fmt, handMult as handMultOf, handPts as handPtsOf } from './game/hands';
import { HEROES as ENGINE_HEROES, ITEM_IDS as ENGINE_ITEM_IDS, ITEM_RARITY as ENGINE_ITEM_RARITY, SUITS as ENGINE_SUITS, MAPS as ENGINE_MAPS, BOSS_RULES, CODEX_LOCKED } from './game/data';
import { FAMILIES, assembled } from './game/families';
import { bossCheck, runScore, itemSlots as engineItemSlots, newRun as engineNewRun, step as engineStep, reachable as engineReachable, scoreThrow as engineScoreThrow, heroBonus as engineHeroBonus, itemCost as engineItemCost } from './game/engine';
import { hashSeed } from './game/rng';
import { LEADERBOARD_URL, POST_WHY } from './online';
// The game: the one-shot's script, carried over as it was. The grow step splits it
// by what the code does and moves it to TypeScript.

'use strict';
// Rulebreaker Bosses: throw poker hands at dungeon monsters; each monster breaks one poker rule.
// Art is drawn in code at half resolution (one art pixel = 2 logical pixels), CRT scanlines on top.

// ---- Built to be checked ----------------------------------------------------------------
const STEP = 1 / 60;
const W = 360, H = 640;          // logical size; art pixels are 2x2 logical pixels
const PIXEL = true;
const FONT = "'Palatino Linotype','Book Antiqua',Georgia,serif";
const TITLE = 'Rulebreaker Bosses';
const CONTROLS = ['Mouse: pick cards, rooms and buttons', '1-9: raise a card   D: discard   Space: throw',
  'L: hand levels   M: mute'];
const CHEAP = params.get('render') === 'cheap';
let vseed = 7; // visual-only randomness (sparks, shake, brick texture), never gameplay
function vr() { vseed = (Math.imul(vseed, 1664525) + 1013904223) >>> 0; return vseed / 4294967296; }
const events = [];

// ---- Screen ---------------------------------------------------------------------------
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
let SCALE = 1, crt = null;
function fit() {
  const k = Math.min(innerWidth / W, innerHeight / H);
  const s = k >= 2 ? Math.floor(k) : k; // phones fit exactly; big screens scale by whole numbers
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
// Touch: a tap acts on release; holding 0.4 s shows the tooltip instead (no hover on phones).
let pointerKind = 'mouse', pressing = false, pressAt = 0, pressPos = null;
canvas.addEventListener('pointerdown', e => {
  startAudio(); const p = toLogical(e); mouse.x = p.x; mouse.y = p.y; pointerKind = e.pointerType || 'mouse';
  if (pointerKind === 'mouse') clicks.push(p); else { pressing = true; pressAt = clock.now(); pressPos = p; }
});
canvas.addEventListener('pointerup', () => { if (pressing) { pressing = false; if (clock.now() - pressAt < 0.4) clicks.push(pressPos); } });
canvas.addEventListener('pointercancel', () => { pressing = false; });
canvas.addEventListener('pointermove', e => { const p = toLogical(e); mouse.x = p.x; mouse.y = p.y; });
addEventListener('blur', () => down.clear());

// ---- Audio: Web Audio, started on first input, mute on M ----------------------------------
let audio = null, muted = false, noiseBuf = null;
function startAudio() {
  if (!audio) {
    const ac = audioContext();
    const out = ac.createGain(); out.gain.value = muted ? 0 : tune.volume;
    out.connect(ac.destination); audio = { ac, out };
    noiseBuf = ac.createBuffer(1, ac.sampleRate * 0.5, ac.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = vr() * 2 - 1;
  }
  if (audio.ac.state === 'suspended') audio.ac.resume();
}
// Music (round 15): each map has its own scale, tempo and arpeggio; a boss fight drops the bass an
// octave and plays faster; a build payoff lifts the tempo for the rest of the fight. N toggles it.
const MUSIC = [
  { root: 110, scale: [0, 3, 5, 7, 10], bpm: 92, arp: [0, 2, 4, 2, 1, 3, 4, 3] },    // map 1: minor pentatonic
  { root: 82.41, scale: [0, 1, 3, 5, 7, 8, 10], bpm: 100, arp: [0, 4, 2, 5, 1, 4, 6, 4] }, // map 2: phrygian
  { root: 73.42, scale: [0, 2, 3, 5, 7, 8, 11], bpm: 108, arp: [0, 2, 4, 6, 4, 2, 5, 3] }, // map 3: harmonic minor
];
let music = { on: (() => { try { return localStorage.getItem('rb.music') !== 'off'; } catch { return true; } })(), next: 0, step: 0, gain: null, lift: 1 };
function musicNote(freq, t, dur, type, vol) {
  const o = audio.ac.createOscillator(), g = audio.ac.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(music.gain); o.start(t); o.stop(t + dur + 0.02);
}
/** Schedules the next few music steps ahead of the audio clock. Called every update. */
function musicTick() {
  if (!audio || muted) return;
  if (!music.gain) { music.gain = audio.ac.createGain(); music.gain.connect(audio.out); }
  music.gain.gain.value = music.on ? tune.musicVol : 0;
  if (!music.on) return;
  const inRun = scene === 'play' && run, M = MUSIC[inRun ? Math.min(2, state.mapIndex) : 0];
  const boss = inRun && state.fight && state.fight.mon && state.fight.mon.boss;
  const spb = 60 / (M.bpm * (boss ? 1.18 : 1) * music.lift) / 2; // eighth notes
  const now = audio.ac.currentTime;
  if (music.next < now) music.next = now + 0.05;
  while (music.next < now + 0.25) {
    const k = music.step++, t = music.next, deg = M.arp[k % M.arp.length];
    const hz = d => M.root * Math.pow(2, (M.scale[d % M.scale.length] + 12 * Math.floor(d / M.scale.length)) / 12);
    if (k % 4 === 0) musicNote(hz(k % 16 < 8 ? 0 : 3) / (boss ? 2 : 1), t, spb * 3.6, 'triangle', 0.22);
    musicNote(hz(deg + M.scale.length) , t, spb * 0.9, boss ? 'sawtooth' : 'square', inRun ? 0.05 : 0.03);
    if (boss && k % 2 === 1) musicNote(hz(0) / 2, t, spb * 0.5, 'square', 0.06);
    music.next += spb;
  }
}
function setMusic(on) { music.on = on; try { localStorage.setItem('rb.music', on ? 'on' : 'off'); } catch { /* fine */ } }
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
  chord(tier) { const base = [262, 330, 392, 523, 659][Math.min(4, tier)]; [1, 1.26, 1.5, 2].forEach((m, i) => tone(base * m, 0.5, 'triangle', 0.11, 1.02, i * 0.05)); },
  fanfare() { [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, 0.18, 'square', 0.09, 1, i * 0.09)); tone(262, 0.9, 'triangle', 0.12); },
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

// ---- View data: names, descriptions and colours. The rules and numbers live in src/game/. ----
const SUITS = ENGINE_SUITS;
const SUIT_NAME = { S: 'Spades', H: 'Hearts', D: 'Diamonds', C: 'Clubs' };
const SUIT_COL = { S: '#2a2438', H: '#b02028', D: '#c8401c', C: '#24403a' };
const handMult = (id, lv) => handMultOf(tune, id, lv);
const handPts = (id, lv) => handPtsOf(tune, id, lv);
const ENH = {
  serrated: { name: 'Serrated', col: '#c83a2a', desc: () => `+${tune.enh_serrated} points when scored` },
  runed: { name: 'Runed', col: '#3a8ae0', desc: () => `+${tune.enh_runed} Mult when scored` },
  crystal: { name: 'Crystal', col: '#9ad8f0', desc: () => `x${tune.enh_crystal} Mult when scored, ${tune.enh_crystalBreak}% to shatter` },
  gilded: { name: 'Gilded', col: '#e0b030', desc: () => `+$${tune.enh_gilded} when scored` },
  resonant: { name: 'Resonant', col: '#c070ff', desc: () => 'Scores twice (only from Rare packs)' },
};
const RITE = {
  sunder: { name: 'Sunder', col: '#c83a2a', need: '1 or 2 cards', desc: () => 'Destroy the raised cards for good. New cards are drawn.' },
  echo: { name: 'Echo', col: '#9ad8f0', need: '1 card', desc: () => 'Add a copy of the raised card to your deck. You draw it next.' },
  shift: { name: 'Shift', col: '#7ac87a', need: '2 or 3 cards', desc: () => 'The raised cards take the suit of the first one you raised.' },
  raise: { name: 'Rank Up', col: '#e0b030', need: '1 or 2 cards', desc: () => 'The raised cards go up one rank, to Ace at most.' },
  gild: { name: 'Gild', col: '#ffd040', need: '1 card', desc: () => `The raised card becomes Gilded: +$${tune.enh_gilded} when scored.` },
  rune: { name: 'Rune', col: '#3a8ae0', need: '1 card', desc: () => `The raised card becomes Runed: +${tune.enh_runed} Mult when scored.` },
  surge: { name: 'Surge', col: '#c070ff', need: 'no cards', desc: () => `Your next throw this fight gets x${tune.rite_surge} Mult. Rare.` },
};
/** Fight bounties: the side goal shown in the fight header (round 14). */
const BOUNTY_TEXT = {
  swift: () => `Bounty: win in ${tune.bountySwiftThrows} throws or fewer`,
  finisher: b => `Bounty: finish it with a ${HAND_NAME[b.hand]}`,
  unhurt: () => 'Bounty: take no hit',
  nodisc: () => 'Bounty: no discards',
};
const bountyPrize = b => b.id === 'finisher' ? `${HAND_NAME[b.hand]} +1 level` : `+$${tune.bountyGold}${run && (run.mode || 'normal') !== 'normal' ? ` +$${tune.bountyHardGold}` : ''}`;
const riteTip = id => `${RITE[id].name} Rite (raise ${RITE[id].need}): ${RITE[id].desc()}`;
const HERO_TEXT = {
  knight: { title: 'The Knight', ability: 'Bulwark', desc: () => `Monster hits deal ${tune.knight_block}% less damage.` },
  rogue: { title: 'The Rogue', ability: 'Ambush', desc: () => `First throw of each fight deals x${tune.rogue_ambush} damage.` },
  witch: { title: 'The Witch', ability: 'Hexcraft', desc: () => `Each discard adds +${tune.witch_hex} points and +${tune.witch_hexMult} Mult to your next throw.` },
  brute: { title: 'The Brute', ability: 'Bloodrage', desc: () => `+1 Mult for every ${tune.brute_rage} HP missing.` },
  gambler: { title: 'The Gambler', ability: 'Loaded Dice', desc: () => `${tune.gambler_chance}% chance a throw's Mult is x${tune.gambler_x}.` },
};
const HEROES = ENGINE_HEROES.map(h => ({ id: h.id, bonus: h.bonus, ...HERO_TEXT[h.id] }));
const heroBonus = type => engineHeroBonus(tune, state.hero.id, type);

const RULES = {
  deadSuit: { name: 'Dead Suit', desc: r => `${SUIT_NAME[r.suit]} score 0 points` },
  thorns: { name: 'Thorned', desc: () => `Each discard costs you ${tune.thornsCost} HP` },
  leech: { name: 'Leech', desc: () => 'Heals itself when it hits you' },
  armor: { name: 'Armored', desc: r => `Ignores the first ${r.v} damage of each throw` },
  faceless: { name: 'Faceless', desc: () => 'Face cards score 0 points' },
  fog: { name: 'Fog', desc: () => `${tune.fogCount} cards each draw are dealt face down` },
  cramped: { name: 'Cramped', desc: () => '-1 hand size' },
  clumsy: { name: 'Clumsy', desc: () => 'Only 1 discard this fight' },
  spite: { name: 'Spite', desc: () => `+${tune.spiteGain} attack after each throw that fails to kill` },
  weary: { name: 'Weary', desc: () => 'Your hand Mult is halved' },
  greedy: { name: 'Greedy', desc: () => 'You must throw exactly 5 cards' },
  noRepeat: { name: 'Echo', desc: () => 'Repeating your last hand type deals 0' },
  chaos: { name: 'Rulebreaker', desc: () => 'Takes a new rule every turn' },
};
const MAPS = [{ name: 'The Gnawing Crypt' }, { name: 'The Webbed Deep' }, { name: 'The Ashen Throne' }];

const RAR = ['Common', 'Uncommon', 'Rare'];
const RAR_COL = ['#a8a090', '#5ab0e0', '#e0a030'];
const ITEM_LOOK = {
  whetstone: ['Whetstone', 'blade', ['#a8b0c0', '#6a4a2a'], () => `+${tune.it_whetstone} Mult`],
  fangs: ['Pair of Fangs', 'fang', ['#e8e0c8', '#a02020'], () => `+${tune.it_fangs} Mult if the hand contains a Pair`],
  twin: ['Twin Daggers', 'blade', ['#d0d4e0', '#3a6a9a'], () => `+${tune.it_twin} Mult if the hand contains Two Pair`],
  trinity: ['Trinity Skull', 'skull', ['#e8e0c8', '#a02020'], () => `x${tune.it_trinity} Mult if the hand contains Three of a Kind`],
  ladder: ['Bone Ladder', 'ladder', ['#e8e0c8', '#8a8270'], () => `x${tune.it_ladder} Mult if the hand contains a Straight`],
  tide: ['Tide Charm', 'drop', ['#3a8ad0', '#a8e0ff'], () => `x${tune.it_tide} Mult if the hand contains a Flush`],
  facepaint: ['War Paint', 'mask', ['#d0c0a0', '#a02020'], () => `Face cards score +${tune.it_face} points`],
  ace: ['Ace Pendant', 'pendant', ['#d0a040', '#a02030'], () => `Aces score +${tune.it_acePts} points and +${tune.it_aceMult} Mult`],
  ringH: ['Blood Ring', 'ring', ['#c8a040', '#d02030'], () => `Scored Hearts give +${tune.it_ring} Mult`],
  ringD: ['Ember Ring', 'ring', ['#c8a040', '#e08020'], () => `Scored Diamonds give +${tune.it_ring} Mult`],
  ringS: ['Night Ring', 'ring', ['#c8a040', '#6a70a8'], () => `Scored Spades give +${tune.it_ring} Mult`],
  ringC: ['Moss Ring', 'ring', ['#c8a040', '#3a9a4a'], () => `Scored Clubs give +${tune.it_ring} Mult`],
  scatter: ['Scattershot', 'arrow', ['#c8ccd4', '#a02020'], () => 'Every thrown card scores, not only the hand'],
  glove: ['Four-Fingered Glove', 'glove', ['#8a5a3a', '#d0a040'], () => 'Straights and Flushes need only 4 cards'],
  lowblow: ['Low Blow', 'fist', ['#b07a52', '#5a3a22'], () => `Scored 2s, 3s, 4s and 5s score ${tune.it_lowblow + 1} times`],
  mirror: ['Mirror Shard', 'shard', ['#b8d8f0', '#ffffff'], () => 'The first scored card scores 3 times'],
  purse: ['Coin Purse', 'purse', ['#8a5a3a', '#d0a040'], () => `+$${tune.it_purse} after each kill`],
  hoard: ['Hoard Idol', 'idol', ['#d0a040', '#ff4030'], () => `+1 Mult for every $${tune.it_hoard} you hold`],
  vamp: ['Vampire Tooth', 'tooth', ['#e8e0c8', '#a02020'], () => `Heal ${tune.it_vamp}% of damage dealt (up to ${tune.it_vampMax})`],
  ironskin: ['Iron Skin', 'shield', ['#8a96a8', '#4a5262'], () => `Monster hits deal ${tune.it_iron} less damage`],
  hourglass: ['Hourglass', 'hourglass', ['#6a4a2a', '#e0c070'], () => 'Monsters attack 1 turn later'],
  lastbreath: ['Last Breath', 'heart', ['#a02030', '#ff8080'], () => `x${tune.it_last} Mult while below ${tune.it_lastPct}% HP`],
  glasseye: ['Glass Eye', 'eye', ['#e8e8f0', '#3a8ad0'], () => `x${tune.it_eye} Mult`],
  hunter: ["Hunter's Mark", 'mark', ['#a02020', '#e8e0c8'], () => `+${tune.it_hunter} Mult per kill since you took it (now +${counter('hunter')})`],
  grudge: ['Grudge Stone', 'stone', ['#5a5a6a', '#ff4030'], () => `+${tune.it_grudge} Mult per hit you take (now +${counter('grudge')})`],
  die: ["Gambler's Die", 'die', ['#e8e0c8', '#1a1a1a'], () => `${tune.it_dieChance}% chance: x${tune.it_dieX} Mult`],
  pocket: ['Extra Pocket', 'bag', ['#6a4a2a', '#d0a040'], () => '+1 discard each fight'],
  bighands: ['Big Hands', 'glove', ['#b07a52', '#e0b088'], () => '+1 hand size'],
  thornmail: ['Thorn Mail', 'thorn', ['#3a6a3a', '#8ad07a'], () => `When hit, deal ${tune.it_thorn} x map number damage back`],
  nullstone: ['Nullstone', 'stone', ['#2a2a3a', '#8ae8ff'], () => 'Monster rules are ignored on your first throw each fight'],
  royalseal: ['Royal Seal', 'mask', ['#e0b030', '#6a2a8a'], () => `x${tune.it_royal} Mult on a Pair or Two Pair made only of face cards`],
  lowtide: ['Low Tide', 'drop', ['#2a6aa0', '#e8d090'], () => `+${tune.it_lowtide} Mult for each scored 2 to 5 in a Flush`],
  spikedpurse: ['Spiked Purse', 'purse', ['#5a7a3a', '#ffd050'], () => `Below half HP: +1 Mult per $${tune.it_spikedPer} you hold`],
  glassladder: ['Glass Ladder', 'ladder', ['#9ad8f0', '#ffffff'], () => `Crystal cards in a Straight never shatter, and the Straight gets x${tune.it_glassladder} Mult`],
  crownedace: ['Crowned Ace', 'pendant', ['#ffd050', '#c02020'], () => `+${tune.it_crown} Mult for each scored Ace or face card`],
  gildedladder: ['Gilded Ladder', 'ladder', ['#e0b030', '#8a5a1a'], () => `Straights give +$${tune.it_gildedladder}`],
  bonesaw: ['Bone Saw', 'blade', ['#e8e0c8', '#8a2020'], () => `+${tune.it_bonesaw} Mult per card you have Sundered since taking it (now +${counter('bonesaw') * tune.it_bonesaw})`],
  ritecandle: ['Rite Candle', 'drop', ['#ffd070', '#c070ff'], () => `+${tune.it_candle} Mult per Rite cast this run`],
};
const ITEMS = ENGINE_ITEM_IDS.map(id => { const [name, sh, c, desc] = ITEM_LOOK[id]; return { id, name, sh, c, rar: ENGINE_ITEM_RARITY[id], desc }; });
const ITEM = Object.fromEntries(ITEMS.map(i => [i.id, i]));
const itemCost = it => engineItemCost(tune, it.id);
const has = id => state.items && state.items.some(i => i.id === id);
const counter = id => (state && state.counters && state.counters[id]) || 0;
const handLabel = text => { const [type, lv] = text.split('|'); return `${HAND_NAME[type]} Lv${lv}`; };

// ---- The run: the engine's state is the truth; the view draws a copy that catches up -------
// The view copy (state) is synced from the engine (run) only once the effects of a step have
// played, so the screen never shows a result before its animation (design M4).
let scene, state, run = null;
let tasks = [], animT = 0;
function after(sec, fn) { tasks.push({ at: animT + sec, fn }); tasks.sort((a, b) => a.at - b.at); }
const busy = () => tasks.length > 0;
function reset() {
  tasks = []; animT = 0; run = null;
  for (const k in CARDS_V) delete CARDS_V[k];
  state = { t: 0, score: 0, gained: '', mode: 'title', items: [], counters: {}, popups: [], parts: [], shake: 0, sel: 0, levelsOpen: false, banner: null };
}
const PROFILE_KEY = 'rb.profile';
function loadProfile() {
  let p = null;
  try { p = JSON.parse(localStorage.getItem(PROFILE_KEY) || 'null'); } catch { p = null; }
  if (!p || typeof p.base !== 'number') {
    const a = new Uint32Array(1); crypto.getRandomValues(a);
    p = { version: 1, base: a[0], runCounter: 0 };
  }
  return p;
}
// ---- Unlocks (round 5): a win with hero N unlocks hero N+1; a Normal win with every hero unlocks
// Brutal; a Brutal win with every hero unlocks Hell. ?unlock=all opens everything for checks.
const MODE_LIST = ['normal', 'brutal', 'hell'];
const MODE_NAME = { normal: 'Normal', brutal: 'Brutal', hell: 'Hell' };
const MODE_COL = { normal: '#5a2e2a', brutal: '#7a3a18', hell: '#8a1420' };
const UNLOCK_ALL = params.get('unlock') === 'all';
function winsOf(p, mode) { return (p.wins && p.wins[mode]) || []; }
function heroUnlocked(p, i) { return UNLOCK_ALL || i === 0 || MODE_LIST.some(m => winsOf(p, m).includes(HEROES[i - 1].id)); }
function modeUnlocked(p, mode) {
  if (UNLOCK_ALL || mode === 'normal') return true;
  const prev = MODE_LIST[MODE_LIST.indexOf(mode) - 1];
  return HEROES.every(h => winsOf(p, prev).includes(h.id));
}
function lockText(p, i) { return `Win a run with ${FIG[HEROES[i - 1].id].name} to unlock`; }
function modeLockText(mode) { const prev = MODE_NAME[MODE_LIST[MODE_LIST.indexOf(mode) - 1]]; return `Win on ${prev} with every hero to unlock ${MODE_NAME[mode]}`; }
// ---- The Codex (round 9): what this player has found. Each family put together for the first
// time and each win is a Codex point; each point unlocks the next item in CODEX_LOCKED.
function codexOf(p) { const c = p.codex || (p.codex = {}); c.items = c.items || []; c.families = c.families || []; c.best = c.best || {}; return c; }
function codexPoints(p) { return codexOf(p).families.length + (codexOf(p).feats || []).length + MODE_LIST.reduce((n, m) => n + winsOf(p, m).length, 0) + (p.extraWins || 0); }
function lockedItems(p) { return UNLOCK_ALL ? [] : CODEX_LOCKED.slice(Math.min(CODEX_LOCKED.length, codexPoints(p))); }
/** After every step: record items held and families put together; announce the first of each. */
function checkDiscoveries() {
  if (!run) return;
  const p = loadProfile(), c = codexOf(p), before = lockedItems(p);
  let changed = false;
  run.items.forEach(id => { if (!c.items.includes(id)) { c.items.push(id); changed = true; } });
  FAMILIES.forEach(f => { if (!c.families.includes(f.id) && assembled(f, run)) {
    c.families.push(f.id); changed = true;
    banner('Build discovered', f.name); sfx.win && sfx.level(); burst(W / 2, 300, 50, ['#ffe070', '#ffffff', '#c070ff'], 200, 3);
  } });
  c.feats = c.feats || [];
  FEATS.forEach(f => { if (!c.feats.includes(f.id) && f.test(run)) { c.feats.push(f.id); changed = true; after(0.6, () => popup(W / 2, 300, `Feat: ${f.name}`, '#8ae8ff', 11, 2.2)); } });
  if (!changed) return;
  saveProfile(p);
  const got = before.filter(id => !lockedItems(p).includes(id));
  if (got.length) after(1.2, () => popup(W / 2, 330, `Unlocked: ${got.map(id => ITEM[id].name).join(', ')}`, '#ffd060', 12, 2));
}
// ---- Oaths (round 12): an opt-in ladder per hero and mode. Winning at Oath N unlocks Oath N+1.
const OATH_MAX = 5;
const OATH_TEXT = ['No Oath', 'Every boss has one more rule', 'Shops show 2 items', 'No interest', 'Elites have more HP', 'Rites and packs cost more'];
function oathWon(p, heroId, mode) { const o = p.oaths && p.oaths[heroId]; return o && o[mode] !== undefined ? o[mode] : -1; }
function oathAvailable(p, heroId, mode) { return UNLOCK_ALL ? OATH_MAX : Math.min(OATH_MAX, oathWon(p, heroId, mode) + 1); }
function oathList(n) { return OATH_TEXT.slice(1, n + 1).map((t, i) => `${i + 1}: ${t}`).join('. '); }
// ---- Feats: named goals that are each a Codex point.
const FEATS = [
  { id: 'big', name: 'Deal 10,000 damage in one throw', test: r => r.stats.best >= 10000 },
  { id: 'deep', name: 'Reach the third map', test: r => r.mapIndex >= 2 },
  { id: 'double', name: 'Put two builds together in one run', test: r => FAMILIES.filter(f => assembled(f, r)).length >= 2 },
  { id: 'rites', name: 'Cast 3 Rites in one run', test: r => (r.stats.rites || 0) >= 3 },
  { id: 'brutal', name: 'Win on Brutal or Hell', test: r => r.screen === 'won' && (r.mode || 'normal') !== 'normal' },
  { id: 'oath3', name: 'Win under Oath 3 or higher', test: r => r.screen === 'won' && (r.oath || 0) >= 3 },
];
// ---- The Daily Run: one seed per calendar day, Normal and no Oath, best result kept.
function todayKey() { const d = new Date(); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); }
function dailyBest(p) { return p.daily && p.daily.date === todayKey() ? p.daily.best : -1; }
// ---- Scores and ranks (round 21): every finished run gets a score and a rank (D to SS); the
// top ten stay in the profile, shown on the Scores screen.
let runOrigin = null, runLog = null;
const BOARDS = [['normal', 'Normal'], ['brutal', 'Brutal'], ['hell', 'Hell'], ['daily', 'Daily']];
function boardName(b) { return b.startsWith('daily') ? 'today\'s Daily Run' : `the ${MODE_NAME[b] || b} board`; }
/** Asks for a name and posts the run that just ended to the online leaderboard. */
/** Reads the run's board; a win that beats its 10th place opens the name window a moment later. */
async function checkQualifies(P) {
  try {
    const j = await (await fetch(`${LEADERBOARD_URL}/top?board=${P.board}`)).json();
    if (!j.ok) return;
    const keep = j.keep || 10, scores = j.rows.map(r => r.score);
    P.qualifies = scores.length < keep || P.score > scores[keep - 1];
    P.place = scores.filter(x => x >= P.score).length + 1;
    P.checked = true;
    if (P.qualifies) { P.result = `New high score: #${P.place} on ${boardName(P.board)}. Leave your name!`; setTimeout(() => { if (state.post === P) postOnline(); }, 1500); /* real time: the game timer runs only in play */ }
  } catch { P.result = 'Could not reach the leaderboard. Check your connection.'; }
}
async function postOnline() {
  const P = state.post; if (!P || !P.qualifies || P.sent || P.sending) return;
  const p = loadProfile();
  const name = window.prompt(`New high score! #${P.place} on ${boardName(P.board)} with ${fmt(P.score)}.\nYour name (up to 16 letters, numbers and spaces):`, p.playerName || '');
  if (name === null) return;
  p.playerName = name.trim().slice(0, 16); saveProfile(p);
  P.sending = true; P.result = 'Posting...'; sfx.click();
  try {
    const res = await fetch(`${LEADERBOARD_URL}/submit`, { method: 'POST', body: JSON.stringify({ name: p.playerName, origin: P.origin, log: P.log, score: P.score }) });
    const j = await res.json();
    if (j.ok) { P.sent = true; P.result = `Saved: #${j.place} on ${boardName(j.board)}`; sfx.level(); setTimeout(() => { if (state.post === P) toWorld(P.board); }, 900); }
    else P.result = POST_WHY[j.why] || 'The leaderboard could not take this run.';
  } catch { P.result = 'Could not reach the leaderboard. Check your connection.'; }
  P.sending = false;
}
// The online board screen: one board at a time, fetched when shown.
const world = { board: 'normal', cache: {}, back: 'scores' };
async function loadBoard(b) {
  if (world.cache[b] && world.cache[b].rows) return;
  world.cache[b] = { loading: true };
  try { const j = await (await fetch(`${LEADERBOARD_URL}/top?board=${b}`)).json(); world.cache[b] = j.ok ? { rows: j.rows } : { err: 'The leaderboard could not be read.' }; }
  catch { world.cache[b] = { err: 'Could not reach the leaderboard. Check your connection.' }; }
}
function toWorld(board) { world.board = board || world.board; world.back = scene; world.cache = {}; loadBoard(world.board); scene = 'world'; sfx.click(); transition(); }
function pickBoard(b) { world.board = b; loadBoard(b); sfx.click(); }
const RANK_COL = { D: '#8a8090', C: '#5ac85a', B: '#4a9aff', A: '#c070ff', S: '#ffd050', SS: '#ff5a3a' };
const SCORE_KEEP = 10;
/** Scores the run that just ended, keeps it if it makes the top ten, and remembers where it placed. */
function recordScore() {
  if (!run) { state.final = null; return; }
  const R = runScore(tune, run), p = loadProfile(), list = p.scores || [];
  const prevBest = list.length ? list[0].score : 0;
  const entry = { score: R.total, rank: R.rank, hero: run.heroId, mode: run.mode || 'normal', oath: run.oath || 0, won: run.screen === 'won', map: run.mapIndex + 1, date: todayKey(), daily: state.daily === todayKey() };
  const all = list.concat(entry).sort((a, b) => b.score - a.score), place = all.indexOf(entry) + 1;
  p.scores = all.slice(0, SCORE_KEEP); saveProfile(p);
  state.final = { ...R, place: place <= SCORE_KEEP ? place : 0, best: R.total > prevBest };
  state.endBoard = runOrigin && runOrigin.daily ? 'daily' : (run.mode || 'normal');
  // Only a win can go on the online board, and only if it beats the board's 10th place (round 23).
  state.post = run.screen === 'won' && runOrigin && runLog ? { origin: runOrigin, log: runLog.slice(), score: R.total, board: state.endBoard, qualifies: false, checked: false, sent: false, sending: false, result: '' } : null;
  if (state.post) checkQualifies(state.post);
}
function rankBadge(rank, x, y, size) {
  const col = RANK_COL[rank]; chamfer(x, y, size, size, Math.round(size / 5)); ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fill(); ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.stroke();
  text(rank, x + size / 2, y + size / 2 + 1, Math.round(size * (rank.length > 1 ? 0.48 : 0.62)), col, 'center', true, true);
}
function dateText(k) { return `${Math.floor(k / 100) % 100}/${k % 100}`; }
/** Records how far a hero got in a mode: maps cleared, or a win. */
function recordBest(heroId, mode, maps, won) {
  const p = loadProfile(), c = codexOf(p), b = c.best[heroId] || (c.best[heroId] = {});
  const oath = (run && run.oath) || 0, v = won ? 99 + oath : maps; if ((b[mode] ?? -1) < v) b[mode] = v;
  if (won) { p.oaths = p.oaths || {}; const o = p.oaths[heroId] || (p.oaths[heroId] = {}); o[mode] = Math.max(o[mode] ?? -1, oath); }
  if (state.daily === todayKey()) { const best = won ? 99 : maps; p.daily = { date: todayKey(), best: Math.max(dailyBest(p), best) }; }
  saveProfile(p);
}
/** Records a win and returns what it unlocked, as names. */
function recordWin(heroId, mode) {
  const p = loadProfile(), before = { heroes: HEROES.map((_, i) => heroUnlocked(p, i)), modes: MODE_LIST.map(m => modeUnlocked(p, m)), items: lockedItems(p) };
  p.wins = p.wins || {}; p.wins[mode] = winsOf(p, mode).includes(heroId) ? winsOf(p, mode) : winsOf(p, mode).concat(heroId);
  saveProfile(p);
  const got = [];
  HEROES.forEach((h, i) => { if (!before.heroes[i] && heroUnlocked(p, i)) got.push(FIG[h.id].name); });
  MODE_LIST.forEach((m, i) => { if (!before.modes[i] && modeUnlocked(p, m)) got.push(`${MODE_NAME[m]} mode`); });
  before.items.filter(id => !lockedItems(p).includes(id)).forEach(id => got.push(ITEM[id].name));
  return got;
}
function saveProfile(p) { try { localStorage.setItem(PROFILE_KEY, JSON.stringify(p)); } catch { /* private mode: runs still play */ } }
/** The seed for a new run: ?seed= for checks and replays, otherwise this device's next run. */
function nextRunSeed() {
  if (params.get('seed')) return seedFrom(0) >>> 0;
  const p = loadProfile(); const s = hashSeed(p.base, p.runCounter++); saveProfile(p); return s;
}
function pickMode(m) { const p = loadProfile(); if (!modeUnlocked(p, m)) { state.msg = { s: modeLockText(m), t: 2 }; sfx.click(); return; } state.modeSel = m; sfx.click(); }
function startRun(hi) {
  const h = HEROES[hi];
  const p = loadProfile();
  if (!heroUnlocked(p, hi)) { state.msg = { s: lockText(p, hi), t: 2 }; sfx.click(); return; }
  const mode = modeUnlocked(p, state.modeSel || 'normal') ? state.modeSel || 'normal' : 'normal';
  p.lastMode = mode; saveProfile(p);
  const daily = state.daily === todayKey();
  const oath = daily ? 0 : Math.max(0, Math.min(state.oathSel || 0, oathAvailable(p, h.id, mode)));
  const seed = daily ? hashSeed(todayKey(), 0xda1) >>> 0 : nextRunSeed(), locked = lockedItems(p);
  run = engineNewRun(tune, seed, h.id, daily ? 'normal' : mode, locked, oath);
  // The run's start and every move are kept so a finished run can be replayed by the online leaderboard.
  runOrigin = { seed, hero: h.id, mode: run.mode, locked: locked.slice(), oath, ...(daily ? { daily: todayKey() } : {}) }; runLog = [];
  state.mode = 'map'; state.fight = null; state.tut = true;
  sync();
  banner(MAPS[0].name, (daily ? 'Daily run · ' : '') + (run.mode !== 'normal' ? MODE_NAME[run.mode] + ' · ' : '') + (run.oath ? `Oath ${run.oath} · ` : '') + 'Map 1 of ' + tune.mapCount + ': choose a room');
  scene = 'play'; transition(); saveRun();
}
const CARDS_V = {};
function vcard(c) {
  let v = CARDS_V[c.id];
  if (!v) v = CARDS_V[c.id] = { id: c.id, r: c.r, s: c.s, enh: c.enh, fog: c.fog, x: DECK_X, y: DECK_Y, rot: 0 };
  else { v.r = c.r; v.s = c.s; v.enh = c.enh; v.fog = c.fog; }
  return v;
}
function nodeView(n) { return { ...n, x: 30 + n.c * 75 + n.jx, y: 528 - n.r * 44 }; }
function sync() {
  const r = run; if (!r) return;
  const prevMode = state.mode;
  state.hero = HEROES.find(h => h.id === r.heroId);
  state.hp = r.hp; state.maxHp = r.maxHp; state.gold = r.gold;
  state.rites = (r.rites || []).slice();
  state.items = r.items.map(id => ({ id })); state.counters = { ...r.counters }; state.levels = { ...r.levels };
  state.deck = r.deck.map(vcard); state.mapIndex = r.mapIndex;
  state.kills = r.stats.kills; state.best = r.stats.best; state.score = r.stats.score;
  const nodes = r.map.nodes.map(nodeView); state.map = { nodes, rows: r.map.rows };
  state.node = r.nodeId === null ? null : nodes[r.nodeId];
  state.mode = r.screen;
  if (r.fight) {
    const f = r.fight, fresh = !state.fight || prevMode !== 'fight';
    if (fresh) state.fight = { mon: null, air: [], sel: [], disp: null, tip: '', tipT: 0, slots: [] };
    const F = state.fight;
    const before = new Set(F.slots.filter(Boolean).map(c => c.id));
    F.slots = f.slots.map(id => {
      if (id === null) return null;
      const c = vcard(r.deck.find(d => d.id === id));
      if (fresh || !before.has(id)) { c.x = DECK_X; c.y = DECK_Y; c.rot = 0; }
      return c;
    });
    F.bounty = f.bounty ? { ...f.bounty } : null; F.hits = f.hits || 0; F.discs = f.discs || 0; F.draw = f.draw.slice(); F.pile = f.pile.slice(); F.throws = f.throws; F.lastType = f.lastType; F.hex = f.hex; F.disc = f.disc;
    F.phase = 'choose';
    const m = f.mon, vm = !fresh && F.mon ? F.mon : { flash: 0, lunge: 0, dying: 0, shownHp: m.hp };
    F.mon = Object.assign(vm, { ...m, name: FIG[m.kind].name, rules: m.rules.map(x => ({ ...x })) });
    F.sel = F.sel.filter(i => F.slots[i]);
  } else if (r.screen !== 'fight') state.fight = null;
  state.reward = r.reward ? {
    lines: [[`Kill: ${FIG[r.reward.kind].name}`, r.reward.base], ['Interest', r.reward.interest]].concat(r.reward.purse ? [['Coin Purse', r.reward.purse]] : []),
    hands: r.reward.hands.slice(), boss: r.reward.boss,
  } : null;
  state.shop = r.shop ? { offers: r.shop.offers.map(id => (id ? ITEM[id] : null)), reroll: r.shop.reroll, heal: r.shop.heal, nextMap: r.shop.nextMap, pack: { ...r.shop.pack }, rite: r.shop.rite ? { ...r.shop.rite } : null } : null;
  state.pack = r.pack ? { rarity: r.pack.rarity, cards: r.pack.cards.map(c => ({ ...c })) } : null;
  state.camp = r.camp ? { choices: r.camp.choices ? r.camp.choices.slice() : null } : null;
  state.relic = r.relic ? { offers: r.relic.offers.map(id => ITEM[id]) } : null;
  state.cache = r.cache ? { g: r.cache.g } : null;
  state.altar = r.altar ? {
    offers: r.altar.offers.map(o => {
      // An offered card that was removed at this altar is gone: its offer shows as done.
      const held = o.kind === 'enh' ? r.deck.find(d => d.id === o.cardId) : null;
      const card = o.kind === 'add' ? { ...o.card } : held ? vcard(held) : o.kind === 'enh' ? { id: -1, r: 2, s: 'S', enh: null, fog: false } : null;
      return { kind: o.kind, enh: o.enh, cost: o.cost, done: o.done || (o.kind === 'enh' && !held), card };
    }),
    picking: prevMode === 'altar' && state.altar ? state.altar.picking : false,
  } : null;
  if (r.screen !== prevMode) { state.sel = 0; if (prevMode) transition(); }
}
function banner(text, sub = '') { state.banner = { text, sub, t: 0 }; }
function popup(x, y, s, col = '#fff', size = 12, life = 0.9) { state.popups.push({ x, y, s, col, size, t: 0, life }); }
function burst(x, y, n, cols, spd = 120, size = 2) {
  for (let i = 0; i < n; i++) { const a = vr() * Math.PI * 2, v = spd * (0.3 + vr()); state.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, t: 0, life: 0.5 + vr() * 0.6, c: cols[i % cols.length], s: size }); }
}
function shake(n) { state.shake = Math.min(tune.shakeMax, Math.max(state.shake, n)); }
const ROOM_INFO = {
  fight: { name: 'Monster', col: '#c8642a', icon: 'fight' }, elite: { name: 'Big Monster', col: '#d03030', icon: 'elite' },
  heal: { name: 'Campfire', col: '#e0a030', icon: 'heal' }, artifact: { name: 'Reliquary', col: '#9a6ae0', icon: 'artifact' },
  gold: { name: 'Treasure', col: '#e0c040', icon: 'gold' }, altar: { name: 'Card Altar', col: '#4aa0d0', icon: 'altar' },
  boss: { name: 'Boss', col: '#ff3030', icon: 'boss' },
};
function hasRule(id) { const F = state.fight; return !!(F && F.mon && F.mon.rules.some(r => r.id === id)); }

// ---- Playing a step's events as effects ---------------------------------------------------
const CW = 34, CH = 48, MON_X = 226, MON_Y = 178, DECK_X = 300, DECK_Y = 660, HY = 506, ARC_X = 92, ARC_Y = 214;
function slotPos(i, n) { const sp = n > 1 ? Math.min(42, (336 - CW) / (n - 1)) : 0; return { x: 12 + i * sp, y: HY }; }
function arcPos(k, n) { const o = k - (n - 1) / 2; return { x: ARC_X + o * 30, y: ARC_Y + o * o * 4, rot: o * 0.13 }; }
function tip(s) { if (state.fight) { state.fight.tip = s; state.fight.tipT = 2.2; } sfx.bad(); }
function shopMsg(s) { state.msg = { s, t: 2 }; sfx.bad(); }
/** Sends an action to the rules engine and plays what happened. */
function act(action) {
  if (!run || busy()) return;
  let res;
  try { res = engineStep(tune, run, action); } catch (e) { console.warn(String(e && e.message || e)); return; }
  if (res.events.length === 1 && res.events[0].t === 'msg') { if (state.mode === 'fight') tip(res.events[0].text); else shopMsg(res.events[0].text); return; }
  run = res.state;
  if (runLog) runLog.push(structuredClone(action));
  saveRun();
  play(res.events);
  checkDiscoveries();
}
function hurtVisual(d, why = '') {
  state.hurt = 0.3; shake(4 + d / 4); sfx.hurt();
  popup(70, 300, `-${d}${why ? ' ' + why : ''}`, '#ff4040', 16, 1.1);
  burst(70, 320, 10, ['#ff3030', '#a01818'], 90);
}
function stepPos(s) {
  if (s.who.t === 'item') { const p = itemSlotPos(s.who.slot); return { x: p.x + 15, y: p.y - 6 }; }
  if (s.who.t === 'hero') return { x: 70, y: 280 };
  if (s.who.t === 'rule') return { x: 180, y: 80 };
  return { x: MON_X - 40 + vr() * 80, y: MON_Y - 30 + vr() * 40 };
}
function applyStep(s, k) {
  if (/ build x/.test(s.text)) music.lift = tune.musicLift; // a build payoff lifts the music for the rest of the fight
  const F = state.fight; F.disp.pts = s.pts; F.disp.mult = s.mult;
  const p = stepPos(s);
  const col = s.kind === 'pts' ? '#7ac8ff' : s.kind === 'mult' || s.kind === 'xmult' ? '#ff5a4a' : s.kind === 'gold' ? '#ffd040' : s.kind === 'bad' ? '#a0a0a0' : '#fff';
  popup(p.x, p.y, s.text, col, s.kind === 'xmult' ? 14 : 11);
  if (s.who.t === 'item') state.itemFlash = { slot: s.who.slot, t: 0.25 };
  if (s.kind === 'bad') sfx.bad(); else if (s.kind === 'pts' || s.kind === 'gold') sfx.pts(k); else sfx.mult(k);
  if (s.who.t === 'card') { F.mon.flash = 0.15; shake(1.5); }
}
function play(evs) {
  let T = 0, end = null;
  for (const e of evs) {
    switch (e.t) {
      case 'fightStart': music.lift = 1; after(T, () => {
        sync(); state.banner = null;
        const m = state.fight.mon;
        if (m.boss) { banner(m.name, m.rules.map(r => RULES[r.id].name).join('  +  ')); sfx.boss(); }
        else if (m.elite) banner('Big Monster', m.name);
        events.push({ type: 'fight', kind: m.kind });
      }); break;
      case 'room': sfx.click(); if (e.gold) sfx.coin(); break;
      case 'discard': {
        const F = state.fight, cs = e.slots.map(i => F.slots[i]);
        e.slots.forEach(i => { F.slots[i] = null; }); F.sel = [];
        cs.forEach(c => { if (c) { c.fog = false; F.air.push({ c, mode: 'burn', t: 0 }); } });
        F.disc--; sfx.burn();
        if (e.hex) popup(70, 200, `Hex +${e.hex}`, '#c890ff', 10);
        if (e.thorns) { state.hp = e.hpAfter; hurtVisual(e.thorns, 'Thorned'); }
        T += 0.25; break;
      }
      case 'throw': {
        const F = state.fight, m = F.mon, cards = e.slots.map(i => F.slots[i]);
        cards.forEach(c => { c.fog = false; });
        e.slots.forEach(i => { F.slots[i] = null; }); F.sel = []; F.phase = 'resolve';
        const scoringSet = new Set(e.scoringIds);
        const airs = cards.map((c, k) => { const a = { c, mode: 'hang', t: 0, k, scoring: scoringSet.has(c.id) }; F.air.push(a); return a; });
        F.disp = { pts: e.steps[0].pts, mult: e.steps[0].mult, name: handLabel(e.steps[0].text), dmg: null };
        let k = 0; T += tune.arcHang;
        airs.forEach((a, i) => {
          after(T, () => { a.mode = 'fly'; a.t = 0; a.fx = a.c.x; a.fy = a.c.y; sfx.throw(); });
          T += tune.cardFly;
          if (!a.scoring) { T += 0.04; return; }
          e.steps.filter(s => s.who.t === 'card' && s.who.i === i).forEach(s => { const kk = k++; after(T, () => applyStep(s, kk)); T += tune.stepTime; });
        });
        e.steps.filter(s => s.who.t !== 'card' && s.who.t !== 'hand').forEach(s => { const kk = k++; after(T, () => applyStep(s, kk)); T += tune.stepTime; });
        T += 0.12;
        after(T, () => {
          const last = e.steps[e.steps.length - 1];
          F.disp.dmg = e.dmg; F.disp.pts = last.pts; F.disp.mult = last.mult;
          m.hp = e.monHpAfter; m.flash = e.dmg > 0 ? 0.35 : 0;
          const ratio = e.dmg / m.maxHp, prof = loadProfile(), record = e.dmg > 0 && e.dmg > (prof.bestThrow || 0);
          const tier = (ratio >= tune.juiceMassacre ? 2 : ratio >= 1 ? 1 : 0) + (record ? 1 : 0);
          if (record) { prof.bestThrow = e.dmg; saveProfile(prof); }
          popup(MON_X, MON_Y - 10, e.dmg > 0 ? fmt(e.dmg) : 'No damage', tier >= 2 ? '#ffffff' : e.dmg > 0 ? '#ffe070' : '#a0a0a0', e.dmg > 0 ? Math.min(tier ? 56 : 34, 18 + Math.log10(e.dmg + 1) * 5 + tier * 8) : 14, tier ? 1.8 : 1.3);
          if (tier) {
            state.hitstop = tune.juiceHitstop; sfx.chord(tier);
            const label = ratio >= tune.juiceMassacre ? 'MASSACRE' : ratio >= 1 ? 'OVERKILL' : '';
            if (label) popup(MON_X - 40, MON_Y - 64, label, ratio >= tune.juiceMassacre ? '#ff5030' : '#ffb040', 18, 1.6);
            if (record && (prof.bestThrow > 1000 || state.kills > 0)) banner('NEW BEST THROW', fmt(e.dmg));
            for (let k = 0; k < 18; k++) state.parts.push({ x: 290 + vr() * 24, y: 420, vx: (vr() - 0.5) * 30, vy: -60 - vr() * 60, t: 0, life: 0.5 + vr() * 0.4, c: ['#ff3020', '#ff8a30', '#ffe070'][k % 3], s: 2 }); // flames rise off the Mult chip, clear of its number
            if (tier >= 2) state.flash = { col: '#ffe070', t: 0.3, dur: 0.3 };
          }
          if (e.dmg > 0) { shake(3 + Math.log10(e.dmg + 1) * 2.5); sfx.hit(e.dmg > m.maxHp * 0.3); burst(MON_X, MON_Y, 14, ['#ffe070', '#ff8a30', '#ffffff'], 140); }
          if (e.gold) { state.gold += e.gold; sfx.coin(); }
          e.shatterIds.forEach(() => popup(MON_X - 60, MON_Y + 50, 'Crystal shattered', '#9ad8f0', 10));
          if (e.heal > 0) { state.hp = e.hpAfter; popup(100, 572, `+${e.heal} HP`, '#70e070', 11); }
          events.push({ type: 'throw', hand: e.hand, dmg: e.dmg });
          state.tut = false;
        });
        T += 0.55; break;
      }
      case 'spite': after(T, () => { const m = state.fight.mon; m.atk += e.gain; popup(MON_X, MON_Y - 70, `Spite +${e.gain} attack`, '#ff7040', 10); }); T += 0.1; break;
      case 'attack': {
        after(T, () => { state.fight.mon.lunge = 0.45; });
        after(T + 0.22, () => {
          const m = state.fight.mon;
          state.hp = e.hpAfter; hurtVisual(e.dmg);
          if (e.leech) popup(MON_X + 30, MON_Y - 40, `Leech +${e.leech}`, '#70e070', 10);
          if (e.thorns) popup(MON_X, MON_Y + 20, `Thorns ${e.thorns}`, '#8ad07a', 11);
          m.hp = e.monHpAfter;
        });
        T += 0.8; break;
      }
      case 'ruleChange': after(T, () => { popup(MON_X, MON_Y - 80, `New rule: ${RULES[e.rule].name}`, '#ff9a40', 11, 1.4); sfx.boss(); }); T += 0.3; break;
      case 'bounty': after(T + 0.5, () => { if (e.ok) { sfx.coin(); popup(MON_X - 60, MON_Y - 70, e.id === 'finisher' ? `Bounty! ${HAND_NAME[e.hand]} levels up` : `Bounty! +$${e.gold}`, '#8ae8ff', 13, 1.6); burst(MON_X - 60, MON_Y - 70, 24, ['#8ae8ff', '#ffffff', '#ffd050'], 120, 2); } }); break;
      case 'kill': after(T, () => {
        const F = state.fight, m = F.mon;
        F.phase = 'dead'; m.dying = 0.001; sfx.kill(); shake(tune.shakeMax);
        burst(MON_X, MON_Y, 50, ['#ffe070', '#ff8a30', '#ff3030', '#ffffff', '#6a5a50'], 220, 3);
        events.push({ type: 'kill', kind: m.kind });
      }); T += 1.0; break;
      case 'reward': after(T, () => sfx.coin()); break;
      case 'level': after(T, () => { sfx.level(); popup(W / 2, 380, `${HAND_NAME[e.hand]} is now Lv${e.lv}`, '#ffe070', 14, 1.4); }); break;
      case 'heal': after(T, () => { sfx.level(); if (e.amount > 0) popup(100, 572, `+${e.amount} HP`, '#70e070', 11); }); break;
      case 'buy': sfx.coin(); break;
      case 'sell': sfx.coin(); popup(mouse.x, mouse.y - 10, `+$${e.value}`, '#ffd040', 11); break;
      case 'reroll': sfx.click(); break;
      case 'slot': after(T + 0.6, () => { sfx.fanfare(); banner('A fifth item slot', 'The first boss gave you room for one more item'); }); break;
      case 'buyRite': sfx.coin(); popup(W / 2, 420, `${RITE[e.rite].name} Rite ready`, RITE[e.rite].col, 12); break;
      case 'rite': after(T, () => {
        const R = RITE[e.rite]; sfx.level(); popup(W / 2, 400, `${R.name}!`, R.col, 16, 1.1);
        const F = state.fight;
        e.cardIds.forEach(id => { const c = F && F.slots.find(x => x && x.id === id); if (c) burst(c.x + CW / 2, c.y + CH / 2, e.rite === 'sunder' ? 26 : 16, [R.col, '#ffffff'], e.rite === 'sunder' ? 160 : 100, 2); });
        if (e.rite === 'surge') burst(W / 2, 470, 40, [R.col, '#ffffff', '#ffe070'], 180, 3);
        if (F) F.sel = [];
      }); T += 0.35; break;
      case 'packOpen': after(T, () => { state.packT = state.t; sfx.level(); if (e.rarity === 2) { sfx.fanfare(); state.flash = { col: '#ffd050', t: 0.45, dur: 0.45 }; } });
        e.cards.forEach((c, i) => { if (c.enh === 'resonant') after(T + PACK_REVEAL + i * PACK_STEP + 0.12, () => { sfx.fanfare(); state.flash = { col: '#c070ff', t: 0.35, dur: 0.35 }; }); });
        e.cards.forEach((c, i) => { if (c.enh) after(T + PACK_REVEAL + i * PACK_STEP + 0.12, () => { const p = packCardPos(i); burst(p.x + PACK_W / 2, p.y + PACK_H / 2, c.enh === 'resonant' ? 40 : 24, [ENH[c.enh].col, '#ffffff', '#ffe070'], 140, 2); sfx.coin(); }); });
        break;
      case 'packPick': after(T, () => { if (e.card) { sfx.level(); popup(W / 2, 330, 'Added to your deck', '#ffe070', 13, 1.2); } else sfx.click(); }); break;
      case 'altar': if (e.kind === 'remove') sfx.burn(); else sfx.level(); break;
      case 'newMap': after(T, () => banner(MAPS[e.mapIndex].name, `Map ${e.mapIndex + 1} of ${tune.mapCount}: monsters grow stronger`)); break;
      case 'screen': if (e.to === 'map') sfx.click(); break;
      case 'won': end = 'won'; break;
      case 'lost': end = 'lost'; break;
    }
  }
  after(T, () => {
    sync();
    if (end === 'won') win(); else if (end === 'lost') die();
  });
}

// ---- What the screens call --------------------------------------------------------------
function reachable() { return run ? engineReachable(run).map(n => state.map.nodes[n.id]) : []; }
function enterNode(n) { if (n) act({ t: 'enter', node: n.id }); }
function toggleCard(i) {
  const F = state.fight; if (!F || F.phase !== 'choose' || busy()) return;
  const c = F.slots[i]; if (!c) return;
  const k = F.sel.indexOf(i);
  if (k >= 0) { F.sel.splice(k, 1); sfx.drop(); }
  else if (F.sel.length < tune.throwMax) { F.sel.push(i); sfx.pick(); }
  else tip(`Up to ${tune.throwMax} cards`);
}
function doDiscard() { const F = state.fight; if (!F || F.phase !== 'choose') return; act({ t: 'discard', slots: F.sel.slice() }); }
function castRite(k) { const F = state.fight; if (!F || F.phase !== 'choose' || busy() || !state.rites[k]) return; act({ t: 'rite', i: k, slots: F.sel.slice() }); }
function buyRite() { act({ t: 'buyRite' }); }
function doThrow() { const F = state.fight; if (!F || F.phase !== 'choose') return; act({ t: 'throw', slots: F.sel.slice() }); }
/** The scoring preview for the raised cards: no random draws, nothing changes. */
function scoreThrow(cards, preview) { return engineScoreThrow(tune, run, state.fight.sel, true); }
function chooseReward(i) { act({ t: 'reward', i }); }
function buyItem(i) { act({ t: 'buy', i }); }
function sellItem(slot) { act({ t: 'sell', slot }); }
function reroll() { act({ t: 'reroll' }); }
function buyHeal() { act({ t: 'heal' }); }
function buyPack() { act({ t: 'buyPack' }); }
function packPick(i) { if (packRevealed(i)) act({ t: 'packPick', i }); }
function packSkip() { act({ t: 'packSkip' }); }
function leaveShop() { act({ t: 'leave' }); }
function toMap() { act({ t: 'leave' }); }
function campRest() { act({ t: 'campRest' }); }
function campTrain() { act({ t: 'campTrain' }); }
function campPick(i) { act({ t: 'campPick', i }); }
function relicPick(i) { act({ t: 'relicPick', i }); }
function altarBuy(i) {
  const A = state.altar, o = A && A.offers[i]; if (!o || o.done) return;
  if (o.kind === 'remove') {
    if (state.gold < o.cost) return shopMsg('Not enough gold');
    if (state.deck.length <= tune.minDeck) return shopMsg(`Your deck can't go below ${tune.minDeck} cards`);
    A.picking = true; sfx.click(); return;
  }
  act({ t: 'altarBuy', i });
}
function altarRemove(c) { if (state.altar) state.altar.picking = false; act({ t: 'altarRemove', cardId: c.id }); }
function die() { recordScore(); state.lastOath = (run && run.oath) || 0; if (run) recordBest(run.heroId, run.mode || 'normal', run.mapIndex, false); state.recap = deathRecap(); state.lastRunMode = (run && run.mode) || 'normal'; state.gained = `${HEROES_NAME()} fell in ${MAPS[state.mapIndex].name}`; scene = 'over'; sfx.lose(); events.push({ type: 'over' }); }
function win() {
  recordScore();
  state.lastOath = (run && run.oath) || 0;
  state.lastRunMode = (run && run.mode) || 'normal'; state.recap = null;
  if (run) recordBest(run.heroId, run.mode || 'normal', tune.mapCount, true);
  const got = run ? recordWin(run.heroId, run.mode || 'normal') : [];
  state.unlocked = got;
  state.gained = `${FIG.wyrm.name} is slain on ${MODE_NAME[(run && run.mode) || 'normal']}.` + (got.length ? ` Unlocked: ${got.join(', ')}.` : ' The dungeon is yours.'); scene = 'results'; sfx.win(); events.push({ type: 'win' }); }
const HEROES_NAME = () => FIG[state.hero.id].name;
/** What the loss screen shows: the killer and its HP left, the best throw, and the build. */
function deathRecap() {
  const F = state.fight, m = F && F.mon;
  const items = run ? run.items.slice() : [];
  const built = run ? FAMILIES.filter(f => assembled(f, run)) : [];
  let near = null;
  if (!built.length && run) FAMILIES.forEach(f => { const k = f.items.filter(id => items.includes(id)).length; if (k > 0 && (!near || k > near.k)) near = { f, k }; });
  return {
    killer: m ? { name: FIG[m.kind].name, hp: Math.max(0, m.hp), max: m.maxHp, boss: m.boss } : null,
    best: state.best, items, throws: F ? F.throws : 0,
    family: built.length ? `${built[0].name}: built` : near ? `${near.f.name}: ${near.k} of 2 key items` : 'No build family started',
    missing: !built.length && near ? near.f.items.filter(id => !items.includes(id)).map(id => ITEM[id].name).slice(0, 2).join(' or ') : '',
    dealt: m ? m.maxHp - Math.max(0, m.hp) : 0,
  };
}
/** One tap from the end screen: a new run with the same hero and mode, on a fresh seed. */
function againRun() {
  const hi = Math.max(0, HEROES.findIndex(h => h.id === state.hero.id)), mode = state.lastRunMode || 'normal';
  const oath = (state.lastOath || 0);
  reset(); state.modeSel = mode; state.oathSel = oath; startRun(hi);
}
function toTitle() { reset(); scene = 'title'; transition(); }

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
  if (pointerKind !== 'mouse' && !(pressing && clock.now() - pressAt >= 0.4)) return;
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
  if (c.enh && !c.fog && !o.dim) {
    // Shiny: a light band sweeps across upgraded cards every couple of seconds.
    const ph = (performance.now() / 1000 * 0.7 + (c.id || 0) * 0.37) % 2.2;
    if (ph < 1) { ctx.save(); ctx.beginPath(); ctx.rect(-CW / 2, -CH / 2, CW, CH); ctx.clip();
      const bx = -CW + ph * CW * 2; ctx.globalAlpha *= 0.35; ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.moveTo(bx, -CH / 2); ctx.lineTo(bx + 6, -CH / 2); ctx.lineTo(bx + 6 - 14, CH / 2); ctx.lineTo(bx - 14, CH / 2); ctx.fill(); ctx.restore(); }
    rect(-CW / 2 + 1, -CH / 2 + 1, CW - 2, 1, ENH[c.enh].col);
  }
  if (o.dim) rect(-CW / 2, -CH / 2, CW, CH, 'rgba(10,8,14,0.55)');
  if (o.tint) rect(-CW / 2, -CH / 2, CW, CH, o.tint);
  ctx.restore();
}
function cardTip(c) { if (c.fog) return 'Face down (Fog). It turns over when thrown or discarded.'; const n = `${rankLabel(c.r)} of ${SUIT_NAME[c.s]}: ${cardPts(c.r)} points`; return c.enh ? `${n}. ${ENH[c.enh].name}: ${ENH[c.enh].desc()}` : n; }
// ---- Card pack screen (round 4): three face-down cards flip over one by one. ----
const PACK_W = CW * 2, PACK_H = CH * 2, PACK_REVEAL = 0.55, PACK_STEP = 0.32;
function packCardPos(i) { return { x: W / 2 - PACK_W / 2 + (i - 1) * (PACK_W + 24), y: 150 }; }
/** How far card i has turned over: 0 face down, 1 face up. */
function packFlip(i) { const t = state.t - (state.packT ?? -99) - PACK_REVEAL - i * PACK_STEP; return Math.max(0, Math.min(1, t / 0.25)); }
function packRevealed(i) { return packFlip(i) >= 1; }
function drawPackCard(c, i, rarity) {
  const p = packCardPos(i), f = packFlip(i), sx = Math.abs(Math.cos(f * Math.PI));
  const face = f >= 0.5, bob = f >= 1 ? Math.sin(state.t * 2.4 + i) * 2 : 0;
  ctx.save(); ctx.translate(p.x + PACK_W / 2, p.y + PACK_H / 2 + bob); ctx.scale(Math.max(0.04, sx) * 2, 2);
  if (face) drawCard(c, -CW / 2, -CH / 2, { glow: !!c.enh, glowCol: c.enh ? ENH[c.enh].col : undefined });
  else { rect(-CW / 2 + 2, -CH / 2 + 3, CW, CH, 'rgba(0,0,0,0.4)'); rect(-CW / 2, -CH / 2, CW, CH, '#1a1222'); rect(-CW / 2 + 2, -CH / 2 + 2, CW - 4, CH - 4, RAR_COL[rarity]);
    rect(-CW / 2 + 4, -CH / 2 + 4, CW - 8, CH - 8, '#2a1a34'); drawMask('altar', -6, -6, 1, RAR_COL[rarity], '#fff0d0'); }
  ctx.restore();
  return p;
}
// ---- Portrait layout (360 x 640). Design: docs/designs/rulebreaker-phone-overhaul.md (round 3) ----
const PANEL_Y = 566; // the bottom panel: HP, gold, items
function itemSlotPos(i) { const n = run ? engineItemSlots(tune, run) : tune.itemSlots; return { x: n > 4 ? 182 + i * 34 : 190 + i * 40, y: PANEL_Y + 8 }; }
function drawItemIcon(it, x, y, s = 3) { const d = ITEM[it.id]; drawMask(d.sh, x, y, s, d.c[0], d.c[1], '#ffffff'); }
function drawItemSlots(sellable) {
  const nSlots = run ? engineItemSlots(tune, run) : tune.itemSlots;
  for (let i = 0; i < nSlots && i < 5; i++) {
    const p = itemSlotPos(i), it = state.items[i];
    const fl = state.itemFlash && state.itemFlash.slot === i && state.itemFlash.t > 0;
    rect(p.x, p.y, 34, 34, '#0a060c'); rect(p.x + 2, p.y + 2, 30, 30, fl ? '#7a5a2a' : '#22181e');
    if (it) { const d = ITEM[it.id]; rect(p.x + 2, p.y + 2, 30, 2, RAR_COL[d.rar]); drawItemIcon(it, p.x + 5, p.y + 5);
      const v = Math.floor(itemCost(d) * tune.sellPct / 100);
      reg(p.x, p.y, 34, 34, sellable ? () => sellItem(i) : null, `${d.name} (${RAR[d.rar]}): ${d.desc()}${sellable ? `. Tap to sell for $${v}` : ''}`); }
    else { rect(p.x + 14, p.y + 16, 6, 2, '#3a2a30'); }
  }
}
/** The bottom panel every run screen shares: HP, gold, items, and the hand-levels button. */
function drawStatusPanel(sellable, F) {
  panel(6, PANEL_Y, 348, 68);
  text('HP', 16, PANEL_Y + 13, 10, '#ff8a7a', 'left'); text(`${Math.max(0, state.hp)} / ${state.maxHp}`, 176, PANEL_Y + 13, 10, '#fff', 'right');
  bar(16, PANEL_Y + 22, 160, 9, state.hp / state.maxHp, state.hp < state.maxHp * 0.3 ? '#e04030' : '#30a040');
  drawMask('coin', 16, PANEL_Y + 40, 2, '#c8901a', '#ffd050'); text(`$${state.gold}`, 30, PANEL_Y + 45, 11, '#ffd050', 'left');
  if (F) { text(`Deck ${F.draw.length} · Used ${F.pile.length}`, 176, PANEL_Y + 45, 9, '#c8b498', 'right', true, false); }
  else text(`Deck ${state.deck.length}`, 176, PANEL_Y + 45, 9, '#c8b498', 'right', true, false);
  button(16, PANEL_Y + 53, 72, 12, 'Hand levels', () => { state.levelsOpen = !state.levelsOpen; }, { size: 8, col: '#3a2e3a' });
  if (sellable) text('Tap an item to sell it', 270, PANEL_Y + 52, 8, '#a89880', 'center', true, false);
  drawItemSlots(sellable);
}

// ---- Backdrop: the Pixelwright hall, framed so the gate and the monster sit centre-right ----
const SCENE_DX = -280, SCENE_DY = 30;
function backdrop(t, dim = 0) {
  bg('fight');
  ctx.save(); ctx.translate(SCENE_DX, SCENE_DY); ctx.drawImage(BG.fight, 0, 0, 640, 360); drawTorches(t); ctx.restore();
  rect(0, 0, W, SCENE_DY, '#0d0a12');
  const g = ctx.createLinearGradient(0, SCENE_DY + 330, 0, H); g.addColorStop(0, 'rgba(13,10,18,0)'); g.addColorStop(0.15, '#0d0a12'); g.addColorStop(1, '#07050a');
  ctx.fillStyle = g; ctx.fillRect(0, SCENE_DY + 330, W, H - SCENE_DY - 330);
  if (dim) rect(0, 0, W, H, `rgba(8,4,12,${dim})`);
}

// ---- Screen transitions: a dithered wipe on every screen change (design: effects) ----
function transition() { state.trans = { t: 0, dur: 0.38 }; }
function drawTransition() {
  const tr = state && state.trans; if (!tr) return;
  const p = Math.min(1, tr.t / tr.dur), edge = p * (H + 48) - 24;
  rect(0, Math.max(0, edge + 24), W, H, '#07050a');
  for (let y = Math.max(0, Math.floor(edge / 4) * 4); y < edge + 24 && y < H; y += 4) {
    const k = (y - edge) / 24;
    for (let x = 0; x < W; x += 4) if (BAYER[(y / 4) & 3][(x / 4) & 3] / 16 < k) rect(x, y, 4, 4, '#07050a');
  }
}

// ---- Saves: the run after every step, the profile with the run counter ----
const RUN_KEY = 'rb.run', RUN_VERSION = 2;
function saveRun() { try { if (run && run.screen !== 'won' && run.screen !== 'lost') localStorage.setItem(RUN_KEY, JSON.stringify({ version: RUN_VERSION, run, origin: runOrigin, log: runLog })); else localStorage.removeItem(RUN_KEY); } catch { state.msg = { s: 'Could not save: storage is full or blocked', t: 2 }; } }
function loadRun() {
  let raw = null;
  try { raw = localStorage.getItem(RUN_KEY); } catch { return null; }
  if (!raw) return null;
  try {
    const sv = JSON.parse(raw);
    if (sv && sv.version === RUN_VERSION && sv.run && sv.run.version === 2) { runOrigin = sv.origin || null; runLog = sv.origin && Array.isArray(sv.log) ? sv.log : null; return sv.run; }
  } catch { /* unreadable: set aside below */ }
  try { localStorage.removeItem(RUN_KEY); } catch { /* ignore */ }
  state.msg = { s: 'This run was saved by a different version and can\'t be continued', t: 3 };
  return null;
}
function continueRun() {
  const saved = loadRun(); if (!saved) return;
  run = saved; state.mode = null; state.fight = null; state.tut = false;
  sync(); scene = 'play'; transition();
  banner('Welcome back', `${MAPS[run.mapIndex].name}, map ${run.mapIndex + 1} of ${tune.mapCount}`);
}
const standalone = () => matchMedia('(display-mode: fullscreen)').matches || matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;

// ---- Scenes ----------------------------------------------------------------------------
function commonUpdate(dt) {
  musicTick();
  if (state.hitstop > 0) { state.hitstop -= dt; return; }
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
  if (pressed('KeyQ')) castRite(0); if (pressed('KeyW')) castRite(1);
  const n = F.slots.length;
  F.slots.forEach((c, i) => { if (!c) return; const k = F.sel.indexOf(i);
    const tgt = k >= 0 ? arcPos(k, F.sel.length) : { ...slotPos(i, n), rot: 0 };
    const lift = k < 0 && F.phase === 'choose' && hot(c.x, c.y - 6, CW, CH + 6) && pointerKind === 'mouse' ? -6 : 0;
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
function toDaily() { state.daily = todayKey(); state.modeSel = 'normal'; state.oathSel = 0; toSelect(); }
function toCodex() { scene = 'codex'; sfx.click(); transition(); }
function toScores() { scene = 'scores'; sfx.click(); transition(); }
function toSelect() { if (state.daily !== todayKey()) state.daily = null; scene = 'select'; state.sel = 0; sfx.click(); transition(); }
const scenes = {
  figures: {
    update(dt) { state.t += dt; },
    draw() {
      backdrop(0, 0.3);
      const all = HERO_KEYS.concat(MONSTER_KEYS);
      all.forEach((k, i) => { const col = i % 3, row = Math.floor(i / 3); const x = 8 + col * 118, y = 4 + row * 105;
        const s = sprite(k); ctx.drawImage(s.img, x + 12, y, s.w, s.h);
        text(FIG[k].name, x + 54, y + 96, 9, '#f0e2c8'); });
    },
  },
  title: {
    update(dt) {
      state.t += dt; state.parts = state.parts.filter(p => { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; return p.t < p.life; });
      if (vr() < 0.3) state.parts.push({ x: 20 + vr() * 320, y: 642, vx: (vr() - 0.5) * 10, vy: -20 - vr() * 30, t: 0, life: 6, c: vr() < 0.5 ? '#ff8a30' : '#ffd050', s: 2 });
      if (pressed('KeyC') && state.canContinue) continueRun();
      else if (pressed('Enter') || pressed('Space')) toSelect();
      else if (pressed('KeyX')) toCodex();
      else if (pressed('KeyK')) toScores();
      else if (pressed('KeyY')) toDaily();
    },
    draw() {
      backdrop(state.t, 0.45);
      state.parts.forEach(p => rect(Math.round(p.x / 2) * 2, Math.round(p.y / 2) * 2, 2, 2, p.c));
      const demo = [[14, 'S'], [14, 'H'], [14, 'D'], [13, 'C'], [13, 'S']];
      demo.forEach(([r, s], k) => { const o = k - 2; drawCard({ r, s, enh: null, fog: false }, W / 2 - 17 + o * 38, 120 + o * o * 6 + Math.sin(state.t * 2 + k) * 3, { rot: o * 0.12, glow: true }); });
      dtext('Rulebreaker', W / 2, 236, 38, '#ffcf70'); dtext('Bosses', W / 2, 276, 38, '#ffcf70');
      para('Throw poker hands. Break the monsters who break the rules.', W / 2, 318, 300, 12, '#e8d0b0', 16, 'center');
      text('Tap cards to raise them, then throw', W / 2, 370, 10, '#c8b498', 'center', true, false);
      text('Keys: 1-9 raise, D discard, Space throw, M mute, N music', W / 2, 386, 9, '#a89880', 'center', true, false);
      state.canContinue = !!(state.canContinueChecked ? state.canContinue : (state.canContinueChecked = true, (() => { try { return !!localStorage.getItem(RUN_KEY); } catch { return false; } })()));
      if (state.canContinue) button(70, 440, 220, 38, 'Continue run', continueRun, { size: 14, key: 'C', col: '#c4562a' });
      button(70, state.canContinue ? 490 : 450, 220, 38, state.canContinue ? 'New run' : 'Begin', toSelect, { size: 14, key: 'Enter', col: state.canContinue ? '#5a2e2a' : '#c4562a' });
      { const y = state.canContinue ? 536 : 496, db = dailyBest(loadProfile());
        button(70, y, 70, 30, 'Codex', toCodex, { size: 11, key: 'X', col: '#2a3a5a', tip: 'Items, builds, feats and best results you have found' });
        button(220, y, 70, 30, 'Scores', toScores, { size: 11, key: 'K', col: '#4a3a1a', tip: 'Your ten best runs, with their score and rank' });
        button(145, y, 70, 30, 'Daily', toDaily, { size: 11, key: 'Y', col: '#2a4a3a', tip: `One seed for everyone today, on Normal with no Oath. Today's best: ${db < 0 ? 'none yet' : db >= 99 ? 'won' : `map ${db + 1}`}` }); }
      if (!standalone()) para('Add this game to your Home Screen to play offline and keep your saves.', W / 2, 584, 300, 9, '#8a7a6a', 12, 'center');
      if (state.msg) { panel(20, 600, 320, 24, 'rgba(60,14,14,0.95)', '#c04030'); text(state.msg.s, W / 2, 612, 9, '#ffe0d0'); }
    },
  },
  world: {
    update(dt) {
      state.t += dt;
      BOARDS.forEach(([b], i) => { if (pressed('Digit' + (i + 1))) pickBoard(b); });
      if (pressed('Escape') || pressed('Enter')) { scene = world.back; transition(); }
    },
    draw() {
      backdrop(state.t, 0.7);
      dtext('Online board', W / 2, 26, 20, '#ffcf70');
      BOARDS.forEach(([b, label], i) => button(12 + i * 85, 46, 80, 26, label, () => pickBoard(b), { key: String(i + 1), size: 10, col: world.board === b ? '#c4562a' : '#3a2a34' }));
      const C = world.cache[world.board], me = loadProfile().playerName;
      if (!C || C.loading) text('Loading...', W / 2, 140, 11, '#a89880');
      else if (C.err) para(C.err, W / 2, 140, 300, 10, '#ff9a80', 13, 'center');
      else if (!C.rows.length) para(world.board === 'daily' ? 'No one has won today\'s Daily Run yet. Win it to take first place.' : 'No wins on this board yet. Win a run to take first place.', W / 2, 140, 300, 10, '#a89880', 13, 'center');
      else C.rows.forEach((e, i) => { const y = 80 + i * 46, mine = me && e.name === me;
        panel(12, y, 336, 43, i === 0 ? 'rgba(48,36,16,0.92)' : mine ? 'rgba(20,34,52,0.92)' : 'rgba(21,17,27,0.88)', i === 0 ? '#c8a040' : mine ? '#4a9aff' : T.edge);
        text(String(i + 1), 24, y + 15, 11, i === 0 ? '#ffd050' : '#a89880', 'center', true, true);
        rankBadge(e.rank, 34, y + 5, 20);
        text(e.name, 60, y + 11, 11, mine ? '#a8d0ff' : '#f0e2c8', 'left', true, false);
        text(`${FIG[e.hero] ? FIG[e.hero].name : e.hero}${e.oath ? ` · Oath ${e.oath}` : ''}`, 60, y + 25, 8, '#c8b498', 'left', false, false);
        text(fmt(e.score), 340, y + 13, 13, '#ffe0a0', 'right', true, true);
        (e.items || []).forEach((id, k) => { if (!ITEM[id]) return; const ix = 340 - (e.items.length - k) * 22, iy = y + 22; // right-aligned under the score
          rect(ix - 1, iy - 1, 20, 20, '#0a060c'); drawItemIcon({ id }, ix + 1, iy + 1, 2); reg(ix - 1, iy - 1, 20, 20, null, `${ITEM[id].name}: ${ITEM[id].desc()}`); });
        reg(12, y, 200, 43, null, `${e.name}: ${fmt(e.score)} with ${FIG[e.hero] ? FIG[e.hero].name : e.hero}${e.oath ? ` under Oath ${e.oath}` : ''}. Items: ${(e.items || []).map(id => ITEM[id] ? ITEM[id].name : id).join(', ') || 'none'}.`); });
      button(70, 552, 220, 32, 'Back', () => { scene = world.back; transition(); }, { key: 'Esc', size: 12, col: '#3a2a34' });
      text('The top 10 wins. Each is replayed by the server to check it.', W / 2, 600, 8, '#8a7a6a', 'center', true, false);
    },
  },
  scores: {
    update(dt) { state.t += dt; if (pressed('KeyO')) toWorld('normal'); else if (pressed('Escape') || pressed('Enter') || pressed('KeyK')) toTitle(); },
    draw() {
      backdrop(state.t, 0.7);
      const list = loadProfile().scores || [];
      dtext('Scores', W / 2, 26, 20, '#ffcf70');
      para('Every run is scored when it ends: monsters, elites and bosses slain, your best throw, builds put together and a win, times a bonus for Brutal, Hell and Oaths.', W / 2, 50, 320, 9, '#e0d0b8', 12, 'center');
      if (!list.length) text('No runs yet. Finish a run to get a score.', W / 2, 140, 11, '#a89880');
      list.forEach((e, i) => { const y = 92 + i * 44;
        panel(12, y, 336, 40, i === 0 ? 'rgba(48,36,16,0.92)' : 'rgba(21,17,27,0.92)', i === 0 ? '#c8a040' : T.edge);
        text(`${i + 1}`, 26, y + 21, 12, '#a89880', 'center', true, true);
        rankBadge(e.rank, 38, y + 5, 30);
        text(fmt(e.score), 78, y + 14, 14, '#ffe0a0', 'left', true, true);
        text(`${FIG[e.hero] ? FIG[e.hero].name : e.hero} · ${MODE_NAME[e.mode] || e.mode}${e.oath ? ` · Oath ${e.oath}` : ''}${e.daily ? ' · Daily' : ''}`, 78, y + 30, 9, '#c8b498', 'left', false, false);
        text(e.won ? 'Won' : `Fell on map ${e.map}`, 340, y + 14, 10, e.won ? '#ffd050' : '#ff8a7a', 'right', true, false);
        text(dateText(e.date), 340, y + 30, 9, '#8a7a6a', 'right', false, false); });
      button(24, 548, 150, 34, 'Back', toTitle, { key: 'Esc', size: 12, col: '#3a2a34' });
      button(186, 548, 150, 34, 'Online board', () => toWorld('normal'), { key: 'O', size: 12, col: '#2a4a6a', tip: 'The best runs posted by every player' });
      text(`Ranks: C ${fmt(tune.rank_C)} · B ${fmt(tune.rank_B)} · A ${fmt(tune.rank_A)} · S ${fmt(tune.rank_S)} · SS ${fmt(tune.rank_SS)}`, W / 2, 600, 9, '#a89880', 'center', true, false);
    },
  },
  codex: {
    update(dt) { state.t += dt; if (pressed('Escape') || pressed('Enter') || pressed('KeyX')) { scene = 'title'; transition(); } },
    draw() {
      backdrop(state.t, 0.7);
      const p = loadProfile(), c = codexOf(p), locked = lockedItems(p), pts = codexPoints(p);
      dtext('Codex', W / 2, 22, 20, '#ffcf70');
      const nextId = locked[0];
      para(nextId ? `${pts} Codex point${pts === 1 ? '' : 's'}. Next unlock: ${ITEM[nextId].name}. Put a new build together or win a run.` : `${pts} Codex points. Every item is unlocked.`, W / 2, 42, 330, 9, '#e0d0b8', 12, 'center');
      // Items: found ones in colour, unfound ones dark, locked ones marked
      text(`Items found ${c.items.length} of ${ENGINE_ITEM_IDS.length}`, 12, 76, 10, '#ffe0a0', 'left');
      ENGINE_ITEM_IDS.forEach((id, i) => { const x = 12 + (i % 9) * 38, y = 86 + Math.floor(i / 9) * 38, d = ITEM[id];
        const found = c.items.includes(id), isLocked = locked.includes(id);
        rect(x, y, 34, 34, '#0a060c'); rect(x + 2, y + 2, 30, 30, found ? '#22181e' : '#120c14');
        if (isLocked) { text('?', x + 17, y + 18, 14, '#5a4a5a'); reg(x, y, 34, 34, null, `Locked. It unlocks at ${CODEX_LOCKED.indexOf(id) + 1} Codex points.`); }
        else { ctx.save(); if (!found) ctx.globalAlpha = 0.25; rect(x + 2, y + 2, 30, 2, RAR_COL[d.rar]); drawItemIcon({ id }, x + 5, y + 5); ctx.restore();
          reg(x, y, 34, 34, null, found ? `${d.name} (${RAR[d.rar]}): ${d.desc()}` : `${d.name}: not found yet. ${d.desc()}`); } });
      // Build families
      let y = 86 + Math.ceil(ENGINE_ITEM_IDS.length / 9) * 38 + 14;
      text(`Builds discovered ${c.families.length} of ${FAMILIES.length}`, 12, y, 10, '#ffe0a0', 'left'); y += 14;
      FAMILIES.forEach((f, i) => { const x = 12 + (i % 2) * 172, yy = y + Math.floor(i / 2) * 18, got = c.families.includes(f.id);
        text(got ? f.name : '? ? ?', x + 14, yy + 6, 9, got ? '#c8f0c0' : '#6a6070', 'left', true, false); rect(x, yy + 1, 8, 8, got ? '#5ac85a' : '#2a2230');
        reg(x, yy - 4, 168, 18, null, got ? `${f.name}. Key items: ${f.items.map(id => ITEM[id].name).join(', ')}${f.deck ? `. Deck: ${f.deck.text}` : ''}` : 'Put this build together in a run to reveal it. Each new build is a Codex point.'); });
      y += Math.ceil(FAMILIES.length / 2) * 18 + 12;
      // Best result per hero and mode
      text('Best results', 12, y, 10, '#ffe0a0', 'left'); y += 14;
      HEROES.forEach((h, i) => { const b = c.best[h.id] || {}, yy = y + i * 17;
        text(FIG[h.id].name, 12, yy + 6, 9, '#e0d4c0', 'left', true, false);
        MODE_LIST.forEach((m, k) => { const v = b[m]; text(v === undefined ? '-' : v >= 99 ? (v > 99 ? `Won, Oath ${v - 99}` : 'Won') : `Map ${v + 1}`, 150 + k * 70, yy + 6, 9, v >= 99 ? '#ffd060' : v === undefined ? '#5a5060' : '#c8b498', 'center', true, false); }); });
      MODE_LIST.forEach((m, k) => text(MODE_NAME[m], 150 + k * 70, y - 8, 8, '#a89880', 'center', true, false));
      y += HEROES.length * 17 + 10;
      const feats = c.feats || [];
      text(`Feats ${feats.length} of ${FEATS.length}`, 12, y, 10, '#ffe0a0', 'left'); y += 14;
      FEATS.forEach((f, i) => { const x = 12 + (i % 2) * 172, yy = y + Math.floor(i / 2) * 16, got = feats.includes(f.id);
        rect(x, yy + 1, 8, 8, got ? '#8ae8ff' : '#2a2230'); text(f.name, x + 14, yy + 6, 8, got ? '#d0f4ff' : '#7a7080', 'left', true, false);
        reg(x, yy - 4, 168, 16, null, `${f.name}. Each feat is a Codex point.`); });
      button(70, 604, 220, 30, 'Back', () => { scene = 'title'; transition(); }, { key: 'Esc', size: 12, col: '#4a3038' });
    },
  },
  select: {
    update(dt) {
      state.t += dt; navKeys(HEROES.length);
      if (!state.modeSel) state.modeSel = loadProfile().lastMode || 'normal';
      if (state.msg && (state.msg.t -= dt) <= 0) state.msg = null;
      MODE_LIST.forEach((m, i) => { if (pressed('Digit' + (i + 1))) pickMode(m); });
      if (pressed('KeyQ')) state.oathSel = Math.max(0, (state.oathSel || 0) - 1);
      if (pressed('KeyE')) state.oathSel = Math.min(oathAvailable(loadProfile(), HEROES[state.sel].id, state.modeSel || 'normal'), (state.oathSel || 0) + 1);
      if (pressed('Enter') || pressed('Space')) { sfx.level(); startRun(state.sel); }
    },
    draw() {
      backdrop(state.t, 0.55);
      dtext('Choose your hero', W / 2, 20, 18, '#ffcf70');
      const prof = loadProfile();
      HEROES.forEach((h, i) => {
        const x = 8, y = 36 + i * 96, w = 344, hh = 92, sel = state.sel === i, open = heroUnlocked(prof, i);
        if (!open) {
          panel(x, y, w, hh, sel ? 'rgba(40,30,30,0.95)' : 'rgba(14,10,18,0.9)', sel ? '#a07040' : '#3a2a2a');
          ctx.save(); ctx.globalAlpha = 0.18; ctx.beginPath(); ctx.rect(x + 3, y + 3, 96, hh - 6); ctx.clip(); drawSprite(h.id, x - 12, y + 2); ctx.restore();
          dtext('Locked', x + 108, y + 26, 13, '#8a7a6a', 'left'); text(lockText(prof, i), x + 108, y + 50, 9, '#c8b498', 'left', true, false);
          reg(x, y, w, hh, () => { state.sel = i; sfx.click(); }, lockText(prof, i));
          return;
        }
        panel(x, y, w, hh, sel ? 'rgba(54,30,24,0.95)' : 'rgba(18,13,22,0.9)', sel ? '#e0a040' : '#4a3630');
        ctx.save(); ctx.beginPath(); ctx.rect(x + 3, y + 3, 96, hh - 6); ctx.clip(); drawSprite(h.id, x - 12, y + 2 + (sel ? Math.round(Math.sin(state.t * 3)) * 2 : 0)); ctx.restore();
        const tx = x + 108;
        dtext(FIG[h.id].name, tx, y + 14, 13, '#ffe0a0', 'left'); text(h.title, x + w - 10, y + 14, 9, '#c8b498', 'right', true, false);
        text(`HP ${tune[h.id + '_hp']}`, tx, y + 31, 10, '#ff7a6a', 'left'); text(`Discards ${tune.discardsPerFight + tune[h.id + '_disc']} a fight`, tx + 60, y + 31, 10, '#8ac8ff', 'left');
        text(Object.entries(h.bonus).map(([hand, key]) => `${HAND_NAME[hand]} +${tune[key]}`).join(', ') + ' Mult', tx, y + 46, 9, '#ffb070', 'left', true, false);
        text(h.ability, tx, y + 62, 10, '#e0c0ff', 'left');
        para(h.desc(), tx, y + 77, w - 116, 9, '#e0d4c0', 11);
        reg(x, y, w, hh, () => { if (state.sel === i) { sfx.level(); startRun(i); } else { state.sel = i; sfx.click(); } });
      });
      MODE_LIST.forEach((m, i) => { const open = modeUnlocked(prof, m), on = state.modeSel === m;
        button(8 + i * 116, 512, 112, 30, open ? MODE_NAME[m] : `${MODE_NAME[m]} (locked)`, () => pickMode(m),
          { key: String(i + 1), size: 11, col: on ? MODE_COL[m] : '#2a2230', disabled: !open,
            tip: !open ? modeLockText(m) : m === 'normal' ? 'The standard dungeon' : m === 'brutal' ? `Monsters have +${tune.brutal_hp - 100}% HP and +${tune.brutal_atk - 100}% attack` : `Every monster's first countdown is ${tune.hellFirstCd}. +${tune.hell_hp - 100}% HP, +${tune.hell_atk - 100}% attack` });
        if (on) rect(8 + i * 116 + 10, 543, 92, 2, '#ffcf70'); });
      { const hid = HEROES[state.sel].id, avail = oathAvailable(prof, hid, state.modeSel || 'normal'); state.oathSel = Math.min(state.oathSel || 0, avail);
        const o = state.oathSel;
        button(8, 550, 40, 24, '-', () => { state.oathSel = Math.max(0, o - 1); sfx.click(); }, { key: 'Q', size: 12, disabled: o <= 0, col: '#3a2a34' });
        button(312, 550, 40, 24, '+', () => { state.oathSel = Math.min(avail, o + 1); sfx.click(); }, { key: 'E', size: 12, disabled: o >= avail, col: '#3a2a34', tip: o >= avail ? `Win with ${FIG[hid].name} on ${MODE_NAME[state.modeSel || 'normal']} at Oath ${o} to unlock Oath ${o + 1}` : '' });
        text(o ? `Oath ${o}: ${OATH_TEXT[o]}${o > 1 ? ' (and below)' : ''}` : avail ? 'No Oath. Tap + for a harder run' : 'Oaths unlock with a win', W / 2, 562, 9, o ? '#ff9a80' : '#a89880', 'center', true, false);
        reg(52, 550, 256, 24, null, o ? `Oath ${o}. ${oathList(o)}.` : 'Oaths are optional rules that make a run harder. Win at one Oath to unlock the next, up to 5, for each hero and mode.'); }
      const heroOpen = heroUnlocked(prof, state.sel);
      button(70, 582, 220, 36, heroOpen ? `Start ${MODE_NAME[state.modeSel || 'normal']}${state.oathSel ? ` Oath ${state.oathSel}` : ''}, ${FIG[HEROES[state.sel].id].name}` : 'Hero locked', () => { sfx.level(); startRun(state.sel); }, { size: 12, key: 'Enter', col: '#c4562a', disabled: !heroOpen });
      if (state.daily === todayKey()) text('Daily run: Normal, no Oath, today\'s seed', W / 2, 628, 9, '#8ae8ff');
      if (state.msg) { panel(20, 618, 320, 20, 'rgba(60,14,14,0.95)', '#c04030'); text(state.msg.s, W / 2, 628, 9, '#ffe0d0'); }
    },
  },
  play: {
    update(dt) {
      commonUpdate(dt);
      const md = state.mode;
      if (md === 'fight') fightUpdate(dt);
      else if (md === 'map') { const R = reachable(); navKeys(R.length); if (pressed('Enter') || pressed('Space')) enterNode(R[state.sel] || R[0]); }
      else if (md === 'reward') { for (let i = 0; i < 3; i++) if (pressed('Digit' + (i + 1))) chooseReward(i); navKeys(3); if (pressed('Enter') || pressed('Space')) chooseReward(state.sel); }
      else if (md === 'shop') { for (let i = 0; i < 3; i++) if (pressed('Digit' + (i + 1))) buyItem(i); if (pressed('KeyR')) reroll(); if (pressed('KeyH')) buyHeal(); if (pressed('KeyP')) buyPack(); if (pressed('KeyI')) buyRite(); if (pressed('Enter') || pressed('Space')) leaveShop(); }
      else if (md === 'pack') { for (let i = 0; i < 3; i++) if (pressed('Digit' + (i + 1))) packPick(i); if (pressed('Enter') || pressed('Escape')) packSkip(); }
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
        ctx.globalAlpha = Math.max(0, a); rect(0, 250, W, 62, 'rgba(8,4,10,0.88)'); rect(0, 250, W, 2, '#c08030'); rect(0, 310, W, 2, '#c08030');
        dtext(b.text, W / 2, 273, 20, '#ffcf70'); text(b.sub, W / 2, 296, 10, '#e8d0b0', 'center', true, false); ctx.globalAlpha = 1; }
      if (state.msg) { panel(20, 6, 320, 24, 'rgba(60,14,14,0.95)', '#c04030'); text(state.msg.s, W / 2, 18, 9, '#ffe0d0'); }
      if (state.levelsOpen) drawLevels();
      if (muted) text('Muted (M)', W - 6, H - 6, 8, '#a09080', 'right', true, false);
    },
  },
  over: {
    update(dt) { state.t += dt; if (pressed('KeyO')) endO(); else if (pressed('Enter') || pressed('KeyR')) againRun(); else if (pressed('KeyT') || pressed('Escape')) toTitle(); },
    draw() { scenes.play.draw(); endPanel('You have fallen', '#ff6a5a'); },
  },
  results: {
    update(dt) { state.t += dt; if (pressed('KeyO')) endO(); else if (pressed('Enter') || pressed('KeyR')) againRun(); else if (pressed('KeyT') || pressed('Escape')) toTitle(); },
    draw() { scenes.play.draw(); endPanel('Victory', '#ffd060'); },
  },
};
/** The end screen's O button: leave a name for a qualifying win, otherwise open the run's board. */
function endO() { const P = state.post; if (P && P.qualifies && !P.sent) postOnline(); else toWorld(state.endBoard || 'normal'); }
function endPanel(title, col) {
  const R = state.recap;
  rect(0, 0, W, H, 'rgba(6,2,8,0.72)'); panel(16, 96, 328, 460, 'rgba(18,10,16,0.96)', col);
  dtext(title, W / 2, 130, 26, col); para(state.gained, W / 2, 160, 290, 11, '#f0e0c8', 14, 'center');
  let y = 200;
  if (R && R.killer) {
    // How close it was: the killer's HP bar, left as it was when you fell.
    text(`${R.killer.name} had`, 32, y, 10, '#c8b498', 'left', true, false); text(`${fmt(R.killer.hp)} / ${fmt(R.killer.max)} HP left`, 328, y, 11, '#ff8a7a', 'right');
    bar(32, y + 10, 296, 10, R.killer.hp / R.killer.max, '#c02a2a');
    const pct = Math.round((1 - R.killer.hp / R.killer.max) * 100);
    text(pct >= 70 ? `So close: you took ${pct}% of its HP` : `You took ${pct}% of its HP`, W / 2, y + 34, 10, pct >= 70 ? '#ffd060' : '#e0d0b8');
    if (R.killer.boss && R.best > 0) {
      // Counts the boss's attacks: the throws you survived set the pace a win needed.
      const more = Math.ceil(R.killer.hp / R.best), need = R.killer.max / Math.max(1, R.throws);
      text(more <= 2 ? `You dealt ${fmt(R.dealt)} of ${fmt(R.killer.max)}. ${more} more throw${more > 1 ? 's' : ''} like your best would have won.`
        : `It needed about ${fmt(Math.round(need))} a throw; your best was ${fmt(R.best)} (${Math.round(R.best / need * 100)}%).`, W / 2, y + 50, 9, '#ffe0a0'); y += 16; }
    if (R.missing) { text(`Missing for your build: ${R.missing}`, W / 2, y + 50, 9, '#8ae8ff'); y += 16; }
    y += 50;
  }
  const rows = [['Hero', `${HEROES_NAME()} · ${MODE_NAME[state.lastRunMode || 'normal']}`], ['Maps cleared', String(state.mapIndex + (scene === 'results' ? 1 : 0)) + ' of ' + tune.mapCount], ['Monsters slain', String(state.kills)], ['Best throw', fmt(state.best)]];
  if (R) rows.push(['Build', R.family]);
  rows.forEach(([a, b], i) => { text(a, 32, y + i * 20, 10, '#c8b498', 'left', true, false); text(b, 328, y + i * 20, 10, '#ffe0a0', 'right'); });
  y += rows.length * 20 + 6;
  const its = R ? R.items : state.items.map(it => it.id);
  its.forEach((id, i) => { const x = 32 + i * 40; rect(x, y, 34, 34, '#0a060c'); rect(x + 2, y + 2, 30, 30, '#22181e'); drawItemIcon({ id }, x + 5, y + 5); reg(x, y, 34, 34, null, `${ITEM[id].name}: ${ITEM[id].desc()}`); });
  if (!its.length) text('No items', 32, y + 17, 10, '#6a6060', 'left', true, false);
  const S = state.final;
  if (S) {
    rankBadge(S.rank, 32, 438, 38);
    text('Score', 80, 448, 9, '#c8b498', 'left', true, false); text(fmt(S.total), 80, 466, 16, '#ffe0a0', 'left', true, true);
    text(S.best ? 'New best score!' : S.place ? `#${S.place} on your board` : 'Not in your top 10', 328, 448, 10, S.best ? '#ffd050' : S.place ? '#8ae8ff' : '#8a7a7a', 'right', true, false);
    if (S.mult !== 1) text(`x${S.mult.toFixed(2).replace(/0$/, '')} for mode and Oath`, 328, 466, 9, '#c8b498', 'right', true, false);
    reg(32, 436, 296, 42, null, `Rank ${S.rank}. ` + S.parts.filter(([, v]) => v).map(([k, v]) => `${k} ${fmt(v)}`).join(', ') + (S.mult !== 1 ? `; all times ${S.mult.toFixed(2)}` : '') + `. Ranks: C ${fmt(tune.rank_C)}, B ${fmt(tune.rank_B)}, A ${fmt(tune.rank_A)}, S ${fmt(tune.rank_S)}, SS ${fmt(tune.rank_SS)}.`);
  }
  button(32, 482, 296, 40, `Again: ${HEROES_NAME()}, ${MODE_NAME[state.lastRunMode || 'normal']}`, againRun, { key: 'Enter', size: 13, col: '#c4562a' });
  const P = state.post, naming = P && P.qualifies && !P.sent;
  button(32, 528, 144, 22, 'Title screen', toTitle, { key: 'T', size: 10, col: '#3a2a34' });
  button(184, 528, 144, 22, naming ? (P.sending ? 'Saving...' : 'Leave your name') : 'Leaderboard', endO,
    { key: 'O', size: 10, col: naming ? '#c4562a' : '#2a4a6a', disabled: !!(P && P.sending), tip: naming ? 'Your win beats the 10th best: put your name on the leaderboard' : `The top 10 wins on ${boardName(state.endBoard || 'normal')}` });
  if (P && P.result) { panel(16, 560, 328, 30, 'rgba(10,8,14,0.95)', P.sent ? '#4a9aff' : '#c08040'); para(P.result, W / 2, 572, 310, 9, P.sent ? '#a8d0ff' : '#ffd0a0', 11, 'center'); }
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
  const lx = m.lunge > 0 ? -Math.sin((0.45 - m.lunge) / 0.45 * Math.PI) * 40 : 0;
  const ly = m.lunge > 0 ? Math.sin((0.45 - m.lunge) / 0.45 * Math.PI) * 40 : 0;
  const x = MON_X - s.w + lx, y = MON_Y - s.h + bob + ly;
  for (let i = -s.w + 8; i < s.w - 8; i += 2) rect(MON_X + i, MON_Y + s.h - 4 + (fly ? 16 : 0), 2, 4, 'rgba(0,0,0,0.35)');
  if (m.dying) { const k = Math.min(1, m.dying / 0.7); ctx.globalAlpha = 1 - k; drawSprite(m.kind, x, y + k * 20, { flash: 1 }); ctx.globalAlpha = 1; return; }
  drawSprite(m.kind, x, y, { flash: m.flash * 3 });
  const bx = Math.min(W - 34, MON_X + s.w - 20), by = Math.max(112, MON_Y - s.h - 6), urgent = m.cd === 1;
  const pulse = urgent ? Math.round(Math.sin(state.t * 10)) * 2 : 0;
  chamfer(bx - 1 - pulse, by - 1 - pulse, 28 + pulse * 2, 28 + pulse * 2, 6); ctx.fillStyle = urgent ? '#b0242e' : '#3a2230'; ctx.fill();
  ctx.strokeStyle = urgent ? '#ff8a7a' : T.edge; ctx.lineWidth = 1; ctx.stroke();
  drawMask('claw', bx + 2, by + 3, 2, '#f0d0b0'); text(String(m.cd), bx + 21, by + 18, 13, '#fff', 'center', true, true);
  reg(bx, by, 26, 26, null, `Attacks in ${m.cd} throw${m.cd > 1 ? 's' : ''} for ${m.atk} damage. It attacks every ${m.cdMax} throws.`);
}
function drawFight() {
  const F = state.fight, m = F.mon;
  backdrop(state.t);
  drawMonster(m);
  drawHeroFigure(-18, 262);
  // monster HP and rules: top
  const rh = m.rules.length * 15;
  panel(6, 6, 348, 62 + rh);
  dtext(m.name, 16, 20, 15, m.boss ? '#ff8a6a' : m.elite ? '#ffb070' : T.bone, 'left');
  if (m.boss || m.elite) { const tag = m.boss ? 'Boss' : 'Big monster'; setFont(9, true); const tw = ctx.measureText(tag).width + 12; pill(344 - tw, 13, tw, 14, m.boss ? '#8a1f2a' : '#6a3a1e', tag, '#ffe0d0', 9); }
  else text(`${MAPS[state.mapIndex].name}, room ${state.node.r + 1}`, 344, 20, 8, '#a89880', 'right', true, false);
  bar(16, 32, 328, 12, m.hp / m.maxHp, '#d0303e', m.shownHp / m.maxHp);
  text(`${Math.max(0, Math.ceil(m.hp))} / ${m.maxHp}`, 338, 38.5, 9, '#fff', 'right', true, true);
  const urgent = m.cd === 1;
  text(urgent ? `Attacks after your next throw for ${m.atk}` : `Attacks in ${m.cd} throws for ${m.atk}`, 16, 56, 10, urgent ? '#ff7a6a' : '#e0c8a8', 'left', true, urgent);
  if (F.bounty) { const B = F.bounty;
    const lost = (B.id === 'swift' && F.throws >= tune.bountySwiftThrows) || (B.id === 'unhurt' && F.hits > 0) || (B.id === 'nodisc' && F.discs > 0);
    text(BOUNTY_TEXT[B.id](B), 344, 56, 8, lost ? '#6a6070' : '#8ae8ff', 'right', true, false);
    reg(200, 48, 144, 14, null, `${BOUNTY_TEXT[B.id](B)}. Prize: ${bountyPrize(B)}.${lost ? ' Missed this fight.' : ''}`); }
  const nulOn = has('nullstone') && F.throws === 0;
  m.rules.forEach((r, i) => {
    const y = 68 + i * 15;
    ctx.beginPath(); ctx.roundRect(16, y - 6, 328, 13, 3); ctx.fillStyle = nulOn ? 'rgba(120,120,140,0.12)' : 'rgba(255,138,61,0.12)'; ctx.fill();
    rect(16, y - 6, 2, 13, nulOn ? '#6a6a7a' : T.ember);
    text(RULES[r.id].name, 24, y + 0.5, 9, nulOn ? '#8a8a9a' : '#ffb27a', 'left', false, true);
    setFont(9, true); const nw = ctx.measureText(RULES[r.id].name).width;
    text(`${RULES[r.id].desc(r)}${nulOn ? ' (Nullstone)' : ''}`, 30 + nw, y + 0.5, 9, nulOn ? '#8a8a9a' : '#e8d8c0', 'left', false, false);
    reg(16, y - 6, 328, 13, null, `Monster rule. ${RULES[r.id].desc(r)}.`);
  });
  // preview
  const PY = 418;
  panel(6, PY, 348, 36);
  const selCards = F.sel.map(i => F.slots[i]);
  const scoreLine = (pts, mult, right, rc) => {
    let xr = 344; if (right) { text(right, xr, PY + 18, 12, rc, 'right', true, true); setFont(12, true); xr -= ctx.measureText(right).width + 10; }
    setFont(12, true); const mt = fmt(mult), pt = String(Math.round(pts));
    const mw = ctx.measureText(mt).width + 12, pw = ctx.measureText(pt).width + 12;
    pill(xr - mw, PY + 10, mw, 16, '#c42f3d', mt); text('×', xr - mw - 7, PY + 18.5, 11, T.muted, 'center', false, true);
    pill(xr - mw - 14 - pw, PY + 10, pw, 16, T.mana, pt, '#0b1a26');
  };
  if (F.phase === 'resolve' || F.phase === 'dead') {
    const d = F.disp; dtext(d.name, 16, PY + 18, 12, T.bone, 'left');
    scoreLine(d.pts, d.mult, d.dmg !== null ? `= ${d.dmg}` : '', T.gold);
  } else if (selCards.length) {
    const p = scoreThrow(selCards, true); const lv = state.levels[p.ev.type];
    const hidden = selCards.some(c => c.fog);
    dtext(HAND_NAME[p.ev.type], 16, PY + 12, 12, '#ffe0a0', 'left');
    text(`Lv${lv}, ${p.scoring.length} card${p.scoring.length > 1 ? 's' : ''} score`, 16, PY + 27, 8, T.muted, 'left', false, false);
    const last = p.steps[p.steps.length - 1];
    scoreLine(last.pts, last.mult, hidden ? '≈ ?' : `≈ ${p.dmg}`, T.gold);
  } else para(state.tut ? 'Tap cards to raise up to 5 above your hand. Only cards that make the hand deal damage.' : 'Raise up to 5 cards. Throw them, or discard and draw new ones.', W / 2, PY + (state.tut ? 12 : 18), 330, 9, '#c8b498', 12, 'center');
  if (F.tipT > 0) text(F.tip, W / 2, PY - 10, 10, '#ff9a80', 'center', true, true);
  const can = F.phase === 'choose' && !busy();
  button(6, 460, 92, 36, `Discard ${F.disc}`, doDiscard, { key: 'D', disabled: !can || !F.disc || !F.sel.length, col: '#3a3f66', size: 12, tip: `Throw away the raised cards and draw new ones. ${F.disc} left this fight; the monster does not act.` });
  const greedyBad = hasRule('greedy') && !(has('nullstone') && F.throws === 0) && F.sel.length && F.sel.length !== 5;
  for (let k = 0; k < tune.riteSlots && k < 2; k++) { const id = state.rites[k], x = 102 + k * 48;
    if (id) { button(x, 460, 44, 36, RITE[id].name, () => castRite(k), { key: k ? 'W' : 'Q', disabled: !can, col: '#2a2236', size: 8, tip: riteTip(id) }); rect(x + 4, 462, 36, 2, RITE[id].col); }
    else { rect(x, 460, 44, 36, 'rgba(20,14,24,0.7)'); text('Rite', x + 22, 478, 8, '#4a4050'); reg(x, 460, 44, 36, null, 'An empty Rite slot. The shop sells Rites.'); } }
  button(198, 460, 156, 36, greedyBad ? 'Greedy: throw 5' : 'Throw', doThrow, { key: 'Space', disabled: !can || !F.sel.length || greedyBad, col: '#c4562a', size: 14, tip: 'Throw the raised cards at the monster. Its countdown ticks after every throw.' });
  // hand row
  const n = F.slots.length;
  chamfer(6, HY - 6, 348, 60, 6); ctx.fillStyle = 'rgba(10,7,14,0.72)'; ctx.fill(); ctx.strokeStyle = '#2c2330'; ctx.lineWidth = 1; ctx.stroke();
  ctx.save(); ctx.setLineDash([2, 2]); ctx.strokeStyle = 'rgba(239,228,204,0.2)';
  for (let i = 0; i < n; i++) if (!F.slots[i] || F.sel.includes(i)) { const p = slotPos(i, n); ctx.beginPath(); ctx.roundRect(p.x + 0.5, p.y + 0.5, CW - 1, CH - 1, 2); ctx.stroke(); }
  ctx.restore();
  F.slots.forEach((c, i) => { if (!c || F.sel.includes(i)) return; drawCard(c, c.x, c.y, { rot: c.rot }); reg(c.x, c.y, CW, CH, () => toggleCard(i), cardTip(c)); });
  // the raised arc above the hero's hand
  if (F.sel.length) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(ARC_X + 17, ARC_Y + 30, 4, ARC_X + 17, ARC_Y + 30, 100); g.addColorStop(0, 'rgba(255,170,70,0.25)'); g.addColorStop(1, 'rgba(255,120,40,0)'); ctx.fillStyle = g; ctx.fillRect(ARC_X - 110, ARC_Y - 80, 260, 220); ctx.restore(); }
  F.sel.forEach((i, k) => { const c = F.slots[i]; if (!c) return; const bobY = Math.sin(state.t * 3 + k) * 1.5; drawCard(c, c.x, c.y + bobY, { rot: c.rot, glow: true }); reg(c.x, c.y, CW, CH, () => toggleCard(i), cardTip(c)); });
  F.air.forEach(a => {
    if (a.mode === 'hang' || a.mode === 'fly') drawCard(a.c, a.c.x, a.c.y, { rot: a.c.rot, glow: true, glowCol: a.scoring ? '#ffd060' : '#8a8a9a', dim: a.mode === 'fly' && !a.scoring });
    else if (a.mode === 'fizzle') drawCard(a.c, a.c.x, a.c.y, { rot: a.c.rot, alpha: 1 - a.t / 0.45, dim: true });
    else if (a.mode === 'burn') drawCard(a.c, a.c.x, a.c.y, { alpha: 1 - a.t / 0.45, tint: `rgba(255,110,30,${Math.min(0.8, a.t * 2)})` });
  });
  drawStatusPanel(false, F);
}
function drawLevels() {
  panel(20, 150, 320, 230, 'rgba(10,8,14,0.97)', '#c08030');
  dtext('Hand levels', W / 2, 168, 14, '#ffcf70');
  HAND_IDS.forEach((id, i) => { const y = 190 + i * 17, lv = state.levels[id], hb = heroBonus(id);
    text(HAND_NAME[id], 32, y, 10, '#f0e0c8', 'left', true, false); text(`Lv${lv}`, 170, y, 10, '#ffe0a0', 'right');
    text(`${handPts(id, lv)} + cards  x  ${handMult(id, lv) + hb}${hb ? '*' : ''}`, 328, y, 9, '#c8b498', 'right', true, false); });
  text('* includes your hero bonus. Tap to close', W / 2, 366, 8, '#a89880', 'center', true, false);
  reg(20, 150, 320, 230, () => { state.levelsOpen = false; });
}

// ---- Drawing: map ----------------------------------------------------------------------
function drawMap() {
  const M = state.map; backdrop(state.t, 0.6);
  // top: hero, name, map
  panel(6, 6, 348, 58);
  ctx.save(); ctx.beginPath(); ctx.rect(8, 8, 60, 54); ctx.clip(); drawSprite(state.hero.id, -22, -30); ctx.restore();
  dtext(HEROES_NAME(), 76, 20, 13, '#ffe0a0', 'left');
  text(`${state.hero.ability}: ${state.hero.desc()}`, 76, 36, 8, '#d8c0e8', 'left', true, false);
  dtext(MAPS[state.mapIndex].name, 344, 52, 11, '#ffcf70', 'right'); text(`Map ${state.mapIndex + 1} of ${tune.mapCount}`, 76, 52, 9, '#c8b498', 'left', true, false);
  panel(6, 70, 348, 490, 'rgba(26,24,32,0.82)', '#3a3440');
  { const bk = ENGINE_MAPS[state.mapIndex].boss, bRules = (run && run.map.bossRules) || BOSS_RULES[bk], rules = bRules.map(id => RULES[id].name).join(', ');
    text(`Boss: ${FIG[bk].name} · ${rules}`, W / 2, 84, 9, '#ff9a80', 'center', true, false);
    if (run) { const B = bossCheck(tune, run), ok = B.best >= B.need, close = B.best >= B.need / 2;
      const col = ok ? '#5ac85a' : close ? '#e0b030' : '#e04030';
      text(`${fmt(B.hp)} HP · needs about ${fmt(B.need)} a throw · your best ${fmt(B.best)}`, W / 2, 97, 8, col, 'center', true, false);
      rect(70, 103, 220, 4, '#1a1220'); rect(70, 103, Math.round(220 * Math.min(1, B.best / B.need)), 4, col);
      reg(70, 90, 220, 18, null, `Boss check: the boss has ${fmt(B.hp)} HP, hits for ${B.atk}${B.cd < B.cdMax ? ' at once and then' : ''} every ${B.cdMax} throws, and you survive about ${B.throws} throws at ${state.hp} HP, so a throw needs about ${fmt(B.need)}. Your best throw so far is ${fmt(B.best)}. Green: ready. Amber: halfway. Red: build more.`); }
    reg(6, 74, 348, 20, null, `The boss of this map, ${FIG[bk].name}, has: ` + bRules.map(id => `${RULES[id].name} (${typeof RULES[id].desc === 'function' ? RULES[id].desc({ v: tune.armorBase + tune.armorPerMap * state.mapIndex, suit: 'S' }) : RULES[id].desc || ''})`).join('; ')); }
  const R = reachable(); const pulse = (Math.sin(state.t * 5) + 1) / 2;
  ctx.save(); ctx.setLineDash([2, 4]); ctx.lineWidth = 2;
  M.nodes.forEach(n => n.next.forEach(id => { const b = M.nodes[id]; const lit = n.visited && (b.visited || (state.node === n));
    ctx.strokeStyle = lit ? '#e0a050' : 'rgba(200,170,140,0.35)'; ctx.beginPath(); ctx.moveTo(n.x, n.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }));
  ctx.restore();
  M.nodes.forEach(n => {
    const info = ROOM_INFO[n.type], can = R.includes(n), sel = can && R[state.sel] === n;
    const rad = n.type === 'boss' ? 17 : 13;
    if (can) { rect(n.x - rad - 3, n.y - rad - 3, (rad + 3) * 2, (rad + 3) * 2, `rgba(255,190,80,${0.2 + pulse * 0.35})`); }
    ctx.fillStyle = '#0a060c'; ctx.beginPath(); ctx.arc(n.x, n.y, rad + 2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = n.visited ? '#3a3238' : info.col; ctx.beginPath(); ctx.arc(n.x, n.y, rad, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#1a1418'; ctx.beginPath(); ctx.arc(n.x, n.y, rad - 3, 0, Math.PI * 2); ctx.fill();
    const s = n.type === 'boss' ? 3 : 2; drawMask(info.icon, n.x - 3.5 * s, n.y - 3.5 * s, s, n.visited ? '#6a6068' : info.col, n.visited ? '#4a4048' : '#fff0c0');
    if (n.rules && !n.visited) n.rules.forEach((id, k) => { const px = n.x + rad - 4 + k * 9, py = n.y - rad + 1;
      ctx.beginPath(); ctx.arc(px, py, 5, 0, Math.PI * 2); ctx.fillStyle = '#3a1a10'; ctx.fill(); ctx.strokeStyle = '#ff9a5a'; ctx.lineWidth = 1; ctx.stroke();
      text(RULES[id].name[0], px, py + 0.5, 7, '#ffd0a0', 'center', false, true); });
    if (sel) { rect(n.x - rad - 4, n.y + rad + 4, (rad + 4) * 2, 2, '#ffe070'); }
    if (state.node === n) { rect(n.x - 3, n.y - rad - 10, 6, 6, '#ffe070'); rect(n.x - 1, n.y - rad - 4, 2, 2, '#ffe070'); }
    reg(n.x - rad - 4, n.y - rad - 4, rad * 2 + 8, rad * 2 + 8, can ? () => enterNode(n) : null, `${n.type === 'elite' && n.r === tune.gateRow ? 'Gate (carries a boss rule; pays a free hand level)' : info.name}${n.rules && !n.visited ? `. Rules: ${n.rules.map(id => RULES[id].name).join(', ')}` : ''}${can ? '. Tap to enter' : n.visited ? ' (visited)' : ''}`);
  });
  text('Tap a lit room', W / 2, 551, 9, '#c8b498', 'center', true, false);
  drawStatusPanel(false, null);
}

// ---- Drawing: reward, shop and rooms ---------------------------------------------------
function optionPanel(i, x, y, w, h, title, draw, act, key, o = {}) {
  const on = !o.disabled && (hot(x, y, w, h) && pointerKind === 'mouse' || state.sel === i && o.kb);
  panel(x, y, w, h, on ? 'rgba(58,34,26,0.96)' : 'rgba(18,13,22,0.94)', on ? '#e0a040' : o.edge || '#4a3630');
  dtext(title, o.titleX !== undefined ? x + o.titleX : x + w / 2, y + 15, 12, o.disabled ? '#7a7070' : '#ffe0a0', o.titleX !== undefined ? 'left' : 'center'); if (key) keyChip(key, x + w - 6, y + 13);
  draw(x, y, w, h);
  if (!o.disabled) reg(x, y, w, h, act, o.tip);
}
function roomHeader(t, sub) { dtext(t, W / 2, 26, 20, '#ffcf70'); if (sub) para(sub, W / 2, 48, 320, 10, '#e0d0b8', 13, 'center'); }
/** An item offer as a wide row: icon left, name, rarity and text, price on the right. */
function itemRow(i, y, it, priceText, priceCol, act) {
  optionPanel(i, 12, y, 336, 96, it.name, (X, Y) => {
    drawMask(it.sh, X + 14, Y + 30, 4, it.c[0], it.c[1]);
    text(RAR[it.rar], X + 96, Y + 30, 8, RAR_COL[it.rar], 'left', true, false);
    para(it.desc(), X + 96, Y + 46, 170, 9, '#e8dcc4', 12, 'left');
    text(priceText, X + 324, Y + 72, 14, priceCol, 'right');
  }, act, String(i + 1), { edge: RAR_COL[it.rar], titleX: 96 });
}
function drawRoom() {
  backdrop(state.t, 0.6);
  const md = state.mode;
  if (md === 'reward') {
    const Rw = state.reward;
    roomHeader('Victory', 'Gold earned, and one hand grows stronger');
    let gy = 78; Rw.lines.forEach(([a, v]) => { text(a, 70, gy, 10, '#e0d0b8', 'left', true, false); text(`+$${v}`, 290, gy, 10, '#ffd050', 'right'); gy += 15; });
    text('Level up a hand:', W / 2, gy + 14, 12, '#f0e0c8');
    Rw.hands.forEach((id, i) => { const y = gy + 32 + i * 100, lv = state.levels[id];
      optionPanel(i, 12, y, 336, 90, HAND_NAME[id], (X, Y) => {
        text(`Lv${lv}  >  Lv${lv + 1}`, X + 168, Y + 38, 12, '#fff');
        text(`Points +${tune[`h_${id}_lvpts`]}`, X + 110, Y + 58, 11, '#7ac8ff'); text(`Mult +${tune[`h_${id}_lvmult`]}`, X + 226, Y + 58, 11, '#ff6a5a');
        text(`now ${handPts(id, lv)} + cards x ${handMult(id, lv) + heroBonus(id)}`, X + 168, Y + 76, 8, '#a89880', 'center', true, false);
      }, () => chooseReward(i), String(i + 1), { kb: true, tip: `Level ${HAND_NAME[id]} up` });
    });
    drawStatusPanel(false, null);
  } else if (md === 'shop') {
    const S = state.shop;
    roomHeader('Bone Market', 'Spend gold on items, a reroll or healing');
    S.offers.forEach((it, i) => { const y = 70 + i * 104;
      if (!it) { panel(12, y, 336, 96, 'rgba(18,13,22,0.6)'); text('Sold', W / 2, y + 48, 12, '#6a6060'); return; }
      const cost = itemCost(it);
      itemRow(i, y, it, `$${cost}`, state.gold >= cost ? '#ffd050' : '#a05040', () => buyItem(i));
    });
    button(12, 386, 164, 36, `Reroll  $${S.reroll}`, reroll, { key: 'R', col: '#3a3f66', size: 12, tip: 'New items. The price rises each time in this shop.' });
    button(184, 386, 164, 36, `Heal +${tune.healAmount}  $${S.heal}`, buyHeal, { key: 'H', col: '#2f6a3a', size: 12, tip: `Restore ${tune.healAmount} HP` });
    const P = S.pack;
    const RO = S.rite;
    if (RO) button(184, 430, 164, 40, RO.sold ? 'Rite: bought' : `${RITE[RO.id].name} Rite  $${RO.cost}`, RO.sold ? null : buyRite,
      { key: 'I', col: RO.sold ? '#2a2430' : '#2a4a5a', size: 11, disabled: RO.sold || state.gold < RO.cost || state.rites.length >= tune.riteSlots,
        tip: `${riteTip(RO.id)} One use, cast in a fight. You hold ${state.rites.length} of ${tune.riteSlots}.` });
    button(12, 430, RO ? 164 : 336, 40, P.sold ? 'Pack: opened' : `Card Pack  $${P.cost}`, P.sold ? null : buyPack,
      { key: 'P', col: P.sold ? '#2a2430' : '#5a2a6a', size: 13, disabled: P.sold || state.gold < P.cost,
        tip: `Open ${tune.packSize} cards and keep one. Common ${100 - tune.packRareChance - tune.packUncommonChance}%, Uncommon ${tune.packUncommonChance}%, Rare ${tune.packRareChance}%. Rare packs always hold upgraded cards and can hold Resonant ones.` });
    button(12, 478, 336, 40, S.nextMap ? 'Descend deeper' : 'Back to the map', leaveShop, { key: 'Enter', size: 13 });
    drawStatusPanel(true, null);
  } else if (md === 'pack') {
    const K = state.pack, rn = RAR[K.rarity];
    roomHeader(`${rn} Card Pack`, 'Keep one card for your deck, or skip');
    const glowT = state.t - (state.packT ?? -99);
    if (K.rarity > 0 && glowT < PACK_REVEAL + 1) { ctx.save(); ctx.globalAlpha = Math.max(0, 0.5 - Math.abs(glowT - PACK_REVEAL) * 0.6); rect(0, 120, W, 160, RAR_COL[K.rarity]); ctx.restore(); }
    K.cards.forEach((c, i) => {
      const p = drawPackCard(c, i, K.rarity), up = packRevealed(i);
      if (up) {
        text(`${rankLabel(c.r)} ${SUIT_NAME[c.s]}`, p.x + PACK_W / 2, p.y + PACK_H + 16, 10, '#fff');
        text(c.enh ? ENH[c.enh].name : 'Plain', p.x + PACK_W / 2, p.y + PACK_H + 32, 10, c.enh ? ENH[c.enh].col : '#a89880');
        button(p.x - 4, p.y + PACK_H + 44, PACK_W + 8, 32, 'Keep', () => packPick(i), { key: String(i + 1), size: 11 });
        reg(p.x, p.y, PACK_W, PACK_H, () => packPick(i), cardTip(c));
      }
    });
    if (packRevealed(K.cards.length - 1)) {
      const enhs = [...new Set(K.cards.filter(c => c.enh).map(c => c.enh))];
      enhs.forEach((id, k) => para(`${ENH[id].name}: ${ENH[id].desc()}`, 24, 400 + k * 18, 312, 9, ENH[id].col, 11));
    }
    button(70, 478, 220, 40, 'Skip', packSkip, { key: 'Enter', col: '#4a3038', size: 13 });
    drawStatusPanel(false, null);
  } else if (md === 'camp') {
    const C = state.camp;
    roomHeader('Campfire', C.choices ? 'Train: pick a hand to level up' : 'Rest, or train a hand');
    if (!C.choices) {
      optionPanel(0, 12, 80, 336, 130, 'Rest', (X, Y) => { drawMask('heal', X + 150, Y + 36, 5, '#e0a030', '#fff0c0'); text(`Heal ${tune.restHealPct}% HP`, X + 168, Y + 112, 11, '#70e070'); }, campRest, '1');
      optionPanel(1, 12, 222, 336, 130, 'Train', (X, Y) => { drawMask('fight', X + 150, Y + 36, 5, '#c8642a', '#fff0c0'); text('Level up a hand', X + 168, Y + 112, 11, '#ffe0a0'); }, campTrain, '2');
    } else C.choices.forEach((id, i) => { const lv = state.levels[id];
      optionPanel(i, 12, 80 + i * 100, 336, 90, HAND_NAME[id], (X, Y) => { text(`Lv${lv}  >  Lv${lv + 1}`, X + 168, Y + 42, 12, '#fff'); text(`+${tune[`h_${id}_lvpts`]} points  +${tune[`h_${id}_lvmult`]} Mult`, X + 168, Y + 66, 10, '#ffb070'); }, () => campPick(i), String(i + 1)); });
    drawStatusPanel(false, null);
  } else if (md === 'relic') {
    roomHeader('Reliquary', 'Take one artifact for free');
    state.relic.offers.forEach((it, i) => itemRow(i, 70 + i * 104, it, 'Free', '#70e070', () => relicPick(i)));
    button(12, 392, 336, 40, 'Leave it', toMap, { key: 'Enter', col: '#4a3038', size: 13 });
    drawStatusPanel(true, null);
  } else if (md === 'cache') {
    roomHeader('Treasure', 'A forgotten hoard');
    drawMask('gold', W / 2 - 28, 150, 8, '#c8901a', '#ffd050'); text(`+$${state.cache.g}`, W / 2, 240, 22, '#ffd050');
    button(70, 290, 220, 40, 'Take it', toMap, { key: 'Enter', size: 13 });
    drawStatusPanel(false, null);
  } else if (md === 'altar') {
    const A = state.altar;
    if (A.picking) {
      roomHeader('Card Altar', `Tap a card to remove it for $${tune.altarRemoveCost}`);
      const sorted = state.deck.slice().sort((a, b) => SUITS.indexOf(a.s) - SUITS.indexOf(b.s) || a.r - b.r);
      sorted.forEach((c, i) => { const col = i % 8, row = Math.floor(i / 8); const x = 12 + col * 42, y = 66 + row * 52; if (y > 520) return;
        drawCard(c, x, y); reg(x, y, CW, CH, () => altarRemove(c), cardTip(c) + '. Tap to remove it.'); });
      button(70, 588, 220, 38, 'Back', () => { A.picking = false; }, { key: 'Esc', col: '#4a3038', size: 13 });
    } else {
      roomHeader('Card Altar', `Change your deck for gold. Deck: ${state.deck.length} cards`);
      A.offers.forEach((o, i) => { const y = 70 + i * 92;
        const title = o.kind === 'add' ? 'Add a card' : o.kind === 'enh' ? `${ENH[o.enh].name}` : 'Remove a card';
        optionPanel(i, 12, y, 336, 86, o.done ? 'Done' : title, (X, Y) => {
          if (o.kind === 'add') { drawCard(o.card, X + 14, Y + 26); text(o.card.enh ? ENH[o.card.enh].name : 'Plain', X + 64, Y + 40, 9, o.card.enh ? ENH[o.card.enh].col : '#c8b498', 'left'); para(o.card.enh ? ENH[o.card.enh].desc() : 'A new card for your deck', X + 64, Y + 56, 200, 9, '#e0d4c0', 11); }
          else if (o.kind === 'enh') { drawCard(o.card, X + 10, Y + 26); text('>', X + 52, Y + 50, 12, '#fff'); drawCard({ ...o.card, enh: o.enh, fog: false }, X + 60, Y + 26); para(ENH[o.enh].desc(), X + 104, Y + 44, 160, 9, '#e0d4c0', 11); }
          else { drawMask('altar', X + 14, Y + 30, 4, '#4aa0d0', '#e8dcc4'); para('Pick any card to remove. A leaner deck draws your best hands more often.', X + 64, Y + 40, 200, 9, '#e0d4c0', 11); }
          text(o.done ? '' : `$${o.cost}`, X + 324, Y + 70, 13, state.gold >= o.cost ? '#ffd050' : '#a05040', 'right');
        }, () => altarBuy(i), String(i + 1), { disabled: o.done, titleX: 64 });
      });
      button(12, 442, 336, 40, 'Leave', toMap, { key: 'Enter', col: '#4a3038', size: 13 });
    }
    if (!A.picking) drawStatusPanel(false, null);
  }
}

// ---- Loop: fixed step, frame time clamped ---------------------------------------------
function step() {
  if (pressed('KeyM')) { setMuted(!muted); hit.delete('KeyM'); }
  if (pressed('KeyN')) { setMusic(!music.on); hit.delete('KeyN'); }
  if (clicks.length && scene === 'play' && tasks.length && tasks[tasks.length - 1].at - animT > 0.3) {
    // Tap to skip: play every pending step of the animation now.
    clicks.length = 0; animT = tasks[tasks.length - 1].at;
  }
  if (clicks.length) { const c = clicks.shift(); clicks.length = 0;
    for (let i = ui.length - 1; i >= 0; i--) { const b = ui[i]; if (c.x >= b.x && c.x < b.x + b.w && c.y >= b.y && c.y < b.y + b.h) { if (b.act) { b.act(); ui = []; } break; } } }
  if (state && state.trans && (state.trans.t += STEP) > state.trans.dur) state.trans = null;
  if (state && state.flash && (state.flash.t -= STEP) <= 0) state.flash = null;
  if (scene !== 'play') musicTick();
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
  clear('#07050a'); scenes[scene].draw();
  if (state && state.flash) { ctx.save(); ctx.globalAlpha = 0.45 * state.flash.t / state.flash.dur; rect(0, 0, W, H, state.flash.col); ctx.restore(); }
  drawTransition(); drawTooltip();
  if (crt) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(crt, 0, 0); ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0); }
}
function frame() { tick(); requestAnimationFrame(frame); }
function timer() { if (document.visibilityState === 'visible' && clock.now() - last > 0.1) tick(); }

// ---- What a check can read and drive (?manual=1 stops the loop; players never see it) ----
install({
  get run() { return run; },
  get scene() { return scene; },
  get state() { return state; },
  press(code) { hit.add(code); },
  hold(code, on) { on ? down.add(code) : down.delete(code); },
  get events() { return events; },
  step(n = 1, draw = true, alpha = 1) {
    for (let i = 0; i < n; i++) step();
    if (draw) { ALPHA = alpha; drawFrame(); }
  },
});

fit();
reset();
scene = params.get('scene') || 'title';
last = clock.now();
if (manual) drawFrame();
else { requestAnimationFrame(frame); setInterval(timer, 50); }

try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch { /* not offered */ }
