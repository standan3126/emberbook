import { D, id, nm, regionAt } from "./data.js";
import { $, $$, esc, picture, num } from "./ui.js";
import { line, wire, edit, mobLine } from "./item.js";
import { icon } from "./icons.js";
import { swatch } from "./tex.js";
import { S } from "./store.js";
import { head } from "./world.js";
let kind = "", cls = "", q = "", grp = -1, sort = "Name", texf = "All";
const KIND = { wood: "Wood", timber: "Timbered", stone: "Stone", brick: "Brick", polish: "Polished", metal: "Metal", glow: "Glowing", cloth: "Cloth", thatch: "Thatch", shingle: "Shingles" };
export const search = (t, list = D.list) => { const w = t.toLowerCase().split(/\s+/).filter(Boolean), f = w.join(" "); return list.filter(([, v]) => { const n = v.n.toLowerCase(); return w.every(x => n.includes(x)); }).sort((a, b) => (b[1].n.toLowerCase().startsWith(f)) - (a[1].n.toLowerCase().startsWith(f))); };
export default function (page) {
  page.innerHTML = `${head("Look it up", `${num(D.list.length)} items, and everything that drops them`, "Revelwood")}<div class="wrap"><input id="q" type="search" placeholder="Nails, Wax, Fell Banshee…" value="${esc(q)}" aria-label="Search items" style="margin-top:10px" autocomplete="off" autocorrect="off">
  <div class="chips" id="gs">${[["Shelves", -1], ...D.groups.map((g, i) => [g, i])].map(([g, i]) => `<button type="button" data-g="${i}">${esc(g)}</button>`).join("")}</div><div id="out"></div></div>`;
  let shown = 60;
  const draw = () => {
    $$("#gs button").forEach(b => b.setAttribute("aria-pressed", +b.dataset.g === grp));
    let l = D.list.filter(([, v]) => grp < 0 || v.g === grp); if (q) l = search(q, l); const ms = q.length > 1 && grp < 0 ? search(q, D.mobs.map(m => [m.k, m])).slice(0, 12) : [];
    const out = $("#out");
    if (grp < 0 && !q) { shelves(out); return wire(out); }
    if (grp === 1) {
      const ks = ["All", ...Object.keys(KIND).filter(t => l.some(([, v]) => v.tx === t))]; if (!ks.includes(texf)) texf = "All";
      l = l.filter(([, v]) => texf === "All" || v.tx === texf);
      out.innerHTML = `<div class="chips">${ks.map(t => `<button type="button" data-t="${t}" aria-pressed="${t === texf}">${KIND[t] ?? t}</button>`).join("")}</div><p class="dim">${l.length} building materials, with their pictures from the game.</p><div class="sw">${l.map(([k, v]) => `<button type="button" data-item="${k}">${icon(k) ? `<img src="${icon(k)}" alt="">` : `<canvas width="128" height="128"></canvas>`}${esc(v.n.replace(/ Block$/, ""))}</button>`).join("")}</div>`;
      $$(".sw button", out).forEach(b => { const v = D.items[b.dataset.item], c = $("canvas", b); if (c) swatch(c, v.c ?? "#888", v.tx); });
      $$("[data-t]", out).forEach(b => b.onclick = () => { texf = b.dataset.t; draw(); });
    } else {
      const gear = grp >= 2 && grp <= 4, of = v => v.sl || v.wt || "", kinds = gear ? [...new Set(l.map(([, v]) => of(v)).filter(Boolean))].sort() : [], cl = gear ? [...new Set(l.map(([, v]) => v.al).filter(Boolean))].sort() : [];
      if (gear) l = l.filter(([, v]) => (!kind || of(v) === kind) && (!cls || v.al === cls)).sort((a, b) => (b[1].lv?.[1] ?? 0) - (a[1].lv?.[1] ?? 0) || (b[1].r - a[1].r));
      if (sort === "Comfort") l = l.filter(([, v]) => v.cf).sort((a, b) => b[1].cf[1] - a[1].cf[1]);
      out.innerHTML = `${gear ? `<div class="row"><label class="f grow"><span>Kind</span><select id="gk"><option value="">Any</option>${kinds.map(x => `<option ${x === kind ? "selected" : ""}>${esc(x)}</option>`).join("")}</select></label><label class="f grow"><span>Made for</span><select id="gc"><option value="">Anyone</option>${cl.map(x => `<option ${x === cls ? "selected" : ""}>${esc(x)}</option>`).join("")}</select></label></div><p class="dim small">Highest level first.</p>` : ""}<div class="row sp"><span class="dim">${l.length.toLocaleString("en-US")} ${l.length === 1 ? "entry" : "entries"}</span>${grp === 6 ? `<button class="lk" id="so" type="button">${sort === "Name" ? "Sort by comfort" : "Sort by name"}</button>` : ""}</div>
      ${ms.length ? `<details ${l.length > 3 ? "" : "open"}><summary>${ms.length} ${ms.length === 1 ? "creature" : "creatures"} with that name</summary><ul class="l">${ms.map(([, m]) => mobLine(m)).join("")}</ul></details>` : ""}
      ${q && grp < 0 ? others(q) : ""}${l.length ? `<ul class="l">${l.slice(0, shown).map(([k]) => `<li>${line(k, true)}</li>`).join("")}</ul>` : `<p>Nothing called “${esc(q)}”. Try one word, or add it yourself.</p>`}${l.length > shown ? `<button class="btn q wide" id="more" type="button">Show more</button>` : ""}<p><button class="lk" id="new" type="button">Add your own entry</button></p>`;
      $("#gk")?.addEventListener("change", e => { kind = e.target.value; draw(); }); $("#gc")?.addEventListener("change", e => { cls = e.target.value; draw(); });
      $("#so")?.addEventListener("click", () => { sort = sort === "Name" ? "Comfort" : "Name"; draw(); });
      $("#more")?.addEventListener("click", () => { shown += 100; draw(); });
      $("#new").onclick = () => edit();
    }
    wire(out);
  };
  let t; $("#q").oninput = e => { q = e.target.value.trim(); shown = 60; clearTimeout(t); t = setTimeout(draw, 90); };
  $$("#gs button").forEach(b => b.onclick = () => { grp = +b.dataset.g; kind = cls = ""; shown = 60; if (grp !== 6) sort = "Name"; draw(); });
  page.onshelf = g => { grp = g; kind = cls = ""; draw(); $(`#gs [data-g="${g}"]`).scrollIntoView({ inline: "center", block: "nearest" }); }; if (sessionStorage.getItem("type")) { sessionStorage.removeItem("type"); q = ""; $("#q").value = ""; $("#q").focus(); }
  draw(); $(`#gs [data-g="${grp}"]`).scrollIntoView({ inline: "center", block: "nearest" });
  addEventListener("datachange", draw); return () => removeEventListener("datachange", draw);
}
const REP = [["Copper Ore", "#f3b98a"], ["Ancient Gold Block", "#9fc7f7"], ["Gleaming Staff", "#ffd35c"], ["Alchemist Apprentice Hat", "#c9a4f5"], ["Spectral Ward", "#8fdc9a"], ["Strawberry Milkshake", "#ffb3cf"], ["Blue Globe", "#7fd6e8"], ["Strawberry", "#a9dd6b"], ["Grappling Hook", "#ffb26b"], ["Fireball III", "#ff9a7a"], ["Snow", "#bfe3ff"], ["Common Goat", "#f0d79a"], ["Gem of Meteoric Impact", "#ff8fa6"]];
const mini1 = k => { const m = k.startsWith("m.") ? D.mob[k.slice(2)] : null, v = m ?? D.items[k]; return v ? `<button type="button" ${m ? `data-mob="${m.k}"` : `data-item="${esc(k)}"`}><span class="gl ${m ? "mob" : "f" + (v.r || 0)}"><img src="${picture(v.n, k) ?? ""}" alt=""></span><small>${esc(v.n)}</small></button>` : ""; };
function shelves(out) { // what the page shows before anything is typed
  const shelf = (t, l) => l.length ? `<h2>${t}</h2><div class="shelf">${l.map(mini1).join("")}</div>` : "";
  out.innerHTML = `${shelf("Favorites", S.fav)}${shelf("Just looked at", S.seen)}<h2>Browse</h2><div class="doors">${D.groups.map((g, i) => `<button type="button" data-shelf="${i}" style="--tile:${REP[i][1]}"><img src="${picture(REP[i][0], id(REP[i][0])) ?? ""}" alt=""><b>${esc(g)}</b><small>${num(D.list.filter(([, v]) => v.g === i).length)}</small></button>`).join("")}<button type="button" data-go="creatures" style="--tile:#ff9a7a"><img src="${picture("Boar", "m.boar") ?? ""}" alt=""><b>Creatures</b><small>${D.mobs.length}</small></button></div><p><button class="lk" id="new" type="button">Add your own entry</button></p>`;
  $$("[data-shelf]", out).forEach(b => b.onclick = () => $("#page").onshelf(+b.dataset.shelf)); $("#new").onclick = () => edit();
}
function others(q) { // places, people and quests with that name
  const w = q.toLowerCase(), hit = s => !!s && s.toLowerCase().includes(w); if (w.length < 3) return "";
  const r = [...D.people.filter(x => hit(x.n) || hit(x.role)).map(x => [x.x ? `data-map="${x.x},${x.y}"` : `data-go="people"`, x.n, `${x.role}, ${x.at}`]), ...D.quests.filter(x => hit(x.n)).slice(0, 6).map(x => [`data-go="journey:Quests"`, x.n, "Quest"]), ...D.map.pts.filter(p => hit(p[3]) && D.map.types[p[2]][1] !== "Chests" && !p[5]).slice(0, 8).map(p => [`data-map="${p[0]},${p[1]}"`, p[3], `${D.map.types[p[2]][0]}, ${regionAt(p[0], p[1]) || "Embervale"}`])];
  return r.length ? `<details><summary>${r.length} ${r.length === 1 ? "place, person or quest" : "places, people and quests"}</summary><ul class="l">${r.map(([a, n, d]) => `<li><button type="button" ${a}><span><b>${esc(n)}</b><small>${esc(d)}</small></span></button></li>`).join("")}</ul></details>` : "";
}
export const setGroup = i => { grp = i; q = ""; };
