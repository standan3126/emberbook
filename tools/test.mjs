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
console.log(`ok: ${Object.keys(items).length} items, ${craft.recipes.length} recipes, ${map.pts.length} places, ${n} houses`);
