// The height of the land, and the height lines drawn from it.
const N = 1280, SEA = 567; export const TILE = 64; let h = null, going = null; const done = {};
export const loadHeights = () => going ??= (async () => {
  const r = await fetch("data/height.bin"); if (!r.ok) throw new Error("height");
  const b = new Uint8Array(await new Response(r.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer()); h = unpack(b);
})().catch(e => { going = null; throw e; });
export function unpack(b) { // each value is the step from the one to its left, in half metres
  const o = new Uint16Array(N * N); for (let y = 0; y < N; y++) for (let x = 0, v = 0; x < N; x++) { const i = y * N + x, z = b[i] << 8 | b[N * N + i]; v += z & 1 ? -(z + 1) / 2 : z / 2; o[i] = v; } return o;
}
export const ready = () => !!h;
export const heightAt = (x, y) => h && x >= 0 && y >= 0 && x < N && y < N ? SEA + h[(y | 0) * N + (x | 0)] / 2 : 0;
// One square of the map as two paths: thin lines every 8 m, strong ones every 32 m.
export function tile(tx, ty) {
  const id = ty * 100 + tx; if (done[id]) return done[id]; if (!h) return { minor: new Path2D(), major: new Path2D() };
  const minor = new Path2D(), major = new Path2D(), x1 = Math.min(N - 1, (tx + 1) * TILE), y1 = Math.min(N - 1, (ty + 1) * TILE);
  for (let y = ty * TILE; y < y1; y++) for (let x = tx * TILE; x < x1; x++) {
    const i = y * N + x, a = h[i], b = h[i + 1], c = h[i + N + 1], d = h[i + N], lo = Math.min(a, b, c, d), hi = Math.max(a, b, c, d); if (lo === hi) continue;
    const L = Math.floor((SEA + lo / 2) / 8) + 1, M = Math.floor((SEA + hi / 2) / 8), cliff = M - L > 3;
    for (let l = L; l <= M; l++) {
      if (cliff && l % 4) continue; const v = (l * 8 - SEA) * 2, p = l % 4 ? minor : major, e = []; // sample points sit in the middle of their square
      if (a < v !== b < v) e.push(x + .5 + (v - a) / (b - a), y + .5); if (b < v !== c < v) e.push(x + 1.5, y + .5 + (v - b) / (c - b));
      if (d < v !== c < v) e.push(x + .5 + (v - d) / (c - d), y + 1.5); if (a < v !== d < v) e.push(x + .5, y + .5 + (v - a) / (d - a));
      for (let j = 0; j + 3 < e.length; j += 4) { p.moveTo(e[j], e[j + 1]); p.lineTo(e[j + 2], e[j + 3]); }
    }
  }
  return done[id] = { minor, major };
}
