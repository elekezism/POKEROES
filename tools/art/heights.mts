// Prints how tall each character stands in art pixels (feet to the top of its idle or front frame).
import { CAST, renderFrame } from '../../src/art/cast';
for (const id of Object.keys(CAST)) {
  const fr = renderFrame(id, CAST[id].kind === 'hero' ? 'front' : 'idle', 0);
  let top = 0; for (let i = 3; i < fr.data.length; i += 4) if (fr.data[i]) { top = Math.floor((i >> 2) / fr.w); break; }
  console.log(id.padEnd(9), fr.ay - top, 'scale', CAST[id].scale || 1);
}
