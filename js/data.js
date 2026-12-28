// Loads the game data once and answers questions about it.
import { S } from "./store.js";
export const D = {};
const get = async f => { const r = await fetch(`data/${f}.json`); if (!r.ok) throw new Error(f); return r.json(); };
export const byName = {}, makes = {}, uses = {};
export async function load() {
  const [items, craft, map, guide, tips, spots] = await Promise.all(["items", "craft", "map", "guide", "tips", "spots"].map(get));
  Object.assign(D, { groups: items.groups, rar: items.rar, base: items.items, ...craft, map, ...guide, tips, spots });
  D.recipes.forEach((r, i) => {
    r.id = i; (makes[r.o] ??= []).push(r);
    for (const [k] of r.i) for (const x of k[0] === "@" ? D.cats[k.slice(1)].i : [k]) if (!(uses[x] ??= []).includes(r)) uses[x].push(r);
  });
  refresh();
}
// The built-in items with the person's own edits and additions laid over them
export function refresh() {
  D.items = {};
  for (const [k, v] of Object.entries(D.base)) { const e = S.edits[k]; D.items[k] = e ? { ...v, ...e.f, note: e.note, hid: e.hid, mine: !!e.f } : v; }
  for (const a of S.added) D.items[a.id] = { r: 0, ...a, own: true };
  for (const k of Object.keys(byName)) delete byName[k];
  for (const [k, v] of Object.entries(D.items)) byName[v.n.toLowerCase()] ??= k;
  const bare = v => v.n.replace(/["“”]/g, "");
  D.list = Object.entries(D.items).filter(([, v]) => !v.hid).sort((a, b) => bare(a[1]).localeCompare(bare(b[1])));
}
export const nm = k => k[0] === "@" ? D.cats[k.slice(1)]?.n ?? "Any" : D.items[k]?.n ?? k;
export const id = n => byName[n.toLowerCase()];
const AVOID = new Set(["Overcooking on a fire", "Lunar New Year Trader", "Upgrade in place"]);
const cells = k => (D.map.gather[k]?.length ?? 0) / 4;
// How an item is normally made; null when you would simply gather it
export function main(k) {
  if (k[0] === "@" || cells(k) >= 20 && D.items[k]?.n !== "Tar") return null; // tar pits are rare: most tar is burned at the kiln
  const rs = (makes[k] ?? []).filter(r => !AVOID.has(D.stations[r.w].n));
  return rs.length ? rs.reduce((a, b) => ((b.lv ?? 0) < (a.lv ?? 0) ? b : a)) : null;
}
// Breaks a list of [item, amount] down to things to gather, counting batches and leftovers
export function expand(list) {
  const spare = {}, craft = {}, raw = {};
  const need = (k, q, path) => {
    const s = Math.min(spare[k] ?? 0, q); if (s) { spare[k] -= s; q -= s; }
    if (!q) return;
    const r = path.includes(k) ? null : main(k);
    if (!r) { raw[k] = (raw[k] ?? 0) + q; return; }
    const n = Math.ceil(q / r.q); spare[k] = (spare[k] ?? 0) + n * r.q - q;
    delete craft[k]?.z; const c = craft[k] ?? { r, n: 0 }; c.n += n; delete craft[k]; craft[k] = c;
    for (const [i, a] of r.i) need(i, a * n, [...path, k]);
  };
  for (const [k, q] of list) need(k, q, []);
  return { raw: Object.entries(raw).sort((a, b) => b[1] - a[1]), craft: Object.entries(craft).reverse() };
}
export const regionAt = (x, y) => { const c = D.map.cells.charCodeAt((y >> 4) * 80 + (x >> 4)) - 49; return c >= 0 ? D.map.regions[c]?.n : ""; };
export function nearest(x, y) {
  let b = null, d = 1e9;
  for (const p of D.map.pts) if (["Named place", "Ancient Spire", "Enemy Camp"].includes(D.map.types[p[2]][0])) { const e = (p[0] - x) ** 2 + (p[1] - y) ** 2; if (e < d) { d = e; b = p; } }
  return b && { n: b[3], m: Math.round(Math.sqrt(d) * 8 / 10) * 10 };
}
// Exact spots of a resource: { x, y, n: amount, o: in the open, d: metres below the ground above it }, easiest first
export const spots = k => { const a = D.spots[k] ?? [], o = []; for (let i = 0; i < a.length; i += 5) o.push({ x: a[i] / 10, y: a[i + 1] / 10, n: a[i + 2], o: a[i + 3], d: a[i + 4] }); return o; };
export const easy = s => s.o && s.d <= 15;
export const depth = s => s.o ? s.d <= 3 ? "Above ground" : s.d <= 15 ? "Just below ground level, look for an overhang or hole" : `In a cave or tunnel, ${s.d} m down` : s.d <= 3 ? "Just under the surface, dig for it" : `Buried ${s.d} m down, dig or find a tunnel`;
const WAY = ["east", "south-east", "south", "south-west", "west", "north-west", "north", "north-east"];
const far = m => m >= 1000 ? `${(m / 1000).toFixed(1)} km` : `${Math.max(10, Math.round(m / 10) * 10)} m`;
// "420 m north-east": how to get from a to b. One map unit is 8 m, and y grows to the south.
export const way = (a, b) => `${far(Math.hypot(b[0] - a[0], b[1] - a[1]) * 8)} ${WAY[(Math.round(Math.atan2(b[1] - a[1], b[0] - a[0]) / (Math.PI / 4)) + 8) % 8]}`;
export function closest(types, x, y) { let b = null, d = 1e9; for (const p of D.map.pts) if (types.includes(D.map.types[p[2]][0]) && p[3]) { const e = (p[0] - x) ** 2 + (p[1] - y) ** 2; if (e < d) { d = e; b = p; } } return b && { n: b[3].replace(/^Ancient (Spire|Vault) — /, ""), p: b, m: Math.sqrt(d) * 8 }; }
// Directions from the landmarks you can also see on the map in the game
export function directions(x, y) { const o = [], a = closest(["Named place"], x, y), s = closest(["Ancient Spire"], x, y); if (a) o.push(a.m < 40 ? `At ${a.n}` : `${way(a.p, [x, y])} of ${a.n}`); if (s) o.push(`${way(s.p, [x, y])} of the ${s.n} Spire`.replace(" — ", ", ")); return o; }
