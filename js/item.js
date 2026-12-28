// The page for one item: what it is, how to make it, where to find it, what it is for.
import { D, nm, makes, uses, id, expand, main, nearest, regionAt, refresh, spots as exact, easy, depth, way, directions } from "./data.js";
import { S, save, uid } from "./store.js";
import { $, $$, esc, num, glyph, mini, open, toast, redraw, shut, close } from "./ui.js";
import { swatch } from "./tex.js";
const qty = (k, q) => `<button type="button" data-item="${esc(k)}">${mini(nm(k))}${num(q)} ${esc(nm(k))}</button>`;
export function recipe(r) {
  const st = D.stations[r.w];
  return `<div class="rec"><h3>${esc(st.n)}</h3><p class="dim small">${st.p ? `Made by ${esc(st.p)}. ` : ""}Gives ${num(r.q)}${r.lv ? `. Level ${r.lv} version` : ""}${r.t ? `. Takes ${r.t >= 60 ? Math.round(r.t / 6) / 10 + " min" : r.t + " s"}` : ""}</p>
  <div class="ing">${r.i.map(([k, q]) => qty(k, q)).join("")}</div>${r.p ? `<p class="small">Needs nearby: <b>${esc(r.p.join(", "))}</b></p>` : ""}${r.u ? `<p class="small dim">Unlocks with: ${esc(r.u.join("; "))}</p>` : ""}</div>`;
}
export function addPlan(k, q, label) {
  const p = S.plan.find(x => x.k === k); p ? p.q += q : S.plan.push({ id: uid(), k, q }); save(); toast(`${label ?? nm(k)} added to your plan`);
}
export const wire = root => {
  $$("[data-item]", root).forEach(b => b.onclick = () => show(b.dataset.item, true));
  $$("[data-go]", root).forEach(b => b.onclick = () => { shut(); location.hash = b.dataset.go; });
  $$("[data-map]", root).forEach(b => b.onclick = () => { shut(); sessionStorage.setItem("mapgo", b.dataset.map); location.hash === "#map" ? dispatchEvent(new Event("mapgo")) : location.hash = "map"; });
};
export function show(k, keep) {
  if (k[0] === "@") { const c = D.cats[k.slice(1)]; return open(`<h2>${esc(c.n)}</h2><p class="dim">Any of these work, mixed or not.</p><ul class="l">${c.i.map(i => `<li>${line(i)}</li>`).join("")}</ul>`, wire, keep); }
  open(() => page(k), r => {
    wire(r); const v = D.items[k], c = $("canvas", r); if (c) swatch(c, v.c, v.tx);
    $("#ap", r)?.addEventListener("click", () => addPlan(k, +$("#aq", r).value || 1));
    $("#ed", r).onclick = () => edit(k);
  }, keep);
}
export const line = k => { const v = D.items[k]; return `<button type="button" data-item="${esc(k)}">${glyph(v)}<span><b class="r${v.r || 0}">${esc(v.n)}</b><small>${esc(sub(v))}</small></span></button>`; };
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
  let ex = exact(k); const total = ex.length, near = S.here ? ex.filter(easy) : ex; // near you when the app knows where you are, otherwise the easiest ones
  if (S.here) { const h = s => Math.hypot(s.x - S.here[0], s.y - S.here[1]); ex = (near.length ? near : ex).sort((a, b) => h(a) - h(b)).slice(0, 5); }
  else { const seen = new Set(); ex = ex.slice(0, 80).filter(s => { const n = directions(s.x, s.y)[0].replace(/^.* of /, ""); return seen.size < 5 && !seen.has(n) && seen.add(n); }); }
  const fixed = D.map.pts.filter(p => p[5]?.includes(k)), sold = v.g === 1;
  const raw = main(k) && expand([[k, 1]]).raw;
  return `<div class="row" style="flex-wrap:nowrap;gap:14px">${sold ? `<canvas width="112" height="112" style="width:56px;height:56px;border-radius:8px"></canvas>` : glyph(v, 1)}<div><h2 style="margin:0">${esc(v.n)}</h2><span class="dim">${esc(sub(v))}</span></div></div>
  ${v.d ? `<p style="white-space:pre-line">${esc(v.d)}</p>` : ""}${v.note ? `<p class="rec"><b>Your note:</b> ${esc(v.note)}</p>` : ""}
  <dl class="stat">${st.map(([a, b]) => `<dt>${esc(a)}</dt><dd>${esc(b)}</dd>`).join("")}</dl>
  ${v.p2 ? `<p class="small dim">Patch 2 raised food ingredients from 20 to 100 per stack. If yours still shows 20, fix it with Edit below.</p>` : ""}
  ${v.pk ? `<h3>Perks it can have</h3><p>${esc(v.pk.join(", "))}</p>` : ""}
  ${v.own ? "" : `<div class="row" style="margin:14px 0"><input id="aq" type="number" inputmode="numeric" min="1" value="${v.g === 1 ? 100 : 1}" style="width:92px" aria-label="Amount"><button class="btn grow" id="ap" type="button">Add to plan</button></div>`}
  ${rs.length ? `<h2>How to make it</h2>${rs.slice(0, 8).map(recipe).join("")}${rs.length > 8 ? `<p class="dim">And ${rs.length - 8} more versions for other levels.</p>` : ""}` : ""}
  ${raw && raw.length > 1 ? `<p class="small"><b>From scratch:</b> ${raw.map(([a, b]) => `${num(b)} ${esc(nm(a))}`).join(", ")}</p>` : ""}
  ${v.h || ex.length || spots.length || fixed.length || v.lc ? "<h2>Where to find it</h2>" : ""}${v.h ? `<p>${esc(v.h)}</p>` : ""}${v.uw ? "<p>It is underwater.</p>" : ""}
  ${ex.length ? `<p class="dim small">${S.here ? "Closest to where you are" : "The easiest ones to reach"}. Tap one to see it on the map.</p><ul class="l">${ex.map(s => `<li><button type="button" data-map="at:${esc(k)}:${s.x}:${s.y}"><span><b>${esc(S.here ? `${way(S.here, [s.x, s.y])} of you` : directions(s.x, s.y)[0])}</b><small>${esc(depth(s))}. ${esc(regionAt(s.x, s.y) || "Embervale")}</small></span></button></li>`).join("")}</ul><button class="lk" type="button" data-map="res:${esc(k)}">Show all ${num(total)} spots on the map</button>` : spots.length ? `<ul class="l">${spots.map(s => `<li><button type="button" data-map="${s.x},${s.y}"><span><b>${s.n && s.n.m < 900 ? "Near " + esc(s.n.n) : esc(s.r || "Embervale")}</b><small>${esc(s.r || "")}${s.lv ? `, enemies around level ${s.lv}` : ""}</small></span><span class="end">${num(s.c)} ${v.ve ? (s.c === 1 ? "vein" : "veins") : s.c === 1 ? "spot" : "spots"}</span></button></li>`).join("")}</ul><button class="lk" type="button" data-map="res:${esc(k)}">Show every known spot on the map</button>` : ""}
  ${fixed.length ? `<ul class="l">${fixed.slice(0, 8).map(p => `<li><button type="button" data-map="${p[0]},${p[1]}"><span><b>${p[3] && p[3] !== v.n ? esc(p[3]) : "Fixed spot"}</b><small>${esc(D.map.types[p[2]][0])}, ${esc(regionAt(p[0], p[1]) || "Embervale")}</small></span></button></li>`).join("")}</ul>` : ""}
  ${v.lc ? `<p>Can turn up in: ${esc(v.lc.join(", ").toLowerCase())}.</p>` : ""}
  ${us.length ? `<h2>Used to make</h2><div class="ing">${[...new Set(us.map(r => r.o))].filter(o => D.items[o]).slice(0, 40).map(o => `<button type="button" data-item="${o}">${esc(nm(o))}</button>`).join(" &nbsp; ")}</div>${us.length > 40 ? `<p class="dim">Showing the first 40.</p>` : ""}` : ""}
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
