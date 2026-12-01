// Renders every frame of the cast to raw RGBA files for tools/art/sheet.py to lay out as a PNG.
// Usage: npx tsx tools/art/sheet.mts <outdir>
import { writeFileSync, mkdirSync } from 'node:fs';
import { CAST, renderFrame, frameCount } from '../../src/art/cast';
const out = process.argv[2] || 'sheet-out'; mkdirSync(out, { recursive: true });
const index: unknown[] = [];
for (const id of Object.keys(CAST)) for (const anim of Object.keys(CAST[id].anims)) for (let f = 0; f < frameCount(id, anim); f++) {
  const fr = renderFrame(id, anim, f), file = `${id}-${anim}-${f}.rgba`;
  writeFileSync(`${out}/${file}`, fr.data); index.push({ id, anim, f, w: fr.w, h: fr.h, ax: fr.ax, ay: fr.ay, file });
}
writeFileSync(`${out}/index.json`, JSON.stringify(index));
