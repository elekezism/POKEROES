// Prints a frame as characters, one per pixel, for debugging: '#' outline, letters by colour.
// Usage: npx tsx tools/art/dump.mts <id> <anim> <frame>
import { renderFrame } from '../../src/art/cast';
const [id, anim, f] = process.argv.slice(2), r = renderFrame(id, anim, +f), keys: string[] = [];
for (let y = 0; y < r.h; y++) {
  let line = '';
  for (let x = 0; x < r.w; x++) {
    const o = (y * r.w + x) * 4; if (!r.data[o + 3]) { line += '.'; continue; }
    const hex = [0, 1, 2].map(i => r.data[o + i].toString(16).padStart(2, '0')).join('');
    let k = keys.indexOf(hex); if (k < 0) { keys.push(hex); k = keys.length - 1; }
    line += hex === '100a14' ? '#' : String.fromCharCode(97 + (k % 26));
  }
  if (line.replace(/\./g, '')) console.log(line);
}
console.log(keys.map((h, i) => `${String.fromCharCode(97 + i)}=${h}`).join(' '));
