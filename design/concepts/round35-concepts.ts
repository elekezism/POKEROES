// Concept art for round 35: the five new heroes from docs/designs/content-expansion.md section 4,
// drawn with the game's own hero rig so they match the in-game style. Writes raw frames as JSON
// for round35-compose.py. Run: npx tsx design/concepts/round35-concepts.ts <out.json>
import { writeFileSync } from 'node:fs';
import { Pix } from '../../src/art/pixel';
import { maker, type Maker } from '../../src/art/maker';
import { renderFrame, type View } from '../../src/art/cast';

import { GRIM, PELL, ODILE, NYX, SABLE } from '../../src/art/heroes35';

// ---- Rendering --------------------------------------------------------------------------------
interface Out { name: string; w: number; h: number; ax: number; ay: number; data: number[] }
function render(name: string, w: number, h: number, ax: number, ay: number, draw: (P: Pix) => void): Out {
  const P = new Pix(w, h).translate(ax, ay);
  draw(P);
  const f = P.finish(ax, ay);
  return { name, w: f.w, h: f.h, ax, ay, data: Array.from(f.data) };
}
const old = (name: string, id: string): Out => { const f = renderFrame(id, 'front', 0); return { name, w: f.w, h: f.h, ax: f.ax, ay: f.ay, data: Array.from(f.data) }; };
const hero = (id: string, M: Maker): Out[] => [
  render(`${id}-front`, 52, 46, 26, 40, P => maker(P, M, 'front', {})),
  render(`${id}-back`, 52, 46, 26, 40, P => maker(P, M, 'back', {})),
];

const out: Out[] = [
  old('knight-now', 'knight'),
  ...hero('grim', GRIM), ...hero('pell', PELL), ...hero('odile', ODILE), ...hero('nyx', NYX), ...hero('sable', SABLE),
];
writeFileSync(process.argv[2], JSON.stringify(out));
console.log(out.map(o => `${o.name} ${o.w}x${o.h}`).join('\n'));
