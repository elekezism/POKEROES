// @ts-nocheck -- the scenes, drawing and run state are still untyped (Loose); round 1 of
// docs/designs/rulebreaker-phone-overhaul.md moves the rules into src/game/ with real types.
import '../assets/backdrop.js';
import { CONFIG, tune } from './config';
import { params, manual, clock, seedFrom, audioContext, install } from './hook';
import { HAND_IDS, HAND_NAME, rankLabel, cardPts, isFace, fmt, handMult as handMultOf, handPts as handPtsOf, upsOf, isUp } from './game/hands';
import { HEROES as ENGINE_HEROES, ITEM_IDS as ENGINE_ITEM_IDS, ITEM_RARITY as ENGINE_ITEM_RARITY, SUITS as ENGINE_SUITS, MAPS as ENGINE_MAPS, WORLD, worldLinks, worldTop, BOSS_RULES, CODEX_LOCKED, CHARM_IDS, CHARM_RARITY, ACH_ITEMS, COPYABLE } from './game/data';
import { FAMILIES, assembled } from './game/families';
import { bossCheck, runScore, itemSlots as engineItemSlots, newRun as engineNewRun, step as engineStep, reachable as engineReachable, scoreThrow as engineScoreThrow, heroBonus as engineHeroBonus, itemCost as engineItemCost, shopPrice as engineShopPrice, riteSlots as engineRiteSlots, sellValue as engineSellValue, altarPrice as engineAltarPrice, freeDiscard as engineFreeDiscard, forgePrice as engineForgePrice, fuseProblem as engineFuseProblem } from './game/engine';
import { hashSeed } from './game/rng';
import { CAST, frameCount, renderFrame } from './art/cast';
import { LEADERBOARD_URL, POST_WHY } from './online';
import { IN_APP, PRIVACY_URL, buzz, safeArea, store } from './native';
import seraphSheetUrl from '../assets/boss-seraph-sheet.png';
import wardenArt from '../assets/boss-warden.png';
import matronArt from '../assets/boss-matron.png';
import drownedArt from '../assets/boss-drowned.png';
import colossusArt from '../assets/boss-colossus.png';
import wyrmArt from '../assets/boss-wyrm.png';
import pitbossArt from '../assets/boss-pitboss.png';
import jesterArt from '../assets/boss-jester.png';
import croupierArt from '../assets/boss-croupier.png';
import abbessArt from '../assets/boss-abbess.png';
// The game: the one-shot's script, carried over as it was. The grow step splits it
// by what the code does and moves it to TypeScript.

'use strict';
// POKEROES (first called Rulebreaker Bosses): throw poker hands at dungeon monsters; each monster breaks one poker rule.
// Art is drawn in code at half resolution (one art pixel = 2 logical pixels), CRT scanlines on top.

// ---- Built to be checked ----------------------------------------------------------------
const STEP = 1 / 60;
const W = 360, H = 640;          // logical size; art pixels are 2x2 logical pixels
const PIXEL = true;
const FONT = "'Palatino Linotype','Book Antiqua',Georgia,serif";
const TITLE = 'POKEROES';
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
  const in_ = safeArea(), availW = innerWidth - in_.left - in_.right, availH = innerHeight - in_.top - in_.bottom;
  const k = Math.min(availW / W, availH / H);
  const s = k >= 2 ? Math.floor(k) : k; // phones fit exactly; big screens scale by whole numbers
  const r = s * (devicePixelRatio || 1);
  SCALE = r;
  canvas.width = Math.round(W * r); canvas.height = Math.round(H * r);
  canvas.style.width = Math.round(W * s) + 'px'; canvas.style.height = Math.round(H * s) + 'px';
  canvas.style.marginTop = in_.top + Math.max(0, Math.floor((availH - H * s) / 2)) + 'px';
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
canvas.addEventListener('pointerup', () => {
  startAudio(); // iPhones allow sound from the end of a touch, not its start
  if (pressing) { pressing = false; if (clock.now() - pressAt < 0.4) clicks.push(pressPos); }
});
canvas.addEventListener('pointercancel', () => { pressing = false; });
canvas.addEventListener('pointermove', e => { const p = toLogical(e); mouse.x = p.x; mouse.y = p.y; });
addEventListener('blur', () => down.clear());

// ---- Audio: Web Audio, started on first input, mute on M ----------------------------------
let audio = null, muted = (() => { try { return store.getItem('rb.muted') === 'on'; } catch { return false; } })(), noiseBuf = null;
function startAudio() {
  if (!audio) {
    const ac = audioContext();
    const out = ac.createGain(); out.gain.value = muted ? 0 : tune.volume;
    out.connect(ac.destination); audio = { ac, out };
    noiseBuf = ac.createBuffer(1, ac.sampleRate * 0.5, ac.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = vr() * 2 - 1;
  }
  if (audio.ac.state !== 'running') audio.ac.resume();
}
// Music (round 15): each map has its own scale, tempo and arpeggio; a boss fight drops the bass an
// octave and plays faster; a build payoff lifts the tempo for the rest of the fight. N toggles it.
const MUSIC = [
  { root: 110, scale: [0, 3, 5, 7, 10], bpm: 92, arp: [0, 2, 4, 2, 1, 3, 4, 3] },    // map 1: minor pentatonic
  { root: 82.41, scale: [0, 1, 3, 5, 7, 8, 10], bpm: 100, arp: [0, 4, 2, 5, 1, 4, 6, 4] }, // map 2: phrygian
  { root: 73.42, scale: [0, 2, 3, 5, 7, 8, 11], bpm: 108, arp: [0, 2, 4, 6, 4, 2, 5, 3] }, // map 3: harmonic minor
];
let music = { on: (() => { try { return store.getItem('rb.music') !== 'off'; } catch { return true; } })(), next: 0, step: 0, gain: null, lift: 1 };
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
function setMusic(on) { music.on = on; try { store.setItem('rb.music', on ? 'on' : 'off'); } catch { /* fine */ } }
function setMuted(m) { if (m !== muted) { try { store.setItem('rb.muted', m ? 'on' : 'off'); } catch { /* fine */ } } muted = m; if (audio) audio.out.gain.value = m ? 0 : tune.volume; }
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

// ---- Pixel art helpers ----
function mk(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
/** A figure's art filled with one colour (made once per colour and kept), for locked heroes. Canvas filters are not used: Safari ignores them. */
function shadeOf(o, col) { const m = o.shades || (o.shades = {}); return m[col] || (m[col] = silhouette(o.img, col)); }
function silhouette(c, col) { const s = mk(c.width, c.height); const g = s.getContext('2d'); g.drawImage(c, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, s.width, s.height); return s; }
const SK = '#e0b088';

// ---- The cast: heroes and monsters drawn by src/art/cast.ts (round 24) ----
/** Names of the heroes and monsters, by id. */
const FIG = Object.fromEntries(Object.entries(CAST).map(([k, d]) => [k, { name: d.name }]));
/** Screen pixels per art pixel: every figure is drawn with the same size of pixel. */
const CAST_K = 5;
const CAST_ART = {};
/** One frame of a character as canvases (plain, white and red flash), made once and kept. */
function castFrame(id, anim, f) {
  const key = `${id}/${anim}/${f}`; if (CAST_ART[key]) return CAST_ART[key];
  const fr = renderFrame(id, anim, f), c = mk(fr.w, fr.h);
  c.getContext('2d').putImageData(new ImageData(fr.data, fr.w, fr.h), 0, 0);
  let top = fr.h;
  for (let i = 3; i < fr.data.length; i += 4) if (fr.data[i]) { top = Math.floor((i >> 2) / fr.w); break; }
  return CAST_ART[key] = { img: c, white: silhouette(c, '#ffffff'), red: silhouette(c, '#ff3030'), w: fr.w, h: fr.h, ax: fr.ax, ay: fr.ay, top };
}
/** Painted, animated sprite sheets that take the place of a figure's drawn frames once loaded.
 *  The Seraph of Eyes is the user's own art (assets/provenance.yaml): 30 frames looping at fps,
 *  packed cols across; unit is the size of one sheet pixel in drawn-art pixels; ax, ay is its feet.
 *  The drawn figure in src/art/bosses31.ts stays as its stand-in until the sheet has loaded. */
const SHEETS = { voiddealer: { url: seraphSheetUrl, n: 30, cols: 6, fw: 403, fh: 298, ax: 201, ay: 302, unit: 0.115, fps: 10, introK: 7.3 } };
/** The other nine bosses are the user's painted stills (assets/provenance.yaml, tools/boss-cut.py):
 *  [url, width, height, floats]. Each is fitted to 48 x 36 drawn-art pixels in a fight and to
 *  340 x 260 logical pixels on its intro; a floating one hovers, a standing one breathes. */
const PAINTED = {
  warden: [wardenArt, 317, 295], matron: [matronArt, 377, 242], drowned: [drownedArt, 267, 287],
  colossus: [colossusArt, 280, 262], wyrm: [wyrmArt, 275, 289], pitboss: [pitbossArt, 354, 251, true],
  jester: [jesterArt, 279, 274], croupier: [croupierArt, 214, 264, true], abbess: [abbessArt, 269, 263, true],
};
for (const [id, [url, fw, fh, float]] of Object.entries(PAINTED)) {
  const unit = Math.min(48 / fw, 36 / fh);
  SHEETS[id] = { url, n: 1, cols: 1, fw, fh, ax: fw / 2, ay: fh * (float ? 1.12 : 1.01), unit, fps: 1, float, introK: Math.min(340 / fw, 260 / fh) / unit };
}
/** The pixel size a boss is drawn at on its intro: its painted art's own, or the drawn figure's. */
const introK = id => (SHEETS[id] && SHEETS[id].img && SHEETS[id].introK) || BOSS_INTRO_K[id] || 5;
for (const S of Object.values(SHEETS)) {
  const img = new Image();
  img.onload = () => { const c = mk(img.width, img.height); c.getContext('2d').drawImage(img, 0, 0); S.img = c; S.white = silhouette(c, '#ffffff'); S.red = silhouette(c, '#ff3030'); };
  img.src = S.url;
}
// Attack and death moves for a sheet figure, frame by frame: the same beats as the drawn monsters'.
const SHEET_ATTACK = [[0, 0, 1], [1, 0.05, 1.03], [2, 0.09, 1.06], [-5, -0.11, 1.04], [-4, -0.08, 1.02], [-1, -0.03, 1]];
/** Draws a sheet figure's frame with its feet at (x, y); the same opts as drawCast. */
function drawSheet(S, anim, f, x, y, opts) {
  const k = opts.k || CAST_K, u = k * S.unit, g = Math.floor(state.t * S.fps) % S.n;
  const [dx, lean, sc] = anim === 'attack' ? SHEET_ATTACK[Math.min(f, SHEET_ATTACK.length - 1)] : [0, 0, 1];
  // A still breathes (or hovers, if it floats) so it never stands frozen.
  const br = S.n === 1 && anim !== 'die' ? Math.sin(state.t * 2.2) : 0;
  const dy = (anim === 'die' ? -f * 2 * k : 0) + br * k * (S.float ? 1.6 : 0.3), fade = anim === 'die' ? Math.max(0.1, 1 - f * 0.16) : 1;
  const sx = (g % S.cols) * S.fw, sy = Math.floor(g / S.cols) * S.fh, w = S.fw * u, h = S.fh * u;
  ctx.save(); ctx.translate(x + dx * k, y + dy); ctx.rotate(lean); ctx.scale(sc, sc * (1 + (S.float ? 0 : br * 0.012)));
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  ctx.globalAlpha = (opts.alpha ?? 1) * fade;
  const draw = src => ctx.drawImage(src, sx, sy, S.fw, S.fh, -S.ax * u, -S.ay * u, w, h);
  const base = opts.shade ? shadeOf(S, opts.shade) : S.img;
  if (opts.glow) { ctx.save(); ctx.shadowColor = opts.glow; ctx.shadowBlur = (10 + 6 * Math.sin(state.t * 3)) * SCALE; draw(base); ctx.restore(); }
  draw(base);
  if (opts.flash) { ctx.globalAlpha = Math.min(1, opts.flash) * (opts.alpha ?? 1) * fade; draw(opts.red ? S.red : S.white); }
  ctx.restore();
}
/** Draws a frame of a character with its feet at (x, y). opts: k (pixel size), flash (0-1), red, alpha, shade (a colour: the figure as a flat silhouette). */
function drawCast(id, anim, f, x, y, opts = {}) {
  const S = SHEETS[id]; if (S && S.img) { drawSheet(S, anim, f, x, y, opts); return; }
  const s = castFrame(id, anim, Math.max(0, Math.min(f, frameCount(id, anim) - 1))), k = opts.k || CAST_K;
  const X = Math.round(x - s.ax * k), Y = Math.round(y - s.ay * k);
  if (opts.alpha !== undefined) ctx.globalAlpha = opts.alpha;
  if (opts.glow) { // a pulsing light around the figure: bosses
    ctx.save(); ctx.shadowColor = opts.glow; ctx.shadowBlur = (10 + 6 * Math.sin(state.t * 3)) * SCALE;
    ctx.drawImage(s.img, X, Y, s.w * k, s.h * k); ctx.drawImage(s.img, X, Y, s.w * k, s.h * k); ctx.restore();
  }
  ctx.drawImage(opts.shade ? shadeOf(s, opts.shade) : s.img, X, Y, s.w * k, s.h * k);
  if (opts.flash) { ctx.globalAlpha = Math.min(1, opts.flash) * (opts.alpha ?? 1); ctx.drawImage(opts.red ? s.red : s.white, X, Y, s.w * k, s.h * k); }
  ctx.globalAlpha = 1;
}
/** How tall a character stands, in screen pixels at pixel size k. */
const castHeight = (id, k = CAST_K) => { const s = castFrame(id, CAST[id].kind === 'hero' ? 'front' : 'idle', 0); return (s.ay - s.top) * k; };
const HERO_KEYS = ['knight', 'rogue', 'witch', 'brute', 'gambler', 'grim', 'pell', 'odile', 'nyx', 'sable'];
const MONSTER_KEYS = ['gnawer', 'bat', 'slime', 'skeleton', 'spider', 'ghoul', 'wraith', 'hound', 'ogre', 'golem', 'warden', 'matron', 'drowned', 'colossus', 'wyrm', 'imp', 'moth', 'beetle', 'toad', 'wisp', 'pitboss', 'jester', 'croupier', 'abbess', 'voiddealer'];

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
  forge: ['+..+...', '.+.....', '#######', '.######', '..###..', '..###..', '.#####.'],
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
  // Round 26
  crown: ['........', '#..#..#.', '##.#.##.', '#######.', '#+#+#+#.', '#######.', '........', '........'],
  bell: ['...##...', '..####..', '.######.', '.######.', '.######.', '########', '...oo...', '........'],
  feather: ['......##', '.....##o', '....##o.', '...##o..', '..##o...', '.##o....', '#o......', '#.......'],
  cup: ['########', '#++++++#', '.######.', '..####..', '...##...', '...##...', '.######.', '........'],
  key: ['.###....', '#o..#...', '#o..#...', '.###....', '..#.....', '..##....', '..#.....', '..##....'],
  drum: ['#......#', '.#....#.', '########', '#+#+#+##', '#+#+#+##', '########', '.######.', '........'],
  quill: ['......#o', '.....##.', '....##..', '...##...', '..##....', '.##.....', '#+......', '++......'],
  axe: ['.####...', '######..', '######.#', '.####.#.', '.....#..', '....#...', '...#....', '..#.....'],
  prism: ['...#....', '..#o#...', '..#o#...', '.#ooo#..', '.#ooo#..', '#ooooo#.', '#######.', '........'],
  clover: ['.##..##.', '####.###', '.######.', '..####..', '.######.', '####.###', '.##.#.#.', '....#...'],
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
  // Round 35 (docs/designs/content-expansion.md section 4).
  grim: { title: 'The Undertaker', ability: 'Last Rites', desc: () => `Each map starts with a Sunder Rite. Every card you Sunder gives +${tune.grim_rite} Mult for the rest of the run.` },
  pell: { title: 'The Tinker', ability: 'Gearwork', desc: () => `+${tune.pell_slots} item slot. The first item you buy on each map costs ${tune.pell_discountPct}% less.` },
  odile: { title: 'The Jeweller', ability: 'Polish', desc: () => `Card Altar upgrades cost ${tune.odile_altarPct}% less. Each scored upgraded card gives +${tune.odile_polish} Mult.` },
  nyx: { title: 'The Rulethief', ability: 'Loophole', desc: () => `+${tune.nyx_rule} Mult for each rule the monster has.` },
  sable: { title: 'The Shuffler', ability: 'Riffle', desc: () => `Each discard holds ${tune.sable_riffle} more card in your hand for the next throw (up to ${tune.sable_riffleMax} more).` },
};
const HEROES = ENGINE_HEROES.map(h => ({ id: h.id, bonus: h.bonus, ...HERO_TEXT[h.id] }));
const heroBonus = type => engineHeroBonus(tune, state.hero.id, type);

const RULES = {
  deadSuit: { name: 'Dead Suit', desc: r => `${SUIT_NAME[r.suit]} score 0 points` },
  thorns: { name: 'Thorned', desc: () => `Each discard costs you ${tune.thornsCost} HP` },
  leech: { name: 'Leech', desc: () => 'Heals itself when it hits you' },
  armor: { name: 'Armored', desc: r => `Ignores the first ${r.v} damage of each throw` },
  faceless: { name: 'Faceless', desc: () => 'Face cards score 0 points' },
  fog: { name: 'Fog', desc: () => `${tune.fogCount} of your cards are always face down` },
  cramped: { name: 'Cramped', desc: () => '-1 hand size' },
  clumsy: { name: 'Clumsy', desc: () => 'Only 1 discard this fight' },
  spite: { name: 'Spite', desc: () => `+${tune.spiteGain} attack after each throw that fails to kill` },
  weary: { name: 'Weary', desc: () => 'Your hand Mult is halved' },
  greedy: { name: 'Greedy', desc: () => 'You must throw exactly 5 cards' },
  noRepeat: { name: 'Echo', desc: () => 'Repeating your last hand type deals 0' },
  chaos: { name: 'Rulebreaker', desc: () => 'Takes a new rule every turn' },
  taxman: { name: 'Taxman', desc: () => `Each throw costs $${tune.taxGold}, or ${tune.taxHp} HP when you have no gold` },
  inverted: { name: 'Inverted', desc: () => '2s score as Aces and Aces as 2s' },
  enrage: { name: 'Enrage', desc: () => 'Attacks 1 turn sooner after each attack' },
  hollow: { name: 'Hollow', desc: () => 'Cards with no upgrade score half points' },
  silence: { name: 'Silence', desc: () => 'No Rites this fight' },
  shackled: { name: 'Shackled', desc: () => 'Your leftmost item does nothing' },
  shuffle: { name: 'Shuffle', desc: () => 'Your items change order after each throw' },
  thief: { name: 'Light Fingers', desc: () => `Steals $${tune.thiefGold} with each hit` },
  brittle: { name: 'Brittle', desc: () => 'Crystal cards always shatter' },
};
/** What a rule does, for help text. */
const ruleDesc = (id, v = 0) => (typeof RULES[id].desc === 'function' ? RULES[id].desc({ v, suit: 'S' }) : RULES[id].desc || '');
/** A rule's name and what it does, for help text. */
const ruleText = (id, v = 0) => `${RULES[id].name} (${ruleDesc(id, v)})`;
/** Map names by map id (data MAPS). The hard maps of round 31 tint the hall in their own colour. */
const MAPS = [{ name: 'The Gnawing Crypt' }, { name: 'The Webbed Deep' }, { name: 'The Drowned Vault' }, { name: 'The Bone Court' }, { name: 'The Ashen Throne' },
  { name: 'The Velvet Pit', tint: '#c01838' }, { name: 'The Hall of Masks', tint: '#8a3ac0' }, { name: 'The Gearworks', tint: '#d09020' }, { name: 'The Rot Chapel', tint: '#5a9a2a' }, { name: 'The Empty Table', tint: '#3030b0' }];
/** The map the run is on, by id. */
const curMapView = () => MAPS[state.mapId ?? state.mapIndex] || MAPS[0];

const RAR = ['Common', 'Uncommon', 'Rare', 'Legendary'];
const RAR_COL = ['#a8a090', '#5ab0e0', '#e0a030', '#ff5ad0'];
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
  // Round 26: unlocked by achievements. Design: docs/designs/charms-legendaries-achievements.md
  flint: ['Flint Spark', 'shard', ['#8a8a90', '#ffb040'], () => `+${tune.it_flint} points on every throw`],
  journeyman: ["Journeyman's Ring", 'ring', ['#a8a8b0', '#7ac0ff'], () => `Scored 6s to 10s give +${tune.it_journey} Mult`],
  pickpocket: ['Pickpocket', 'purse', ['#4a3a5a', '#d0a040'], () => `+$${tune.it_pickpocket} per discard, up to $${tune.it_pickpocketMax} a fight`],
  bulwark: ['Bulwark', 'shield', ['#a07040', '#e0c080'], () => `The first monster hit each fight deals ${tune.it_bulwarkPct}% damage`],
  waxseal: ['Wax Seal', 'stone', ['#a02020', '#ff7060'], () => `+${tune.it_wax} Mult when you throw exactly 5 cards`],
  leftovers: ['Leftovers', 'bag', ['#7a5a3a', '#c0a070'], () => `+${tune.it_leftovers} Mult for each card left in your hand after the throw`],
  tally: ['Tally Stick', 'ladder', ['#c0a070', '#6a4a2a'], () => `+${tune.it_tally} Mult per throw already made this fight`],
  bonedice: ['Bone Dice', 'die', ['#e8e0c8', '#a02020'], () => `+0 to +${tune.it_diceMax} Mult at random on each throw`],
  fourwinds: ['Four Winds', 'arrow', ['#8ad0e0', '#ffffff'], () => `+${tune.it_winds} Mult when the scored cards hold 3 or more suits`],
  ember: ['Ember Brand', 'blade', ['#ff7030', '#ffd050'], () => `Serrated cards also give +${tune.it_ember} Mult`],
  silvertide: ['Silver Tide', 'drop', ['#c0c8d8', '#ffffff'], () => `Flushes give +$${tune.it_silvertide}`],
  wardrum: ['War Drum', 'drum', ['#8a3a2a', '#e0c080'], () => `x${tune.it_wardrum} Mult on a throw right before the monster attacks`],
  pairfang: ['Pair Fang', 'fang', ['#e8e0c8', '#40c060'], () => `A hand with a Pair heals ${tune.it_pairfangHeal} HP and gets +${tune.it_pairfangMult} Mult`],
  gravedigger: ['Gravedigger', 'skull', ['#6a6a5a', '#ffd050'], () => `+$${tune.it_gravedigger} for each card you Sunder`],
  quill: ["Scholar's Quill", 'quill', ['#e8e0c8', '#3a6ad0'], () => `+${tune.it_quill} Mult per level of the hand you throw`],
  understudy: ['Understudy', 'mask', ['#c0b0e0', '#6a3a8a'], () => 'The last scored face card scores one more time'],
  overflow: ['Overflow Cup', 'cup', ['#c8a040', '#3a8ad0'], () => `Overkill damage comes off the next non-boss monster before the fight, up to ${tune.it_overflowPct}% of its HP`],
  vanguard: ['Vanguard', 'shield', ['#c0c8d8', '#e04030'], () => `x(1 + ${tune.it_vanguard} per item to its left) Mult`],
  clover: ['Clover', 'clover', ['#3a9a4a', '#a0f0a0'], () => 'Chance effects roll twice and keep the better result (Die, Lucky, Bone Dice, Crystal breaks)'],
  mimic: ['Mimic', 'idol', ['#8a5a2a', '#ff4030'], () => { const i = state.items ? state.items.findIndex(x => x.id === 'mimic') : -1, t = i >= 0 && state.items[i + 1]; return `Copies the item to its right, whatever it is${t ? ` (now ${t.id !== 'mimic' ? ITEM[t.id].name : 'nothing: a Mimic cannot copy a Mimic'})` : ''}`; }],
  prism: ['Prism', 'prism', ['#c8e8ff', '#ff70d0'], () => 'For items, scored cards count as every suit (each ring fires on every card). Hands and rules use the real suit'],
  headsman: ["Headsman's Axe", 'axe', ['#a8b0c0', '#6a4a2a'], () => `x${tune.it_headsman} Mult against a monster below half HP`],
  bloodpact: ['Blood Pact', 'heart', ['#6a0a14', '#ff3040'], () => `x${tune.it_bloodpact} Mult; each throw costs ${tune.it_bloodpactCost} HP (never below 1)`],
  rulekey: ['Rule Key', 'key', ['#d0a040', '#ffffff'], () => 'After your first throw each fight, a non-boss monster loses the first rule it lists'],
  trophy: ['Boss Trophy', 'crown', ['#c8a040', '#ff4030'], () => 'Every boss kill levels every hand by 1'],
  midas: ['Midas Hand', 'glove', ['#e0b030', '#fff0a0'], () => `Gilded cards also give x${tune.it_midas} Mult`],
  martyr: ["Martyr's Crown", 'crown', ['#8a1a2a', '#ffd050'], () => `x(1 + ${tune.it_martyr} per hit taken since you got it) Mult, up to x${tune.it_martyrMax} (now x${Math.min(tune.it_martyrMax, 1 + counter('martyr') * tune.it_martyr)})`],
  bell: ['Echoing Bell', 'bell', ['#d0a040', '#ffffff'], () => 'Every scored card scores one more time (Crystal still multiplies once)'],
  worldeater: ['Worldeater', 'tooth', ['#7a4aa0', '#e0b0ff'], () => `x(1 + ${tune.it_worldeater} per kill since you got it) Mult, up to x${tune.it_worldeaterMax} (now x${Math.min(tune.it_worldeaterMax, 1 + counter('worldeater') * tune.it_worldeater).toFixed(2)})`],
  brokencrown: ['Broken Crown', 'crown', ['#5a5a6a', '#8ae8ff'], () => `x${tune.it_bcrown} Mult for each rule on the monster that weakens your throw, up to ${tune.it_bcrownMax}`],
  // Rounds 32 and 33 (docs/designs/content-expansion.md, section 5)
  ossuary: ['Ossuary', 'skull', ['#c8c0a8', '#7a6a50'], () => `+${tune.it_ossuary} Mult for each card your deck is below its starting size (now +${Math.max(0, counter('deck0') - (state.deck ? state.deck.length : 0)) * tune.it_ossuary})`],
  tombstone: ['Tombstone', 'stone', ['#6a6a72', '#c8c0a8'], () => 'Every shop offers a Sunder Rite'],
  graverobber: ['Grave Robber', 'skull', ['#5a4a3a', '#ffd050'], () => `+${tune.it_graverobber} points on every throw for each card you Sunder after taking it (now +${counter('graverobber') * tune.it_graverobber})`],
  barebones: ['Bare Bones', 'skull', ['#e8e0c8', '#3a3a4a'], () => `x${tune.it_barebones} Mult while your deck has ${tune.it_barebonesDeck} cards or fewer`],
  exhume: ['Exhume', 'blade', ['#7a6a50', '#c8c0a8'], () => `Discarded face cards are destroyed and give $${tune.it_exhume} (your deck never goes below ${tune.minDeck})`],
  bonetithe: ['Bone Tithe', 'heart', ['#e8e0c8', '#a02030'], () => `Each card you Sunder heals ${tune.it_bonetithe} HP`],
  toolbelt: ['Tool Belt', 'bag', ['#8a5a2a', '#c8ccd4'], () => `+${tune.it_toolbelt} Mult for each item you hold (now +${(state.items ? state.items.length : 0) * tune.it_toolbelt})`],
  weaponrack: ['Weapon Rack', 'axe', ['#6a4a2a', '#c8ccd4'], () => 'Your leftmost item acts twice (if it acts in the item pass)'],
  collcase: ["Collector's Case", 'bag', ['#3a2a4a', '#e0a030'], () => `x${tune.it_collcase} Mult while you hold items of 3 or more rarities`],
  pawnticket: ['Pawn Ticket', 'key', ['#c8a070', '#5a3a2a'], () => 'Selling an item gives its full price'],
  magpie: ['Magpie', 'feather', ['#1a1a2a', '#8ae8ff'], () => `+${tune.it_magpie} Mult for each item you have bought this run (now +${counter('bought') * tune.it_magpie})`],
  loupe: ["Jeweller's Loupe", 'eye', ['#c8a040', '#8ae8ff'], () => `+${tune.it_loupe} Mult for each different upgrade among the scored cards`],
  runelantern: ['Rune Lantern', 'drop', ['#3a8ae0', '#ffd070'], () => `Scored Runed cards also give $${tune.it_runelantern}`],
  crystalheart: ['Crystal Heart', 'heart', ['#9ad8f0', '#ffffff'], () => `x(1 + ${tune.it_crystalheart} per Crystal card shattered since you got it) Mult, up to x${tune.it_crystalheartMax} (now x${fmt(Math.min(tune.it_crystalheartMax, 1 + counter('crystalheart') * tune.it_crystalheart))})`],
  masterwork: ['Masterwork', 'blade', ['#e0b030', '#8ae8ff'], () => `Upgraded cards score +${tune.it_masterwork} points`],
  tuningfork: ['Tuning Fork', 'key', ['#c8ccd4', '#c070ff'], () => 'Resonant cards score 3 times instead of 2'],
  gemcutter: ['Gem Cutter', 'shard', ['#3a8ad0', '#ffd050'], () => 'Your first card upgrade at a Card Altar on each map is free'],
  contract: ['Contract', 'quill', ['#e8dcc4', '#a02020'], () => `+$${tune.it_contract} for each rule on a monster you kill`],
  fineprint: ['Fine Print', 'quill', ['#e8dcc4', '#3a3a4a'], () => `Cards zeroed by Dead Suit or Faceless score ${tune.it_fineprint} points instead of 0`],
  echochamber: ['Echo Chamber', 'bell', ['#5a5a6a', '#c070ff'], () => `+${tune.it_echochamber} Mult for each throw in a row before this one that was the same hand (Echo still zeroes a repeat)`],
  shackles: ['Shackles', 'key', ['#5a5a6a', '#c8ccd4'], () => `The monster's first attack comes ${tune.it_shackles} throw later for each rule it carries`],
  ruleeater: ['Rule Eater', 'tooth', ['#2a2a3a', '#8ae8ff'], () => `x(1 + ${tune.it_ruleeater} per rule on each monster you kill after taking it) Mult, up to x${tune.it_ruleeaterMax} (now x${fmt(Math.min(tune.it_ruleeaterMax, 1 + counter('ruleeater') * tune.it_ruleeater))})`],
  quadcrown: ['Quad Crown', 'crown', ['#e0b030', '#40c060'], () => `x${tune.it_quadcrown} Mult if the hand contains Four of a Kind`],
  royalroad: ['Royal Road', 'ladder', ['#e0b030', '#c070ff'], () => 'Each Straight Flush you throw levels Straight Flush by 1'],
  loadeddeck: ['Loaded Deck', 'die', ['#3a2a4a', '#ffd050'], () => "At the start of each map, add a copy of a card of your deck's most common rank"],
  fivefingers: ['Five Fingers', 'glove', ['#ffd050', '#ff5ad0'], () => `Five of a Kind can be levelled, and scores x${tune.it_fivefingers} Mult`],
  kicker: ['Kicker', 'fist', ['#8a5a3a', '#ffd050'], () => `+${tune.it_kicker} Mult for each thrown card that doesn't score`],
  bigscore: ['Big Score', 'gold', ['#c8901a', '#ffd050'], () => `+${tune.it_bigscore} points on Four of a Kind or better`],
  sleight: ['Sleight of Hand', 'glove', ['#e8e8f0', '#3a6ad0'], () => 'Your first discard each fight is free'],
  cardcounter: ['Card Counter', 'quill', ['#3a3a4a', '#7ac0ff'], () => `+${tune.it_cardcounter} Mult for each card discarded this fight`],
  shuffleup: ['Shuffle Up', 'coin', ['#c8901a', '#3a8ad0'], () => `Discarding exactly 5 cards gives $${tune.it_shuffleup}`],
  burnpile: ['Burn Pile', 'drop', ['#ff7030', '#ffd050'], () => `x(1 + ${tune.it_burnpile} per discard this fight) Mult`],
  quickhands: ['Quick Hands', 'glove', ['#b07a52', '#8ae8ff'], () => `+${tune.it_quickhands} hand size until your first throw each fight`],
  weddingring: ['Wedding Ring', 'ring', ['#e0e0f0', '#ff70a0'], () => 'Each suit ring also counts the other suit of its colour (Hearts with Diamonds, Spades with Clubs)'],
  courtladder: ['Court Ladder', 'ladder', ['#c8a040', '#6a2a8a'], () => `x${tune.it_courtladder} Mult on a Straight made of 10, J, Q, K, A`],
  gildedfang: ['Gilded Fang', 'fang', ['#e0b030', '#fff0a0'], () => `Gilded cards in a hand with a Pair give $${tune.it_gildedfangGold} more and +${tune.it_gildedfangMult} Mult`],
  thornedheart: ['Thorned Heart', 'thorn', ['#a02030', '#8ad07a'], () => `When hit, +1 Mult on your next throw for every ${tune.it_thornedheart} damage taken`],
  lowcourt: ['Low Court', 'mask', ['#8a8270', '#ffd050'], () => 'For items, 2s count as face cards'],
  tidalladder: ['Tidal Ladder', 'ladder', ['#3a8ad0', '#a8e0ff'], () => 'For items, a Straight also counts as a Flush, and a Flush as a Straight'],
  anteup: ['Ante Up', 'coin', ['#3a9a4a', '#ffd050'], () => `Pay $${tune.it_anteCost} when a fight starts for +${tune.it_anteMult} Mult that fight`],
};
// ---- Charms (round 26): one picked before a run; each unlocks with lifetime play (p.life).
// [name, icon, colours, what it does, how to unlock, test(profile, life)]
const CHARM_LOOK = {
  thickhide: ['Thick Hide', 'shield', ['#8a6a4a', '#d0b080'], () => `+${tune.ch_thickhide} max HP`, 'Unlocked from the start', () => true],
  sparecoin: ['Spare Coin', 'coin', ['#c8901a', '#ffd050'], () => `Start the run with +$${tune.ch_sparecoin}`, 'Unlocked from the start', () => true],
  haggler: ["Haggler's Tongue", 'mask', ['#c08070', '#ffd050'], () => `Shop items cost $${tune.ch_haggler} less`, 'Spend $100 in shops', (p, L) => L.spent >= 100],
  luckythread: ['Lucky Thread', 'ring', ['#3a9a4a', '#ffd050'], () => 'The first reroll in each shop is free', 'Reroll shops 20 times', (p, L) => L.rerolls >= 20],
  bandolier: ['Bandolier', 'bag', ['#6a4a2a', '#c070ff'], () => 'Hold 1 more Rite', 'Kill 5 elites', (p, L) => L.elites >= 5],
  lens: ["Scholar's Lens", 'eye', ['#e8e8f0', '#d0a040'], () => 'Hand-level rewards offer 4 hands instead of 3', 'Level hands 25 times', (p, L) => L.levels >= 25],
  tithe: ['Tithe Box', 'purse', ['#5a3a2a', '#ffd050'], () => `Interest pays up to $${tune.ch_tithe} more each fight`, 'Hold $40 at once', (p, L) => L.maxGold >= 40],
  secondwind: ['Second Wind', 'heart', ['#a02030', '#ffffff'], () => 'Once a run, a hit that would kill you leaves you at 1 HP', 'Die 5 times', (p, L) => L.deaths >= 5],
  gambit: ['Opening Gambit', 'arrow', ['#c8ccd4', '#ffd050'], () => `+${tune.ch_gambit} Mult on your first throw each fight`, 'Kill a monster in one throw', (p, L) => !!L.did.oneshot],
  banner: ['Bloodied Banner', 'mark', ['#a02020', '#ffd050'], () => `+${tune.ch_banner} Mult while below half HP`, 'Take 5 hits in one fight', (p, L) => !!L.did.fivehits],
  forge: ['Forge Mark', 'blade', ['#3a8ae0', '#ffd050'], () => `Start with ${tune.ch_forge} random Runed cards in the deck`, 'Buy 10 card upgrades at the Card Altar', (p, L) => L.upgrades >= 10],
  patient: ['Patient Blade', 'hourglass', ['#6a4a2a', '#8ae8ff'], () => "Each monster's first attack in a fight comes 1 throw later", 'Kill 100 monsters', (p, L) => L.kills >= 100],
  ash: ['Ritual Ash', 'drop', ['#5a5a6a', '#c070ff'], () => 'Start each map with a random Rite', 'Cast 15 Rites', (p, L) => L.rites >= 15],
  pockets: ['Deep Pockets', 'bag', ['#4a3a2a', '#ffd050'], () => `+1 item slot, -${tune.ch_pocketsHp} max HP`, 'Beat 10 bosses', (p, L) => L.bosses >= 10],
  bigfan: ['Big Fan', 'glove', ['#b07a52', '#ffd050'], () => '+1 hand size, -1 discard each fight', 'Reach map 4', (p, L) => L.maxMap >= 4],
  lodestone: ['Lodestone', 'stone', ['#3a3a4a', '#ff4030'], () => 'The first hand you level on each map levels twice', 'Level one hand to 6', (p, L) => L.maxLevel >= 6],
  luckycoin: ['Lucky Coin', 'coin', ['#3a9a4a', '#ffd050'], () => `Shops have a ${tune.ch_luckycoin}% chance to show a Legendary item`, 'Earn 10 achievements', p => achCount(p) >= 10],
  phoenix: ['Phoenix Feather', 'feather', ['#ff7030', '#ffd050'], () => 'Once a run, when you would die, revive with full HP; that monster attacks 1 throw later', 'Win 3 runs', (p, L) => L.wins >= 3],
  crownrules: ['Crown of Rules', 'crown', ['#c8a040', '#8ae8ff'], () => 'Every boss loses the first rule on its list', 'Win on Brutal', p => winsOf(p, 'brutal').length + winsOf(p, 'hell').length > 0],
  echostone: ['Echo Stone', 'stone', ['#2a2a3a', '#c070ff'], () => 'Your rightmost item acts twice (if it acts in the item pass; never a Mimic)', 'Win with 3 different heroes', p => new Set(MODE_LIST.flatMap(m => winsOf(p, m))).size >= 3],
  // Round 33 (docs/designs/content-expansion.md, section 6)
  gravelantern: ["Gravekeeper's Lantern", 'drop', ['#5a5a6a', '#ffd070'], () => `Start with ${tune.ch_gravelantern} Sunder Rites`, 'Sunder 20 cards', (p, L) => L.sundered >= 20],
  weighteddeck: ['Weighted Deck', 'die', ['#5a3a2a', '#e8e0c8'], () => 'Remove every 2 and 3 from your starting deck', 'Throw 50 Pairs', (p, L) => L.pairs >= 50],
  compass: ['Route Compass', 'arrow', ['#c8a040', '#3a8ad0'], () => 'The dungeon map also shows the bosses one passage further on', 'Reach map 3', (p, L) => L.maxMap >= 3],
  toolkit: ['Tool Kit', 'bag', ['#8a5a2a', '#c8ccd4'], () => 'Start with a random Common item', 'Buy 30 items', (p, L) => L.bought >= 30],
  fifthace: ['Fifth Ace', 'pendant', ['#e8e0c8', '#a02030'], () => 'Add a fifth Ace to your deck', 'Throw a Four of a Kind', (p, L) => !!L.did.four],
  wildcard: ['Wild Card', 'prism', ['#ff70d0', '#8ae8ff'], () => 'One random card in your deck counts as every suit', 'Throw 25 Flushes', (p, L) => L.flushes >= 25],
  debtmarker: ['Debt Marker', 'quill', ['#e8dcc4', '#c02020'], () => `Start with +$${tune.ch_debtGold}; shop items cost $${tune.ch_debtCost} more`, 'Hold $60 at once', (p, L) => L.maxGold >= 60],
  glasspact: ['Glass Pact', 'shard', ['#9ad8f0', '#ffffff'], () => `Every starting card is Crystal; -${tune.ch_glassHp}% max HP`, 'Shatter 25 Crystal cards', (p, L) => L.shattered >= 25],
  twofaced: ['Two-Faced Coin', 'coin', ['#c8ccd4', '#3a3a4a'], () => `Each fight a coin flip: x${tune.ch_twofacedHi} Mult or x${tune.ch_twofacedLo} Mult for that fight`, 'Win with Lucky Sal', p => MODE_LIST.some(m => winsOf(p, m).includes('gambler'))],
  oldfriend: ['Old Friend', 'heart', ['#ffd050', '#5ab0e0'], () => `You also get a second hero's ability (picked at random) at ${tune.ch_friendPct}% strength`, 'Unlock all 10 heroes', p => HEROES.length >= 10 && HEROES.every((_, i) => heroUnlocked(p, i))],
};
const CHARM = Object.fromEntries(CHARM_IDS.map(id => { const [name, sh, c, desc, how, test] = CHARM_LOOK[id]; return [id, { id, name, sh, c, desc, how, test, rar: CHARM_RARITY[id] }]; }));
const ITEMS = ENGINE_ITEM_IDS.map(id => { const [name, sh, c, desc] = ITEM_LOOK[id]; return { id, name, sh, c, rar: ENGINE_ITEM_RARITY[id], desc }; });
const ITEM = Object.fromEntries(ITEMS.map(i => [i.id, i]));
const itemCost = it => (run ? engineShopPrice(tune, run, it.id) : engineItemCost(tune, it.id));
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
  try { p = JSON.parse(store.getItem(PROFILE_KEY) || 'null'); } catch { p = null; }
  if (!p || typeof p.base !== 'number') {
    const a = new Uint32Array(1); crypto.getRandomValues(a);
    p = { version: 1, base: a[0], runCounter: 0 };
  }
  return p;
}
// ---- Unlocks (round 29): a ladder per hero. The first hero starts open on Normal.
// A Normal win with a hero opens Brutal for that hero; a Brutal win opens Hell for that hero and
// the next hero on Normal. Unlocks a profile had under the older rules are kept (p.kept).
// ?unlock=all opens everything for checks.
const MODE_LIST = ['normal', 'brutal', 'hell'];
const MODE_NAME = { normal: 'Normal', brutal: 'Brutal', hell: 'Hell' };
const MODE_COL = { normal: '#5a2e2a', brutal: '#7a3a18', hell: '#8a1420' };
const UNLOCK_ALL = params.get('unlock') === 'all';
function winsOf(p, mode) { return (p.wins && p.wins[mode]) || []; }
/** Did this hero win on this mode or a harder one? */
function wonAtLeast(p, heroId, mode) { return MODE_LIST.slice(MODE_LIST.indexOf(mode)).some(m => winsOf(p, m).includes(heroId)); }
/** Keeps what a profile from before round 29 had open (any hero won with, every global mode), once. */
function keptOf(p) {
  if (p.kept) return p.kept;
  const old = { heroes: [], modes: [] }, wonAny = h => MODE_LIST.some(m => winsOf(p, m).includes(h.id));
  HEROES.slice(0, 5).forEach((h, i) => { if (i === 0 || wonAny(HEROES[i - 1]) || (i === 1 && p.gateKill)) old.heroes.push(h.id); });
  ['brutal', 'hell'].forEach(m => { const prev = MODE_LIST[MODE_LIST.indexOf(m) - 1]; if (HEROES.filter(h => winsOf(p, prev).includes(h.id)).length >= 3) old.modes.push(m); });
  p.kept = (p.runCounter || 0) > 0 ? old : { heroes: [], modes: [] };
  saveProfile(p); return p.kept;
}
function heroUnlocked(p, i) {
  if (UNLOCK_ALL || i === 0) return true;
  const K = keptOf(p);
  return K.heroes.includes(HEROES[i].id) || wonAtLeast(p, HEROES[i - 1].id, 'brutal');
}
/** Is this mode open for this hero? Normal with the hero; Brutal after a Normal win with it; Hell after a Brutal win. */
function heroModeUnlocked(p, i, mode) {
  if (UNLOCK_ALL) return true;
  if (!heroUnlocked(p, i)) return false;
  if (mode === 'normal') return true;
  const id = HEROES[i].id, K = keptOf(p);
  if (K.heroes.includes(id) && K.modes.includes(mode)) return true;
  return wonAtLeast(p, id, MODE_LIST[MODE_LIST.indexOf(mode) - 1]);
}
/** A hero's name, or ??? while the hero is locked. */
function heroShownName(p, i) { return heroUnlocked(p, i) ? FIG[HEROES[i].id].name : '???'; }
function lockText(p, i) { return `Win on Brutal with ${heroShownName(p, i - 1)} to unlock this hero`; }
function modeLockText(i, mode) { const prev = MODE_NAME[MODE_LIST[MODE_LIST.indexOf(mode) - 1]]; return `Win on ${prev} with ${FIG[HEROES[i].id].name} to unlock ${MODE_NAME[mode]} for this hero`; }
/** The next thing this player can unlock, for the end screens. */
function nextUnlockText(p, hi = 0) {
  const id = HEROES[hi] && HEROES[hi].id;
  if (id && heroUnlocked(p, hi)) { const m = MODE_LIST.find(x => !heroModeUnlocked(p, hi, x)); if (m) return `Next: ${MODE_NAME[m]} for ${FIG[id].name}, by winning on ${MODE_NAME[MODE_LIST[MODE_LIST.indexOf(m) - 1]]}`; }
  const i = HEROES.findIndex((_, k) => !heroUnlocked(p, k));
  if (i > 0) return `Next hero: win on Brutal with ${FIG[HEROES[i - 1].id].name}`;
  const nextItem = lockedItems(p)[0];
  return nextItem ? `Next item, ${ITEM[nextItem].name}: 1 Codex point away` : '';
}
// ---- The Codex (round 9): what this player has found. Each family put together for the first
// time and each win is a Codex point; each point unlocks the next item in CODEX_LOCKED.
function codexOf(p) { const c = p.codex || (p.codex = {}); c.items = c.items || []; c.families = c.families || []; c.best = c.best || {}; return c; }
function codexPoints(p) { return codexOf(p).families.length + (codexOf(p).feats || []).length + MODE_LIST.reduce((n, m) => n + winsOf(p, m).length, 0) + (p.extraWins || 0); }
function lockedItems(p) {
  if (UNLOCK_ALL) return [];
  const got = codexOf(p).ach || [];
  return CODEX_LOCKED.slice(Math.min(CODEX_LOCKED.length, codexPoints(p))).concat(ACH.filter(a => !got.includes(a.id)).map(a => a.item));
}
// ---- Lifetime counts (round 26), added up when a run ends; charms unlock from them.
function lifeOf(p) { const L = p.life || (p.life = {}); for (const k of ['runs', 'kills', 'elites', 'bosses', 'deaths', 'wins', 'spent', 'rerolls', 'levels', 'upgrades', 'rites', 'maxGold', 'maxMap', 'maxLevel', 'moves', 'sundered', 'pairs', 'bought', 'flushes', 'shattered']) L[k] = L[k] || 0; L.did = L.did || {}; return L; }
function recordLife(r, won) {
  if (!r) return;
  const p = loadProfile(), L = lifeOf(p), st = r.stats, before = CHARM_IDS.filter(id => charmUnlocked(p, id));
  L.runs++; L.kills += st.kills; L.elites += st.elites || 0; L.bosses += st.bosses || 0; if (won) L.wins++; else L.deaths++;
  L.spent += st.spent || 0; L.rerolls += st.rerolls || 0; L.levels += st.levels || 0; L.upgrades += st.upgrades || 0; L.rites += st.rites || 0;
  // Round 33: the counts the new charms unlock from.
  const C = r.counters || {}; L.sundered += C.sundered || 0; L.pairs += C.pairs || 0; L.bought += C.bought || 0; L.flushes += C.flushes || 0; L.shattered += C.shattered || 0;
  L.maxGold = Math.max(L.maxGold, st.maxGold || 0); L.maxMap = Math.max(L.maxMap, r.mapIndex + 1); L.maxLevel = Math.max(L.maxLevel, ...Object.values(r.levels));
  Object.keys(st.did || {}).forEach(k => { L.did[k] = true; });
  saveProfile(p);
  const got = CHARM_IDS.filter(id => charmUnlocked(p, id) && !before.includes(id)).map(id => CHARM[id].name);
  if (got.length) after(1.4, () => banner('Charm unlocked', got.join(', ')));
}
function charmUnlocked(p, id) { return UNLOCK_ALL || CHARM[id].test(p, lifeOf(p)); }
// ---- Achievements (round 26): each unlocks one item, which shops can offer from the next run.
const ringCount = r => ['ringH', 'ringD', 'ringS', 'ringC'].filter(id => r.items.includes(id)).length;
const didIt = (r, k) => !!(r.stats.did && r.stats.did[k]);
const ACH = [
  ['spark', 'Spark', 'Deal 1,000 damage in one throw', r => r.stats.best >= 1000],
  ['middle', 'Middle Road', 'Kill a monster with a hand made only of 6s to 10s', r => didIt(r, 'middle')],
  ['saver', 'Saver', 'Hold $30 at once', r => (r.stats.maxGold || 0) >= 30],
  ['close', 'Close Call', 'Win a fight at 5 HP or less', r => didIt(r, 'close')],
  ['fullhouse', 'Full House', 'Score a Full House', r => didIt(r, 'fullhouse')],
  ['steady', 'Steady Hand', 'Win a fight without discarding', r => didIt(r, 'steady')],
  ['long', 'Long Fight', 'Beat a boss that took 6 or more throws', r => didIt(r, 'long')],
  ['roller', 'Roller', "Win a Gambler's Die roll 3 times in one run", r => (r.counters.dieWins || 0) >= 3],
  ['mixed', 'Mixed Bag', 'Score a Two Pair with all four suits', r => didIt(r, 'mixed')],
  ['sharp', 'Sharpened', 'Own 5 Serrated cards at once', r => r.deck.filter(c => isUp(c, 'serrated')).length >= 5],
  ['tidecaller', 'Tidecaller', 'Score 10 Flushes in one run', r => (r.counters.flushes || 0) >= 10],
  ['jit', 'Just in Time', 'Kill a monster on the throw before its attack', r => didIt(r, 'jit')],
  ['bloodletter', 'Bloodletter', 'Heal 50 HP in one run', r => (r.stats.healed || 0) >= 50],
  ['thin', 'Thin Deck', 'Sunder 5 cards in one run', r => (r.counters.sundered || 0) >= 5],
  ['studied', 'Studied', 'Level one hand to 5', r => Object.values(r.levels).some(v => v >= 5)],
  ['quad', 'Quad Strike', 'Score one card 4 times in one throw', r => didIt(r, 'quad')],
  ['overkill', 'Overkill', "Deal 3 times a monster's max HP in one throw", r => didIt(r, 'overkill')],
  ['planner', 'Planner', 'Move an item to a new place 10 times', (r, p) => lifeOf(p).moves >= 10],
  ['lucky', 'Lucky Streak', 'Get Lucky 3 times in one Gambler run', r => r.heroId === 'gambler' && (r.counters.luckies || 0) >= 3],
  ['collector', 'Collector', 'Hold 5 items at once', r => r.items.length >= 5],
  ['ringmaster', 'Ringmaster', 'Own 2 rings at once', r => ringCount(r) >= 2],
  ['cleancut', 'Clean Cut', 'Kill an elite in one throw', r => didIt(r, 'cleancut')],
  ['berserker', 'Berserker', 'Win a run with the Brute', r => r.screen === 'won' && r.heroId === 'brute'],
  ['rulebender', 'Rulebender', 'Kill 15 monsters that carry a rule, in one run', r => (r.counters.ruleKills || 0) >= 15],
  ['hattrick', 'Hat Trick', 'Beat 3 bosses in one run', r => (r.stats.bosses || 0) >= 3],
  ['golden', 'Golden', 'Hold $60 at once', r => (r.stats.maxGold || 0) >= 60],
  ['unbroken', 'Unbroken', 'Win a run with the Thornwall build', r => r.screen === 'won' && FAMILIES.some(f => f.id === 'thorns' && assembled(f, r))],
  ['thunder', 'Thunder', 'Deal 50,000 damage in one throw', r => r.stats.best >= 50000],
  ['devourer', 'Devourer', 'Kill 500 monsters', (r, p) => lifeOf(p).kills + r.stats.kills >= 500],
  ['hellwalker', 'Hell Walker', 'Win on Hell', r => r.screen === 'won' && r.mode === 'hell'],
  // Rounds 32 and 33: each unlocks one of the new items (docs/designs/content-expansion.md, section 7).
  ['lean', 'Lean Deck', 'Have 44 cards or fewer in your deck', r => r.deck.length <= 44],
  ['skeleton', 'Skeleton Crew', 'Have 34 cards or fewer in your deck', r => r.deck.length <= 34],
  ['gravework', 'Grave Work', 'Sunder 10 cards in one run', r => (r.counters.sundered || 0) >= 10],
  ['treasure', 'Treasure Hunter', 'Hold 2 Rare or Legendary items at once', r => r.items.filter(id => ENGINE_ITEM_RARITY[id] >= 2).length >= 2],
  ['drill', 'Drill Master', 'Swap items 25 times', (r, p) => lifeOf(p).moves >= 25],
  ['curator', 'Curator', 'Hold a Common, an Uncommon and a Rare item at once', r => [0, 1, 2].every(k => r.items.some(id => ENGINE_ITEM_RARITY[id] === k))],
  ['pawnbroker', 'Pawnbroker', 'Sell 5 items in one run', r => (r.counters.sold || 0) >= 5],
  ['shopaholic', 'Shopaholic', 'Buy 8 items in one run', r => (r.counters.bought || 0) >= 8],
  ['gems', 'Gem Collector', 'Own cards with 4 different upgrades at once', r => new Set(r.deck.flatMap(upsOf)).size >= 4],
  ['runesmith', 'Runesmith', 'Own 5 Runed cards at once', r => r.deck.filter(c => isUp(c, 'runed')).length >= 5],
  ['glassbreaker', 'Glass Breaker', 'Have 5 Crystal cards shatter in one run', r => (r.counters.shattered || 0) >= 5],
  ['crafter', 'Master Crafter', 'Buy 5 card upgrades at the Card Altar in one run', r => (r.stats.upgrades || 0) >= 5],
  ['resonance', 'Resonance', 'Own 2 Resonant cards at once', r => r.deck.filter(c => isUp(c, 'resonant')).length >= 2],
  ['altars', 'Altar Regular', 'Visit 3 Card Altars in one run', r => (r.counters.altars || 0) >= 3],
  ['bountyboard', 'Bounty Board', 'Complete 8 fight bounties in one run', r => (r.counters.bounties || 0) >= 8],
  ['deadweight', 'Dead Weight', 'Kill a monster that carries Dead Suit or Faceless', r => didIt(r, 'zeroed')],
  ['record', 'Broken Record', 'Throw the same hand 4 times in a row in one fight', r => didIt(r, 'record')],
  ['rulecollector', 'Rule Collector', 'Kill a monster that carries 3 or more rules', r => didIt(r, 'threerules')],
  ['offpath', 'Off the Path', 'Beat 3 bosses on hard maps in one run', r => (r.counters.hardBosses || 0) >= 3],
  ['fourscore', 'Four Score', 'Score a Four of a Kind', r => didIt(r, 'four')],
  ['royalflush', 'Royal Flush', 'Score a Straight Flush', r => didIt(r, 'sflush')],
  ['stacked', 'Stacked', 'Own 6 cards of the same rank at once', r => { const n = {}; r.deck.forEach(c => { n[c.r] = (n[c.r] || 0) + 1; }); return Math.max(0, ...Object.values(n)) >= 6; }],
  ['highfive', 'High Five', 'Score a Five of a Kind', r => didIt(r, 'five')],
  ['kickit', 'Kick It', 'Kill a monster with a High Card', r => didIt(r, 'highkill')],
  ['triple', 'Triple Threat', 'Score Three of a Kind 10 times in one run', r => (r.counters.threes || 0) >= 10],
  ['cardshark', 'Card Shark', 'Discard 40 cards in one run', r => (r.counters.discCards || 0) >= 40],
  ['burnout', 'Burnout', 'Discard 4 times in one fight', r => didIt(r, 'fourdisc')],
  ['quickdraw', 'Quick Draw', 'Kill 5 monsters with your first throw in one run', r => (r.counters.oneshots || 0) >= 5],
].map(([id, name, desc, test]) => ({ id, name, desc, test, item: ACH_ITEMS[id] }));
function achCount(p) { return (codexOf(p).ach || []).length + (codexOf(p).feats || []).length; }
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
  c.ach = c.ach || [];
  ACH.forEach(a => { if (!c.ach.includes(a.id) && a.test(run, p)) { c.ach.push(a.id); changed = true;
    after(0.9, () => { banner(`Achievement: ${a.name}`, `${ITEM[a.item].name} can now appear in shops`); sfx.fanfare(); }); } });
  if (!changed) return;
  saveProfile(p);
  const got = before.filter(id => !lockedItems(p).includes(id) && CODEX_LOCKED.includes(id));
  if (got.length) after(1.2, () => popup(W / 2, 330, `Unlocked: ${got.map(id => ITEM[id].name).join(', ')}`, '#ffd060', 12, 2));
}
// ---- Oaths (round 12): an opt-in ladder per hero and mode. Winning at Oath N unlocks Oath N+1.
const OATH_MAX = 5;
const OATH_TEXT = ['No Oath', 'Every boss has one more rule', 'Shops show 2 items', 'No interest', 'Elites have more HP', 'Rites and packs cost more'];
function oathWon(p, heroId, mode) { const o = p.oaths && p.oaths[heroId]; return o && o[mode] !== undefined ? o[mode] : -1; }
function oathAvailable(p, heroId, mode) { return UNLOCK_ALL ? OATH_MAX : Math.min(OATH_MAX, oathWon(p, heroId, mode) + 1); }
function oathList(n) { return OATH_TEXT.slice(1, n + 1).map((t, i) => `${i + 1}: ${t}`).join('. '); }
const CODEX_TABS = [['items', 'Items'], ['charms', 'Charms'], ['ach', 'Achievements'], ['records', 'Records']];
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
/** Today's date key (yyyymmdd) in UTC, the same date the online board uses (round 25). */
function todayKey() { const d = new Date(); return d.getUTCFullYear() * 10000 + (d.getUTCMonth() + 1) * 100 + d.getUTCDate(); }
/** True when the run in play is a Daily Run, read from how it was started, so a resumed Daily still counts. */
const isDailyRun = () => !!(runOrigin && runOrigin.daily);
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
  const entry = { score: R.total, rank: R.rank, hero: run.heroId, mode: run.mode || 'normal', oath: run.oath || 0, won: run.screen === 'won', map: run.mapIndex + 1, date: todayKey(), daily: isDailyRun() };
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
  if (isDailyRun()) { const best = won ? 99 : maps; p.daily = { date: runOrigin.daily, best: Math.max(p.daily && p.daily.date === runOrigin.daily ? p.daily.best : -1, best) }; }
  saveProfile(p);
}
/** Records a win and returns what it unlocked, as names. */
function recordWin(heroId, mode) {
  const p = loadProfile(), hi = HEROES.findIndex(h => h.id === heroId);
  const before = { heroes: HEROES.map((_, i) => heroUnlocked(p, i)), modes: MODE_LIST.map(m => heroModeUnlocked(p, hi, m)), items: lockedItems(p) };
  p.wins = p.wins || {}; p.wins[mode] = winsOf(p, mode).includes(heroId) ? winsOf(p, mode) : winsOf(p, mode).concat(heroId);
  saveProfile(p);
  const got = [];
  HEROES.forEach((h, i) => { if (!before.heroes[i] && heroUnlocked(p, i)) { got.push(FIG[h.id].name); state.heroReveal = (state.heroReveal || []).concat(h.id); } });
  MODE_LIST.forEach((m, i) => { if (!before.modes[i] && heroModeUnlocked(p, hi, m)) got.push(`${MODE_NAME[m]} for ${FIG[heroId].name}`); });
  before.items.filter(id => !lockedItems(p).includes(id)).forEach(id => got.push(ITEM[id].name));
  return got;
}
function saveProfile(p) { try { store.setItem(PROFILE_KEY, JSON.stringify(p)); } catch { /* private mode: runs still play */ } }
/** The seed for a new run: ?seed= for checks and replays, otherwise this device's next run. */
function nextRunSeed() {
  if (params.get('seed')) return seedFrom(0) >>> 0;
  const p = loadProfile(); const s = hashSeed(p.base, p.runCounter++); saveProfile(p); return s;
}
// ---- The charm offer (round 27): a run starts with a pick of 1 from 3 random unlocked charms.
/** Up to tune.charmOffer different unlocked charms, drawn from the run seed and weighted by rarity (commons most often). */
function charmOffer(p, seed) {
  const pool = CHARM_IDS.filter(id => charmUnlocked(p, id)), out = [];
  let k = 0; const rnd = () => hashSeed(seed, 0xc4a3 + k++) / 4294967296;
  while (out.length < tune.charmOffer && pool.length) {
    const w = pool.map(id => Math.max(0, tune['charmW' + CHARM[id].rar] ?? 1)), tot = w.reduce((x, y) => x + y, 0);
    let r = rnd() * (tot || pool.length), i = 0;
    if (tot > 0) { while (i < pool.length - 1 && (r -= w[i]) >= 0) i++; } else i = Math.floor(r);
    out.push(pool.splice(i, 1)[0]);
  }
  return out;
}
function drawCharmNote(p) {
  const y = 464, n = CHARM_IDS.filter(id => charmUnlocked(p, id)).length;
  panel(8, y, 344, 44, 'rgba(18,13,22,0.9)', '#4a3630');
  if (state.daily === todayKey()) { text('Daily run: no charm, so everyone plays the same run', W / 2, y + 22, 9, '#8ae8ff', 'center', true, false); return; }
  drawMask('pendant', 18, y + 12, 2, '#c8901a', '#ffd050');
  text(n ? 'Charm: pick 1 of 3 when the run starts' : 'Charms: none unlocked yet', 50, y + 14, 10, '#ffe0a0', 'left', true, false);
  para(n ? `${n} of ${CHARM_IDS.length} unlocked. Rarer charms are offered less often; the Codex lists them all.` : 'Play to unlock charms: buffs offered at the start of a run. See the Codex.', 50, y + 29, 290, 8, '#9a8a90', 10, 'left');
  reg(8, y, 344, 44, null, 'Each run starts with a choice of 3 random charms from the ones you have unlocked. The one you pick lasts the whole run.');
}
function pickMode(m) { const p = loadProfile(); if (!heroModeUnlocked(p, state.sel, m)) { state.msg = { s: heroUnlocked(p, state.sel) ? modeLockText(state.sel, m) : lockText(p, state.sel), t: 2 }; sfx.click(); return; } state.modeSel = m; sfx.click(); }
function startRun(hi) {
  const h = HEROES[hi];
  const p = loadProfile();
  if (!heroUnlocked(p, hi)) { state.msg = { s: lockText(p, hi), t: 2 }; sfx.click(); return; }
  state.heroAnim = null;
  const mode = heroModeUnlocked(p, hi, state.modeSel || 'normal') ? state.modeSel || 'normal' : 'normal';
  p.lastMode = mode; saveProfile(p);
  const daily = state.daily === todayKey();
  const oath = daily ? 0 : Math.max(0, Math.min(state.oathSel || 0, oathAvailable(p, h.id, mode)));
  // Every Daily starts with no locked items, so everyone plays the same run (round 25).
  const seed = daily ? hashSeed(todayKey(), 0xda1) >>> 0 : nextRunSeed(), locked = daily ? [] : lockedItems(p);
  const go = { h, seed, mode: daily ? 'normal' : mode, locked, oath, daily };
  // A Daily Run has no charm, so everyone plays the same run. Otherwise the run opens on a pick of 3 (round 27).
  const offer = daily ? [] : charmOffer(p, seed);
  if (!offer.length) { beginRun(go, undefined); return; }
  state.charmPick = { go, offer, sel: 0, t: 0 }; scene = 'charm'; transition();
}
function beginRun(go, charm) {
  const { h, seed, mode, locked, oath, daily } = go;
  state.charmPick = null;
  run = engineNewRun(tune, seed, h.id, mode, locked, oath, charm);
  // The run's start and every move are kept so a finished run can be replayed by the online leaderboard.
  runOrigin = { seed, hero: h.id, mode: run.mode, locked: locked.slice(), oath, ...(daily ? { daily: todayKey() } : {}), ...(charm ? { charm } : {}) }; runLog = [];
  state.mode = 'map'; state.fight = null; state.tut = true; state.itemSel = null;
  sync();
  state.routePrefix = (daily ? 'Daily run · ' : '') + (run.mode !== 'normal' ? MODE_NAME[run.mode] + ' · ' : '') + (run.oath ? `Oath ${run.oath} · ` : '');
  if (run.screen !== 'route') { banner(MAPS[run.mapId ?? 0].name, state.routePrefix + 'Depth 1 of ' + tune.mapCount + ': choose a room'); state.routePrefix = ''; }
  scene = 'play'; transition(); saveRun();
}
function pickCharm(i) { const P = state.charmPick; if (!P || !P.offer[i]) return; sfx.level(); beginRun(P.go, P.offer[i]); }
const CARDS_V = {};
function vcard(c) {
  let v = CARDS_V[c.id];
  if (!v) v = CARDS_V[c.id] = { id: c.id, r: c.r, s: c.s, enh: c.enh, enh2: c.enh2 || null, fog: c.fog, wild: !!c.wild, x: DECK_X, y: DECK_Y, rot: 0 };
  else { v.r = c.r; v.s = c.s; v.enh = c.enh; v.enh2 = c.enh2 || null; v.fog = c.fog; v.wild = !!c.wild; }
  return v;
}
function nodeView(n) { return { ...n, x: 30 + n.c * 75 + n.jx, y: 528 - n.r * 44 }; }
function sync() {
  const r = run; if (!r) return;
  const prevMode = state.mode;
  state.hero = HEROES.find(h => h.id === r.heroId);
  state.hp = r.hp; state.maxHp = r.maxHp; state.gold = r.gold;
  state.rites = (r.rites || []).slice();
  state.items = r.items.map(id => ({ id })); state.counters = { ...r.counters }; state.levels = { ...r.levels }; state.charm = r.charm || null; state.friend = r.friend || null;
  state.deck = r.deck.map(vcard); state.mapIndex = r.mapIndex; state.mapId = r.mapId ?? r.mapIndex; state.route = r.route ? { opts: r.route.opts.slice(), maps: r.route.maps, peek: r.route.peek || null } : null; state.ahead = null;
  state.cleared = (r.cleared || WORLD.areas.filter(a => a.col === 1 && a.row < r.mapIndex).map(a => a.map)).slice();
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
    F.bounty = f.bounty ? { ...f.bounty } : null; F.hits = f.hits || 0; F.discs = f.discs || 0; F.draw = f.draw.slice(); F.pile = f.pile.slice(); F.throws = f.throws; F.lastType = f.lastType; F.hex = f.hex; F.disc = f.disc; F.free = engineFreeDiscard(r);
    F.phase = 'choose';
    const m = f.mon, vm = !fresh && F.mon ? F.mon : { flash: 0, lunge: 0, dying: 0, shownHp: m.hp };
    if (fresh && m.boss && f.throws === 0 && f.discs === 0 && prevMode === 'map') {
      const p = loadProfile(), seen = p.bossSeen || (p.bossSeen = []), first = !seen.includes(m.kind);
      if (first) { seen.push(m.kind); saveProfile(p); }
      state.bossIntro = { kind: m.kind, t: 0, first }; after(0.55, () => { sfx.boss(); shake(tune.shakeMax); });
    }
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
      return { kind: o.kind, enh: o.enh, cost: engineAltarPrice(r, o, tune), done: o.done || (o.kind === 'enh' && !held), card };
    }),
    picking: prevMode === 'altar' && state.altar ? state.altar.picking : false,
  } : null;
  // The Forge (round 35): which card is being melted down, if one is picked.
  state.forge = r.forge ? { fuses: r.forge.fuses, left: tune.forgeFuses - r.forge.fuses, price: engineForgePrice(tune, r),
    src: prevMode === 'forge' && state.forge && r.deck.some(c => c.id === state.forge.src) ? state.forge.src : null } : null;
  if (r.screen !== prevMode) { state.sel = 0; if (prevMode) transition(); }
}
function banner(text, sub = '') { state.banner = { text, sub, t: 0 }; }
function popup(x, y, s, col = '#fff', size = 12, life = 0.9) { state.popups.push({ x, y, s, col, size, t: 0, life }); }
function burst(x, y, n, cols, spd = 120, size = 2) {
  for (let i = 0; i < n; i++) { const a = vr() * Math.PI * 2, v = spd * (0.3 + vr()); state.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, t: 0, life: 0.5 + vr() * 0.6, c: cols[i % cols.length], s: size }); }
}
function shake(n) { buzz(n / Math.max(1, tune.shakeMax)); state.shake = Math.min(tune.shakeMax, Math.max(state.shake, n)); }
const ROOM_INFO = {
  fight: { name: 'Monster', col: '#c8642a', icon: 'fight' }, elite: { name: 'Big Monster', col: '#d03030', icon: 'elite' },
  heal: { name: 'Campfire', col: '#e0a030', icon: 'heal' }, artifact: { name: 'Reliquary', col: '#9a6ae0', icon: 'artifact' },
  gold: { name: 'Treasure', col: '#e0c040', icon: 'gold' }, altar: { name: 'Card Altar', col: '#4aa0d0', icon: 'altar' },
  forge: { name: 'Forge', col: '#c8d0e0', icon: 'forge' },
  boss: { name: 'Boss', col: '#ff3030', icon: 'boss' },
};
function hasRule(id) { const F = state.fight; return !!(F && F.mon && F.mon.rules.some(r => r.id === id)); }

// ---- Playing a step's events as effects ---------------------------------------------------
const HERO_FX = 66, HERO_FY = 418, MON_FEET = 300;
const CW = 34, CH = 48, MON_X = 226, MON_Y = 230, DECK_X = 300, DECK_Y = 660, HY = 506, ARC_X = 92, ARC_Y = 214;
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
  if (action.t === 'moveItem') { const p = loadProfile(); lifeOf(p).moves++; saveProfile(p); state.items = run.items.map(id => ({ id })); }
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
  const F = state.fight; F.disp.pts = s.pts; F.disp.mult = s.mult; if (F.climb) F.climb.pop = 1;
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
        if (m.boss && state.bossIntro) { /* the boss intro (round 29) announces it */ }
        else if (m.boss) { banner(m.name, m.rules.map(r => RULES[r.id].name).join('  +  ')); sfx.boss(); }
        else if (m.elite) banner('Big Monster', m.name);
        events.push({ type: 'fight', kind: m.kind });
      }); break;
      case 'room': sfx.click(); if (e.gold) sfx.coin(); break;
      case 'discard': {
        const F = state.fight, cs = e.slots.map(i => F.slots[i]);
        e.slots.forEach(i => { F.slots[i] = null; }); F.sel = [];
        cs.forEach(c => { if (c) { c.fog = false; F.air.push({ c, mode: 'burn', t: 0 }); } });
        if (F.free) F.free = false; else F.disc = Math.max(0, F.disc - 1); sfx.burn();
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
        after(Math.max(0, T + tune.arcHang - 0.21), () => { state.heroAnim = { k: 'throw', t: 0, step: 0.07 }; });
        let k = 0; T += tune.arcHang;
        // Each scoring step comes a little sooner than the last (round 25): stepTime, x stepAccel each, down to stepMin.
        const gap = () => Math.max(tune.stepMin, tune.stepTime * Math.pow(tune.stepAccel, k));
        after(T, () => { F.climb = { pop: 0, t0: null }; });
        airs.forEach((a, i) => {
          after(T, () => { a.mode = 'fly'; a.t = 0; a.fx = a.c.x; a.fy = a.c.y; sfx.throw(); });
          T += tune.cardFly;
          if (!a.scoring) { T += 0.04; return; }
          e.steps.filter(s => s.who.t === 'card' && s.who.i === i).forEach(s => { const kk = k++; after(T, () => applyStep(s, kk)); T += gap(); });
        });
        e.steps.filter(s => s.who.t !== 'card' && s.who.t !== 'hand').forEach(s => { const kk = k++; after(T, () => applyStep(s, kk)); T += gap(); });
        T += 0.12;
        // The points and Mult boxes slide together and the damage counts up, then it lands.
        const countUp = e.dmg > 0 ? Math.min(tune.countMax, tune.countMin + Math.log10(e.dmg + 1) * 0.08) : 0;
        after(T, () => { if (F.climb) { F.climb.t0 = state.t; F.climb.dur = countUp; F.climb.dmg = e.dmg; } });
        T += countUp;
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
          F.climb = null;
          // How big the hit feels follows the share of the monster's HP it took (round 25), not the raw number.
          const share = Math.min(1, e.dmg / Math.max(1, m.maxHp));
          if (e.dmg > 0) { shake(2 + share * (tune.shakeMax - 2)); sfx.hit(share > 0.3); burst(MON_X, MON_Y, Math.round(8 + share * 40), ['#ffe070', '#ff8a30', '#ffffff'], 100 + share * 160, share > 0.5 ? 3 : 2); if (!tier && share > 0.3) state.hitstop = Math.max(state.hitstop || 0, tune.juiceHitstop * share); }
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
        after(T, () => { const m = state.fight.mon; m.lunge = 0.45; m.anim = { t: 0, step: 0.075 }; });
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
        state.hitstop = m.boss ? tune.juiceBossKillStop : tune.juiceKillStop; if (m.boss) state.flash = { col: BOSS_GLOW[m.kind] || '#ffffff', t: 0.5, dur: 0.5 };
        if (m.kind === 'warden') { const p = loadProfile(); if (!p.gateKill) { keptOf(p); p.gateKill = true; saveProfile(p); } }
        burst(MON_X, MON_Y, 50, ['#ffe070', '#ff8a30', '#ff3030', '#ffffff', '#6a5a50'], 220, 3);
        events.push({ type: 'kill', kind: m.kind });
      }); T += 1.0; break;
      case 'reward': after(T, () => sfx.coin()); break;
      case 'level': after(T, () => { sfx.level(); popup(W / 2, 380, `${HAND_NAME[e.hand]} is now Lv${e.lv}`, '#ffe070', 14, 1.4); }); break;
      case 'heal': after(T, () => { sfx.level(); if (e.amount > 0) popup(100, 572, `+${e.amount} HP`, '#70e070', 11); }); break;
      case 'buy': sfx.coin(); break;
      case 'sell': sfx.coin(); popup(mouse.x, mouse.y - 10, `+$${e.value}`, '#ffd040', 11); break;
      case 'reroll': sfx.click(); break;
      case 'move': sfx.drop(); break;
      case 'charm': after(T, () => { banner(CHARM[e.charm].name, e.text); sfx.fanfare(); state.flash = { col: '#ffd050', t: 0.5, dur: 0.5 }; }); T += 0.6; break;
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
      case 'fuse': sfx.burn(); sfx.level(); shake(4); burst(W / 2, 300, 24, ['#ff7a30', '#ffd050', '#fff4c0'], 160); break;
      case 'newMap': if (run.screen !== 'route') after(T, () => banner(MAPS[run.mapId ?? e.mapIndex].name, `Depth ${e.mapIndex + 1} of ${tune.mapCount}: monsters grow stronger`)); break;
      case 'route': after(T, () => { sfx.level(); banner(MAPS[e.mapId].name, (state.routePrefix || '') + `Depth ${run.mapIndex + 1} of ${tune.mapCount}: ` + (run.mapIndex ? 'monsters grow stronger' : 'choose a room')); state.routePrefix = ''; }); break;
      case 'screen': if (e.to === 'map') sfx.click(); break;
      case 'won': end = 'won'; break;
      case 'lost': end = 'lost'; break;
    }
  }
  after(T, () => {
    // A loss in a fight plays the hero's fall first, with the fight still on screen.
    if (end === 'lost' && scene === 'play' && state.fight) { state.heroAnim = { k: 'die', t: 0, step: 0.12 }; state.hitstop = tune.juiceKillStop * 2; state.deathFx = 0.001; shake(tune.shakeMax); sfx.hit(true); after(1.7, () => { sync(); die(); }); return; }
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
/** The Forge (round 35): pick the card to melt down, then the card that takes its upgrades. */
function forgePick(c) {
  const F = state.forge; if (!F) return;
  if (F.src === null) { if (!c.enh) return shopMsg('Pick an upgraded card to melt down'); F.src = c.id; sfx.click(); return; }
  if (c.id === F.src) { F.src = null; sfx.click(); return; }
  const why = engineFuseProblem(tune, run, F.src, c.id); if (why) return shopMsg(why);
  const from = F.src; F.src = null; act({ t: 'fuse', from, to: c.id });
}
function die() { state.lastWon = false; recordLife(run, false); recordScore(); state.lastOath = (run && run.oath) || 0; if (run) recordBest(run.heroId, run.mode || 'normal', run.mapIndex, false); state.recap = deathRecap(); state.lastRunMode = (run && run.mode) || 'normal'; state.gained = `${HEROES_NAME()} fell in ${curMapView().name}`; scene = 'over'; sfx.lose(); events.push({ type: 'over' }); }
function win() {
  state.lastWon = true; recordLife(run, true);
  recordScore();
  state.lastOath = (run && run.oath) || 0;
  state.lastRunMode = (run && run.mode) || 'normal'; state.recap = null;
  if (run) recordBest(run.heroId, run.mode || 'normal', tune.mapCount, true);
  const got = run ? recordWin(run.heroId, run.mode || 'normal') : [];
  state.unlocked = got;
  const reveal = (state.heroReveal || []).slice(); state.heroReveal = null;
  state.gained = `${FIG.wyrm.name} is slain on ${MODE_NAME[(run && run.mode) || 'normal']}.` + (got.length ? ` Unlocked: ${got.join(', ')}.` : ' The dungeon is yours.'); sfx.win(); events.push({ type: 'win' });
  if (reveal.length) { state.reveal = { ids: reveal, t: 0 }; scene = 'reveal'; after(0.2, () => sfx.fanfare()); } else scene = 'results'; }
const HEROES_NAME = () => FIG[state.hero.id].name;
// ---- Announcements (round 29): a screen when a hero is unlocked, and one when a boss appears.
// Each has its own title, line and colour. Design: docs/designs/rulebreaker-phone-overhaul.md (round 29).
const HERO_CALL = {
  knight: { epithet: 'The Last Ante', line: 'I don\'t fold.', story: 'He bet his kingdom\'s crown against the House and lost. He came back to win it.', col: '#e0e8f0' },
  rogue: { epithet: 'Quickdeal', line: 'First card wins.', story: 'She dealt for the House, then stole its marked deck.', col: '#5ae07a' },
  witch: { epithet: 'Of the Discard', line: 'Nothing thrown away is wasted.', story: 'She reads fortunes in the cards others throw away.', col: '#c070ff' },
  brute: { epithet: 'The Busted', line: 'Hit me again.', story: 'The House\'s bouncer, until he went bust. Now he fights his way out.', col: '#ff8a40' },
  gambler: { epithet: 'The Lucky', line: 'Double or nothing.', story: 'He bet his luck itself and lost it. Now it only comes back sometimes.', col: '#ffd050' },
  grim: { epithet: 'Of the Last Rites', line: 'Every card gets buried.', story: 'She dug a grave for every player the House ruined. Now she has come to bury the House.', col: '#b0a8c8' },
  pell: { epithet: 'Gearwright', line: 'Everything has a use.', story: 'He kept the House\'s rigged machines running for years, and built a few tricks of his own.', col: '#ff9a40' },
  odile: { epithet: 'Of the Loupe', line: 'Every card can shine.', story: 'She cut the gems in the House\'s crown, and knows what each one is really worth.', col: '#4ac0b0' },
  nyx: { epithet: 'Breaker of Seals', line: 'Rules are for the House.', story: 'She broke the seals on the House\'s rulebook and learned every loophole in it.', col: '#e04050' },
  sable: { epithet: 'Fastest Hands', line: 'Cut, shuffle, deal again.', story: 'The fastest hands at any table. The House never once caught her dealing.', col: '#6a98f0' },
};
/** How big each boss is drawn on its intro, so the widest (the Wyrm) still fits. */
const BOSS_INTRO_K = { warden: 6, matron: 6, drowned: 6, colossus: 6, wyrm: 4, pitboss: 5.5, jester: 6, croupier: 6, abbess: 6, voiddealer: 7.3 };
const BOSS_CALL = {
  warden: { epithet: 'Riddler at the Gate', line: 'None enter without paying.' },
  matron: { epithet: 'Mother of a Thousand Eyes', line: 'Play it twice, and you are mine.' },
  drowned: { epithet: 'Coils of the Drowned Vault', line: 'Cut one head, and two more deal in.' },
  colossus: { epithet: 'Pride of the Bone Court', line: 'All five cards. Or nothing.' },
  wyrm: { epithet: 'The House Itself', line: 'The House always wins.' },
  pitboss: { epithet: 'Voice of the Velvet Pit', line: 'Hear that? The House takes its cut.' },
  jester: { epithet: 'Lord of the Masks', line: 'Every colour you see is a lie.' },
  croupier: { epithet: 'Keeper of the Hours', line: 'Your time is up.' },
  abbess: { epithet: 'Mother of Rot', line: 'All plain things rot.' },
  voiddealer: { epithet: 'Watcher of the Empty Table', line: 'I have seen every hand you will play.' },
};
/** Letters of a line shown t seconds into a typewriter that types `cps` letters a second. */
const typed = (s, t, cps = 30) => s.slice(0, Math.max(0, Math.floor(t * cps)));
function drawHeroReveal() {
  const R = state.reveal, id = R.ids[0], C = HERO_CALL[id], t = R.t;
  rect(0, 0, W, H, '#07050a');
  // Rays in the hero's colour turn slowly behind the figure.
  ctx.save(); ctx.translate(W / 2, 250); ctx.rotate(t * 0.25); ctx.globalAlpha = Math.min(0.22, t * 0.3);
  for (let k = 0; k < 12; k++) { ctx.rotate(Math.PI / 6); ctx.fillStyle = C.col; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-18, -420); ctx.lineTo(18, -420); ctx.fill(); }
  ctx.restore();
  text('NEW HERO', W / 2, 60, 12, C.col, 'center', true, false);
  // A black silhouette first, then the hero in colour after a white flash.
  const lit = t > 0.7, k = 8, f = Math.floor(t * 2.5) % 2;
  drawCast(id, 'front', lit ? f : 0, W / 2, 330 + (lit ? 0 : Math.max(0, 0.7 - t) * 60), lit ? { k } : { k, shade: '#000000' });
  if (t > 0.7 && t < 0.85) { ctx.globalAlpha = (0.85 - t) / 0.15; rect(0, 0, W, H, '#ffffff'); ctx.globalAlpha = 1; }
  if (lit) {
    const sc = Math.max(1, 2.2 - (t - 0.7) * 8);
    ctx.save(); ctx.translate(W / 2, 382); ctx.scale(sc, sc); dtext(FIG[id].name, 0, 0, 30, '#ffe0a0'); ctx.restore();
    text(C.epithet, W / 2, 410, 12, C.col, 'center', true, false);
    dtext(`"${typed(C.line, t - 1.0)}"`, W / 2, 448, 17, '#ffffff');
    if (t > 1.8) { ctx.globalAlpha = Math.min(1, (t - 1.8) * 3); para(C.story, W / 2, 482, 300, 10, '#c8b498', 14, 'center');
      const h = HEROES.find(x => x.id === id); text(`${h.ability}: ${h.desc()}`, W / 2, 530, 9, '#e0c0ff', 'center', true, false); ctx.globalAlpha = 1; }
  }
  if (t > 1.2) text(R.ids.length > 1 ? 'Tap for the next hero' : 'Tap to continue', W / 2, 600, 10, '#a89880', 'center', true, false);
  reg(0, 0, W, H, nextReveal, '');
}
function nextReveal() { const R = state.reveal; if (!R || R.t < 0.9) return; sfx.click(); R.ids.shift(); R.t = 0; if (!R.ids.length) { state.reveal = null; scene = 'results'; transition(); } else sfx.fanfare(); }
function drawBossIntro() {
  const B = state.bossIntro, t = B.t, C = BOSS_CALL[B.kind] || { epithet: '', line: '' }, col = BOSS_GLOW[B.kind] || '#ff6030', m = state.fight && state.fight.mon;
  ctx.globalAlpha = Math.min(1, t * 4); rect(0, 0, W, H, '#050207'); ctx.globalAlpha = 1;
  { const g = ctx.createRadialGradient(W / 2, 330, 10, W / 2, 330, 220); g.addColorStop(0, col + '40'); g.addColorStop(1, col + '00'); ctx.globalAlpha = Math.min(1, t * 2); ctx.fillStyle = g; ctx.fillRect(0, 131, W, 339); ctx.globalAlpha = 1; }
  // Two bars close in from the sides like a curtain.
  const bar = Math.min(1, t * 4);
  rect(0, 128, Math.round(W * bar), 3, col); rect(W - Math.round(W * bar), 470, Math.round(W * bar), 3, col);
  text(B.first ? 'A NEW BOSS' : 'BOSS', W / 2, 112, 11, col, 'center', true, false);
  const rise = Math.max(0, 0.6 - t) * 140, shake = t > 0.6 && t < 0.8 ? Math.round((vr() - 0.5) * 6) : 0;
  ctx.save(); ctx.beginPath(); ctx.rect(0, 131, W, 339); ctx.clip();
  drawCast(B.kind, 'idle', Math.floor(t * 3) % 2, W / 2 + shake, 450 + rise, { k: introK(B.kind), glow: col });
  ctx.restore();
  if (t > 0.6) {
    const sc = Math.max(1, 2 - (t - 0.6) * 7);
    ctx.save(); ctx.translate(W / 2, 500); ctx.scale(sc, sc); dtext(FIG[B.kind].name, 0, 0, 24, '#ffcf70'); ctx.restore();
    text(C.epithet, W / 2, 524, 11, col, 'center', true, false);
    dtext(`"${typed(C.line, t - 0.9)}"`, W / 2, 556, 15, '#ffffff');
    if (m && t > 1.4) { ctx.globalAlpha = Math.min(1, (t - 1.4) * 3);
      text(`${fmt(m.maxHp)} HP · ${m.rules.map(r => RULES[r.id].name).join(' · ')}`, W / 2, 584, 10, '#ff9a80', 'center', true, false); ctx.globalAlpha = 1; }
  }
  if (t > 1) text('Tap to fight', W / 2, 616, 9, '#a89880', 'center', true, false);
  reg(0, 0, W, H, endBossIntro, '');
}
function endBossIntro() { const B = state.bossIntro; if (!B || B.t < 0.5) return; state.bossIntro = null; sfx.click(); }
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
    cause: m ? `${FIG[m.kind].name}, with ${m.rules.length ? m.rules.map(r => RULES[r.id].name).join(' and ') : 'no rules'}` : '',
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
/** A key hint on a button. The phone app has no keyboard, so it draws none and returns 0. */
function keyChip(k, xr, cy) {
  if (IN_APP) return 0;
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
  const kw = o.key && !IN_APP ? keyChip(o.key, x + w - 6, y + h / 2) + 6 : 0;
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
  const key = c.fog ? 'back' : `${c.r}${c.s}${c.enh || ''}${c.enh2 || ''}`;
  if (CARD[key]) return CARD[key];
  const cv = mk(CW, CH), g = cv.getContext('2d'); const R = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  if (c.fog) {
    R(0, 0, CW, CH, '#1a0a10'); R(2, 2, CW - 4, CH - 4, '#6a1a26'); R(4, 4, CW - 8, CH - 8, '#4a1018');
    for (let y = 6; y < CH - 6; y += 4) for (let x = 6 + (y % 8 ? 2 : 0); x < CW - 6; x += 4) R(x, y, 2, 2, '#8a2a34');
    R(12, 18, 10, 12, '#c8a040'); R(14, 20, 6, 8, '#4a1018');
  } else {
    const face = isUp(c, 'crystal') ? '#cfe6f0' : isUp(c, 'gilded') ? '#f0d890' : '#ece0c4';
    R(0, 0, CW, CH, '#1a0e12'); R(2, 2, CW - 4, CH - 4, face);
    if (c.enh) { const ec = ENH[c.enh].col; R(2, 2, CW - 4, 2, ec); R(2, CH - 4, CW - 4, 2, ec); R(2, 2, 2, CH - 4, ec); R(CW - 4, 2, 2, CH - 4, ec); }
    // A second upgrade (round 34): an inner frame in its colour.
    if (c.enh2) { const ec = ENH[c.enh2].col; R(4, 4, CW - 8, 1, ec); R(4, CH - 5, CW - 8, 1, ec); R(4, 4, 1, CH - 8, ec); R(CW - 5, 4, 1, CH - 8, ec); }
    R(4, CH - 6, CW - 8, 2, 'rgba(0,0,0,0.12)');
    const col = SUIT_COL[c.s]; g.fillStyle = col; g.font = `bold 11px ${FONT}`; g.textAlign = 'left'; g.textBaseline = 'top';
    g.fillText(rankLabel(c.r), 5, 4); g.textAlign = 'right'; g.textBaseline = 'bottom'; g.fillText(rankLabel(c.r), CW - 5, CH - 3);
    const m = MASK[c.s]; for (let j = 0; j < 7; j++) for (let i = 0; i < 7; i++) if (m[j][i] === '#') R(10 + i * 2, 17 + j * 2, 2, 2, col);
    if (isUp(c, 'runed')) { R(6, 36, 2, 2, '#3a8ae0'); R(10, 38, 2, 2, '#3a8ae0'); }
    if (isUp(c, 'serrated')) for (let i = 0; i < 4; i++) R(6 + i * 6, 40, 3, 2, '#c83a2a');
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
    if (c.enh2) rect(-CW / 2 + 1, CH / 2 - 2, CW - 2, 1, ENH[c.enh2].col);
  }
  // A Wild Card (round 33): a band of the four suit colours along the bottom edge.
  if (c.wild && !c.fog) ['#6a70a8', '#d02030', '#e08020', '#3a9a4a'].forEach((col, k) => rect(-CW / 2 + 2 + k * (CW - 4) / 4, CH / 2 - 3, (CW - 4) / 4, 2, col));
  if (o.dim) rect(-CW / 2, -CH / 2, CW, CH, 'rgba(10,8,14,0.55)');
  if (o.tint) rect(-CW / 2, -CH / 2, CW, CH, o.tint);
  ctx.restore();
}
function cardTip(c) { if (c.fog) return 'Face down (Fog). It turns over when thrown or discarded.'; const n = `${rankLabel(c.r)} of ${SUIT_NAME[c.s]}: ${cardPts(c.r)} points${c.wild ? '. Wild: it counts as every suit' : ''}`; return upsOf(c).reduce((a, u) => `${a}. ${ENH[u].name}: ${ENH[u].desc()}`, n); }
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
/** Where item slot i sits: 4 slots spread out, 5 closer, 6 (Deep Pockets) smaller. z is the slot's size. */
function itemSlotPos(i) {
  const n = run ? engineItemSlots(tune, run) : tune.itemSlots;
  return n >= 6 ? { x: 178 + i * 29, y: PANEL_Y + 10, z: 28 } : { x: n > 4 ? 182 + i * 34 : 190 + i * 40, y: PANEL_Y + 8, z: 34 };
}
function drawItemIcon(it, x, y, s = 3) { const d = ITEM[it.id]; drawMask(d.sh, x, y, s, d.c[0], d.c[1], '#ffffff'); }
/** The item slot under a point, or -1. */
function itemSlotAt(pt) { for (let i = 0; i < state.items.length; i++) { const p = itemSlotPos(i); if (pt.x >= p.x && pt.x < p.x + p.z && pt.y >= p.y && pt.y < p.y + p.z) return i; } return -1; }
const canMoveItems = () => scene === 'play' && run && !busy() && run.screen !== 'won' && run.screen !== 'lost' && state.items.length > 1 && !state.levelsOpen && (state.mode !== 'fight' || (state.fight && state.fight.phase === 'choose'));
/** Moving items (round 27): tap an item to pick it up, then tap another slot to swap the two. Tapping it again puts it down. */
function itemTap(i, sellable) {
  const sel = state.itemSel;
  if (sel === undefined || sel === null || sel >= state.items.length) { state.itemSel = i; sfx.click(); return; }
  if (sel === i) { state.itemSel = null; sfx.click(); return; }
  state.itemSel = null;
  if (canMoveItems()) act({ t: 'moveItem', from: sel, to: i }); else { state.itemSel = i; sfx.click(); }
}
function drawItemSlots(sellable) {
  const nSlots = run ? engineItemSlots(tune, run) : tune.itemSlots, tappable = sellable || canMoveItems();
  if (!tappable || (state.itemSel ?? -1) >= state.items.length) state.itemSel = null;
  const sel = state.itemSel ?? -1;
  for (let i = 0; i < nSlots && i < 6; i++) {
    const p = itemSlotPos(i), it = state.items[i], z = p.z, k = z >= 34 ? 3 : 2, o = z >= 34 ? 5 : 6;
    const fl = state.itemFlash && state.itemFlash.slot === i && state.itemFlash.t > 0;
    const picked = sel === i, target = sel >= 0 && !picked && !!it && canMoveItems();
    rect(p.x, p.y, z, z, picked ? '#ffcf70' : target ? '#7a6030' : '#0a060c'); rect(p.x + 2, p.y + 2, z - 4, z - 4, fl ? '#7a5a2a' : picked ? '#4a3420' : '#22181e');
    if (it) { const d = ITEM[it.id]; rect(p.x + 2, p.y + 2, z - 4, 2, RAR_COL[d.rar]);
      drawItemIcon(it, p.x + o, p.y + o - (picked ? 2 : 0), k);
      const how = !tappable ? '' : picked ? 'Tap another item to swap them, or tap this one again to put it down' : sel >= 0 && canMoveItems() ? `Tap to swap with ${ITEM[state.items[sel].id].name}` : sellable ? 'Tap to pick it up: then sell it, or tap another item to swap' : 'Tap to pick it up, then tap another item to swap';
      reg(p.x, p.y, z, z, tappable ? () => itemTap(i, sellable) : null, `${i + 1}. ${d.name} (${RAR[d.rar]}): ${d.desc()}. Items score left to right.${how ? ' ' + how : ''}`); }
    else { rect(p.x + z / 2 - 3, p.y + z / 2 - 1, 6, 2, '#3a2a30'); }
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
  if (state.charm) { const C = CHARM[state.charm]; drawMask(C.sh, 94, PANEL_Y + 53, 1.5, C.c[0], C.c[1]); text(C.name, 108, PANEL_Y + 59, 8, RAR_COL[C.rar], 'left', true, false);
    reg(92, PANEL_Y + 51, 86, 15, null, `Charm: ${C.name} (${RAR[C.rar]}). ${C.desc()}${state.friend ? `. Your old friend: ${FIG[state.friend].name} (${HEROES.find(h => h.id === state.friend).ability})` : ''}`); }
  drawItemSlots(sellable);
  const sel = state.itemSel ?? -1, si = sel >= 0 ? state.items[sel] : null;
  if (si && sellable) { const d = ITEM[si.id], v = run ? engineSellValue(tune, si.id, run) : Math.floor(itemCost(d) * tune.sellPct / 100);
    button(184, PANEL_Y + 47, 164, 17, `Sell ${d.name} for $${v}`, () => { state.itemSel = null; sellItem(sel); }, { size: 8, col: '#8a3a2a' }); return; }
  const hint = si ? 'Tap another item to swap' : sellable ? (state.items.length > 1 ? 'Tap an item to sell or swap it' : 'Tap an item to sell it') : state.items.length > 1 && (loadProfile().life || {}).moves < 3 ? 'Tap two items to swap: they score left to right' : '';
  if (hint) text(hint, 266, PANEL_Y + 54, 8, '#a89880', 'center', true, false);
}

// ---- Backdrop: the Pixelwright hall, framed so the gate and the monster sit centre-right ----
const SCENE_DX = -280, SCENE_DY = 30;
function backdrop(t, dim = 0) {
  bg('fight');
  ctx.save(); ctx.translate(SCENE_DX, SCENE_DY); ctx.drawImage(BG.fight, 0, 0, 640, 360); drawTorches(t); ctx.restore();
  // A hard map washes the hall in its own colour (round 31).
  const tint = scene === 'play' && run && state.mode !== 'route' && curMapView().tint;
  if (tint) { ctx.save(); ctx.globalCompositeOperation = 'color'; ctx.globalAlpha = 0.45; rect(0, SCENE_DY, W, 330, tint); ctx.restore(); }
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
function saveRun() { try { if (run && run.screen !== 'won' && run.screen !== 'lost') store.setItem(RUN_KEY, JSON.stringify({ version: RUN_VERSION, run, origin: runOrigin, log: runLog })); else store.removeItem(RUN_KEY); } catch { state.msg = { s: 'Could not save: storage is full or blocked', t: 2 }; } }
function loadRun() {
  let raw = null;
  try { raw = store.getItem(RUN_KEY); } catch { return null; }
  if (!raw) return null;
  try {
    const sv = JSON.parse(raw);
    if (sv && sv.version === RUN_VERSION && sv.run && sv.run.version === 2) { runOrigin = sv.origin || null; runLog = sv.origin && Array.isArray(sv.log) ? sv.log : null; return sv.run; }
  } catch { /* unreadable: set aside below */ }
  try { store.removeItem(RUN_KEY); } catch { /* ignore */ }
  state.msg = { s: 'This run was saved by a different version and can\'t be continued', t: 3 };
  return null;
}
function continueRun() {
  const saved = loadRun(); if (!saved) return;
  run = saved; state.mode = null; state.fight = null; state.tut = false; state.heroAnim = null;
  sync(); scene = 'play'; transition();
  banner('Welcome back', `${MAPS[run.mapId ?? run.mapIndex].name}, depth ${run.mapIndex + 1} of ${tune.mapCount}`);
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
  if (state.heroAnim) state.heroAnim.t += dt;
  if (pressed('KeyL') && state.hero) state.levelsOpen = !state.levelsOpen;
}
function fightUpdate(dt) {
  const F = state.fight, m = F.mon;
  if (pressed('KeyQ')) castRite(0); if (pressed('KeyW')) castRite(1); if (pressed('KeyE')) castRite(2);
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
  m.flash = Math.max(0, m.flash - dt * 2.5); m.lunge = Math.max(0, m.lunge - dt); if (m.anim) m.anim.t += dt;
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
      const all = HERO_KEYS.concat(MONSTER_KEYS), page = Math.max(0, Math.min(Math.ceil(all.length / 5) - 1, (+params.get('figpage') || 1) - 1)), per = 5, ids = all.slice(page * per, page * per + per);
      ids.forEach((id, i) => { const anims = Object.keys(CAST[id].anims), y = 16 + i * 122, big = ['ogre', 'golem', 'warden', 'matron', 'drowned', 'colossus', 'wyrm'].includes(id);
        text(FIG[id].name, 6, y, 8, '#f0e2c8', 'left', true, false);
        anims.forEach((an, j) => { const n = frameCount(id, an), f = Math.floor(state.t * 6) % (n + 3); drawCast(id, an, Math.min(f, n - 1), 30 + j * 58, y + 104, { k: big ? 2 : 3 }); text(an, 30 + j * 58, y + 114, 7, '#a89880', 'center', false, false); }); });
      text(`Page ${page + 1} of 4: add ?figpage=1 to 4 to the address.`, W / 2, 630, 8, '#a89880', 'center', true, false);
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
      dtext('POKEROES', W / 2, 258, 46, '#ffcf70');
      para('Throw poker hands. Break the monsters who break the rules.', W / 2, 318, 300, 12, '#e8d0b0', 16, 'center');
      text('Tap cards to raise them, then throw', W / 2, 370, 10, '#c8b498', 'center', true, false);
      if (!IN_APP) text('Keys: 1-9 raise, D discard, Space throw, M mute, N music', W / 2, 386, 9, '#a89880', 'center', true, false);
      state.canContinue = !!(state.canContinueChecked ? state.canContinue : (state.canContinueChecked = true, (() => { try { return !!store.getItem(RUN_KEY); } catch { return false; } })()));
      if (state.canContinue) button(70, 440, 220, 38, 'Continue run', continueRun, { size: 14, key: 'C', col: '#c4562a' });
      button(70, state.canContinue ? 490 : 450, 220, 38, state.canContinue ? 'New run' : 'Begin', toSelect, { size: 14, key: 'Enter', col: state.canContinue ? '#5a2e2a' : '#c4562a' });
      { const y = state.canContinue ? 536 : 496, db = dailyBest(loadProfile());
        button(70, y, 70, 30, 'Codex', toCodex, { size: 11, key: 'X', col: '#2a3a5a', tip: 'Items, builds, feats and best results you have found' });
        button(220, y, 70, 30, 'Scores', toScores, { size: 11, key: 'K', col: '#4a3a1a', tip: 'Your ten best runs, with their score and rank' });
        button(145, y, 70, 30, 'Daily', toDaily, { size: 11, key: 'Y', col: '#2a4a3a', tip: `One seed for everyone today, on Normal with no Oath. Today's best: ${db < 0 ? 'none yet' : db >= 99 ? 'won' : `map ${db + 1}`}` }); }
      // The app has no keys, so sound, music and the privacy policy get buttons.
      if (IN_APP) {
        const y = state.canContinue ? 576 : 536;
        button(70, y, 70, 26, muted ? 'Sound off' : 'Sound on', () => { setMuted(!muted); sfx.click(); }, { size: 10, col: '#2a2430' });
        button(145, y, 70, 26, music.on ? 'Music on' : 'Music off', () => { setMusic(!music.on); sfx.click(); }, { size: 10, col: '#2a2430' });
        button(220, y, 70, 26, 'Privacy', () => { window.open(PRIVACY_URL, '_blank'); }, { size: 10, col: '#2a2430' });
      } else if (!standalone()) para('Add this game to your Home Screen to play offline and keep your saves.', W / 2, 584, 300, 9, '#8a7a6a', 12, 'center');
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
    update(dt) { state.t += dt; if (pressed('Escape') || pressed('Enter') || pressed('KeyX')) { scene = 'title'; transition(); }
      CODEX_TABS.forEach(([id], i) => { if (pressed('Digit' + (i + 1))) { state.codexTab = id; state.codexPage = 0; } });
      if (pressed('ArrowRight')) state.codexPage = (state.codexPage || 0) + 1; if (pressed('ArrowLeft')) state.codexPage = Math.max(0, (state.codexPage || 0) - 1); },
    draw() {
      backdrop(state.t, 0.7);
      const p = loadProfile(), c = codexOf(p), locked = lockedItems(p), pts = codexPoints(p), tab = state.codexTab || 'items';
      dtext('Codex', W / 2, 18, 18, '#ffcf70');
      CODEX_TABS.forEach(([id, name], i) => button(8 + i * 87, 32, 83, 22, name, () => { state.codexTab = id; state.codexPage = 0; sfx.click(); }, { key: String(i + 1), size: 9, col: tab === id ? '#7a4a2a' : '#2a2230' }));
      // Pages (round 32): the charm and achievement lists are longer than one screen.
      const pager = (total, per, y) => {
        const pages = Math.max(1, Math.ceil(total / per)), pg = Math.min(pages - 1, state.codexPage || 0); state.codexPage = pg;
        if (pages > 1) {
          button(12, y, 90, 22, 'Previous', () => { state.codexPage = Math.max(0, pg - 1); sfx.click(); }, { key: '<', size: 9, col: '#2a2230', disabled: pg === 0 });
          text(`Page ${pg + 1} of ${pages}`, W / 2, y + 11, 9, '#c8b498', 'center', true, false);
          button(258, y, 90, 22, 'Next', () => { state.codexPage = Math.min(pages - 1, pg + 1); sfx.click(); }, { key: '>', size: 9, col: '#2a2230', disabled: pg === pages - 1 });
        }
        return [pg * per, pg * per + per];
      };
      if (tab === 'items') {
        const nextId = CODEX_LOCKED.find(id => locked.includes(id));
        para(nextId ? `${pts} Codex point${pts === 1 ? '' : 's'}. Next Codex unlock: ${ITEM[nextId].name}. Achievements unlock the other locked items.` : `${pts} Codex points. Achievements unlock the rest.`, W / 2, 64, 330, 8, '#e0d0b8', 11, 'center');
        text(`Items found ${c.items.length} of ${ENGINE_ITEM_IDS.length}`, 12, 84, 10, '#ffe0a0', 'left');
        // Round 32: 108 items, 10 a row in smaller cells.
        ENGINE_ITEM_IDS.forEach((id, i) => { const x = 12 + (i % 10) * 34, y = 92 + Math.floor(i / 10) * 34, d = ITEM[id];
          const found = c.items.includes(id), isLocked = locked.includes(id), a = ACH.find(q => q.item === id);
          rect(x, y, 31, 31, '#0a060c'); rect(x + 2, y + 2, 27, 27, found ? '#22181e' : '#120c14'); rect(x + 2, y + 2, 27, 2, isLocked ? '#3a2a40' : RAR_COL[d.rar]);
          if (isLocked) { text('?', x + 15, y + 16, 13, '#5a4a5a'); reg(x, y, 31, 31, null, a ? `Locked (${RAR[d.rar]}). Achievement ${a.name}: ${a.desc}.` : `Locked. It unlocks at ${CODEX_LOCKED.indexOf(id) + 1} Codex points.`); }
          else { ctx.save(); if (!found) ctx.globalAlpha = 0.25; drawItemIcon({ id }, x + 4, y + 4); ctx.restore();
            reg(x, y, 31, 31, null, found ? `${d.name} (${RAR[d.rar]}): ${d.desc()}` : `${d.name} (${RAR[d.rar]}): not found yet. ${d.desc()}`); } });
        let y = 92 + Math.ceil(ENGINE_ITEM_IDS.length / 10) * 34 + 10;
        text(`Builds discovered ${c.families.length} of ${FAMILIES.length}`, 12, y, 10, '#ffe0a0', 'left'); y += 13;
        FAMILIES.forEach((f, i) => { const x = 12 + (i % 3) * 114, yy = y + Math.floor(i / 3) * 15, got = c.families.includes(f.id);
          text(got ? f.name.split(' (')[0] : '? ? ?', x + 12, yy + 5, 8, got ? '#c8f0c0' : '#6a6070', 'left', true, false); rect(x, yy + 1, 7, 7, got ? '#5ac85a' : '#2a2230');
          reg(x, yy - 4, 112, 15, null, got ? `${f.name}. Key items: ${f.items.map(id => ITEM[id].name).join(', ')}${f.deck ? `. Deck: ${f.deck.text}` : ''}` : 'Put this build together in a run to reveal it. Each new build is a Codex point.'); });
      } else if (tab === 'charms') {
        const open = CHARM_IDS.filter(id => charmUnlocked(p, id)).length;
        text(`Charms ${open} of ${CHARM_IDS.length}. Each run offers 3 to pick from.`, 12, 68, 10, '#ffe0a0', 'left');
        const [c0, c1] = pager(CHARM_IDS.length, 18, 552);
        CHARM_IDS.slice(c0, c1).forEach((id, i) => { const C = CHARM[id], y = 78 + i * 26, got = charmUnlocked(p, id);
          rect(12, y, 22, 22, '#0a060c'); rect(13, y + 1, 20, 20, got ? '#22181e' : '#120c14');
          if (got) drawMask(C.sh, 15, y + 3, 2, C.c[0], C.c[1]); else text('?', 23, y + 12, 10, '#5a4a5a');
          text(C.name, 40, y + 6, 9, got ? RAR_COL[C.rar] : '#6a6070', 'left', true, false); text(RAR[C.rar], 344, y + 6, 7, RAR_COL[C.rar], 'right', true, false);
          text(got ? C.desc() : `To unlock: ${C.how}`, 40, y + 17, 7, got ? '#e0d4c0' : '#9a8a90', 'left', false, false);
          reg(12, y, 336, 24, null, `${C.name} (${RAR[C.rar]}): ${C.desc()}. ${got ? 'Unlocked' : `To unlock: ${C.how}`}.`); });
      } else if (tab === 'ach') {
        const got = c.ach || [], feats = c.feats || [];
        text(`Achievements ${got.length + feats.length} of ${ACH.length + FEATS.length}`, 12, 68, 10, '#ffe0a0', 'left');
        const rows = FEATS.map(f => ({ name: f.name, desc: 'Gives a Codex point', done: feats.includes(f.id), tip: `${f.name}. Each feat is a Codex point.` }))
          .concat(ACH.map(a => ({ name: a.name, desc: a.desc, done: got.includes(a.id), tip: `${a.name}: ${a.desc}. Unlocks ${ITEM[a.item].name} (${RAR[ITEM[a.item].rar]}).`, item: a.item })));
        const [a0, a1] = pager(rows.length, 33, 552);
        rows.slice(a0, a1).forEach((r, i) => { const y = 78 + i * 14;
          rect(12, y + 1, 8, 8, r.done ? '#8ae8ff' : '#2a2230');
          text(r.item ? r.name : r.name.slice(0, 34), 26, y + 5, 8, r.done ? '#d0f4ff' : '#c8b8a8', 'left', true, false);
          if (r.item) { text(r.desc.length > 44 ? r.desc.slice(0, 43) + '…' : r.desc, 108, y + 5, 7, '#9a8a90', 'left', false, false); text(ITEM[r.item].name, 348, y + 5, 7, r.done ? RAR_COL[ITEM[r.item].rar] : '#5a5060', 'right', false, false); }
          reg(12, y - 2, 336, 14, null, r.tip); });
      } else {
        let y = 70;
        text('Best results', 12, y, 10, '#ffe0a0', 'left'); y += 22;
        MODE_LIST.forEach((m, k) => text(MODE_NAME[m], 150 + k * 70, y - 8, 8, '#a89880', 'center', true, false));
        HEROES.forEach((h, i) => { const b = c.best[h.id] || {}, yy = y + i * 17;
          text(FIG[h.id].name, 12, yy + 6, 9, '#e0d4c0', 'left', true, false);
          MODE_LIST.forEach((m, k) => { const v = b[m]; text(v === undefined ? '-' : v >= 99 ? (v > 99 ? `Won, Oath ${v - 99}` : 'Won') : `Map ${v + 1}`, 150 + k * 70, yy + 6, 9, v >= 99 ? '#ffd060' : v === undefined ? '#5a5060' : '#c8b498', 'center', true, false); }); });
        y += HEROES.length * 17 + 16;
        const L = lifeOf(p);
        text('Lifetime', 12, y, 10, '#ffe0a0', 'left'); y += 16;
        [['Runs', L.runs], ['Wins', L.wins], ['Monsters slain', L.kills], ['Elites slain', L.elites], ['Bosses slain', L.bosses], ['Gold spent', `$${L.spent}`], ['Rites cast', L.rites], ['Deepest map', L.maxMap || '-']]
          .forEach(([k, v], i) => { const x = 12 + (i % 2) * 172, yy = y + Math.floor(i / 2) * 16; text(k, x, yy, 9, '#c8b498', 'left', true, false); text(String(v), x + 160, yy, 9, '#fff', 'right', true, false); });
      }
      button(70, 604, 220, 30, 'Back', () => { scene = 'title'; transition(); }, { key: 'Esc', size: 12, col: '#4a3038' });
    },
  },
  charm: {
    update(dt) {
      state.t += dt; const P = state.charmPick; if (!P) { scene = 'select'; return; }
      P.t += dt; const n = P.offer.length;
      if (pressed('ArrowDown') || pressed('ArrowRight')) { P.sel = (P.sel + 1) % n; sfx.click(); }
      if (pressed('ArrowUp') || pressed('ArrowLeft')) { P.sel = (P.sel + n - 1) % n; sfx.click(); }
      for (let i = 0; i < n; i++) if (pressed('Digit' + (i + 1))) pickCharm(i);
      if (pressed('Enter') || pressed('Space')) pickCharm(P.sel);
    },
    draw() {
      backdrop(state.t, 0.6);
      const P = state.charmPick; if (!P) return;
      dtext('Choose a charm', W / 2, 40, 18, '#ffcf70');
      text(`${FIG[P.go.h.id].name} · ${MODE_NAME[P.go.mode]}${P.go.oath ? ` · Oath ${P.go.oath}` : ''}`, W / 2, 62, 10, '#c8b498', 'center', true, false);
      para('It lasts the whole run. Tap one to begin.', W / 2, 80, 300, 9, '#a89880', 12, 'center');
      const n = P.offer.length, hh = 104, gap = 14, top = 104 + (3 - n) * (hh + gap) / 2;
      P.offer.forEach((id, i) => {
        const C = CHARM[id], x = 16, w = 328, y = top + i * (hh + gap) + Math.round(Math.max(0, 1 - (P.t - i * 0.08) * 5) * 30);
        const on = P.sel === i || hot(x, y, w, hh), col = RAR_COL[C.rar];
        panel(x, y, w, hh, on ? 'rgba(54,30,24,0.96)' : 'rgba(18,13,22,0.94)', on ? col : '#4a3630');
        rect(x + 3, y + 3, w - 6, 3, col);
        const bob = on ? Math.round(Math.sin(state.t * 4) * 2) : 0;
        rect(x + 12, y + 18, 64, 64, '#0a060c'); rect(x + 14, y + 20, 60, 60, '#22181e');
        if (C.rar >= 2) { ctx.save(); ctx.globalAlpha = 0.25 + 0.15 * Math.sin(state.t * 3 + i); rect(x + 14, y + 20, 60, 60, col); ctx.restore(); }
        drawMask(C.sh, x + 23, y + 29 + bob, 6, C.c[0], C.c[1]);
        dtext(C.name, x + 88, y + 24, 13, col, 'left');
        text(RAR[C.rar], x + w - 12, y + 24, 9, col, 'right', true, false);
        para(C.desc(), x + 88, y + 46, w - 100, 10, '#e0d4c0', 13, 'left');
        keyChip(String(i + 1), x + w - 16, y + hh - 14);
        reg(x, y, w, hh, () => pickCharm(i), `${C.name} (${RAR[C.rar]}). ${C.desc()}`);
      });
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
      dtext('Choose your hero', W / 2, 18, 18, '#ffcf70');
      const prof = loadProfile();
      // Round 35: ten heroes, so a grid of 2 rows of 5, and the chosen hero in full below.
      const silhouette = (id, x, y, k) => {
        for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) drawCast(id, 'front', 0, x + dx, y + dy, { k, shade: '#666666' });
        drawCast(id, 'front', 0, x, y, { k, shade: '#000000' });
      };
      HEROES.forEach((h, i) => {
        const x = 8 + (i % 5) * 69, y = 30 + Math.floor(i / 5) * 70, w = 66, hh = 66, sel = state.sel === i, open = heroUnlocked(prof, i);
        panel(x, y, w, hh, sel ? (open ? 'rgba(54,30,24,0.95)' : 'rgba(40,30,30,0.95)') : 'rgba(18,13,22,0.9)', sel ? '#e0a040' : open ? '#4a3630' : '#3a2a2a');
        ctx.save(); ctx.beginPath(); ctx.rect(x + 2, y + 2, w - 4, hh - 16); ctx.clip();
        if (open) drawCast(h.id, 'front', sel ? Math.floor(state.t * 2.5) % 2 : 0, x + w / 2 - 4, y + hh - 16, { k: 1.6 }); else silhouette(h.id, x + w / 2 - 4, y + hh - 16, 1.6);
        ctx.restore();
        text(open ? FIG[h.id].name : '???', x + w / 2, y + hh - 8, 8, open ? (sel ? '#ffe0a0' : '#c8b498') : '#8a7a6a', 'center', true, false);
        reg(x, y, w, hh, () => { if (state.sel === i && open) { sfx.level(); startRun(i); } else { state.sel = i; sfx.click(); } }, open ? `${FIG[h.id].name}, ${h.title}` : lockText(prof, i));
      });
      { const i = state.sel, h = HEROES[i], open = heroUnlocked(prof, i), C = HERO_CALL[h.id], x = 8, y = 172, w = 344, hh = 286;
        panel(x, y, w, hh, open ? 'rgba(30,18,22,0.95)' : 'rgba(18,13,22,0.9)', open ? '#e0a040' : '#3a2a2a');
        ctx.save(); ctx.beginPath(); ctx.rect(x + 3, y + 3, 128, 168); ctx.clip();
        if (open) drawCast(h.id, 'front', Math.floor(state.t * 2.5) % 2, x + 62, y + 160, { k: 4 }); else silhouette(h.id, x + 62, y + 160, 4);
        ctx.restore();
        const tx = x + 136, tw = w - 146;
        if (!open) {
          dtext('???', tx, y + 18, 16, '#8a7a6a', 'left'); text('Locked', x + w - 10, y + 14, 9, '#8a7a6a', 'right', true, false);
          para(lockText(prof, i), tx, y + 44, tw, 10, '#c8b498', 13, 'left');
        } else {
          dtext(FIG[h.id].name, tx, y + 18, 16, '#ffe0a0', 'left');
          text(`${h.title}, ${C.epithet}`, tx, y + 38, 9, C.col, 'left', true, false);
          text(`HP ${tune[h.id + '_hp']}`, tx, y + 56, 10, '#ff7a6a', 'left'); text(`Discards ${tune.discardsPerFight + tune[h.id + '_disc']} a fight`, tx + 56, y + 56, 10, '#8ac8ff', 'left');
          para(Object.entries(h.bonus).map(([hand, key]) => `${HAND_NAME[hand]} +${tune[key]}`).join(', ') + ' Mult', tx, y + 72, tw, 9, '#ffb070', 12, 'left');
          text(h.ability, tx, y + 96, 11, '#e0c0ff', 'left');
          para(h.desc(), tx, y + 112, tw, 9, '#e0d4c0', 12, 'left');
          para(`"${C.line}"`, x + 12, y + 186, w - 24, 10, '#ffe0a0', 13, 'left');
          para(C.story, x + 12, y + 204, w - 24, 9, '#a89880', 12, 'left');
        }
        reg(x, y, w, hh, null, open ? `${h.ability}: ${h.desc()}` : lockText(prof, i)); }
      drawCharmNote(prof);
      if (!heroModeUnlocked(prof, state.sel, state.modeSel || 'normal')) state.modeSel = 'normal';
      MODE_LIST.forEach((m, i) => { const open = heroModeUnlocked(prof, state.sel, m), on = state.modeSel === m;
        button(8 + i * 116, 512, 112, 30, open ? MODE_NAME[m] : `${MODE_NAME[m]} (locked)`, () => pickMode(m),
          { key: String(i + 1), size: 11, col: on ? MODE_COL[m] : '#2a2230', disabled: !open,
            tip: !open ? (heroUnlocked(prof, state.sel) ? modeLockText(state.sel, m) : lockText(prof, state.sel)) : m === 'normal' ? 'The standard dungeon' : m === 'brutal' ? `Monsters have +${tune.brutal_hp - 100}% HP and +${tune.brutal_atk - 100}% attack` : `Every monster's first countdown is ${tune.hellFirstCd}. +${tune.hell_hp - 100}% HP, +${tune.hell_atk - 100}% attack` });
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
      if (state.bossIntro) { const B = state.bossIntro; B.t += dt; if (!B.first && B.t > 2.6) state.bossIntro = null; else if (pressed('Enter') || pressed('Space')) endBossIntro(); return; }
      if (md === 'fight') fightUpdate(dt);
      else if (md === 'route') { const n = state.route ? state.route.opts.length : 1; navKeys(n); for (let i = 0; i < n; i++) if (pressed('Digit' + (i + 1))) pickRoute(i); if (pressed('Enter') || pressed('Space')) pickRoute(state.sel % n); }
      else if (md === 'map') { const R = reachable(); navKeys(R.length); if (pressed('Enter') || pressed('Space')) enterNode(R[state.sel] || R[0]); }
      else if (md === 'reward') { for (let i = 0; i < 3; i++) if (pressed('Digit' + (i + 1))) chooseReward(i); navKeys(3); if (pressed('Enter') || pressed('Space')) chooseReward(state.sel); }
      else if (md === 'shop') { for (let i = 0; i < (state.shop ? state.shop.offers.length : 3); i++) if (pressed('Digit' + (i + 1))) buyItem(i); if (pressed('KeyR')) reroll(); if (pressed('KeyH')) buyHeal(); if (pressed('KeyP')) buyPack(); if (pressed('KeyI')) buyRite(); if (pressed('Enter') || pressed('Space')) leaveShop(); }
      else if (md === 'pack') { for (let i = 0; i < 3; i++) if (pressed('Digit' + (i + 1))) packPick(i); if (pressed('Enter') || pressed('Escape')) packSkip(); }
      else if (md === 'camp') { const C = state.camp; if (C.choices) { for (let i = 0; i < 3; i++) if (pressed('Digit' + (i + 1))) campPick(i); } else { if (pressed('Digit1')) campRest(); if (pressed('Digit2')) campTrain(); } }
      else if (md === 'relic') { for (let i = 0; i < 3; i++) if (pressed('Digit' + (i + 1))) relicPick(i); if (pressed('Enter')) toMap(); }
      else if (md === 'cache') { if (pressed('Enter') || pressed('Space')) toMap(); }
      else if (md === 'forge') { if (pressed('Escape') && state.forge.src !== null) state.forge.src = null; else if (pressed('Enter')) toMap(); }
      else if (md === 'altar') { const A = state.altar; if (A.picking) { if (pressed('Escape')) A.picking = false; } else { for (let i = 0; i < 4; i++) if (pressed('Digit' + (i + 1))) altarBuy(i); if (pressed('Enter')) toMap(); } }
    },
    draw() {
      const md = state.mode;
      ctx.save();
      if (state.shake > 0) ctx.translate(Math.round((vr() - 0.5) * state.shake), Math.round((vr() - 0.5) * state.shake));
      if (md === 'fight') drawFight(); else if (md === 'map') drawMap(); else if (md === 'route') drawRoute(); else drawRoom();
      state.parts.forEach(p => rect(Math.round(p.x / 2) * 2, Math.round(p.y / 2) * 2, p.s, p.s, p.c));
      ctx.restore();
      state.popups.forEach(p => { const k = p.t / p.life; ctx.globalAlpha = k > 0.7 ? (1 - k) / 0.3 : 1; text(p.s, p.x, p.y - k * 26 - (p.t < 0.1 ? (0.1 - p.t) * 40 : 0), p.size, p.col); ctx.globalAlpha = 1; });
      if (state.banner) { const b = state.banner, a = Math.min(1, b.t * 4, (2.4 - b.t) * 3);
        ctx.globalAlpha = Math.max(0, a); rect(0, 250, W, 62, 'rgba(8,4,10,0.88)'); rect(0, 250, W, 2, '#c08030'); rect(0, 310, W, 2, '#c08030');
        dtext(b.text, W / 2, 273, 20, '#ffcf70'); text(b.sub, W / 2, 296, 10, '#e8d0b0', 'center', true, false); ctx.globalAlpha = 1; }
      if (state.msg) { panel(20, 6, 320, 24, 'rgba(60,14,14,0.95)', '#c04030'); text(state.msg.s, W / 2, 18, 9, '#ffe0d0'); }
      if (state.levelsOpen) drawLevels();
      if (state.bossIntro && scene === 'play') drawBossIntro();
      if (muted) text('Muted (M)', W - 6, H - 6, 8, '#a09080', 'right', true, false);
    },
  },
  over: {
    update(dt) { state.t += dt; if (pressed('KeyO')) endO(); else if (pressed('Enter') || pressed('KeyR')) againRun(); else if (pressed('KeyT') || pressed('Escape')) toTitle(); },
    draw() { scenes.play.draw(); endPanel('You have fallen', '#ff6a5a'); },
  },
  reveal: {
    update(dt) { state.t += dt; const R = state.reveal; if (!R) { scene = 'results'; return; } R.t += dt; if (pressed('Enter') || pressed('Space')) nextReveal(); },
    draw() { if (state.reveal) drawHeroReveal(); },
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
  const rows = [['Hero', `${HEROES_NAME()} · ${MODE_NAME[state.lastRunMode || 'normal']}`], ['Areas cleared', String((state.cleared || []).length + (scene === 'results' && state.lastWon ? 1 : 0))], ['Monsters slain', String(state.kills)], ['Best throw', fmt(state.best)]];
  if (R) rows.push(['Build', R.family]);
  rows.forEach(([a, b], i) => { text(a, 32, y + i * 20, 10, '#c8b498', 'left', true, false); text(b, 328, y + i * 20, 10, '#ffe0a0', 'right'); });
  y += rows.length * 20 + 6;
  const its = R ? R.items : state.items.map(it => it.id);
  its.forEach((id, i) => { const x = 32 + i * 40; rect(x, y, 34, 34, '#0a060c'); rect(x + 2, y + 2, 30, 30, '#22181e'); drawItemIcon({ id }, x + 5, y + 5); reg(x, y, 34, 34, null, `${ITEM[id].name}: ${ITEM[id].desc()}`); });
  if (!its.length) text('No items', 32, y + 17, 10, '#6a6060', 'left', true, false);
  if (R && R.cause) text(`Slain by ${R.cause}`, W / 2, 184, 9, '#ff9a80', 'center', true, false);
  const nx = nextUnlockText(loadProfile(), Math.max(0, HEROES.findIndex(h => h.id === (run ? run.heroId : state.hero && state.hero.id))));
  if (nx) text(nx, W / 2, 428, 8, '#8ae8ff', 'center', true, false);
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
/** The hero's animation now: a throw or the death when one is playing, else the idle. */
function heroPose() {
  const A = state.heroAnim, id = state.hero.id;
  if (A) { const f = Math.floor(A.t / A.step); if (f < frameCount(id, A.k) || A.k === 'die') return [A.k, f]; state.heroAnim = null; }
  return ['idle', Math.floor(state.t * 2.2) % 2];
}
/** Draws the hero with feet at (x, y). */
function drawHeroFigure(x, y) {
  const [anim, f] = heroPose();
  drawCast(state.hero.id, anim, f, x, y, { flash: state.hurt ? state.hurt * 3 : 0, red: true });
}
/** Each boss's glow colour. */
const BOSS_GLOW = { warden: '#9a70ff', matron: '#d050a0', drowned: '#a070c0', colossus: '#ff50b0', wyrm: '#ff7020', pitboss: '#ff40c0', jester: '#40e0ff', croupier: '#40d0ff', abbess: '#90c040', voiddealer: '#7070ff' };
/** A boss's aura: a pulsing light on the floor and embers rising around it, in its glow colour. */
function bossGlow(m, x, y, hgt) {
  const col = BOSS_GLOW[m.kind] || '#ff6030', pulse = 0.5 + 0.5 * Math.sin(state.t * 3);
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(x, y - hgt * 0.45, 4, x, y - hgt * 0.45, hgt * 0.75);
  g.addColorStop(0, col + '55'); g.addColorStop(1, col + '00');
  ctx.globalAlpha = 0.55 + pulse * 0.45; ctx.fillStyle = g; ctx.fillRect(x - hgt, y - hgt * 1.3, hgt * 2, hgt * 1.4);
  for (let i = 0; i < 10; i++) {
    const life = (state.t * 0.45 + i * 0.137) % 1, ex = x + Math.sin(i * 2.4 + state.t * 1.3) * hgt * 0.42, ey = y - life * hgt * 1.1;
    ctx.globalAlpha = (1 - life) * 0.9; rect(Math.round(ex / 2) * 2, Math.round(ey / 2) * 2, i % 3 ? 2 : 4, i % 3 ? 2 : 4, col);
  }
  ctx.restore();
}
/** The monster's animation now: its death, an attack, or the idle. */
function monsterPose(m) {
  if (m.dying) return ['die', Math.floor(m.dying / 0.11)];
  if (m.anim) { const f = Math.floor(m.anim.t / m.anim.step); if (f < frameCount(m.kind, 'attack')) return ['attack', f]; m.anim = null; }
  return ['idle', Math.floor(state.t * 2.2) % 2];
}
function drawMonster(m) {
  const fly = m.kind === 'bat' || m.kind === 'wraith' || m.kind === 'matron';
  const bob = fly && !m.dying ? Math.round(Math.sin(state.t * 4)) * CAST_K : 0;
  const ph = m.lunge > 0 ? Math.sin((0.45 - m.lunge) / 0.45 * Math.PI) : 0;
  const x = MON_X - ph * 14, y = MON_FEET + bob + ph * 8, hgt = castHeight(m.kind);
  for (let i = -36; i < 36; i += 2) rect(MON_X + i, MON_FEET - 2 + Math.round(Math.abs(i) / 12), 2, 4 - Math.round(Math.abs(i) / 12), 'rgba(0,0,0,0.35)');
  const [anim, f] = monsterPose(m);
  if (m.dying) { drawCast(m.kind, anim, f, x, y, { alpha: Math.max(0, Math.min(1, 1 - (m.dying - 0.8) / 0.25)), flash: m.dying < 0.12 ? 1 : 0 }); return; }
  if (m.boss) bossGlow(m, x, y, hgt);
  drawCast(m.kind, anim, f, x, y, { flash: m.flash * 3, glow: m.boss ? BOSS_GLOW[m.kind] || '#ff6030' : null });
  const s = { w: 40 };
  const bx = Math.min(W - 34, MON_X + s.w), by = Math.max(112, MON_FEET - hgt - 10), urgent = m.cd === 1;
  const pulse = urgent ? Math.round(Math.sin(state.t * 10)) * 2 : 0;
  chamfer(bx - 1 - pulse, by - 1 - pulse, 28 + pulse * 2, 28 + pulse * 2, 6); ctx.fillStyle = urgent ? '#b0242e' : '#3a2230'; ctx.fill();
  ctx.strokeStyle = urgent ? '#ff8a7a' : T.edge; ctx.lineWidth = 1; ctx.stroke();
  drawMask('claw', bx + 2, by + 3, 2, '#f0d0b0'); text(String(m.cd), bx + 21, by + 18, 13, '#fff', 'center', true, true);
  reg(bx, by, 26, 26, null, `Attacks in ${m.cd} throw${m.cd > 1 ? 's' : ''} for ${m.atk} damage. It attacks every ${m.cdMax} throws.`);
}
/** The score climb at the monster (round 25): points x Mult boxes that pop on each step, then slide into the damage. */
function drawClimb(F) {
  const C = F.climb, d = F.disp; if (!C || !d) return;
  C.pop = Math.max(0, C.pop - 0.08);
  const y = MON_FEET + 14, cx = Math.min(W - 80, Math.max(80, MON_X));
  if (C.t0 !== null) {
    const f = C.dur > 0 ? Math.min(1, (state.t - C.t0) / C.dur) : 1, v = Math.round(C.dmg * (1 - Math.pow(1 - f, 3)));
    dtext(fmt(v), cx, y + 8, Math.round(18 + Math.min(16, Math.log10(C.dmg + 1) * 4) * f), '#ffe070', 'center'); return;
  }
  const s = 1 + C.pop * 0.35, pt = String(Math.round(d.pts)), mt = fmt(d.mult);
  setFont(Math.round(13 * s), true); const pw = ctx.measureText(pt).width + 14, mw = ctx.measureText(mt).width + 14, h = Math.round(18 * s);
  pill(cx - 8 - pw, y - h / 2, pw, h, T.mana, pt, '#0b1a26', Math.round(13 * s));
  text('×', cx, y + 1, 12, '#fff', 'center', true, true);
  pill(cx + 8, y - h / 2, mw, h, '#c42f3d', mt, '#fff', Math.round(13 * s));
}
function drawFight() {
  const F = state.fight, m = F.mon;
  backdrop(state.t);
  drawMonster(m);
  drawClimb(F);
  drawHeroFigure(HERO_FX, HERO_FY);
  // monster HP and rules: top
  const rh = m.rules.length * 15;
  panel(6, 6, 348, 62 + rh);
  dtext(m.name, 16, 20, 15, m.boss ? '#ff8a6a' : m.elite ? '#ffb070' : T.bone, 'left');
  if (m.boss || m.elite) { const tag = m.boss ? 'Boss' : 'Big monster'; setFont(9, true); const tw = ctx.measureText(tag).width + 12; pill(344 - tw, 13, tw, 14, m.boss ? '#8a1f2a' : '#6a3a1e', tag, '#ffe0d0', 9); }
  else text(`${curMapView().name}, room ${state.node.r + 1}`, 344, 20, 8, '#a89880', 'right', true, false);
  bar(16, 32, 328, 12, m.hp / m.maxHp, '#d0303e', m.shownHp / m.maxHp);
  // The ghost bar: how much HP the raised cards would take, shown instead of the exact number (round 25).
  if (F.phase === 'choose' && F.sel.length && m.hp > 0) {
    const g = scoreThrow(F.sel.map(i => F.slots[i]), true), hidden = F.sel.some(i => F.slots[i] && F.slots[i].fog);
    if (!hidden && g.dmg > 0) {
      const left = Math.max(0, m.hp - g.dmg), x0 = 16 + Math.round(328 * left / m.maxHp), x1 = 16 + Math.round(328 * m.hp / m.maxHp);
      ctx.save(); ctx.globalAlpha = 0.55 + 0.35 * Math.sin(state.t * 8); rect(x0, 32, Math.max(2, x1 - x0), 12, '#fff4d8'); ctx.restore();
    }
  }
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
    const lethal = !hidden && p.dmg >= F.mon.hp;
    scoreLine(last.pts, last.mult, hidden ? '?' : lethal ? 'Lethal' : '', lethal ? '#ffd050' : T.gold);
  } else para(state.tut ? 'Tap cards to raise up to 5 above your hand. Only cards that make the hand deal damage.' : 'Raise up to 5 cards. Throw them, or discard and draw new ones.', W / 2, PY + (state.tut ? 12 : 18), 330, 9, '#c8b498', 12, 'center');
  if (F.tipT > 0) text(F.tip, W / 2, PY - 10, 10, '#ff9a80', 'center', true, true);
  const can = F.phase === 'choose' && !busy();
  button(6, 460, 92, 36, F.free ? 'Discard free' : `Discard ${F.disc}`, doDiscard, { key: 'D', disabled: !can || (!F.disc && !F.free) || !F.sel.length, col: '#3a3f66', size: F.free ? 10 : 12, tip: `Throw away the raised cards and draw new ones. ${F.free ? 'This one is free (Sleight of Hand). ' : ''}${F.disc} left this fight; the monster does not act.` });
  const greedyBad = hasRule('greedy') && !(has('nullstone') && F.throws === 0) && F.sel.length && F.sel.length !== 5;
  const nR = run ? Math.min(3, engineRiteSlots(tune, run)) : tune.riteSlots, rw = nR > 2 ? 30 : 44, rs = nR > 2 ? 32 : 48;
  for (let k = 0; k < nR; k++) { const id = state.rites[k], x = 102 + k * rs;
    if (id) { button(x, 460, rw, 36, nR > 2 ? RITE[id].name.slice(0, 5) : RITE[id].name, () => castRite(k), { key: ['Q', 'W', 'E'][k], disabled: !can, col: '#2a2236', size: nR > 2 ? 7 : 8, tip: riteTip(id) }); rect(x + 4, 462, rw - 8, 2, RITE[id].col); }
    else { rect(x, 460, rw, 36, 'rgba(20,14,24,0.7)'); text('Rite', x + rw / 2, 478, 8, '#4a4050'); reg(x, 460, rw, 36, null, 'An empty Rite slot. The shop sells Rites.'); } }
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
function pickRoute(i) { if (state.route && state.route.opts[i] !== undefined) act({ t: 'route', i }); }
/** Where an area's box sits on the world tree (round 36): its centre. */
const TREE = { top: 74, rowH: 74, colX: [62, 180, 298], bw: 104, bh: 60 };
function treeXY(map) { const a = WORLD.areas.find(x => x.map === map), rows = Math.max(...WORLD.areas.map(x => x.row)); return { x: TREE.colX[a.col], y: TREE.top + (rows - a.row) * TREE.rowH + TREE.bh / 2 }; }
/**
 * The world tree (round 36; it replaced round 31's route screen): every area of the run as a box,
 * linked like the dungeon's passages. Lit boxes can be entered now; the selected one is described
 * below, with its boss and the boss's rules.
 */
function drawRoute() {
  const R = state.route; backdrop(state.t, 0.7); if (!R) return;
  const n = R.opts.length, sel = R.opts[state.sel % n], done = state.cleared || [], peek = R.peek ? R.peek.opts : [];
  const here = done.length ? done[done.length - 1] : null, top = worldTop();
  dtext('The Dungeon', W / 2, 28, 20, '#ffe0a0');
  text(done.length ? `${done.length} areas cleared. Choose where to go next` : 'Choose where to begin', W / 2, 48, 9, '#c8b498', 'center', true, false);
  // Passages between areas: bright when they lead somewhere you can go.
  for (const [a, b] of WORLD.links) {
    const A = treeXY(a), B = treeXY(b), open = (done.includes(a) && R.opts.includes(b)) || (done.includes(b) && R.opts.includes(a)), walked = done.includes(a) && done.includes(b);
    ctx.save(); ctx.strokeStyle = open ? '#ffe0a0' : walked ? '#8a7a68' : '#3e3848'; ctx.lineWidth = open ? 4 : 3;
    if (!open && !walked) ctx.setLineDash([4, 4]);
    ctx.beginPath(); ctx.moveTo(A.x, A.y); ctx.lineTo(B.x, B.y); ctx.stroke(); ctx.restore();
  }
  for (const area of WORLD.areas) {
    const id = area.map, P = treeXY(id), x = P.x - TREE.bw / 2, y = P.y - TREE.bh / 2, D = ENGINE_MAPS[id], V = MAPS[id], bk = D.boss;
    const can = R.opts.includes(id), isSel = id === sel, cleared = done.includes(id), seen = can || cleared || peek.includes(id);
    const pulse = can ? 0.5 + 0.5 * Math.sin(state.t * 5) : 0;
    const edge = isSel ? '#ffcf70' : can ? `rgba(255,207,112,${0.45 + 0.4 * pulse})` : cleared ? '#5a5048' : D.hard ? (V.tint || '#c04060') : '#4a4250';
    rect(x, y, TREE.bw, TREE.bh, '#100c14'); panel(x, y, TREE.bw, TREE.bh, isSel ? 'rgb(60,40,44)' : can ? 'rgb(40,30,38)' : 'rgb(20,17,24)', edge);
    // The boss in a small window, or a question mark for an area still unknown.
    ctx.save(); ctx.beginPath(); ctx.rect(x + 4, y + 4, 40, 40); ctx.clip();
    ctx.globalAlpha = 0.3; rect(x + 4, y + 4, 40, 40, BOSS_GLOW[bk] || '#ff6030'); ctx.globalAlpha = cleared ? 0.45 : 1;
    if (seen) drawCast(bk, 'idle', can ? Math.floor(state.t * 3) % 2 : 0, x + 24, y + 46, { k: introK(bk) * 0.16 });
    else text('?', x + 24, y + 30, 18, '#6a6070', 'center', true, true);
    ctx.restore();
    para(V.name, x + 48, y + 14, TREE.bw - 52, 8, cleared ? '#8a8078' : '#ffe0a0', 10, 'left');
    text(id === here ? 'You are here' : cleared ? 'Cleared' : top.includes(id) ? 'Final boss' : D.hard ? 'Hard' : '', x + 48, y + 52, 7, id === here ? '#ffe0a0' : cleared ? '#7ac87a' : '#ff9a80', 'left', true, false);
    if (can) {
      const k = R.opts.indexOf(id);
      text(String(k + 1), x + TREE.bw - 8, y + 52, 8, '#ffcf70', 'center', true, true);
      reg(x, y, TREE.bw, TREE.bh, () => { if (state.sel % n === k) pickRoute(k); else { state.sel = k; sfx.click(); } },
        `${V.name}${D.hard ? ', hard' : ''}${top.includes(id) ? ', final boss' : ''}. Boss ${FIG[bk].name}. Tap again to enter.`);
    } else reg(x, y, TREE.bw, TREE.bh, null, `${V.name}: ${cleared ? 'cleared' : 'not reachable yet'}${seen ? `, boss ${FIG[bk].name}` : ''}`);
  }
  // The selected area, in full.
  const k = state.sel % n, D = ENGINE_MAPS[sel], V = MAPS[sel], bk = D.boss, C = BOSS_CALL[bk] || { epithet: '' }, glow = BOSS_GLOW[bk] || '#ff6030';
  const depth = Math.min(tune.mapCount - 1, Math.max(WORLD.areas.find(a => a.map === sel).row, done.length)), v = tune.armorBase + tune.armorPerMap * depth;
  const y = 448;
  panel(8, y, 344, 184, 'rgba(26,20,30,0.95)', '#ffcf70');
  ctx.save(); ctx.beginPath(); ctx.rect(14, y + 8, 96, 132); ctx.clip();
  ctx.globalAlpha = 0.25; rect(14, y + 8, 96, 132, glow); ctx.globalAlpha = 1;
  drawCast(bk, 'idle', Math.floor(state.t * 3) % 2, 62, y + 136, { k: introK(bk) * 0.34 });
  ctx.restore();
  dtext(V.name, 120, y + 18, 13, '#ffe0a0', 'left');
  text(`Boss: ${FIG[bk].name}${C.epithet ? ', ' + C.epithet : ''}`, 120, y + 36, 8, glow, 'left', true, false);
  let ly = y + 52;
  for (const rid of R.maps[k].bossRules || []) {
    text(RULES[rid].name, 120, ly, 9, '#ffcf70', 'left', true, false);
    ly += 11 + para(ruleDesc(rid, v), 120, ly + 11, 226, 8, '#d8c8b0', 10, 'left') + 2;
  }
  const extra = D.rules || [];
  let by = y + 148;
  text(`Depth ${depth + 1}${worldTop().includes(sel) ? ': beat its boss to win' : ''}${D.hard ? ' · Artifact room with rarer items' : ''}`, 14, by, 8, D.hard ? '#ffd050' : '#a89880', 'left', true, false);
  if (extra.length) text('Monsters here may have: ' + extra.map(r => RULES[r].name).join(', '), 14, by + 14, 8, '#e0c0ff', 'left', true, false);
  button(254, y + 150, 92, 26, 'Enter', () => pickRoute(k), { size: 10, key: String(k + 1), col: '#c4562a' });
  // The Route Compass (round 33): the bosses one passage further on.
  if (peek.length) {
    const s2 = peek.map((id, j) => `${FIG[ENGINE_MAPS[id].boss].name}: ${(R.peek.maps[j].bossRules || []).map(r => RULES[r].name).join(', ')}`).join('  ·  ');
    text('Compass: ' + s2, W / 2, 438, 7, '#ffcf70', 'center', true, false);
  }
}
function drawMap() {
  const M = state.map; backdrop(state.t, 0.6);
  // top: hero, name, map
  panel(6, 6, 348, 58);
  ctx.save(); ctx.beginPath(); ctx.rect(8, 8, 60, 54); ctx.clip(); drawCast(state.hero.id, 'back', 0, 38, 92, { k: 3 }); ctx.restore();
  dtext(HEROES_NAME(), 76, 20, 13, '#ffe0a0', 'left');
  text(`${state.hero.ability}: ${state.hero.desc()}`, 76, 36, 8, '#d8c0e8', 'left', true, false);
  dtext(curMapView().name, 344, 52, 11, '#ffcf70', 'right'); text(`Depth ${state.mapIndex + 1} of ${tune.mapCount} · ${(state.cleared || []).length} areas cleared`, 76, 52, 9, '#c8b498', 'left', true, false);
  panel(6, 70, 348, 490, 'rgba(26,24,32,0.82)', '#3a3440');
  { const bk = ENGINE_MAPS[state.mapId].boss, bRules = (run && run.map.bossRules) || BOSS_RULES[bk], rules = bRules.map(id => RULES[id].name).join(', ');
    text(`Boss: ${FIG[bk].name} · ${rules}`, W / 2, 84, 9, '#ff9a80', 'center', true, false);
    if (run) { const B = bossCheck(tune, run), ok = B.best >= B.need, close = B.best >= B.need / 2;
      const col = ok ? '#5ac85a' : close ? '#e0b030' : '#e04030';
      text(`${fmt(B.hp)} HP · needs about ${fmt(B.need)} a throw · your best ${fmt(B.best)}`, W / 2, 97, 8, col, 'center', true, false);
      rect(70, 103, 220, 4, '#1a1220'); rect(70, 103, Math.round(220 * Math.min(1, B.best / B.need)), 4, col);
      reg(70, 90, 220, 18, null, `Boss check: the boss has ${fmt(B.hp)} HP, hits for ${B.atk}${B.cd < B.cdMax ? ' at once and then' : ''} every ${B.cdMax} throws, and you survive about ${B.throws} throws at ${state.hp} HP, so a throw needs about ${fmt(B.need)}. Your best throw so far is ${fmt(B.best)}. Green: ready. Amber: halfway. Red: build more.`); }
    reg(6, 74, 348, 20, null, `The boss of this map, ${FIG[bk].name}, has: ` + bRules.map(id => ruleText(id, tune.armorBase + tune.armorPerMap * state.mapIndex)).join('; ')); }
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
/** An item offer as a wide row: icon left, name, rarity and text, price on the right. h 96 is the tall row; shops with 4 items use a short one (round 32). */
function itemRow(i, y, it, priceText, priceCol, act, h = 96) {
  const short = h < 90;
  optionPanel(i, 12, y, 336, h, it.name, (X, Y) => {
    if (short) drawMask(it.sh, X + 12, Y + 22, 3, it.c[0], it.c[1]); else drawMask(it.sh, X + 14, Y + 30, 4, it.c[0], it.c[1]);
    const tx = short ? 64 : 96;
    text(RAR[it.rar], X + tx, Y + (short ? 27 : 30), 8, RAR_COL[it.rar], 'left', true, false);
    para(it.desc(), X + tx, Y + (short ? 40 : 46), short ? 200 : 170, short ? 8 : 9, '#e8dcc4', short ? 10 : 12, 'left');
    text(priceText, X + 324, Y + h - (short ? 12 : 24), short ? 13 : 14, priceCol, 'right');
  }, act, String(i + 1), { edge: RAR_COL[it.rar], titleX: short ? 64 : 96 });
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
    // Round 32: shops show 4 items, so the rows are shorter (78 px) and the buttons sit lower.
    const n = S.offers.length, rowH = n > 3 ? 74 : 96, step = n > 3 ? 78 : 104, by = 66 + n * step;
    S.offers.forEach((it, i) => { const y = 66 + i * step;
      if (!it) { panel(12, y, 336, rowH, 'rgba(18,13,22,0.6)'); text('Sold', W / 2, y + rowH / 2, 12, '#6a6060'); return; }
      const cost = itemCost(it);
      itemRow(i, y, it, `$${cost}`, state.gold >= cost ? '#ffd050' : '#a05040', () => buyItem(i), rowH);
    });
    button(12, by, 164, 34, `Reroll  $${S.reroll}`, reroll, { key: 'R', col: '#3a3f66', size: 12, tip: 'New items. The price rises each time in this shop.' });
    button(184, by, 164, 34, `Heal +${tune.healAmount}  $${S.heal}`, buyHeal, { key: 'H', col: '#2f6a3a', size: 12, tip: `Restore ${tune.healAmount} HP` });
    const P = S.pack;
    const RO = S.rite;
    if (RO) button(184, by + 40, 164, 36, RO.sold ? 'Rite: bought' : `${RITE[RO.id].name} Rite  $${RO.cost}`, RO.sold ? null : buyRite,
      { key: 'I', col: RO.sold ? '#2a2430' : '#2a4a5a', size: 11, disabled: RO.sold || state.gold < RO.cost || state.rites.length >= engineRiteSlots(tune, run),
        tip: `${riteTip(RO.id)} One use, cast in a fight. You hold ${state.rites.length} of ${engineRiteSlots(tune, run)}.` });
    button(12, by + 40, RO ? 164 : 336, 36, P.sold ? 'Pack: opened' : `Card Pack  $${P.cost}`, P.sold ? null : buyPack,
      { key: 'P', col: P.sold ? '#2a2430' : '#5a2a6a', size: 13, disabled: P.sold || state.gold < P.cost,
        tip: `Open ${tune.packSize} cards and keep one. Common ${100 - tune.packRareChance - tune.packUncommonChance}%, Uncommon ${tune.packUncommonChance}%, Rare ${tune.packRareChance}%. Rare packs always hold upgraded cards and can hold Resonant ones.` });
    button(12, by + 82, 336, 36, S.nextMap ? 'Descend deeper' : 'Back to the map', leaveShop, { key: 'Enter', size: 13 });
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
  } else if (md === 'forge') {
    // The Forge (round 35): melt an upgraded card down; its upgrades move onto another card.
    const F = state.forge, src = F.src !== null ? state.deck.find(c => c.id === F.src) : null;
    roomHeader('Forge', src ? 'Now tap the card that takes its upgrades' : 'Tap an upgraded card to melt it down. Its upgrades move onto a card you pick, and it is gone');
    const ups = c => [c.enh, c.enh2].filter(Boolean);
    const shown = (src ? state.deck : state.deck.filter(c => c.enh)).slice().sort((a, b) => ups(b).length - ups(a).length || SUITS.indexOf(a.s) - SUITS.indexOf(b.s) || a.r - b.r);
    if (F.left <= 0) text('The Forge has gone cold', W / 2, 200, 13, '#c8b498');
    else if (!shown.length) para('You have no upgraded cards to melt down. Upgrade cards at a Card Altar or from packs.', W / 2, 190, 300, 10, '#c8b498', 14, 'center');
    // A big deck packs tighter so every card fits above the buttons.
    const cols = shown.length > 56 ? 10 : 8, sx = Math.min(42, (336 - CW) / (cols - 1)), sy = Math.min(52, 330 / Math.max(1, Math.ceil(shown.length / cols) - 1));
    if (F.left > 0 && shown.length) shown.forEach((c, i) => { const col = i % cols, row = Math.floor(i / cols), x = 12 + col * sx, y = 82 + row * sy;
      const ok = !src || c.id === src.id || !engineFuseProblem(tune, run, src.id, c.id);
      drawCard(c, x, y, { dim: !ok, glow: !!src && c.id === src.id, glowCol: '#ff7a30' });
      if (src && c.id === src.id) rect(x, y + CH + 1, CW, 2, '#ff7a30');
      reg(x, y, CW, CH, () => forgePick(c), cardTip(c) + (src ? (c.id === src.id ? '. Tap to put it back.' : ok ? '. Tap to fuse into this card.' : '. It can take none of these upgrades.') : '. Tap to melt it down.')); });
    text(F.left > 0 ? `${F.left} fuse${F.left > 1 ? 's' : ''} left. ${F.price ? `This one costs $${F.price}` : 'This one is free'}` : '', W / 2, 462, 10, F.price && state.gold < F.price ? '#a05040' : '#ffd050');
    if (src) button(12, 476, 160, 36, 'Back', () => { F.src = null; sfx.click(); }, { key: 'Esc', col: '#4a3038', size: 12 });
    button(src ? 188 : 70, 476, src ? 160 : 220, 36, 'Leave', toMap, { key: 'Enter', col: '#4a3038', size: 12 });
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
          else if (o.kind === 'enh') { drawCard(o.card, X + 10, Y + 26); text('>', X + 52, Y + 50, 12, '#fff'); drawCard({ ...o.card, enh: o.card.enh || o.enh, enh2: o.card.enh ? o.enh : null, fog: false }, X + 60, Y + 26); para(ENH[o.enh].desc(), X + 104, Y + 44, 160, 9, '#e0d4c0', 11); }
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
  if (state && state.deathFx) state.deathFx = Math.min(1, state.deathFx + STEP / 1.2); // the colour drains over 1.2 s as the hero falls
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
  if (state && state.deathFx && scene === 'play') { ctx.save(); ctx.globalCompositeOperation = 'saturation'; ctx.globalAlpha = state.deathFx; rect(0, 0, W, H, '#808080'); ctx.restore(); }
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
  sync() { if (run) sync(); },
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
