// A small pixel-art rasteriser for the cast (heroes and monsters).
//
// A character is drawn as layered parts (head, torso, arms, hats...) built from shapes in its own
// space, with feet at (0, 0). Each part has a colour ramp [line, shadow, base, light]; the shapes
// shade themselves from their curvature with the light at the upper left. When the frame is done,
// a part that sits behind another gets a 1 px line in its own darkest colour where they meet, and the
// whole figure gets a dark outer outline. That is the chunky "hero maker" look: big readable shapes,
// three tones per material, clean outlines.
//
// Pure: renders to a byte buffer, so it runs (and is tested) without a browser.

/** A colour ramp: [line, shadow, base, light]. */
export type Ramp = readonly [string, string, string, string];

/** The outer outline colour of every figure. */
export const OUTLINE = '#100a14';

/** A rendered frame: RGBA bytes, its size, and where the figure's feet are. */
export interface Frame { w: number; h: number; data: Uint8ClampedArray; ax: number; ay: number }

/** Options for one part. */
export interface PartOpts {
  /** A soft part (a belt, a band of paint) draws no line on the parts behind it. */
  soft?: boolean;
  /** Draw every pixel of the part in this tone (0-3) instead of shading it. */
  tone?: number;
  /** Flat colour with a one-pixel shadow down its right edge: the look of the small chibi heroes. */
  flat?: boolean;
  /** Share of a shaded part's pixels (0-1) scattered as light and dark specks: fur, stone, scales. */
  tex?: number;
}

type Shape = (x: number, y: number) => [number, number] | null; // inside? -> a normal in local space

const RGB: Record<string, [number, number, number]> = {};
function rgb(hex: string): [number, number, number] {
  let c = RGB[hex];
  if (!c) { const n = parseInt(hex.slice(1), 16); c = RGB[hex] = [n >> 16 & 255, n >> 8 & 255, n & 255]; }
  return c;
}

/** A colour darkened toward black by factor k (0-1 keeps that share of its light). */
function shade(hex: string, k: number): string {
  const [r, g, b] = rgb(hex), f = (v: number) => Math.round(v * k).toString(16).padStart(2, '0');
  return '#' + f(r) + f(g) + f(b);
}

/** A flat ramp: one colour in every tone. */
export const flat = (hex: string): Ramp => [hex, hex, hex, hex];

/**
 * A drawing surface. Shapes go into the current part, through the current transform
 * (translate, rotate, scale, like a canvas context).
 */
export class Pix {
  readonly w: number; readonly h: number;
  private part: Int32Array; private tone: Uint8Array; private ramp: Ramp[]; private col: (string | null)[];
  private soft: boolean[] = []; private flatP: boolean[] = []; private fixed: boolean[] = []; private tex: number[] = []; private pid = -1; private cur: Ramp = flat('#ff00ff'); private curTone = -1;
  private M = [1, 0, 0, 1, 0, 0]; private stack: number[][] = [];

  constructor(w: number, h: number) {
    this.w = w; this.h = h;
    this.part = new Int32Array(w * h).fill(-1); this.tone = new Uint8Array(w * h);
    this.ramp = new Array(w * h); this.col = new Array(w * h).fill(null);
  }

  /** Starts a new part, in front of every part before it. */
  p(r: Ramp, o: PartOpts = {}): this { this.pid++; this.cur = r; this.soft[this.pid] = !!o.soft; this.flatP[this.pid] = !!o.flat; this.fixed[this.pid] = o.tone !== undefined || !!o.flat; this.tex[this.pid] = o.tex || 0; this.curTone = o.tone ?? (o.flat ? 2 : -1); return this; }
  save(): this { this.stack.push(this.M.slice()); return this; }
  restore(): this { this.M = this.stack.pop() || [1, 0, 0, 1, 0, 0]; return this; }
  translate(x: number, y: number): this { const m = this.M; m[4] += m[0] * x + m[2] * y; m[5] += m[1] * x + m[3] * y; return this; }
  /** Rotates by `a` radians (clockwise on screen) around (px, py). */
  rotate(a: number, px = 0, py = 0): this {
    if (!a) return this;
    this.translate(px, py); const m = this.M, c = Math.cos(a), s = Math.sin(a);
    const [A, B, C, D] = m; m[0] = A * c + C * s; m[1] = B * c + D * s; m[2] = -A * s + C * c; m[3] = -B * s + D * c;
    return this.translate(-px, -py);
  }
  scale(sx: number, sy = sx, px = 0, py = 0): this { this.translate(px, py); const m = this.M; m[0] *= sx; m[1] *= sx; m[2] *= sy; m[3] *= sy; return this.translate(-px, -py); }

  private fill(x0: number, y0: number, x1: number, y1: number, inside: Shape) {
    const [a, b, c, d, e, f] = this.M, det = a * d - b * c; if (!det) return;
    const k = Math.sqrt(Math.abs(det));
    const xs = [a * x0 + c * y0, a * x1 + c * y0, a * x0 + c * y1, a * x1 + c * y1].map(v => v + e);
    const ys = [b * x0 + d * y0, b * x1 + d * y0, b * x0 + d * y1, b * x1 + d * y1].map(v => v + f);
    const X0 = Math.max(0, Math.floor(Math.min(...xs)) - 1), X1 = Math.min(this.w - 1, Math.ceil(Math.max(...xs)) + 1);
    const Y0 = Math.max(0, Math.floor(Math.min(...ys)) - 1), Y1 = Math.min(this.h - 1, Math.ceil(Math.max(...ys)) + 1);
    for (let py = Y0; py <= Y1; py++) for (let px = X0; px <= X1; px++) {
      const sx = px + 0.5 - e, sy = py + 0.5 - f;
      const lx = (d * sx - c * sy) / det, ly = (-b * sx + a * sy) / det;
      const n = inside(lx, ly); if (!n) continue;
      const i = py * this.w + px;
      this.part[i] = this.pid; this.ramp[i] = this.cur; this.col[i] = null;
      if (this.curTone >= 0) { this.tone[i] = this.curTone; continue; }
      // the normal on screen; light from the upper left
      const nx = (a * n[0] + c * n[1]) / k, ny = (b * n[0] + d * n[1]) / k, r = Math.hypot(n[0], n[1]);
      const s = nx * 0.55 + ny * 0.83;
      this.tone[i] = s > 0.42 || (r > 0.93 && s > 0.12) ? 1 : s < -0.4 && r > 0.3 ? 3 : 2;
    }
  }

  /** An ellipse centred at (cx, cy). */
  e(cx: number, cy: number, rx: number, ry: number): this {
    const RX = rx + 0.25, RY = ry + 0.25;
    this.fill(cx - RX, cy - RY, cx + RX, cy + RY, (x, y) => { const nx = (x - cx) / RX, ny = (y - cy) / RY; return nx * nx + ny * ny <= 1 ? [nx, ny] : null; });
    return this;
  }
  /** A rectangle; shaded flatter than an ellipse, rounder with `round` in 0-1. */
  r(x: number, y: number, w: number, h: number, round = 0.35): this {
    const cx = x + w / 2, cy = y + h / 2;
    this.fill(x, y, x + w, y + h, (px, py) => {
      if (px < x || px > x + w || py < y || py > y + h) return null;
      const nx = (px - cx) / (w / 2), ny = (py - cy) / (h / 2);
      const edge = Math.max(Math.abs(nx), Math.abs(ny));
      const f = edge > 0.75 ? 1 : round;
      return [nx * f, ny * f];
    });
    return this;
  }
  /** A rectangle with its four corner pixels cut off: a chibi head or body. */
  box(x: number, y: number, w: number, h: number): this {
    this.fill(x, y, x + w, y + h, (px, py) => {
      if (px < x || px > x + w || py < y || py > y + h) return null;
      const cx = px - x < 1 || x + w - px < 1, cy = py - y < 1 || y + h - py < 1;
      return cx && cy ? null : [0, 0];
    });
    return this;
  }
  /**
   * A hand-drawn grid of pixels as one part: each character is a colour from `pal`, '.' is empty.
   * (x, y) is the grid's top-left in the current space, so it turns and scales with the figure.
   */
  grid(x: number, y: number, rows: readonly string[], pal: Record<string, string>, o: PartOpts = {}): this {
    this.p(flat(OUTLINE), o);
    const w = Math.max(...rows.map(r => r.length)), h = rows.length;
    const [a, b, c, d, e, f] = this.M, det = a * d - b * c; if (!det) return this;
    const xs = [x, x + w, x, x + w].map((X, i) => a * X + c * (i < 2 ? y : y + h) + e), ys = [x, x + w, x, x + w].map((X, i) => b * X + d * (i < 2 ? y : y + h) + f);
    const X0 = Math.max(0, Math.floor(Math.min(...xs)) - 1), X1 = Math.min(this.w - 1, Math.ceil(Math.max(...xs)) + 1);
    const Y0 = Math.max(0, Math.floor(Math.min(...ys)) - 1), Y1 = Math.min(this.h - 1, Math.ceil(Math.max(...ys)) + 1);
    for (let py = Y0; py <= Y1; py++) for (let px = X0; px <= X1; px++) {
      const sx = px + 0.5 - e, sy = py + 0.5 - f, lx = (d * sx - c * sy) / det, ly = (-b * sx + a * sy) / det;
      const gx = Math.floor(lx - x + 1e-6), gy = Math.floor(ly - y + 1e-6);
      const ch = gy >= 0 && gy < h ? rows[gy][gx] : undefined;
      if (!ch || ch === '.' || !pal[ch]) continue;
      const i = py * this.w + px; this.part[i] = this.pid; this.ramp[i] = flat(OUTLINE); this.col[i] = pal[ch]; this.tone[i] = 2;
    }
    return this;
  }
  /** A capsule (a limb) from (x0, y0) to (x1, y1) with radius r. */
  c(x0: number, y0: number, x1: number, y1: number, r: number): this {
    const dx = x1 - x0, dy = y1 - y0, L2 = dx * dx + dy * dy || 1e-6, R = r + 0.2;
    this.fill(Math.min(x0, x1) - R, Math.min(y0, y1) - R, Math.max(x0, x1) + R, Math.max(y0, y1) + R, (x, y) => {
      const t = Math.max(0, Math.min(1, ((x - x0) * dx + (y - y0) * dy) / L2));
      const ox = x - (x0 + dx * t), oy = y - (y0 + dy * t);
      return ox * ox + oy * oy <= R * R ? [ox / R, oy / R] : null;
    });
    return this;
  }
  /** A polygon from a flat list of points; shaded as if it were round inside its box. */
  poly(pts: number[]): this {
    const xs = pts.filter((_, i) => i % 2 === 0), ys = pts.filter((_, i) => i % 2 === 1);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, hw = (x1 - x0) / 2 || 1, hh = (y1 - y0) / 2 || 1;
    const n = xs.length;
    this.fill(x0, y0, x1, y1, (x, y) => {
      let inn = false;
      for (let i = 0, j = n - 1; i < n; j = i++) {
        if ((ys[i] > y) !== (ys[j] > y) && x < (xs[j] - xs[i]) * (y - ys[i]) / (ys[j] - ys[i]) + xs[i]) inn = !inn;
      }
      return inn ? [(x - cx) / hw * 0.8, (y - cy) / hh * 0.8] : null;
    });
    return this;
  }
  /** An arc of capsules: centre, radius, start and end angle (0 = right, clockwise), thickness. */
  arc(cx: number, cy: number, rad: number, a0: number, a1: number, r: number): this {
    const n = Math.max(3, Math.ceil(Math.abs(a1 - a0) * rad / 2.5));
    for (let i = 0; i < n; i++) {
      const t0 = a0 + (a1 - a0) * i / n, t1 = a0 + (a1 - a0) * (i + 1) / n;
      this.c(cx + Math.cos(t0) * rad, cy + Math.sin(t0) * rad, cx + Math.cos(t1) * rad, cy + Math.sin(t1) * rad, r);
    }
    return this;
  }
  /** One pixel of colour at a point (eyes, sparks). It keeps the part under it, or joins the current one. */
  dot(x: number, y: number, hex: string, w = 1, h = 1): this {
    const [a, b, c, d, e, f] = this.M;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const lx = x + i + 0.5, ly = y + j + 0.5;
      const px = Math.floor(a * lx + c * ly + e), py = Math.floor(b * lx + d * ly + f);
      if (px < 0 || py < 0 || px >= this.w || py >= this.h) continue;
      const k = py * this.w + px;
      if (this.part[k] < 0) { this.part[k] = this.pid; this.ramp[k] = flat(OUTLINE); }
      this.col[k] = hex;
    }
    return this;
  }

  /**
   * Finishes the frame: inner lines, the outer outline, and an optional dissolve (0-1) that drops
   * a share of the pixels in a fixed pattern. The frame gains 1 px on every side for the outline.
   */
  finish(ax: number, ay: number, dissolve = 0): Frame {
    const W = this.w, H = this.h, OW = W + 2, OH = H + 2, data = new Uint8ClampedArray(OW * OH * 4);
    const filled = new Uint8Array(OW * OH);
    const keep = (x: number, y: number) => {
      if (!dissolve) return true;
      const h = Math.imul(x * 374761393 + y * 668265263, 1274126177) >>> 0;
      return (h % 1000) / 1000 >= dissolve;
    };
    const at = (x: number, y: number) => (x < 0 || y < 0 || x >= W || y >= H ? -1 : this.part[y * W + x]);
    const put = (x: number, y: number, hex: string) => { const o = (y * OW + x) * 4, c = rgb(hex); data[o] = c[0]; data[o + 1] = c[1]; data[o + 2] = c[2]; data[o + 3] = 255; filled[y * OW + x] = 1; };
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x, p = this.part[i]; if (p < 0 || !keep(x, y)) continue;
      let tone = this.tone[i];
      if (this.flatP[p] && tone === 2 && at(x + 1, y) !== p) tone = 1;
      else if (!this.fixed[p] && !this.col[i]) {
        // Shaded parts: a light rim on the upper-left edge, a dark band on the lower-right edge,
        // and specks for texture. The look of the reference monsters.
        const upOut = at(x, y - 1) !== p, leftOut = at(x - 1, y) !== p;
        const downOut = at(x, y + 1) !== p || at(x, y + 2) !== p, rightOut = at(x + 1, y) !== p;
        if (upOut || (leftOut && tone >= 2)) tone = 3;
        else if (downOut || rightOut) tone = 1;
        else if (this.tex[p] && tone === 2) {
          const h = (Math.imul(x * 73856093 ^ y * 19349663, 2654435761) >>> 0) % 1000 / 1000;
          if (h < this.tex[p] / 2) tone = 3; else if (h < this.tex[p]) tone = 1;
        }
      }
      let hex = this.col[i] || this.ramp[i][tone];
      // Where a part meets one in front of it, it darkens to its own deeper shade: black is kept
      // for the outer outline only, as in the reference sprites.
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const q = at(x + dx, y + dy);
        if (q > p && !this.soft[q]) { hex = shade(hex, 0.62); break; }
      }
      put(x + 1, y + 1, hex);
    }
    for (let y = 0; y < OH; y++) for (let x = 0; x < OW; x++) {
      if (filled[y * OW + x]) continue;
      const n = (xx: number, yy: number) => xx >= 0 && yy >= 0 && xx < OW && yy < OH && filled[yy * OW + xx] === 1;
      if (n(x + 1, y) || n(x - 1, y) || n(x, y + 1) || n(x, y - 1)) { const o = (y * OW + x) * 4, c = rgb(OUTLINE); data[o] = c[0]; data[o + 1] = c[1]; data[o + 2] = c[2]; data[o + 3] = 255; filled[y * OW + x] = 2; }
    }
    return { w: OW, h: OH, data, ax: ax + 1, ay: ay + 1 };
  }
}
