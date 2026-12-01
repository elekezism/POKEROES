// Prints the edge pixels of one frame: which side of its canvas a figure touches.
// Usage: npx tsx tools/art/edges.mts <id> <anim> <frame>
import { renderFrame } from '../../src/art/cast';
const [id, anim, f] = process.argv.slice(2), r = renderFrame(id, anim, +f), out: string[] = [];
for (let y = 0; y < r.h; y++) for (let x = 0; x < r.w; x++) { if (x > 0 && y > 0 && x < r.w - 1 && y < r.h - 1) continue; if (r.data[(y * r.w + x) * 4 + 3]) out.push(`${x},${y}`); }
console.log(r.w, r.h, out.join(' '));
