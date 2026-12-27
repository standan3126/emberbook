import { D } from "./data.js";
import { $, $$, esc } from "./ui.js";
import { line, wire, edit, show } from "./item.js";
import { swatch } from "./tex.js";
let q = "", grp = -1, sort = "Name", texf = "All";
const KIND = { wood: "Wood", timber: "Timbered", stone: "Stone", brick: "Brick", polish: "Polished", metal: "Metal", glow: "Glowing", cloth: "Cloth", thatch: "Thatch", shingle: "Shingles" };
export const search = (t, list = D.list) => { const w = t.toLowerCase().split(/\s+/).filter(Boolean), f = w.join(" "); return list.filter(([, v]) => { const n = v.n.toLowerCase(); return w.every(x => n.includes(x)); }).sort((a, b) => (b[1].n.toLowerCase().startsWith(f)) - (a[1].n.toLowerCase().startsWith(f))); };
export default function (page) {
  page.innerHTML = `<div class="wrap"><h1>Look it up</h1><input id="q" type="search" placeholder="Nails, Wax, Medium Chest…" value="${esc(q)}" aria-label="Search items" style="margin-top:10px" autocomplete="off" autocorrect="off">
  <div class="chips" id="gs">${[["Everything", -1], ...D.groups.map((g, i) => [g, i])].map(([g, i]) => `<button type="button" data-g="${i}">${esc(g)}</button>`).join("")}</div><div id="out"></div></div>`;
  let shown = 60;
  const draw = () => {
    $$("#gs button").forEach(b => b.setAttribute("aria-pressed", +b.dataset.g === grp));
    let l = D.list.filter(([, v]) => grp < 0 || v.g === grp); if (q) l = search(q, l);
    const out = $("#out");
    if (grp === 1) {
      const ks = ["All", ...Object.keys(KIND).filter(t => l.some(([, v]) => v.tx === t))]; if (!ks.includes(texf)) texf = "All";
      l = l.filter(([, v]) => texf === "All" || v.tx === texf);
      out.innerHTML = `<div class="chips">${ks.map(t => `<button type="button" data-t="${t}" aria-pressed="${t === texf}">${KIND[t] ?? t}</button>`).join("")}</div><p class="dim">${l.length} building materials. Colors are close, but drawn by this app, so check the shade in game before a big build.</p><div class="sw">${l.map(([k, v]) => `<button type="button" data-item="${k}"><canvas width="128" height="128"></canvas>${esc(v.n.replace(/ Block$/, ""))}</button>`).join("")}</div>`;
      $$(".sw button", out).forEach(b => { const v = D.items[b.dataset.item]; swatch($("canvas", b), v.c ?? "#888", v.tx); });
      $$("[data-t]", out).forEach(b => b.onclick = () => { texf = b.dataset.t; draw(); });
    } else {
      if (sort === "Comfort") l = l.filter(([, v]) => v.cf).sort((a, b) => b[1].cf[1] - a[1].cf[1]);
      out.innerHTML = `<div class="row sp"><span class="dim">${l.length.toLocaleString("en-US")} ${l.length === 1 ? "entry" : "entries"}</span>${grp === 6 ? `<button class="lk" id="so" type="button">${sort === "Name" ? "Sort by comfort" : "Sort by name"}</button>` : ""}</div>
      ${l.length ? `<ul class="l">${l.slice(0, shown).map(([k]) => `<li>${line(k)}</li>`).join("")}</ul>` : `<p>Nothing called “${esc(q)}”. Try one word, or add it yourself.</p>`}${l.length > shown ? `<button class="btn q wide" id="more" type="button">Show more</button>` : ""}<p><button class="lk" id="new" type="button">Add your own entry</button></p>`;
      $("#so")?.addEventListener("click", () => { sort = sort === "Name" ? "Comfort" : "Name"; draw(); });
      $("#more")?.addEventListener("click", () => { shown += 100; draw(); });
      $("#new").onclick = () => edit();
    }
    wire(out);
  };
  let t; $("#q").oninput = e => { q = e.target.value.trim(); shown = 60; clearTimeout(t); t = setTimeout(draw, 90); };
  $$("#gs button").forEach(b => b.onclick = () => { grp = +b.dataset.g; shown = 60; if (grp !== 6) sort = "Name"; draw(); });
  draw(); $(`#gs [data-g="${grp}"]`).scrollIntoView({ inline: "center", block: "nearest" });
  addEventListener("datachange", draw); return () => removeEventListener("datachange", draw);
}
export const setGroup = i => { grp = i; q = ""; };
