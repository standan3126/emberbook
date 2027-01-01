// The page for one item: what it is, how to make it, where to find it, what it is for.
import { D, nm, makes, uses, id, expand, main, nearest, regionAt, refresh, spots as exact, easy, depth, way, directions, drops, fixed, quests, ways } from "./data.js";
import { S, save, uid } from "./store.js";
import { $, $$, esc, num, glyph, mini, picture, ic, open, toast, redraw, shut, close } from "./ui.js";
import { swatch } from "./tex.js";
import { icon } from "./icons.js";
import { scene, LAND, tileOf } from "./world.js";
import { addTimer } from "./extras.js";
const qty = (k, q) => `<button type="button" data-item="${esc(k)}">${mini(nm(k), k[0] === "@" ? D.cats[k.slice(1)]?.i[0] : k)}${num(q)} ${esc(nm(k))}</button>`;
export function recipe(r) {
  const st = D.stations[r.w];
  return `<div class="rec"><h3>${esc(st.n)}</h3><p class="dim small">${st.p ? `Made by ${esc(st.p)}. ` : ""}Gives ${num(r.q)}${r.lv ? `. Level ${r.lv} version` : ""}${r.t ? `. Takes ${r.t >= 60 ? Math.round(r.t / 6) / 10 + " min" : r.t + " s"}` : ""}</p>
  <div class="ing">${r.i.map(([k, q]) => qty(k, q)).join("")}</div>${r.t >= 60 ? `<button class="lk" type="button" data-time="${r.id}">Start a ${Math.round(r.t / 6) / 10} min timer</button>` : ""}${r.p ? `<p class="small">Needs nearby: <b>${esc(r.p.join(", "))}</b></p>` : ""}${r.u ? `<p class="small dim">Unlocks with: ${esc(r.u.join("; "))}</p>` : ""}</div>`;
}
export function addPlan(k, q, label) {
  const p = S.plan.find(x => x.k === k); p ? p.q += q : S.plan.push({ id: uid(), k, q }); save(); toast(`${label ?? nm(k)} added to your plan`);
}
export const wire = root => {
  $$("[data-item]", root).forEach(b => b.onclick = () => show(b.dataset.item, true));
  $$("[data-time]", root).forEach(b => b.onclick = () => { const x = D.recipes[b.dataset.time]; addTimer(nm(x.o), x.t, x.o); });
  $$("[data-fav]", root).forEach(b => b.onclick = () => { const k = b.dataset.fav, on = S.fav.includes(k); S.fav = on ? S.fav.filter(x => x !== k) : [k, ...S.fav]; save(); b.setAttribute("aria-pressed", !on); toast(on ? "Removed from favorites" : "Added to favorites. Find it under Look up."); });
  $$("[data-mob]", root).forEach(b => b.onclick = () => showMob(b.dataset.mob, true));
  $$("[data-go]", root).forEach(b => b.onclick = () => { shut(); location.hash = b.dataset.go; });
  $$("[data-map]", root).forEach(b => b.onclick = () => { shut(); sessionStorage.setItem("mapgo", b.dataset.map); location.hash === "#map" ? dispatchEvent(new Event("mapgo")) : location.hash = "map"; });
};
export function show(k, keep) {
  if (k[0] === "@") { const c = D.cats[k.slice(1)]; return open(`<h2>${esc(c.n)}</h2><p class="dim">Any of these work, mixed or not.</p><ul class="l">${c.i.map(i => `<li>${line(i)}</li>`).join("")}</ul>`, wire, keep); }
  open(() => page(k), r => {
    wire(r); saw(k); const v = D.items[k], c = $("canvas", r); if (c) swatch(c, v.c, v.tx);
    $("#ap", r)?.addEventListener("click", () => addPlan(k, +$("#aq", r).value || 1));
    $("#ed", r).onclick = () => edit(k);
  }, keep);
}
export const line = (k, how) => { const v = D.items[k]; return `<button type="button" data-item="${esc(k)}">${glyph(v, 0, k)}<span><b class="r${v.r || 0}">${esc(v.n)}</b><small>${esc(sub(v))}</small>${how ? `<small class="how">${esc(ways(k).map(w => w.t).join(" · "))}</small>` : ""}</span></button>`; };
// Where a creature mostly lives: the two regions with the most of them
const star = k => `<button class="star" type="button" data-fav="${esc(k)}" aria-pressed="${S.fav.includes(k)}" aria-label="Favorite"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.500c1 4 2 5.500 3 6 1.500.700 3.500.500 6.500.500-2.500 2.200-4.300 3.500-4.500 5-.200 1.600.800 3.500 1.800 6.500-3-1.800-5-3-6.800-3s-3.800 1.200-6.800 3c1-3 2-4.900 1.800-6.500-.200-1.500-2-2.800-4.500-5 3 0 5 .200 6.500-.500 1-.500 2-2 3-6z"/></svg></button>`;
const saw = k => { S.seen = [k, ...S.seen.filter(x => x !== k)].slice(0, 12); save(); };
export const home = m => { const c = {}; for (const s of exact("m." + m.k)) { const r = regionAt(s.x, s.y); if (r) c[r] = (c[r] ?? 0) + s.n; } return Object.entries(c).sort((a, b) => b[1] - a[1]).map(a => a[0]); };
const homes = m => home(m).slice(0, 2).join(" and ") || (m.in ? "Inside dungeons" : "Embervale");
export const mobLine = m => `<li><button type="button" data-mob="${m.k}"><span class="gl mob" style="background:${tileOf(home(m)[0])}">${pic(m)}</span><span><b>${esc(m.n)}</b><small>${m.b ? "Boss. " : ""}${esc(homes(m))}</small></span></button></li>`;
const pic = m => { const p = picture(m.n, "m." + m.k); return p ? `<img src="${p}" alt="">` : ""; };
export function showMob(k, keep) {
  open(() => { const m = D.mob[k], i = D.mobs.indexOf(m), l = Object.keys(D.drops).filter(x => D.drops[x].includes(i) && D.items[x]).sort((a, b) => D.drops[a].indexOf(i) - D.drops[b].indexOf(i) || D.drops[a].length - D.drops[b].length);
    return `<div class="band land">${scene(home(m)[0] ?? "Blackmire")}<span class="gl big mob">${pic(m)}</span>${star("m." + m.k)}</div><h2 class="name">${esc(m.n)}</h2><p class="dim mid">${m.b ? "Boss" : "Creature"}, ${esc(homes(m))}</p>${m.b ? `<label class="tick"><input type="checkbox" id="bd" ${S.done["b:" + m.k] ? "checked" : ""}><span>I have defeated it</span></label>` : ""}
    ${m.s.length ? `<button class="btn wide" style="margin-top:14px" type="button" data-map="res:m.${m.k}">Show on the map</button><h2>Where to find it</h2>${closeBy("m." + m.k)}` : ""}${m.in ? `<p class="dim small">${m.s.length ? `${num(m.in)} more live` : "It only lives"} inside dungeons, which the map cannot show.</p>` : ""}
    <h2>What it can drop</h2>${l.length ? tiles(l) : `<p class="dim">Nothing is listed for this one.</p>`}`; }, r => { wire(r); saw("m." + k); $("#bd", r)?.addEventListener("change", e => { e.target.checked ? S.done["b:" + k] = 1 : delete S.done["b:" + k]; save(); }); }, keep);
}
// A few places for an item or creature: closest to you when the app knows where you are, otherwise the easiest in different areas
function closeBy(k, max = 5) {
  let l = exact(k); const total = l.length, good = l.filter(easy); if (!total) return "";
  if (S.here) { const h = s => Math.hypot(s.x - S.here[0], s.y - S.here[1]); l = (good.length ? good : l).sort((a, b) => h(a) - h(b)).slice(0, max); }
  else { const seen = new Set(); l = l.slice(0, 80).filter(s => { const n = directions(s.x, s.y)[0].replace(/^.* of /, ""); return seen.size < max && !seen.has(n) && seen.add(n); }); }
  return `<p class="dim small">${S.here ? "Closest to where you are" : "The easiest ones to reach"}. Tap one to see it on the map.</p><ul class="l">${l.map(s => `<li><button type="button" data-map="at:${esc(k)}:${s.x}:${s.y}"><span><b>${esc(S.here ? `${way(S.here, [s.x, s.y])} of you` : directions(s.x, s.y)[0])}</b><small>${s.t ? `${esc(s.t)}${s.lv ? `, level ${s.lv}` : ""}. ` : ""}${esc(depth(s))}. ${esc(regionAt(s.x, s.y) || "Embervale")}</small></span></button></li>`).join("")}</ul><button class="lk" type="button" data-map="res:${esc(k)}">${total > 1 ? `Show all ${num(total)} ${k.startsWith("c.") ? "chests" : "spots"}` : "Show it"} on the map</button>`;
}
function chestText(k) {
  const l = exact("c." + k), t = [...new Set(l.map(s => s.t.replace(" chest", "").toLowerCase()))], lv = l.map(s => s.lv).filter(Boolean), a = Math.min(...lv), b = Math.max(...lv);
  return `<p>${num(l.length)} ${esc(t.join(" and "))} chests can hold it${lv.length ? `, level ${a === b ? a : `${a} to ${b}`}` : ""}. What is inside is down to luck.</p>`;
}
const tiles = (l, note) => `<div class="tiles">${l.map(k => `<button type="button" data-item="${esc(k)}">${glyph(D.items[k], 0, k)}<b class="r${D.items[k].r || 0}">${esc(D.items[k].n)}</b>${note ? `<small>${esc(note(k))}</small>` : ""}</button>`).join("")}</div>`;
// Everything an item goes into, by kind, with how many of it one batch takes
function makesList(k, us) {
  const need = {}, by = {}; for (const r of us) { const q = r.i.find(([i]) => i === k || i[0] === "@" && D.cats[i.slice(1)].i.includes(k))?.[1]; if (D.items[r.o] && !D.items[r.o].hid && !(need[r.o] <= q)) need[r.o] = q; }
  const all = Object.keys(need).sort((a, b) => D.items[a].n.localeCompare(D.items[b].n)); for (const o of all) (by[D.items[o].g] ??= []).push(o);
  return `<h3>What you can make with it</h3><p class="dim small">${num(all.length)} ${all.length === 1 ? "thing" : "things"}. The number is how many of these one batch takes.</p>${Object.entries(by).map(([g, l]) => all.length <= 24 ? `${Object.keys(by).length > 1 ? `<p class="dim" style="margin-top:12px">${esc(D.groups[g])}</p>` : ""}${tiles(l, o => `takes ${num(need[o])}`)}` : `<details ${l.length <= 12 ? "open" : ""}><summary>${esc(D.groups[g])} (${num(l.length)})</summary>${tiles(l, o => `takes ${num(need[o])}`)}</details>`).join("")}`;
}
export const sub = v => [v.own ? "Added by you" : D.rar[v.r || 0], v.sl || v.wt || v.l || D.groups[v.g], v.lv ? (v.lv[0] === v.lv[1] ? `level ${v.lv[0]}` : `level ${v.lv[0]} to ${v.lv[1]}`) : ""].filter(Boolean).join(", ");
function page(k) {
  const v = D.items[k]; if (!v) return "<h2>Not found</h2>";
  const st = [], add = (a, b) => b != null && b !== "" && st.push([a, b]);
  add("Stacks to", v.s ? num(v.s) : v.own ? null : "1 per slot");
  if (v.ch) { add("Slots", v.ch); add("Fits this much stone", num(v.ch * 1000)); add("Fits this many wood logs", num(v.ch * 250)); add("Works for crafting from afar", /Magic/.test(v.n) ? "Yes" : "No"); }
  if (v.cf) add("Comfort", `${v.cf[1]} (${v.cf[0]})`);
  if (v.al) add("Made for", v.al); if (v.dm) add("Damage", v.dm.join(", "));
  for (const [a, b] of v.v ?? []) add(a, b);
  const rs = makes[k] ?? [], us = uses[k] ?? [], g = D.map.gather[k] ?? [], spots = [];
  for (let i = 0; i < Math.min(g.length, 12); i += 4) { const x = g[i] * 16 + 8, y = g[i + 1] * 16 + 8, n = nearest(x, y); spots.push({ x, y, n, c: g[i + 2], lv: g[i + 3], r: regionAt(x, y) }); }
  const set = fixed(k), sold = v.g === 1 && !icon(k), ds = drops(k), qs = quests(k), found = ways(k), fl = D.flame.flatMap(f => f.m.filter(([i]) => i === k).map(([, q]) => [f.l, q]));
  const raw = main(k) && expand([[k, 1]]).raw;
  const land = v.rz?.[0] ?? Object.keys(LAND).find(n => v.h?.includes(n)); return `<div class="band ${land ? "land" : "f" + (v.r || 0)}">${land ? scene(land) : ""}${sold ? `<canvas width="112" height="112" style="width:56px;height:56px;border-radius:8px"></canvas>` : glyph(v, 1, k)}${star(k)}</div><h2 class="name">${esc(v.n)}</h2><p class="mid"><span class="tag f${v.r || 0}">${esc(sub(v))}</span></p>
  ${found.some(w => w.go) ? `<div class="maps">${found.filter(w => w.go).map(w => `<button class="btn" type="button" data-map="${esc(w.go)}">${ic("map")}<span>${{ "Found in the world": "Where to find it", "Fixed place": w.n > 1 ? "Fixed places" : "Its fixed place", Dropped: "Who drops it", "In chests": "Chests", Fishing: "Fishing spots" }[w.t]}<small>${num(w.n)} on the map</small></span></button>`).join("")}</div>` : ""}
  ${v.d ? `<p style="white-space:pre-line">${esc(v.d)}</p>` : ""}${v.note ? `<p class="rec"><b>Your note:</b> ${esc(v.note)}</p>` : ""}
  <dl class="stat">${st.map(([a, b]) => `<dt>${esc(a)}</dt><dd>${esc(b)}</dd>`).join("")}</dl>
  ${v.p2 ? `<p class="small dim">Patch 2 raised food ingredients from 20 to 100 per stack. If yours still shows 20, fix it with Edit below.</p>` : ""}
  ${v.pk ? `<h3>Perks it can have</h3><p>${esc(v.pk.join(", "))}</p>` : ""}
  ${v.own ? "" : `<div class="row" style="margin:14px 0"><input id="aq" type="number" inputmode="numeric" min="1" value="${v.g === 1 ? 100 : 1}" style="width:92px" aria-label="Amount"><button class="btn grow" id="ap" type="button">Add to plan</button></div>`}
  ${rs.length ? `<h2>How to make it</h2>${rs.slice(0, 8).map(recipe).join("")}${rs.length > 8 ? `<p class="dim">And ${rs.length - 8} more versions for other levels.</p>` : ""}` : ""}
  ${raw && raw.length > 1 ? `<p class="small"><b>From scratch:</b> ${raw.map(([a, b]) => `${num(b)} ${esc(nm(a))}`).join(", ")}</p>` : ""}
  ${v.h || found.some(w => !["Crafted"].includes(w.t)) || v.lc ? "<h2>Where to get it</h2>" : ""}${v.h ? `<p>${esc(v.h)}</p>` : ""}${v.uw ? "<p>It is underwater.</p>" : ""}
  ${D.spots[k] ? `<h3>Out in the world</h3>${closeBy(k)}` : spots.length ? `<h3>Out in the world</h3><ul class="l">${spots.map(s => `<li><button type="button" data-map="${s.x},${s.y}"><span><b>${s.n && s.n.m < 900 ? "Near " + esc(s.n.n) : esc(s.r || "Embervale")}</b><small>${esc(s.r || "")}${s.lv ? `, enemies around level ${s.lv}` : ""}</small></span><span class="end">${num(s.c)} ${v.ve ? (s.c === 1 ? "vein" : "veins") : s.c === 1 ? "spot" : "spots"}</span></button></li>`).join("")}</ul><button class="lk" type="button" data-map="res:${esc(k)}">Show every known spot on the map</button>` : ""}
  ${set.length ? `<h3>Always in the same place</h3><ul class="l">${set.slice(0, 8).map(p => `<li><button type="button" data-map="${p[0]},${p[1]}"><span><b>${p[3] && p[3] !== v.n ? esc(p[3]) : "Fixed spot"}</b><small>${esc(D.map.types[p[2]][0])}, ${esc(regionAt(p[0], p[1]) || "Embervale")}</small></span></button></li>`).join("")}</ul>` : ""}
  ${ds.length ? `<h3>Dropped by</h3><p class="dim small">Best matches first. How often it drops is not in the data.</p><ul class="l">${ds.slice(0, 5).map(mobLine).join("")}</ul>${ds.length > 5 ? `<details><summary>${ds.length - 5} more that can drop it</summary><ul class="l">${ds.slice(5).map(mobLine).join("")}</ul></details>` : ""}` : ""}
  ${D.holds[k] != null ? `<h3>In chests</h3>${chestText(k)}${closeBy("c." + k, 3)}` : ""}${v.lc ? `<p class="small dim">Can turn up in: ${esc(v.lc.join(", ").toLowerCase())}.</p>` : ""}
  ${D.fish.includes(k) ? `<h3>Fishing</h3><p>Any fishing spot can give this fish.</p><button class="lk" type="button" data-map="type:Fishing spot">Show fishing spots on the map</button>` : ""}
  ${qs.length ? `<h3>Quest reward</h3><p>${qs.map(q => esc(q.n)).join(", ")}</p>` : ""}
  ${!found.length && !v.h && !v.lc && !v.own && !/Barber/.test(v.d ?? "") ? `<p class="rec">The app's data does not say where this one comes from.</p>` : ""}
  ${us.length || fl.length ? `<h2>What it is for</h2>` : ""}${fl.map(([l, q]) => `<p>Raising the Flame to level ${l} takes ${num(q)}.</p>`).join("")}${us.length ? makesList(k, us) : ""}
  <p style="margin-top:22px"><button class="lk" id="ed" type="button">Edit, add a note or hide</button></p>`;
}
export function edit(k) {
  const v = k ? D.items[k] : { n: "", d: "", g: 0 }, own = !k || v.own;
  open(`<h2>${k ? "Edit " + esc(v.n) : "Add your own entry"}</h2><p class="dim">${k ? "Your changes stay on this phone and never overwrite the original." : "Anything the app is missing: an item, a trick, a place."}</p>
  <label class="f"><span>Name</span><input id="en" type="text" value="${esc(v.n)}"></label>
  <label class="f"><span>Description</span><textarea id="ede">${esc(v.d ?? "")}</textarea></label>
  <label class="f"><span>Stacks to</span><input id="es" type="number" inputmode="numeric" value="${v.s ?? ""}"></label>
  <label class="f"><span>Group</span><select id="eg">${D.groups.map((g, i) => `<option value="${i}" ${i === v.g ? "selected" : ""}>${esc(g)}</option>`).join("")}</select></label>
  <label class="f"><span>Your note</span><textarea id="eno">${esc(v.note ?? "")}</textarea></label>
  <div class="row" style="margin-top:14px"><button class="btn grow" id="sv" type="button">Save</button>${k ? `<button class="btn q" id="hd" type="button">${own ? "Delete" : "Hide it"}</button>` : ""}${k && !own && S.edits[k] ? `<button class="btn q" id="rs" type="button">Back to original</button>` : ""}</div>`, r => {
    const val = s => $(s, r).value.trim();
    const done = m => { refresh(); save(); toast(m); dispatchEvent(new Event("datachange")); };
    $("#sv", r).onclick = () => {
      if (!val("#en")) return toast("Give it a name first");
      const f = { n: val("#en"), d: val("#ede"), g: +val("#eg") }; if (+val("#es") > 0) f.s = +val("#es");
      if (own) { const a = k ? S.added.find(x => x.id === k) : null; a ? Object.assign(a, f, { note: val("#eno") }) : S.added.push({ id: "own" + uid(), ...f, note: val("#eno") }); }
      else { const b = D.base[k], ch = {}; for (const q in f) if (f[q] !== (b[q] ?? "")) ch[q] = f[q]; S.edits[k] = { f: Object.keys(ch).length ? ch : undefined, note: val("#eno") || undefined }; }
      done("Saved"); k ? close() : shut();
    };
    $("#hd", r)?.addEventListener("click", () => { const keepS = JSON.stringify([S.added, S.edits]); if (own) S.added = S.added.filter(x => x.id !== k); else S.edits[k] = { ...S.edits[k], hid: 1 }; done(""); shut(); toast(own ? "Deleted" : "Hidden", "Undo", () => { [S.added, S.edits] = JSON.parse(keepS); done("Back again"); }); });
    $("#rs", r)?.addEventListener("click", () => { delete S.edits[k]; done("Original restored"); close(); });
  }, true);
}
