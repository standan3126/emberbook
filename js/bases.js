// Your bases, the quick "where am I in the game" page, and what every survivor and station can make.
import { D, nm, id, directions, regionAt } from "./data.js";
import { S, save, uid } from "./store.js";
import { $, $$, esc, num, open, shut, redraw, toast, picture, glyph, mini } from "./ui.js";
import { wire, addPlan } from "./item.js";
import { head } from "./world.js";
// What one altar costs to raise: level 2, 3, 4
export const RAISE = [["Shroud Core", 1], ["Shroud Core", 5], ["Shroud Nexus", 5]];
export const area = b => D.zones[b.alt - 1];
export const altars = () => D.flame.find(f => f.l === S.flame)?.al ?? 2;
const first = n => n.split(" ")[0];
const undoable = (text, before, again) => toast(text, "Undo", () => { S.done = before; save(); again(); });
const landmark = b => directions(b.x, b.y)[0] ?? regionAt(b.x, b.y) ?? "Embervale";
export function addBase(x, y) {
  const near = directions(x, y)[0]?.replace(/^.* of |^At /, ""), b = { id: uid(), n: near ? `Base near ${near}` : "My base", x, y, alt: 1, d: "" };
  S.bases.push(b); save(); base(b, true); return b;
}
export function base(b, fresh) {
  const again = () => { if (location.hash === "#bases") bases($("#page")); dispatchEvent(new Event("basechange")); };
  open(() => { const up = RAISE[b.alt - 1], res = D.people.filter(p => S.done["p:" + p.n]); return `<h2>${fresh ? "Base added" : esc(b.n)}</h2><p class="dim">${esc(regionAt(b.x, b.y) || "Embervale")}, ${esc(landmark(b))}</p>
    <label class="f"><span>Name</span><input id="bn" type="text" value="${esc(b.n)}"></label>
    <h3>Flame Altar level here</h3><div class="seg four">${D.zones.map((z, i) => `<button type="button" data-alt="${i + 1}" aria-pressed="${b.alt === i + 1}">${i + 1}<small>${z} m</small></button>`).join("")}</div>
    <p>You can build in a ${area(b)} m square around this altar.</p>${up ? `<button class="lk" type="button" id="bu">Plan level ${b.alt + 1}: ${up[1]} ${esc(up[0])}</button>` : ""}
    <h3>Who lives here</h3>${res.length ? `<div class="chips wrapd">${res.map(p => `<button type="button" data-who="${esc(p.n)}" aria-pressed="${S.lives[p.n] === b.id}">${esc(first(p.n))}</button>`).join("")}</div>` : `<p class="dim">Tick the survivors you have rescued first, then you can house them here.</p><button class="lk" type="button" data-go="setup">Tick my survivors</button>`}
    <label class="f"><span>Note</span><textarea id="bd" placeholder="Wax chest is under the stairs">${esc(b.d)}</textarea></label>
    <div class="row" style="margin-top:14px"><button class="btn grow" type="button" data-map="base:${b.id}">Show on map</button><button class="btn q" type="button" data-map="place:${b.id}">Move</button><button class="btn q" id="bx" type="button">Delete</button></div>`; }, r => {
    wire(r); const keep = () => { save(); again(); };
    $("#bn", r).oninput = e => { b.n = e.target.value.trim() || "My base"; save(); }; $("#bn", r).onchange = again; $("#bd", r).oninput = e => { b.d = e.target.value; save(); };
    $$("[data-alt]", r).forEach(q => q.onclick = () => { b.alt = +q.dataset.alt; keep(); redraw(); });
    $$("[data-who]", r).forEach(q => q.onclick = () => { const n = q.dataset.who; S.lives[n] === b.id ? delete S.lives[n] : S.lives[n] = b.id; keep(); q.setAttribute("aria-pressed", S.lives[n] === b.id); });
    $("#bu", r)?.addEventListener("click", () => { const [n, q] = RAISE[b.alt - 1]; addPlan(id(n), q); });
    $("#bx", r).onclick = () => { const o = [S.bases, { ...S.lives }]; S.bases = S.bases.filter(x => x !== b); for (const n in S.lives) if (S.lives[n] === b.id) delete S.lives[n]; keep(); shut(); toast("Base deleted", "Undo", () => { [S.bases, S.lives] = o; keep(); }); };
  });
}
export function bases(p) {
  const max = altars();
  p.innerHTML = `${head("My bases", `${S.bases.length} of ${max} altars at Flame level ${S.flame}`, "Springlands")}<div class="wrap">
  ${S.bases.map(b => { const who = D.people.filter(x => S.lives[x.n] === b.id); return `<div class="home"><button type="button" class="homeb" data-b="${b.id}"><span class="lv">${b.alt}</span><span><b>${esc(b.n)}</b><small>${esc(landmark(b))}</small><small>Altar level ${b.alt}, ${area(b)} m to build in${who.length ? `. Home to ${esc(who.map(x => first(x.n)).join(", "))}` : ""}</small></span></button><button class="lk" type="button" data-map="base:${b.id}">Map</button></div>`; }).join("") || `<p class="blank">No bases yet. Add one and it shows on your map with its building area drawn to scale.</p>`}
  <button class="btn wide" type="button" data-map="place:" style="margin-top:14px">Add a base</button>${S.bases.length > max ? `<p class="rec">That is more altars than Flame level ${S.flame} allows. Is your Flame higher now? <button class="lk" type="button" data-go="setup">Update my level</button></p>` : ""}
  <h2>Putting it in the exact spot</h2><ol><li>Open the map in the game and find your altar.</li><li>Tap Add a base here. The map looks the same as the one in the game.</li><li>Line up the cross using a river bend, road or spire near you, then tap Place it here.</li></ol><p class="dim small">The game does not share your position with other apps, so this part is by eye. Zoom in close and you can usually get within a few steps. Move it any time.</p>
  <h2>Two different levels</h2><p><b>Flame level</b> (1 to 11) is shared by all your altars. It sets how long you last in the Shroud. <b>Altar level</b> (1 to 4) belongs to one base and sets how much land you can build on.</p></div>`;
  wire(p); $$("[data-b]", p).forEach(q => q.onclick = () => base(S.bases.find(b => b.id === q.dataset.b)));
}
// --- catch up: everything you have already done, a tap each ---
const SPOTS = ["Shroud Root", "Elixir Well"];
const pts = t => D.map.pts.filter(p => t.includes(D.map.types[p[2]][0])), key = p => `m:${p[0]}_${p[1]}`;
// Bosses whose trophy an earlier Flame level asked for, when only one creature drops it
export const beaten = lv => [...new Set(D.flame.filter(f => f.l <= lv).flatMap(f => f.m).map(([k]) => D.drops[k]).filter(a => a?.length === 1 && D.mobs[a[0]].b).map(a => D.mobs[a[0]]))];
export function setup(p) {
  const chip = (k, n) => `<button type="button" data-t="${esc(k)}" aria-pressed="${!!S.done[k]}">${esc(n)}</button>`, count = l => l.filter(k => S.done[k]).length;
  const sec = (t, keys, chips, extra = "") => `<div class="sech"><h2>${t}</h2><span>${count(keys)} of ${keys.length}</span><button class="lk" type="button" data-all="${esc(JSON.stringify(keys))}">${count(keys) === keys.length ? "Clear" : "All"}</button></div>${extra}<div class="chips wrapd">${chips}</div>`;
  const bosses = D.mobs.filter(m => m.b), sure = beaten(S.flame).filter(m => !S.done["b:" + m.k]), need = Math.max(0, ...D.flame.filter(f => f.l <= S.flame).map(f => f.s ?? 0)), spires = pts(["Ancient Spire"]), by = {};
  for (const q of pts(SPOTS)) (by[regionAt(q[0], q[1]) || "Elsewhere"] ??= []).push(key(q));
  const regs = Object.entries(by).sort((a, b) => (D.map.regions.findIndex(r => r.n === a[0]) + 99) % 99 - (D.map.regions.findIndex(r => r.n === b[0]) + 99) % 99);
  p.innerHTML = `${head("Where I am", "Tap what you have done. It saves as you go.", "Nomad Highlands")}<div class="wrap">
  <h2 id="flh">Flame level</h2><div class="lvls">${Array.from({ length: 11 }, (_, i) => `<button type="button" data-fl="${i + 1}" aria-pressed="${S.flame === i + 1}">${i + 1}</button>`).join("")}</div>
  <h2>Character level</h2><div class="step"><button type="button" data-by="-1" aria-label="One level down">−</button><input id="sl" type="number" inputmode="numeric" min="1" max="50" value="${S.level}" aria-label="Character level"><button type="button" data-by="1" aria-label="One level up">+</button><button type="button" data-by="5">+5</button></div>
  ${sec("Survivors", D.people.map(x => "p:" + x.n), D.people.map(x => chip("p:" + x.n, x.k === "craft" ? `${first(x.n)}, ${x.role.toLowerCase()}` : x.n)).join(""), need ? `<p class="dim">Flame level ${S.flame} takes at least ${need} survivors, so you should have that many.</p>` : "")}
  ${sec("Bosses", bosses.map(m => "b:" + m.k), bosses.map(m => chip("b:" + m.k, m.n)).join(""), sure.length ? `<button class="btn q wide" type="button" id="sb">Tick the ${sure.length} my Flame level needed</button><p class="dim small">${esc(sure.map(m => m.n).join(", "))}</p>` : "")}
  ${sec("Ancient Spires", spires.map(key), spires.map(q => chip(key(q), q[3].replace(/^Ancient Spire — /, "").replace(" — ", ", "))).join(""))}
  ${sec("Hollow Halls", D.map.halls.map((h, i) => "hall" + i), D.map.halls.map((h, i) => chip("hall" + i, h.n)).join(""))}
  <h2>Shroud Roots and Elixir Wells</h2><p class="dim">Tap a region if you have cleared all of them there. Tick single ones on the map.</p><div class="chips wrapd">${regs.map(([r, l]) => `<button type="button" data-all="${esc(JSON.stringify(l))}" aria-pressed="${count(l) === l.length}">${esc(r)}, ${count(l)} of ${l.length}</button>`).join("")}</div>
  <h2>The rest</h2><div class="row"><button class="btn q grow" type="button" data-go="journey:Quests">Quests</button><button class="btn q grow" type="button" data-go="journey:Collections">Collections</button><button class="btn q grow" type="button" data-go="bases">My bases</button></div><p><button class="btn wide" type="button" data-go="journey:Overall">See my progress</button></p></div>`;
  wire(p); const again = () => { if (location.hash !== "#setup") return; const y = p.scrollTop; setup(p); p.scrollTop = y; };
  const level = n => { S.level = Math.max(1, Math.min(50, Math.round(n) || 1)); save(); $("#sl").value = S.level; };
  $$("[data-fl]", p).forEach(b => b.onclick = () => { S.flame = +b.dataset.fl; save(); again(); }); $$("[data-by]", p).forEach(b => b.onclick = () => level(S.level + +b.dataset.by)); $("#sl").onchange = e => level(+e.target.value);
  $$("[data-t]", p).forEach(b => b.onclick = () => { const k = b.dataset.t; S.done[k] ? delete S.done[k] : S.done[k] = 1; save(); again(); });
  $$("[data-all]", p).forEach(b => b.onclick = () => { const l = JSON.parse(b.dataset.all), old = { ...S.done }, full = count(l) === l.length; l.forEach(k => full ? delete S.done[k] : S.done[k] = 1); save(); again(); undoable(full ? "Cleared" : `${l.length} ticked`, old, again); });
  $("#sb")?.addEventListener("click", () => { const old = { ...S.done }; sure.forEach(m => S.done["b:" + m.k] = 1); save(); again(); undoable("Bosses ticked", old, again); });
}
// --- who makes what ---
export const stationOf = x => D.stations.findIndex(s => s.p === x.n || s.p && s.n === x.role.replace(/'s assistant$/, ""));
// What still stands between you and a recipe, as far as the app can know
export function blocked(r) {
  const o = []; for (const u of r.u ?? []) { const f = u.match(/strength (\d+)/), w = u.match(/^Rescue the (.+)/); if (f && +f[1] > S.flame) o.push(`Flame level ${f[1]}`); if (w) { const x = D.people.find(q => q.k === "craft" && q.role === w[1]); if (x && !S.done["p:" + x.n]) o.push(x.n); } }
  const own = D.people.find(q => q.n === D.stations[r.w].p); if (own && !S.done["p:" + own.n] && !o.includes(own.n)) o.push(own.n);
  for (const n of r.p ?? []) if (!S.done["piece:" + n]) o.push(n); return o;
}
export function maker(w, title) {
  let g = -1, only = false, shown = 40; const rs = D.recipes.filter(r => r.w === w && D.items[r.o]), pieces = {}; rs.forEach(r => r.p?.forEach(n => pieces[n] = (pieces[n] ?? 0) + 1)); const groups = [...new Set(rs.map(r => D.items[r.o].g))].sort((a, b) => a - b);
  open(() => {
    const by = new Map(); for (const r of rs) { const b = blocked(r), o = by.get(r.o); if (!o || b.length < o.b.length) by.set(r.o, { r, b }); }
    const all = [...by.values()], free = all.filter(x => !x.b.length).length, l = all.filter(x => (g < 0 || D.items[x.r.o].g === g) && (!only || !x.b.length)).sort((a, b) => !!a.b.length - !!b.b.length || nm(a.r.o).localeCompare(nm(b.r.o)));
    return `<h2>${esc(title ?? D.stations[w].n)}</h2><p>${num(free)} of ${num(all.length)} things are open to you. Most recipes appear in the game once you have picked up an ingredient.</p><span class="bar"><i style="width:${free / all.length * 100}%"></i></span>
    ${Object.keys(pieces).length ? `<h3>Workshop pieces you have</h3>${Object.entries(pieces).sort((a, b) => b[1] - a[1]).map(([n, c]) => `<label class="tick"><input type="checkbox" data-pc="${esc(n)}" ${S.done["piece:" + n] ? "checked" : ""}><span style="flex:1">${esc(n)}</span><span class="end">${c} ${c === 1 ? "recipe" : "recipes"}</span></label>`).join("")}` : ""}
    <h3>What they make</h3><div class="chips"><button type="button" id="mo" aria-pressed="${only}">Open to me</button>${groups.length > 1 ? `<button type="button" data-g="-1" aria-pressed="${g < 0}">Everything</button>${groups.map(i => `<button type="button" data-g="${i}" aria-pressed="${g === i}">${esc(D.groups[i])}</button>`).join("")}` : ""}</div>
    <ul class="l">${l.slice(0, shown).map(({ r, b }) => `<li><button type="button" data-item="${r.o}">${glyph(D.items[r.o], 0, r.o)}<span><b>${esc(nm(r.o))}</b><small>${esc(r.i.map(([k, q]) => `${q} ${nm(k)}`).join(", "))}</small>${b.length ? `<small class="how">Needs ${esc(b.join(" and "))}</small>` : ""}</span></button></li>`).join("")}</ul>${l.length ? "" : "<p>Nothing here yet. Tick the survivors and pieces you have.</p>"}${l.length > shown ? `<button class="btn q wide" id="mm" type="button">Show more (${num(l.length - shown)} left)</button>` : ""}`;
  }, r => { wire(r); $$("[data-g]", r).forEach(b => b.onclick = () => { g = +b.dataset.g; shown = 40; redraw(); }); $("#mo", r).onclick = () => { only = !only; shown = 40; redraw(); }; $("#mm", r)?.addEventListener("click", () => { shown += 60; redraw(); });
    $$("[data-pc]", r).forEach(c => c.onchange = () => { c.checked ? S.done["piece:" + c.dataset.pc] = 1 : delete S.done["piece:" + c.dataset.pc]; save(); redraw(); }); }, true);
}
// The extra parts of a survivor's page: workshop, home and quests
export function personParts(x) {
  const w = stationOf(x), f = first(x.n), qs = D.quests.filter(q => { const t = [q.n, ...q.p].join(" "); return t.includes(f) || x.k === "craft" && t.includes("The " + x.role); });
  return `<label class="tick"><input type="checkbox" id="pr" ${S.done["p:" + x.n] ? "checked" : ""}><span>I have rescued them</span></label>${w >= 0 ? `<button class="btn wide" type="button" id="pw">See everything they can make</button>` : ""}
  ${S.bases.length ? `<label class="f"><span>Lives at</span><select id="pl"><option value="">Not placed yet</option>${S.bases.map(b => `<option value="${b.id}" ${S.lives[x.n] === b.id ? "selected" : ""}>${esc(b.n)}</option>`).join("")}</select></label>` : ""}
  ${qs.length ? `<details><summary>${qs.length} ${qs.length === 1 ? "quest" : "quests"} about ${esc(f)}</summary>${qs.map(q => `<label class="tick"><input type="checkbox" data-pq="${esc(q.n)}" ${S.done["q:" + q.n] ? "checked" : ""}><span><b>${esc(q.n)}</b><small class="blk">${esc(q.p.join(", then "))}</small></span></label>`).join("")}</details>` : ""}`;
}
export function wirePerson(r, x, again) {
  const set = (k, on) => { on ? S.done[k] = 1 : delete S.done[k]; save(); };
  $("#pr", r).onchange = e => { set("p:" + x.n, e.target.checked); again(); }; $("#pw", r)?.addEventListener("click", () => maker(stationOf(x), x.k === "assist" ? `${first(x.n)}'s workshop` : `What ${first(x.n)} can make`));
  $("#pl", r)?.addEventListener("change", e => { e.target.value ? S.lives[x.n] = e.target.value : delete S.lives[x.n]; save(); }); $$("[data-pq]", r).forEach(c => c.onchange = () => set("q:" + c.dataset.pq, c.checked));
}
export const stationList = () => `<h2>Stations you build</h2><p class="dim">No survivor needed to use these.</p><ul class="l">${D.stations.map((s, i) => [s, i]).filter(([s]) => !s.p && !["Upgrade in place", "Overcooking on a fire"].includes(s.n)).map(([s, i]) => `<li><button type="button" data-ws="${i}">${mini(s.n, id(s.n))}<span><b>${esc(s.n)}</b></span><span class="end">${num(new Set(D.recipes.filter(r => r.w === i).map(r => r.o)).size)}</span></button></li>`).join("")}</ul>`;
