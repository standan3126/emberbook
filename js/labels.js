// Finds each name a free place beside its circle, so nothing covers anything else. Sizes are in tree units.
export function labels(N) {
  const R = [58, 38, 52, 66], box = N.map(s => { const r = R[s.t]; return [s.x - r, s.y - r, s.x + r, s.y + r]; }), out = [];
  const hit = (a, skip) => box.reduce((n, b, i) => { if (i === skip) return n; const w = Math.min(a[2], b[2]) - Math.max(a[0], b[0]), h = Math.min(a[3], b[3]) - Math.max(a[1], b[1]); return w > 0 && h > 0 ? n + w * h : n; }, 0);
  for (const i of N.map((_, i) => i).sort((a, b) => N[b].t - N[a].t)) {
    const s = N[i], f = s.t === 3 ? 34 : s.t === 1 ? 25 : 28, r = R[s.t] + (s.t === 3 ? 12 : 5), w = s.n.split(" "); let l = [s.n];
    if (s.n.length > 11 && w.length > 1) { let b = 1e9; for (let c = 1; c < w.length; c++) { const p = [w.slice(0, c).join(" "), w.slice(c).join(" ")], m = Math.max(p[0].length, p[1].length); if (m < b) { b = m; l = p; } } }
    const W = Math.max(...l.map(q => q.length)) * f * .52, H = l.length * f; let best = null;
    for (const [dx, dy, pen] of [[0, r + H / 2, 0], [0, -r - H / 2, 40], [r + W / 2, 0, 80], [-r - W / 2, 0, 80], [r * .7 + W / 2, r * .7 + H / 2, 120], [-r * .7 - W / 2, r * .7 + H / 2, 120], [r * .7 + W / 2, -r * .7 - H / 2, 140], [-r * .7 - W / 2, -r * .7 - H / 2, 140]]) { const x = s.x + dx, y = s.y + dy, a = [x - W / 2, y - H / 2, x + W / 2, y + H / 2], c = hit(a, i) + pen; if (!best || c < best.c) best = { c, x, y, a }; }
    box.push(best.a); out.push({ i, l, f, x: best.x, y: best.y - H / 2 + f * .8 });
  }
  return out;
}
