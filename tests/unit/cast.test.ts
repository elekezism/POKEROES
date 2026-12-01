// Vitest: the cast's pixel art (src/art/cast.ts). Every frame must render inside its canvas,
// and every animation must move. Design: docs/designs/rulebreaker-phone-overhaul.md, round 24.
import { describe, expect, it } from 'vitest';
import { CAST, HERO_IDS, MONSTER_IDS, frameCount, renderFrame } from '../../src/art/cast';

/** How many opaque pixels lie on the frame's outer edge (a figure cut off by its canvas). */
function edgePixels(f: { w: number; h: number; data: Uint8ClampedArray }) {
  let n = 0;
  for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) {
    if (x > 0 && y > 0 && x < f.w - 1 && y < f.h - 1) continue;
    if (f.data[(y * f.w + x) * 4 + 3]) n++;
  }
  return n;
}

describe('cast art', () => {
  it('has every hero and monster the game uses, with the animations it asks for', () => {
    for (const id of HERO_IDS) expect(Object.keys(CAST[id].anims).sort()).toEqual(['back', 'die', 'front', 'idle', 'throw']);
    for (const id of MONSTER_IDS) expect(Object.keys(CAST[id].anims).sort()).toEqual(['attack', 'die', 'idle']);
  });

  it('draws every frame fully inside its canvas', () => {
    for (const id of Object.keys(CAST)) for (const anim of Object.keys(CAST[id].anims)) for (let f = 0; f < frameCount(id, anim); f++) {
      const fr = renderFrame(id, anim, f);
      const opaque = fr.data.filter((_, i) => i % 4 === 3 && fr.data[i] > 0).length;
      expect(opaque, `${id} ${anim} ${f} is empty`).toBeGreaterThan(40);
      expect(edgePixels(fr), `${id} ${anim} ${f} is cut off`).toBe(0);
    }
  });

  it('changes the picture from frame to frame in the throw, attack and death', () => {
    for (const id of Object.keys(CAST)) for (const anim of ['throw', 'attack', 'die']) {
      if (!CAST[id].anims[anim]) continue;
      for (let f = 1; f < frameCount(id, anim); f++) {
        const a = renderFrame(id, anim, f - 1).data, b = renderFrame(id, anim, f).data;
        expect(a.some((v, i) => v !== b[i]), `${id} ${anim} ${f} repeats the frame before`).toBe(true);
      }
    }
  });

  it('renders the same frame the same way every time', () => {
    expect(renderFrame('wyrm', 'die', 5).data).toEqual(renderFrame('wyrm', 'die', 5).data);
  });
});
