import { D, nm, regionAt, nearest } from "./data.js";
import { S, save, uid } from "./store.js";
import { $, $$, esc, num, open, shut, toast, panzoom, ic } from "./ui.js";
import { wire, show } from "./item.js";
import { search } from "./look.js";
const COL = { Travel: "#6fe0ff", Places: "#fff6d8", Dungeons: "#c9a2ff", Resources: "#9be37c", Enemies: "#ff7f6b", "Skill points": "#ffd84a", Upgrades: "#ff9f45", Chests: "#e9b872", Collectibles: "#8ff0d0" };
const LET = { "Ancient Spire": "S", "Save Point": "·", "Return Beacon": "R", "Survivor vault": "V", Boss: "B", "Shroud Root": "1", "Elixir Well": "3", "Ancient Obelisk": "O", Dungeon: "D", "Flame Shrine": "F", "Gem Forge": "G", Mine: "M", "Fishing spot": "~", "Journal page": "J", "Unique item": "U" };
const OFF = ["Wood chest", "Silver chest", "Gold chest", "Sarcophagus", "Shell chest", "Journal page", "Unique item", "Updraft", "Save Point", "Cave", "Enemy Camp", "Fishing spot", "Mine", "Return Beacon", "Flame Shrine"];
const key = p => `m:${p[0]}_${p[1]}`; let t = null, res = null, focus = null, shroud = true, hideFound = false, img, sh;
export default function (page) {
  page.classList.add("full"); const T = D.map.types; S.mapOff ??= [...OFF]; const off = new Set(S.mapOff);
  page.innerHTML = `<div class="stage"><canvas id="mc"></canvas><div class="over"><input id="ms" type="search" placeholder="Find a place or resource" aria-label="Find on the map" autocomplete="off"><button class="fab" id="ml" type="button">Layers</button></div>
  <div class="zoom"><button class="fab" id="zi" type="button" aria-label="Zoom in">+</button><button class="fab" id="zo" type="button" aria-label="Zoom out">−</button></div><div class="note" id="mn" hidden></div></div>`;
  const cv = $("#mc"), g = cv.getContext("2d"); let W, H, dpr, raf = 0;
  const load = src => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = src; });
  const tint = () => { if (!sh) return; const c = document.createElement("canvas"); c.width = c.height = 1280; const x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(sh.img, 0, 0); const d = x.getImageData(0, 0, 1280, 1280); for (let i = 0; i < d.data.length; i += 4) { const v = d.data[i]; if (!v) { d.data[i + 3] = 0; continue; } const dead = v - 1 > S.flame; d.data[i] = dead ? 214 : 96; d.data[i + 1] = dead ? 38 : 150; d.data[i + 2] = dead ? 34 : 210; d.data[i + 3] = dead ? 165 : 120; } x.putImageData(d, 0, 0); sh.c = c; };
  const size = () => { dpr = Math.min(devicePixelRatio || 1, 2.500); W = cv.clientWidth; H = cv.clientHeight; cv.width = W * dpr; cv.height = H * dpr; if (!t) { const k = Math.max(W / 1280, H / 1280) * 1.500; t = { k, x: W / 2 - 440 * k, y: H / 2 - 960 * k }; } draw(); };
  const draw = () => { raf ||= requestAnimationFrame(() => { raf = 0; paint(); }); };
  const vis = () => D.map.pts.filter(p => (res ? T[p[2]][0] === "Ancient Spire" : !off.has(T[p[2]][0])) && !(hideFound && S.done[key(p)]));
  function paint() {
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.fillStyle = "#1e424a"; g.fillRect(0, 0, W, H);
    const sx = x => x * t.k + t.x, sy = y => y * t.k + t.y, w = 1280 * t.k; g.imageSmoothingQuality = "high";
    if (img) g.drawImage(img, t.x, t.y, w, w); if (shroud && sh?.c) g.drawImage(sh.c, t.x, t.y, w, w);
    if (res) { const a = D.map.gather[res], mx = a[2]; for (let i = 0; i < a.length; i += 4) { const x = sx(a[i] * 16 + 8), y = sy(a[i + 1] * 16 + 8), r = (4 + 7 * Math.sqrt(a[i + 2] / mx)) * Math.max(t.k, .8); g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = "#ffe45ccc"; g.fill(); g.strokeStyle = "#3a2a00"; g.lineWidth = 1.500; g.stroke(); } }
    const small = t.k < 1.100, font = '700 12px "Alegreya Sans",sans-serif'; g.textAlign = "center"; g.textBaseline = "middle"; const names = [];
    for (const p of vis()) {
      const x = sx(p[0]), y = sy(p[1]); if (x < -20 || y < -20 || x > W + 20 || y > H + 20) continue;
      const [n, f] = T[p[2]], main = ["Ancient Spire", "Survivor vault", "Boss", "Elixir Well"].includes(n), r = main ? 10 : LET[n] && !small && n !== "Save Point" ? 8 : small ? 3 : 4.500, done = S.done[key(p)];
      g.globalAlpha = done ? .4 : 1; g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = COL[f]; g.fill(); g.lineWidth = 1.500; g.strokeStyle = "#0b2226"; g.stroke();
      if (r >= 8) { g.fillStyle = "#0b2226"; g.font = font; g.fillText(done ? "✓" : LET[n] ?? "", x, y + .5); }
      if (n === "Named place" && t.k > 1.400 || n === "Ancient Spire" && t.k > .7 || t.k > 3 && ["Dungeon", "Boss", "Survivor vault", "Enemy Camp"].includes(n)) names.push([x, y + r + 9, p[3].replace(/^Ancient (Spire|Vault) — /, "")]);
      g.globalAlpha = 1;
    }
    for (const p of S.pins) { const x = sx(p.x), y = sy(p.y); g.beginPath(); g.moveTo(x, y); g.lineTo(x - 8, y - 16); g.arc(x, y - 18, 9, Math.PI * .85, Math.PI * .15); g.closePath(); g.fillStyle = "#ff5d8f"; g.fill(); g.strokeStyle = "#2b0011"; g.stroke(); names.push([x, y + 9, p.n]); }
    if (focus) { g.beginPath(); g.arc(sx(focus[0]), sy(focus[1]), 19, 0, 7); g.lineWidth = 4; g.strokeStyle = "#fff"; g.stroke(); g.lineWidth = 2; g.strokeStyle = "#e0410f"; g.stroke(); }
    g.font = '700 13.500px "Alegreya Sans",sans-serif'; g.lineWidth = 3.500; g.strokeStyle = "#0b2226d0"; g.fillStyle = "#fff"; const used = [];
    for (const [x, y, n] of names) { const m = g.measureText(n).width / 2 + 3; if (used.some(u => Math.abs(u[0] - x) < u[2] + m && Math.abs(u[1] - y) < 15)) continue; used.push([x, y, m]); g.strokeText(n, x, y); g.fillText(n, x, y); }
    if (t.k < .9) { g.font = "600 20px Grenze,serif"; for (const r of centers()) { g.strokeText(r[2], sx(r[0]), sy(r[1])); g.fillText(r[2], sx(r[0]), sy(r[1])); } }
  }
  let cs; const centers = () => cs ??= D.map.regions.map((r, i) => { let a = 0, b = 0, n = 0; for (let j = 0; j < 6400; j++) if (D.map.cells.charCodeAt(j) - 49 === i) { a += j % 80; b += j / 80 | 0; n++; } return [a / n * 16 + 8, b / n * 16 + 8, r.n]; });
  const note = () => { const n = $("#mn"); if (!res) { n.hidden = true; return; } n.hidden = false; n.innerHTML = `<b>${esc(nm(res))}</b>: bigger dot, more of it <button class="lk" type="button" style="padding:0 0 0 8px;min-height:30px">Clear</button>`; $("button", n).onclick = () => { res = null; note(); draw(); }; };
  const go = (x, y, k = Math.max(t.k, 2.200)) => { t.k = k; t.x = W / 2 - x * k; t.y = H / 2 - y * k; focus = [x, y]; draw(); };
  const jump = () => { const v = sessionStorage.getItem("mapgo"); if (!v) return; sessionStorage.removeItem("mapgo"); if (v.startsWith("res:")) { res = v.slice(4); const a = D.map.gather[res]; go(a[0] * 16 + 8, a[1] * 16 + 8, 1.100); note(); } else if (v.startsWith("type:")) { off.delete(v.slice(5)); S.mapOff = [...off]; save(); draw(); toast(`Showing: ${v.slice(5)}`); } else go(...v.split(",").map(Number)); };
  function place(p) {
    const [n] = T[p[2]], k = key(p), lv = p[4], title = p[3] || n;
    open(`<h2>${esc(title)}</h2><p class="dim">${esc(n)}, ${esc(regionAt(p[0], p[1]) || "Embervale")}${lv ? `, level ${lv}` : ""}</p>${p[5] ? `<h3>Always here</h3><ul class="l">${p[5].map(i => `<li><button type="button" data-item="${i}"><b>${esc(nm(i))}</b></button></li>`).join("")}</ul>` : ""}
    ${n === "Shroud Root" ? "<p>Cut it down once for 1 skill point. Bring a felling axe.</p>" : n === "Elixir Well" ? "<p>Clear it for 3 skill points. The root is at the bottom.</p>" : n === "Ancient Spire" ? "<p>Climb it to unlock fast travel.</p>" : ""}
    ${lv > S.level + 4 ? `<p class="rec">That is ${lv - S.level} levels above you. Go carefully.</p>` : ""}
    <div class="row" style="margin-top:14px"><button class="btn grow" id="pd" type="button">${S.done[k] ? "Mark as not done" : "Mark as done"}</button></div>`, r => { wire(r); $("#pd", r).onclick = () => { S.done[k] ? delete S.done[k] : S.done[k] = 1; save(); shut(); draw(); }; });
  }
  const pin = (x, y, p) => open(`<h2>${p ? "Your pin" : "New pin"}</h2><label class="f"><span>Name</span><input id="pn" type="text" value="${esc(p?.n ?? "")}" placeholder="Good wax spot"></label><label class="f"><span>Note</span><textarea id="pt">${esc(p?.d ?? "")}</textarea></label><div class="row" style="margin-top:14px"><button class="btn grow" id="ps" type="button">Save pin</button>${p ? `<button class="btn q" id="px" type="button">Delete</button>` : ""}</div>`, r => {
    $("#ps", r).onclick = () => { const n = $("#pn", r).value.trim() || "Pin", d = $("#pt", r).value.trim(); p ? Object.assign(p, { n, d }) : S.pins.push({ id: uid(), x, y, n, d }); save(); shut(); draw(); };
    $("#px", r)?.addEventListener("click", () => { S.pins = S.pins.filter(q => q !== p); save(); shut(); draw(); });
  });
  const world = (x, y) => [(x - t.x) / t.k, (y - t.y) / t.k];
  t && (t = { ...t }); const zoom = panzoom(cv, t ??= {}, { min: .2, max: 9, draw, hold: (x, y) => { const w = world(x, y); pin(Math.round(w[0] * 10) / 10, Math.round(w[1] * 10) / 10); }, tap(x, y) {
    const near = (px, py, r) => Math.hypot(px * t.k + t.x - x, py * t.k + t.y - y) < r, mine = S.pins.find(p => near(p.x, p.y - 14 / t.k, 22)); if (mine) return pin(0, 0, mine);
    const hit = vis().map(p => [Math.hypot(p[0] * t.k + t.x - x, p[1] * t.k + t.y - y), p]).filter(a => a[0] < 20).sort((a, b) => a[0] - b[0]).slice(0, 8);
    if (!hit.length) { focus = null; draw(); return; } if (hit.length === 1 || hit[0][0] + 9 < hit[1][0]) { focus = hit[0][1]; draw(); return place(hit[0][1]); }
    open(`<h2>Several things here</h2><ul class="l">${hit.map(([, p], i) => `<li><button type="button" data-h="${i}"><span><b>${esc(p[3] || T[p[2]][0])}</b><small>${esc(T[p[2]][0])}${p[4] ? `, level ${p[4]}` : ""}</small></span></button></li>`).join("")}</ul>`, r => $$("[data-h]", r).forEach(b => b.onclick = () => place(hit[b.dataset.h][1])));
  } });
  if (!("k" in t)) t = Object.assign(t, (() => { W = cv.clientWidth; H = cv.clientHeight; const k = Math.max(W, H) / 1280 * 1.500; return { k, x: W / 2 - 440 * k, y: H / 2 - 960 * k }; })());
  $("#zi").onclick = () => zoom(W / 2, H / 2, 1.500); $("#zo").onclick = () => zoom(W / 2, H / 2, 1 / 1.500);
  $("#ml").onclick = () => open(() => { const fam = {}; T.forEach(([n, f], i) => (fam[f] ??= []).push([n, D.map.pts.filter(p => p[2] === i).length])); return `<h2>Map layers</h2><p class="dim">Press and hold the map to drop your own pin.</p>
    <label class="f"><span>Your Flame level <b>${S.flame}</b></span><input id="lf" type="range" min="1" max="11" value="${S.flame}"></label><label class="tick"><input type="checkbox" id="lsh" ${shroud ? "checked" : ""}><span>Shroud: blue you can enter, red will kill you (estimated)</span></label><label class="tick"><input type="checkbox" id="lhf" ${hideFound ? "checked" : ""}><span>Hide what I marked as done</span></label>
    ${Object.entries(fam).map(([f, l]) => `<h3 style="margin-top:18px">${f}</h3>${l.map(([n, c]) => `<label class="tick"><input type="checkbox" data-l="${esc(n)}" ${off.has(n) ? "" : "checked"}><span>${esc(n)}</span><span class="end">${num(c)}</span></label>`).join("")}`).join("")}`; }, r => {
    $("#lf", r).oninput = e => { S.flame = +e.target.value; e.target.previousElementSibling.lastElementChild.textContent = S.flame; }; $("#lf", r).onchange = () => { save(); tint(); draw(); };
    $("#lsh", r).onchange = e => { shroud = e.target.checked; draw(); }; $("#lhf", r).onchange = e => { hideFound = e.target.checked; draw(); };
    $$("[data-l]", r).forEach(c => c.onchange = () => { c.checked ? off.delete(c.dataset.l) : off.add(c.dataset.l); S.mapOff = [...off]; save(); draw(); });
  });
  $("#ms").onfocus = e => { e.target.blur(); open(`<h2>Find on the map</h2><input id="mq" type="search" placeholder="Longkeep, Copper Ore, Shroud Root" autocomplete="off"><div id="mr"></div>`, r => { const i = $("#mq", r), out = $("#mr", r); i.focus(); i.oninput = () => {
    const w = i.value.trim().toLowerCase(); if (w.length < 2) { out.innerHTML = ""; return; } const rs = search(w, D.list.filter(([k]) => D.map.gather[k])).slice(0, 12), ps = D.map.pts.filter(p => p[3] && p[3].toLowerCase().includes(w)).slice(0, 30), ty = T.filter(([n]) => n.toLowerCase().includes(w));
    out.innerHTML = `<ul class="l">${ty.map(([n]) => `<li><button type="button" data-map="type:${esc(n)}"><span><b>Every ${esc(n.toLowerCase())}</b><small>Turn this layer on</small></span></button></li>`).join("")}${rs.map(([k, v]) => `<li><button type="button" data-map="res:${k}"><span><b>${esc(v.n)}</b><small>Resource, all known spots</small></span></button></li>`).join("")}${ps.map(p => `<li><button type="button" data-map="${p[0]},${p[1]}"><span><b>${esc(p[3])}</b><small>${esc(T[p[2]][0])}, ${esc(regionAt(p[0], p[1]) || "Embervale")}</small></span></button></li>`).join("")}</ul>${ty.length + rs.length + ps.length ? "" : "<p>No match. Try part of the name.</p>"}`; wire(out); }; }); };
  const ro = new ResizeObserver(size); ro.observe(cv); addEventListener("mapgo", jump);
  (async () => { img ??= await load("img/map.jpg"); if (!sh) { const i = await load("img/shroud.png"); sh = i && { img: i }; } tint(); draw(); })(); size(); jump(); note();
  return () => { page.classList.remove("full"); ro.disconnect(); removeEventListener("mapgo", jump); };
}
