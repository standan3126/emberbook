// Quick checks the deploy job runs before anything goes live: node tools/test.mjs
import { readFileSync, readdirSync } from "node:fs";
import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";
for (const f of readdirSync("js")) execFileSync(process.execPath, ["--check", `js/${f}`]);
const J = f => JSON.parse(readFileSync(`data/${f}.json`)), items = J("items").items, craft = J("craft"), map = J("map"), guide = J("guide"), tips = J("tips");
const has = k => assert.ok(k[0] === "@" ? craft.cats[k.slice(1)] : items[k], `unknown item ${k}`);
for (const r of craft.recipes) { has(r.o); r.i.forEach(([k, q]) => { has(k); assert.ok(q > 0); }); assert.ok(craft.stations[r.w]); }
for (const p of map.pts) { assert.ok(map.types[p[2]]); p[5]?.forEach(has); }
Object.keys(map.gather).forEach(has); guide.sets.forEach(s => s.i.forEach(has)); guide.flame.forEach(f => f.m.forEach(([k]) => has(k)));
assert.equal(tips.filter(t => t.length !== 2).length, 0);
const { generate, bill, DEFAULT, XYZ, K } = await import("../js/house.js");
assert.deepEqual(XYZ(K(-3, 0, 7)), [-3, 0, 7]);
let n = 0; // every shape of house must stand up as a sensible set of blocks
for (const roof of ["gable", "hip", "shed", "flat", "tower"]) for (const w of [4, 7.5, 16]) for (const d of [4, 9]) for (const st of [1, 2, 3]) for (const porch of [0, 1]) {
  const v = generate({ ...DEFAULT, roof, w, d, st, porch, chim: porch, loft: porch, frame: 2, f: 2, ov: 2 }); n++;
  assert.ok(v.size > 200, "too small"); for (const [k, m] of v) { const [x, y, z] = XYZ(k); assert.ok(y >= 0 && y < 100 && x > -32 && z > -32 && x < 64 && z < 64 && m >= 1 && m <= 6); }
  const door = [Math.floor((w * 2 - 2) / 2), 3, d * 2 - 1]; assert.ok(!v.has(K(...door)), "door is blocked");
}
const b = bill(new Map([[1, 3], [2, 3], [3, 5]]), { 3: "a", 5: "b" }, k => k === "a" ? 100 : 50); assert.deepEqual(b.map(x => [x.k, x.n, x.batches]), [["a", 2, 1], ["b", 1, 1]]);
// every material and seed has a picture that draws, every spot is on the map, and the heights unpack to sane land
const { art, pixels } = await import("../js/pix.js"), hex = /^#[0-9a-f]{3}([0-9a-f]{3})?$/; let pics = 0; const MOVES = new Set(["Dodge Roll", "Jump Attack", "Dodge Roll Attack", "Blink", "Whirlwind Crescendo", "Splash Dash", "Special Ability"]);
for (const v of Object.values(items)) { const a = art(v.n); if (!a) { assert.ok(![0, 7].includes(v.g) || MOVES.has(v.n), `no picture for ${v.n}`); continue; } const p = pixels(a).filter(Boolean); assert.ok(p.length > 60 && p.every(c => hex.test(c)), `bad picture for ${v.n}`); pics++; }
const spots = J("spots"); let sn = 0; for (const [k, a] of Object.entries(spots)) { has(k); assert.equal(a.length % 5, 0); for (let i = 0; i < a.length; i += 5) { assert.ok(a[i] >= 0 && a[i] < 12800 && a[i + 1] >= 0 && a[i + 1] < 12800 && a[i + 2] > 0 && a[i + 4] >= 0); sn++; } }
const { unpack } = await import("../js/relief.js"), { gunzipSync } = await import("node:zlib"), land = unpack(gunzipSync(readFileSync("data/height.bin")));
assert.equal(land.length, 1280 * 1280); assert.ok(land.reduce((a, b) => Math.max(a, b), 0) < 5000);
// drops, creatures, chests and the real pictures all point at things that exist
const finds = J("finds"), icons = J("icons"), bin = readFileSync("img/icons.bin"), bare = Object.keys(items).filter(k => !icons[k]);
for (const [k, l] of Object.entries(finds.drops)) { has(k); assert.ok(l.length && new Set(l).size === l.length && l.every(i => finds.mobs[i])); }
for (const m of finds.mobs) { assert.ok(icons["m." + m.k], `no picture for ${m.n}`); assert.equal(m.s.length % 5, 0); assert.ok(m.s.length || m.in); for (let i = 0; i < m.s.length; i += 5) assert.ok(m.s[i] >= 0 && m.s[i] < 12800 && m.s[i + 1] >= 0 && m.s[i + 1] < 12800 && m.s[i + 2] > 0); }
for (const [k, i] of Object.entries(finds.holds)) { has(k); assert.ok(finds.lists[i].length); } for (const l of finds.lists) assert.ok(l.reduce((a, b) => a + b, 0) < finds.chests.length / 5 && l.slice(1).every(s => s > 0));
finds.fish.forEach(has); assert.ok(bare.length <= 1, `items without a picture: ${bare.map(k => items[k].n)}`);
for (const [o, n] of Object.values(icons)) assert.ok(o + n <= bin.length && bin.toString("latin1", o, o + 4) === "RIFF" && bin.toString("latin1", o + 8, o + 12) === "WEBP");
// every region has scenery, and every picture named in the code exists
const { LAND, scene } = await import("../js/world.js"), called = new Set(Object.values(items).map(v => v.n)), src = f => readFileSync(`js/${f}.js`, "utf8");
for (const r of map.regions) { assert.ok(LAND[r.n], `no scenery for ${r.n}`); assert.ok(!/NaN|undefined/.test(scene(r.n))); }
for (const n of [...src("look").matchAll(/\["([^"]+)", "#\w{6}"\]/g), ...src("main").match(/FACE = \{(.*?)\}/)[1].matchAll(/: "([^"]+)"/g)].map(m => m[1])) assert.ok(called.has(n), `no item called ${n}`);
// bases, altar costs and workshops point at real things
const raise = [...src("bases").match(/RAISE = (\[\[.*?\]\]);/)[1].matchAll(/"([^"]+)"/g)].map(m => m[1]); assert.equal(guide.zones.length, raise.length + 1); for (const n of raise) assert.ok(called.has(n), n);
for (const s of craft.stations) if (s.p) assert.ok(guide.people.some(x => x.n === s.p), `nobody called ${s.p}`);
const names = guide.skills.map(s => s.n), { labels } = await import("../js/labels.js"); assert.deepEqual(labels(guide.skills).map(q => q.l.join(" ")).sort(), [...names].sort());
console.log(`ok: ${pics} pictures, ${sn} exact spots, ${Object.keys(items).length} items, ${craft.recipes.length} recipes, ${map.pts.length} places, ${n} houses, ${Object.keys(icons).length} game pictures, ${finds.mobs.length} creatures, ${Object.keys(finds.drops).length} dropped items`);
