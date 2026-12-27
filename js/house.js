// Turns a set of choices into a house made of half-metre blocks, the same grid the game builds on.
// No screen code in here, so tools/test.mjs can check it.
export const PARTS = ["", "Foundation", "Floors", "Walls", "Frame", "Roof", "Extra"];
export const K = (x, y, z) => (x + 32) + (z + 32) * 128 + (y + 2) * 16384;
export const XYZ = k => [(k % 128) - 32, Math.floor(k / 16384) - 2, Math.floor(k / 128) % 128 - 32];
export const DEFAULT = { w: 6, d: 5, h: 3, st: 1, f: 1, frame: 1, roof: "gable", steep: 1, ov: 1, turn: 0, door: 0, dbl: 0, win: 1, chim: 0, porch: 0, loft: 0 };
export function generate(p, edits = {}) {
  const v = new Map(), W = Math.round(p.w * 2), Z = Math.round(p.d * 2), wh = Math.round(p.h * 2), f = p.f, y0 = f + 1;
  const set = (x, y, z, m) => v.set(K(x, y, z), m), free = (x, y, z, m) => { const k = K(x, y, z); if (!v.has(k)) v.set(k, m); }, del = (x, y, z) => v.delete(K(x, y, z));
  const rim = (x, z) => x === 0 || z === 0 || x === W - 1 || z === Z - 1;
  for (let y = 0; y < f; y++) for (let x = 0; x < W; x++) for (let z = 0; z < Z; z++) set(x, y, z, 1);
  for (let x = 0; x < W; x++) for (let z = 0; z < Z; z++) set(x, f, z, 2);
  const flat = p.roof === "flat" || p.roof === "tower";
  for (let s = 0; s < p.st; s++) {
    const b = y0 + s * (wh + 1), last = s === p.st - 1;
    for (let y = b; y < b + wh; y++) for (let x = 0; x < W; x++) for (let z = 0; z < Z; z++) if (rim(x, z)) {
      const corner = (x === 0 || x === W - 1) && (z === 0 || z === Z - 1), a = x === 0 || x === W - 1 ? z : x, len = x === 0 || x === W - 1 ? Z : W;
      const post = p.frame && (corner || p.frame === 2 && (a % 6 === 0 && a < len - 3 || y === b + wh - 1 || y === b));
      set(x, y, z, post || p.frame && corner ? 4 : 3);
    }
    if (!last || p.loft || flat) for (let x = 0; x < W; x++) for (let z = 0; z < Z; z++) set(x, b + wh, z, last && flat ? 5 : rim(x, z) && p.frame ? 4 : 2);
    else for (let x = 0; x < W; x++) for (let z = 0; z < Z; z++) if (rim(x, z)) set(x, b + wh, z, p.frame ? 4 : 3);
    // openings: side 0 front, 1 right, 2 back, 3 left
    for (let side = 0; side < 4; side++) {
      const len = side % 2 ? Z : W, at = (i, y, m) => { const [x, z] = side === 0 ? [i, Z - 1] : side === 1 ? [W - 1, i] : side === 2 ? [i, 0] : [0, i]; m ? set(x, y, z, m) : del(x, y, z); };
      let d0 = -9, d1 = -9;
      if (s === 0 && side === p.door) { const n = p.dbl ? 4 : 2; d0 = Math.floor((len - n) / 2); d1 = d0 + n - 1; for (let i = d0; i <= d1; i++) for (let y = b; y < b + (p.dbl ? 5 : 4); y++) at(i, y); }
      if (p.win && len >= 7) { const n = p.win === 2 ? Math.max(1, Math.floor((len - 2) / 5)) : len >= 12 ? 2 : 1, gap = len / n;
        for (let i = 0; i < n; i++) { let c = Math.round(gap * (i + .5)) - 1; if (n === 1 && d0 >= 0) { if (len < 9) continue; c = Math.max(1, d0 - 4); } if (c + 1 >= d0 - 1 && c <= d1 + 1) continue; if (c < 2 && len < 9) c = 2; for (const q of [c, c + 1]) for (const y of [b + 2, b + 3]) at(q, y); } }
    }
    if (!last || p.loft && !flat) { // stairs to the next floor, along the back wall or the left one
      const n = wh + 1, alongX = W - 2 >= n + 2, ok = alongX || Z - 2 >= n + 2;
      if (ok) for (let i = 0; i < n; i++) for (let q = 1; q <= 2; q++) { const [x, z] = alongX ? [1 + i, q] : [q, 1 + i]; if (i > 1) del(x, b + wh, z); if (i < n) set(x, b + i, z, 2); }
      else { del(1, b + wh, 1); del(2, b + wh, 1); del(1, b + wh, 2); del(2, b + wh, 2); }
    }
  }
  const top = y0 + p.st * (wh + 1), ov = p.ov, rise = q => p.steep ? q : Math.floor(q / 2);
  let peak = top;
  if (flat) { if (p.roof === "tower") for (let x = 0; x < W; x++) for (let z = 0; z < Z; z++) if (rim(x, z)) { set(x, top, z, 3); if (Math.floor((x + z) / 2) % 2 === 0) set(x, top + 1, z, 3); } peak = top + 1; }
  else {
    const ridgeX = p.roof === "hip" ? true : (W >= Z) !== !!p.turn, span = ridgeX ? Z : W;
    for (let x = -ov; x < W + ov; x++) for (let z = -ov; z < Z + ov; z++) {
      const a = ridgeX ? z : x; let q;
      if (p.roof === "shed") q = Math.floor((ridgeX ? Z - 1 - z : x) / (p.steep ? 2 : 3));
      else if (p.roof === "hip") q = rise(Math.min(x, W - 1 - x, z, Z - 1 - z)); else q = rise(Math.min(a, span - 1 - a));
      const y = top + q; free(x, y, z, 5); if (q > 0 || ov && !(x >= 0 && z >= 0 && x < W && z < Z)) free(x, y - 1, z, 5); peak = Math.max(peak, y);
      if (x >= 0 && z >= 0 && x < W && z < Z && rim(x, z) && p.roof !== "hip") for (let j = top; j < y - 1; j++) free(x, j, z, p.frame === 2 && (a - Math.floor(span / 2)) % 4 === 0 ? 4 : 3);
    }
  }
  if (p.chim) for (let x = 1; x < 4; x++) for (let z = 1; z < 4; z++) { const X = W - 1 - x, hole = x === 2 && z === 2; for (let y = y0; y < peak + 3; y++) if (hole) del(X, y, z); else if (!(z === 3 && y < y0 + 2 && x === 2)) set(X, y, z, 1); }
  const side = p.door, len = side % 2 ? Z : W, out = (i, o) => side === 0 ? [i, Z + o] : side === 1 ? [W + o, i] : side === 2 ? [i, -1 - o] : [-1 - o, i];
  let from = 0; const dn = p.dbl ? 4 : 2, dl = Math.floor((len - dn) / 2);
  if (p.porch) {
    const a = Math.max(0, dl - 3), b = Math.min(len - 1, dl + dn + 2); from = 4;
    for (let i = a; i <= b; i++) for (let o = 0; o < 4; o++) { const [x, z] = out(i, o); for (let y = 0; y < f; y++) set(x, y, z, 1); set(x, f, z, 2); free(x, y0 + wh, z, 5); }
    for (const i of [a, b]) { const [x, z] = out(i, 3); for (let y = y0; y < y0 + wh; y++) set(x, y, z, p.frame ? 4 : 3); }
  }
  for (let j = 0; j < f; j++) for (let i = dl - 1; i <= dl + dn; i++) { const [x, z] = out(i, from + j); for (let y = 0; y < f - j; y++) if (i >= 0 && i < len) free(x, y, z, 1); }
  for (const [k, m] of Object.entries(edits)) m ? v.set(+k, m) : v.delete(+k);
  return v;
}
export function count(v) { const c = {}; for (const m of v.values()) c[m] = (c[m] ?? 0) + 1; return c; }
// Adds up blocks, then crafting batches. mats: part number -> item key. per: item key -> blocks per craft
export function bill(v, mats, per, spare = 0) {
  const c = count(v), by = {}; for (const [m, n] of Object.entries(c)) { const k = mats[m] ?? mats[3]; by[k] = (by[k] ?? 0) + n; }
  return Object.entries(by).map(([k, n]) => { const need = Math.ceil(n * (1 + spare)); return { k, n, need, batches: Math.ceil(need / (per(k) || 100)) }; }).sort((a, b) => b.n - a.n);
}
