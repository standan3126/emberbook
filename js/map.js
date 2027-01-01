import { D, nm, regionAt, spots, easy, depth, way, closest, directions, ways } from "./data.js";
import { loadHeights, heightAt, tile, ready, TILE } from "./relief.js";
import { S, save, uid } from "./store.js";
import { $, $$, esc, num, open, shut, toast, panzoom, mini, glyph, picture } from "./ui.js";
import { wire, show } from "./item.js";
import { search } from "./look.js";
import { base, addBase, area } from "./bases.js";
const COL = { Travel: "#6fe0ff", Places: "#fff6d8", Dungeons: "#c9a2ff", Resources: "#9be37c", Enemies: "#ff7f6b", "Skill points": "#ffd84a", Upgrades: "#ff9f45", Chests: "#e9b872", Collectibles: "#8ff0d0" };
const LET = { "Ancient Spire": "S", "Save Point": "·", "Return Beacon": "R", "Survivor vault": "V", Boss: "B", "Shroud Root": "1", "Elixir Well": "3", "Ancient Obelisk": "O", Dungeon: "D", "Flame Shrine": "F", "Gem Forge": "G", Mine: "M", "Fishing spot": "~", "Journal page": "J", "Unique item": "U" };
const OFF = ["Wood chest", "Silver chest", "Gold chest", "Sarcophagus", "Shell chest", "Journal page", "Unique item", "Updraft", "Save Point", "Cave", "Enemy Camp", "Fishing spot", "Mine", "Return Beacon", "Flame Shrine"];
const key = p => `m:${p[0]}_${p[1]}`; let t = null, res = null, focus = null, shroud = true, hideFound = false, near = false, sh; let placing = null; const pic = {}, icon = {};
const STYLE = { game: ["img/gamemap.jpg", "#30383c"], region: ["img/map.jpg", "#1e424a"] };
export default function (page) {
  page.classList.add("full"); const T = D.map.types; S.mapOff ??= [...OFF]; const off = new Set(S.mapOff);
  page.innerHTML = `<div class="stage"><canvas id="mc"></canvas><div class="over"><input id="ms" type="search" placeholder="Find a place, item or creature" aria-label="Find on the map" autocomplete="off"><button class="fab" id="mb" type="button">Bases</button><button class="fab" id="ml" type="button">Layers</button></div><div class="cross" id="cx" hidden aria-hidden="true"></div><div class="placer" id="pb" hidden><b>Drag the map until the cross is on your altar</b><span class="dim">Zoom in for a closer fit.</span><span id="pw"></span><div class="row"><button class="btn grow" id="pg" type="button">Place it here</button><button class="btn q" id="pq" type="button">Cancel</button></div></div>
  <div class="zoom"><button class="fab" id="zi" type="button" aria-label="Zoom in">+</button><button class="fab" id="zo" type="button" aria-label="Zoom out">−</button></div><div class="scale" id="mk" aria-hidden="true"></div><div class="note" id="mn" hidden></div></div>`;
  const cv = $("#mc"), g = cv.getContext("2d"); let W, H, dpr, raf = 0;
  const load = src => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = src; });
  const tint = () => { if (!sh) return; const c = document.createElement("canvas"); c.width = c.height = 1280; const x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(sh.img, 0, 0); const d = x.getImageData(0, 0, 1280, 1280); sh.v = Uint8Array.from({ length: 1280 * 1280 }, (_, i) => d.data[i * 4]); for (let i = 0; i < d.data.length; i += 4) { const v = d.data[i]; if (!v) { d.data[i + 3] = 0; continue; } const dead = v - 1 > S.flame; d.data[i] = dead ? 214 : 96; d.data[i + 1] = dead ? 38 : 150; d.data[i + 2] = dead ? 34 : 210; d.data[i + 3] = dead ? 165 : 120; } x.putImageData(d, 0, 0); sh.c = c; };
  const size = () => { dpr = Math.min(devicePixelRatio || 1, 2.500); W = cv.clientWidth; H = cv.clientHeight; cv.width = W * dpr; cv.height = H * dpr; if (!t) { const k = Math.max(W / 1280, H / 1280) * 1.500; t = { k, x: W / 2 - 440 * k, y: H / 2 - 960 * k }; } draw(); };
  const draw = () => { raf ||= requestAnimationFrame(() => { raf = 0; paint(); }); };
  const vis = () => D.map.pts.filter(p => (res ? ["Ancient Spire", "Named place", "Mine", "Cave"].includes(T[p[2]][0]) && (t.k > 1.4 || T[p[2]][0] === "Ancient Spire") : !off.has(T[p[2]][0])) && !(hideFound && S.done[key(p)]));
  const seen = s => !near || easy(s), here = () => S.here && [S.here[0], S.here[1]];
  let rs = [], rk = null; const found = () => { if (rk !== res) { rk = res; rs = res ? spots(res) : []; } return rs; };
  // Height lines are drawn once into a buffer bigger than the screen, then only moved, so dragging stays smooth.
  const M = .35, buf = document.createElement("canvas"); let at = null, later = 0;
  function ink(more) { // more = true adds the squares still missing from the same buffer, a few per frame
    if (!more) {
      const w = Math.round(W * (1 + 2 * M) * dpr), h = Math.round(H * (1 + 2 * M) * dpr); if (buf.width !== w || buf.height !== h) { buf.width = w; buf.height = h; }
      const c = buf.getContext("2d"); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, w, h); at = { x: t.x, y: t.y, k: t.k, W, H, dpr, ready: ready(), drawn: new Set() };
    }
    const c = buf.getContext("2d"), k = at.k, n = 1280 / TILE - 1, lim = v => Math.max(0, Math.min(n, Math.floor(v / k / TILE))), end = performance.now() + 7; at.full = true;
    c.setTransform(dpr * k, 0, 0, dpr * k, dpr * (at.x + W * M), dpr * (at.y + H * M));
    for (let y = lim(-H * M - at.y); y <= lim(H * (1 + M) - at.y); y++) for (let x = lim(-W * M - at.x); x <= lim(W * (1 + M) - at.x); x++) {
      const id = y * 100 + x; if (at.drawn.has(id)) continue; if (performance.now() > end) { at.full = false; return; } const p = tile(x, y); at.drawn.add(id);
      if (k >= 2) { c.lineWidth = .8 / k; c.strokeStyle = "#1d150d70"; c.stroke(p.minor); } c.lineWidth = 1.500 / k; c.strokeStyle = "#1d150d98"; c.stroke(p.major);
    }
  }
  function lines() {
    const r = at && t.k / at.k, ox = at && t.x - at.x * r - W * M * r, oy = at && t.y - at.y * r - H * M * r, same = at && at.W === W && at.H === H && at.dpr === dpr && at.ready === ready();
    const covers = same && ox <= 0 && oy <= 0 && ox + W * (1 + 2 * M) * r >= W && oy + H * (1 + 2 * M) * r >= H, near1 = same && r > .6 && r < 1.7;
    if (!same || !near1 || (!covers && r === 1)) { ink(); if (!at.full) draw(); return g.drawImage(buf, -W * M, -H * M, W * (1 + 2 * M), H * (1 + 2 * M)); }
    if (!at.full && r === 1) { ink(true); draw(); }
    if (r !== 1) { clearTimeout(later); later = setTimeout(() => { at = null; draw(); }, 140); } // sharpen once the pinch stops
    g.drawImage(buf, ox, oy, W * (1 + 2 * M) * r, H * (1 + 2 * M) * r);
  }
  function scale() { const m = [2000, 1000, 500, 200, 100, 50, 20].find(m => m / 8 * t.k <= 120) ?? 20, e = $("#mk"), s = `${m >= 1000 ? m / 1000 + " km" : m + " m"}${S.mapLines && t.k >= 2 ? ", lines every 8 m" : S.mapLines && t.k >= 1.3 ? ", lines every 32 m" : ""}`; if (!e) return; if (e.textContent !== s) e.innerHTML = `<i></i>${s}`; e.firstChild.style.width = m / 8 * t.k + "px"; }
  function paint() {
    g.setTransform(dpr, 0, 0, dpr, 0, 0); const look = STYLE[S.mapStyle] ? S.mapStyle : "game", img = pic[look]; g.fillStyle = STYLE[look][1]; g.fillRect(0, 0, W, H);
    const sx = x => x * t.k + t.x, sy = y => y * t.k + t.y, w = 1280 * t.k; g.imageSmoothingQuality = "high";
    if (img) g.drawImage(img, t.x, t.y, w, w); if (shroud && sh?.c) g.drawImage(sh.c, t.x, t.y, w, w); if (S.mapLines && t.k >= 1.3) lines(); scale();
    if (res && found().length) { const r = Math.max(3, Math.min(6, 2 + t.k)), p = t.k > 3 && icon[res]; for (let i = rs.length - 1; i >= 0; i--) { const s = rs[i]; if (!seen(s)) continue; const x = sx(s.x), y = sy(s.y); if (x < -20 || y < -20 || x > W + 20 || y > H + 20) continue; const ok = easy(s), dn = S.done[key([s.x, s.y])]; g.globalAlpha = dn ? .35 : 1; g.beginPath(); g.arc(x, y, p ? 14 : r, 0, 7); g.fillStyle = p ? "#10292ce0" : ok ? "#ffe45c" : "#10292cd0"; g.fill(); g.strokeStyle = p || !ok ? ok ? "#ffe45c" : "#9db4d8" : "#3a2a00"; g.lineWidth = p || !ok ? 2 : 1.200; g.stroke(); if (p) g.drawImage(p, x - 11, y - 11, 22, 22); g.globalAlpha = 1; } }
    else if (res && D.map.gather[res]) { const a = D.map.gather[res], mx = a[2]; for (let i = 0; i < a.length; i += 4) { const x = sx(a[i] * 16 + 8), y = sy(a[i + 1] * 16 + 8), r = (4 + 7 * Math.sqrt(a[i + 2] / mx)) * Math.max(t.k, .8); g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = "#ffe45ccc"; g.fill(); g.strokeStyle = "#3a2a00"; g.lineWidth = 1.500; g.stroke(); } }
    const small = t.k < 1.100, font = '700 12px "Alegreya Sans",sans-serif'; g.textAlign = "center"; g.textBaseline = "middle"; const names = [];
    for (const p of vis()) {
      const x = sx(p[0]), y = sy(p[1]); if (x < -20 || y < -20 || x > W + 20 || y > H + 20) continue;
      const [n, f] = T[p[2]], main = ["Ancient Spire", "Survivor vault", "Boss", "Elixir Well"].includes(n), r = main ? 10 : LET[n] && !small && n !== "Save Point" ? 8 : small ? 3 : 4.500, done = S.done[key(p)];
      g.globalAlpha = done ? .4 : 1; g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = COL[f]; g.fill(); g.lineWidth = 1.500; g.strokeStyle = "#0b2226"; g.stroke();
      if (r >= 8) { g.fillStyle = "#0b2226"; g.font = font; g.fillText(done ? "✓" : LET[n] ?? "", x, y + .5); }
      if (n === "Named place" && t.k > 1.400 || n === "Ancient Spire" && t.k > .7 || t.k > 3 && ["Dungeon", "Boss", "Survivor vault", "Enemy Camp"].includes(n)) names.push([x, y + r + 9, p[3].replace(/^Ancient (Spire|Vault) — /, "")]);
      g.globalAlpha = 1;
    }
    if (S.here) { const x = sx(S.here[0]), y = sy(S.here[1]); g.beginPath(); g.arc(x, y, 16, 0, 7); g.fillStyle = "#3aa0ff40"; g.fill(); g.beginPath(); g.arc(x, y, 7.500, 0, 7); g.fillStyle = "#2f8dff"; g.fill(); g.lineWidth = 3; g.strokeStyle = "#fff"; g.stroke(); names.push([x, y + 19, "You"]); }
    for (const p of S.pins) { const x = sx(p.x), y = sy(p.y); g.beginPath(); g.moveTo(x, y); g.lineTo(x - 8, y - 16); g.arc(x, y - 18, 9, Math.PI * .85, Math.PI * .15); g.closePath(); g.fillStyle = "#ff5d8f"; g.fill(); g.strokeStyle = "#2b0011"; g.stroke(); names.push([x, y + 9, p.n]); }
    const plot = (x, y, m) => { const r = m / 16 * t.k; g.fillStyle = "#ff8a3a38"; g.fillRect(x - r, y - r, r * 2, r * 2); g.lineWidth = 2; g.strokeStyle = "#ff8a3a"; g.strokeRect(x - r, y - r, r * 2, r * 2); };
    for (const b of S.bases) { if (placing?.id === b.id) continue; const x = sx(b.x), y = sy(b.y); if (x < -200 || y < -200 || x > W + 200 || y > H + 200) continue; if (area(b) / 8 * t.k > 30) plot(x, y, area(b)); g.beginPath(); g.moveTo(x - 15, y - 1); g.lineTo(x, y - 17); g.lineTo(x + 15, y - 1); g.lineTo(x + 11, y - 1); g.lineTo(x + 11, y + 12); g.lineTo(x - 11, y + 12); g.lineTo(x - 11, y - 1); g.closePath(); g.fillStyle = "#ff6a2b"; g.fill(); g.lineWidth = 2.500; g.strokeStyle = "#fff"; g.stroke(); g.fillStyle = "#fff"; g.font = '700 15px "Alegreya Sans",sans-serif'; g.fillText(b.alt, x, y + 3); names.unshift([x, y + 22, b.n]); }
    if (placing) { plot(W / 2, H / 2, area(placing)); const e = $("#pw"), s = directions(...world(W / 2, H / 2)).join(", "); if (e && e.textContent !== s) e.textContent = s; }
    if (focus && !placing) { g.beginPath(); g.arc(sx(focus[0]), sy(focus[1]), 19, 0, 7); g.lineWidth = 4; g.strokeStyle = "#fff"; g.stroke(); g.lineWidth = 2; g.strokeStyle = "#e0410f"; g.stroke(); }
    g.font = '700 13.500px "Alegreya Sans",sans-serif'; g.lineWidth = 3.500; g.strokeStyle = "#0b2226d0"; g.fillStyle = "#fff"; const used = [];
    for (const [x, y, n] of names) { const m = g.measureText(n).width / 2 + 3; if (used.some(u => Math.abs(u[0] - x) < u[2] + m && Math.abs(u[1] - y) < 15)) continue; used.push([x, y, m]); g.strokeText(n, x, y); g.fillText(n, x, y); }
    if (t.k < .9) { g.font = "600 20px Grenze,serif"; for (const r of centers()) { g.strokeText(r[2], sx(r[0]), sy(r[1])); g.fillText(r[2], sx(r[0]), sy(r[1])); } }
  }
  let cs; const centers = () => cs ??= D.map.regions.map((r, i) => { let a = 0, b = 0, n = 0; for (let j = 0; j < 6400; j++) if (D.map.cells.charCodeAt(j) - 49 === i) { a += j % 80; b += j / 80 | 0; n++; } return [a / n * 16 + 8, b / n * 16 + 8, r.n]; });
  const note = () => { const n = $("#mn"); if (!res || placing) { n.hidden = true; return; } n.hidden = false; const l = found(), e = l.filter(easy).length, two = e && e < l.length; if (l.length && !icon[res]) { const u = picture(nm(res), res); if (u) { const im = new Image(); im.onload = () => { icon[im.k] = im; draw(); }; im.k = res; im.src = u; } }
    n.innerHTML = `<b>${esc(nm(res))}</b>${l.length ? `, ${num(near && two ? e : l.length)} spots. ${near && two ? "Only the easy ones." : two ? "Yellow is easy to reach, hollow is underground." : e ? "Tap one for directions." : "All underground."}` : ": bigger dot, more of it"}<br>${two ? `<button class="lk" id="ne" type="button">${near ? "Show underground too" : "Only easy ones"}</button> &nbsp; ` : ""}<button class="lk" id="nc" type="button">Clear</button>`;
    $("#nc", n).onclick = () => { res = null; note(); draw(); }; $("#ne", n)?.addEventListener("click", () => { near = !near; note(); draw(); }); };
  const go = (x, y, k = Math.max(t.k, 2.200)) => { t.k = k; t.x = W / 2 - x * k; t.y = H / 2 - y * k; focus = [x, y]; draw(); };
  const placer = b => { placing = b; $("#cx").hidden = $("#pb").hidden = !b; page.classList.toggle("placing", !!b); note(); draw(); };
  const jump = () => { const v = sessionStorage.getItem("mapgo"); if (!v) return; sessionStorage.removeItem("mapgo"); if (v.startsWith("base:")) { const b = S.bases.find(b => b.id === v.slice(5)); if (b) { placer(null); go(b.x, b.y, 4); } return; } if (v.startsWith("place:")) { const b = S.bases.find(b => b.id === v.slice(6)); if (b || S.here) go(...(b ? [b.x, b.y] : S.here), 4); focus = null; return placer(b ?? { alt: 1 }); } placer(null); if (v.startsWith("res:")) { res = v.slice(4); const l = found(), a = D.map.gather[res], h = here(), b = h && l.filter(easy).sort((p, q) => Math.hypot(p.x - h[0], p.y - h[1]) - Math.hypot(q.x - h[0], q.y - h[1]))[0] || l[0]; b ? go(b.x, b.y, 1.600) : go(a[0] * 16 + 8, a[1] * 16 + 8, 1.100); note(); }
    else if (v.startsWith("at:")) { const [, k, x, y] = v.split(":"); res = k; const s = found().find(s => s.x === +x && s.y === +y); if (s && !seen(s)) near = false; go(+x, +y, 3.200); note(); } else if (v.startsWith("type:")) { off.delete(v.slice(5)); S.mapOff = [...off]; save(); draw(); toast(`Showing: ${v.slice(5)}`); } else go(...v.split(",").map(Number)); };
  function place(p) {
    const [n] = T[p[2]], k = key(p), lv = p[4], title = p[3] || n;
    open(`<h2>${esc(title)}</h2><p class="dim">${esc(n)}, ${esc(regionAt(p[0], p[1]) || "Embervale")}${lv ? `, level ${lv}` : ""}</p>${p[5] ? `<h3>Always here</h3><ul class="l">${p[5].map(i => `<li><button type="button" data-item="${i}"><b>${esc(nm(i))}</b></button></li>`).join("")}</ul>` : ""}
    ${n === "Shroud Root" ? "<p>Cut it down once for 1 skill point. Bring a felling axe.</p>" : n === "Elixir Well" ? "<p>Clear it for 3 skill points. The root is at the bottom.</p>" : n === "Ancient Spire" ? "<p>Climb it to unlock fast travel.</p>" : ""}
    ${lv > S.level + 4 ? `<p class="rec">That is ${lv - S.level} levels above you. Go carefully.</p>` : ""}
    <div class="row" style="margin-top:14px"><button class="btn grow" id="pd" type="button">${S.done[k] ? "Mark as not done" : "Mark as done"}</button></div>`, r => { wire(r); $("#pd", r).onclick = () => { S.done[k] ? delete S.done[k] : S.done[k] = 1; save(); shut(); draw(); }; });
  }
  const tall = (x, y) => { const m = heightAt(x, y); return m ? `, height ${num(Math.round(m))} m` : ""; };
  function vein(s) {
    const k = key([s.x, s.y]), h = here(), thing = res[0] === "c" && res[1] === "." ? nm(res.slice(2)) : res.startsWith("d.") ? nm(res.slice(2)) : "", c = s.d > 15 && closest(["Mine", "Cave", "Dungeon"], s.x, s.y), at = [s.x, s.y], n = s.m?.n ?? s.t ?? nm(res), fog = s.d <= 15 ? sh?.v?.[(s.y | 0) * 1280 + (s.x | 0)] : 0;
    open(`<h2>${s.m ? mini(n, "m." + s.m.k) : ""}${esc(n)}</h2><p class="dim">${s.lv ? `Level ${s.lv}. ` : ""}${s.m && s.n > 1 ? `${num(s.n)} of them here. ` : ""}${esc(regionAt(s.x, s.y) || "Embervale")}${tall(s.x, s.y)}</p>${thing ? `<p>Can ${s.m ? "drop" : "hold"} ${esc(thing)}.</p>` : ""}${s.m ? `<button class="lk" type="button" data-mob="${s.m.k}">See everything it drops</button>` : ""}<h3>How to get there</h3><ul class="l">${[h && `${way(h, at)} of you`, ...directions(s.x, s.y)].filter(Boolean).map(q => `<li class="li"><b>${esc(q)}</b></li>`).join("")}</ul><p>${esc(depth(s))}.</p>${fog ? `<p class="rec"><b>${fog - 1 > S.flame ? "Inside deadly Shroud" : "Inside the Shroud"}.</b> ${fog - 1 > S.flame ? `At Flame level ${S.flame} it will probably kill you. If your Flame is higher, set it under Layers.` : "You can enter, but watch your timer."}</p>` : ""}
    ${c && c.m < 600 ? `<p>The nearest marked cave, mine or dungeon is ${esc(c.n)}, ${esc(way(at, c.p))} from it. That may be the way in.</p>` : ""}
    <p class="dim small">Put a marker at the same bend in the height lines on your game map, then follow it.</p>
    <div class="row" style="margin-top:14px"><button class="btn grow" id="vd" type="button">${S.done[k] ? "Mark as not taken" : "Mark as taken"}</button><button class="btn q" id="vp" type="button">Pin it</button></div>`, r => {
      wire(r);
      $("#vd", r).onclick = () => { S.done[k] ? delete S.done[k] : S.done[k] = 1; save(); shut(); draw(); };
      $("#vp", r).onclick = () => { S.pins.push({ id: uid(), x: s.x, y: s.y, n, d: depth(s) }); save(); shut(); draw(); toast("Pinned"); };
    });
  }
  const pin = (x, y, p) => open(`<h2>${p ? "Your pin" : "This spot"}</h2>${p ? "" : `<p class="dim">${esc(directions(x, y).join(", "))}${tall(x, y)}</p><button class="btn wide" id="ib" type="button">My base is here</button><button class="btn q wide" id="ih" type="button" style="margin-top:10px">I am here</button><p class="dim small">The app then shows distances from you and finds the closest resources.</p><h3 style="margin-top:18px">Or drop a pin</h3>`}<label class="f"><span>Name</span><input id="pn" type="text" value="${esc(p?.n ?? "")}" placeholder="Good wax spot"></label><label class="f"><span>Note</span><textarea id="pt">${esc(p?.d ?? "")}</textarea></label><div class="row" style="margin-top:14px"><button class="btn grow" id="ps" type="button">Save pin</button>${p ? `<button class="btn q" id="px" type="button">Delete</button>` : ""}</div>`, r => {
    $("#ib", r)?.addEventListener("click", () => { addBase(x, y); draw(); });
    $("#ih", r)?.addEventListener("click", () => { S.here = [x, y]; save(); shut(); draw(); toast("Got it, you are here"); });
    $("#ps", r).onclick = () => { const n = $("#pn", r).value.trim() || "Pin", d = $("#pt", r).value.trim(); p ? Object.assign(p, { n, d }) : S.pins.push({ id: uid(), x, y, n, d }); save(); shut(); draw(); };
    $("#px", r)?.addEventListener("click", () => { S.pins = S.pins.filter(q => q !== p); save(); shut(); draw(); });
  });
  const world = (x, y) => [(x - t.x) / t.k, (y - t.y) / t.k];
  t && (t = { ...t }); const zoom = panzoom(cv, t ??= {}, { min: .2, max: 9, draw, hold: (x, y) => { if (placing) return; const w = world(x, y); pin(Math.round(w[0] * 10) / 10, Math.round(w[1] * 10) / 10); }, tap(x, y) {
    if (placing) { t.x += W / 2 - x; t.y += H / 2 - y; return draw(); }
    const near = (px, py, r) => Math.hypot(px * t.k + t.x - x, py * t.k + t.y - y) < r, mine = S.pins.find(p => near(p.x, p.y - 14 / t.k, 22)); if (mine) return pin(0, 0, mine); const hb = S.bases.find(b => near(b.x, b.y, 22)); if (hb) return base(hb);
    if (res) { const v = found().filter(seen).map(s => [Math.hypot(s.x * t.k + t.x - x, s.y * t.k + t.y - y), s]).filter(a => a[0] < 22).sort((a, b) => a[0] - b[0])[0]; if (v) { focus = [v[1].x, v[1].y]; draw(); return vein(v[1]); } }
    const hit = vis().map(p => [Math.hypot(p[0] * t.k + t.x - x, p[1] * t.k + t.y - y), p]).filter(a => a[0] < 20).sort((a, b) => a[0] - b[0]).slice(0, 8);
    if (!hit.length) { focus = null; draw(); return; } if (hit.length === 1 || hit[0][0] + 9 < hit[1][0]) { focus = hit[0][1]; draw(); return place(hit[0][1]); }
    open(`<h2>Several things here</h2><ul class="l">${hit.map(([, p], i) => `<li><button type="button" data-h="${i}"><span><b>${esc(p[3] || T[p[2]][0])}</b><small>${esc(T[p[2]][0])}${p[4] ? `, level ${p[4]}` : ""}</small></span></button></li>`).join("")}</ul>`, r => $$("[data-h]", r).forEach(b => b.onclick = () => place(hit[b.dataset.h][1])));
  } });
  if (!("k" in t)) t = Object.assign(t, (() => { W = cv.clientWidth; H = cv.clientHeight; const k = Math.max(W, H) / 1280 * 1.500; return { k, x: W / 2 - 440 * k, y: H / 2 - 960 * k }; })());
  $("#zi").onclick = () => zoom(W / 2, H / 2, 1.500); $("#zo").onclick = () => zoom(W / 2, H / 2, 1 / 1.500);
  $("#pq").onclick = () => placer(null);
  $("#pg").onclick = () => { const [x, y] = world(W / 2, H / 2).map(v => Math.round(v * 10) / 10), b = placing; if (x < 0 || y < 0 || x > 1280 || y > 1280) return toast("That is off the edge of the map"); placer(null); if (b.id) { Object.assign(b, { x, y }); save(); toast(`${b.n} moved`); } else addBase(x, y); draw(); };
  $("#mb").onclick = () => { if (!S.bases.length) { sessionStorage.setItem("mapgo", "place:"); return jump(); } open(`<h2>My bases</h2><ul class="l">${S.bases.map(b => `<li><button type="button" data-map="base:${b.id}"><span><b>${esc(b.n)}</b><small>Altar level ${b.alt}, ${esc(regionAt(b.x, b.y) || "Embervale")}</small></span></button></li>`).join("")}</ul><div class="row" style="margin-top:12px"><button class="btn grow" type="button" data-map="place:">Add a base</button><button class="btn q" type="button" data-go="bases">Details</button></div>`, wire); };
  $("#ml").onclick = () => open(() => { const fam = {}; T.forEach(([n, f], i) => (fam[f] ??= []).push([n, D.map.pts.filter(p => p[2] === i).length])); return `<h2>Map layers</h2><p class="dim">Press and hold the map to say where you are, or to drop your own pin.</p>
    <div class="seg" id="lst">${[["game", "Like the game map"], ["region", "Region colors"]].map(([k, n]) => `<button type="button" data-st="${k}" aria-pressed="${(S.mapStyle ?? "game") === k}">${n}</button>`).join("")}</div><label class="tick"><input type="checkbox" id="lln" ${S.mapLines ? "checked" : ""}><span>Height lines when zoomed in</span></label>${S.here ? `<button class="lk" id="lho" type="button">Forget where I am</button>` : ""}
    <label class="f"><span>Your Flame level <b>${S.flame}</b></span><input id="lf" type="range" min="1" max="11" value="${S.flame}"></label><label class="tick"><input type="checkbox" id="lsh" ${shroud ? "checked" : ""}><span>Shroud: blue you can enter, red will kill you (estimated)</span></label><label class="tick"><input type="checkbox" id="lhf" ${hideFound ? "checked" : ""}><span>Hide what I marked as done</span></label>
    ${Object.entries(fam).map(([f, l]) => `<h3 style="margin-top:18px">${f}</h3>${l.map(([n, c]) => `<label class="tick"><input type="checkbox" data-l="${esc(n)}" ${off.has(n) ? "" : "checked"}><span>${esc(n)}</span><span class="end">${num(c)}</span></label>`).join("")}`).join("")}`; }, r => {
    $("#lf", r).oninput = e => { S.flame = +e.target.value; e.target.previousElementSibling.lastElementChild.textContent = S.flame; }; $("#lf", r).onchange = () => { save(); tint(); draw(); };
    $$("[data-st]", r).forEach(b => b.onclick = () => { S.mapStyle = b.dataset.st; save(); $$("[data-st]", r).forEach(q => q.setAttribute("aria-pressed", q === b)); skin(); });
    $("#lln", r).onchange = e => { S.mapLines = e.target.checked; save(); draw(); }; $("#lho", r)?.addEventListener("click", e => { S.here = null; save(); e.target.remove(); draw(); });
    $("#lsh", r).onchange = e => { shroud = e.target.checked; draw(); }; $("#lhf", r).onchange = e => { hideFound = e.target.checked; draw(); };
    $$("[data-l]", r).forEach(c => c.onchange = () => { c.checked ? off.delete(c.dataset.l) : off.add(c.dataset.l); S.mapOff = [...off]; save(); draw(); });
  });
  $("#ms").onfocus = e => { e.target.blur(); open(`<h2>Find on the map</h2><input id="mq" type="search" placeholder="Longkeep, Copper Ore, Fell Banshee" autocomplete="off"><div id="mr"></div>`, r => { const i = $("#mq", r), out = $("#mr", r); i.focus(); i.oninput = () => {
    const w = i.value.trim().toLowerCase(); if (w.length < 2) { out.innerHTML = ""; return; } const rs = search(w, D.list).slice(0, 60).map(([k, v]) => [k, v, ways(k).find(x => x.go)]).filter(a => a[2]).slice(0, 15), ms = search(w, D.mobs.map(m => [m.k, m])).filter(([, m]) => m.s.length).slice(0, 10), ps = D.map.pts.filter(p => p[3] && p[3].toLowerCase().includes(w)).slice(0, 30), ty = T.filter(([n]) => n.toLowerCase().includes(w));
    out.innerHTML = `<ul class="l">${ty.map(([n]) => `<li><button type="button" data-map="type:${esc(n)}"><span><b>Every ${esc(n.toLowerCase())}</b><small>Turn this layer on</small></span></button></li>`).join("")}${rs.map(([k, v, x]) => `<li><button type="button" data-map="${esc(x.go)}">${glyph(v, 0, k)}<span><b>${esc(v.n)}</b><small>${esc(x.t)}, ${num(x.n)} on the map</small></span></button></li>`).join("")}${ms.map(([k, m]) => `<li><button type="button" data-map="res:m.${k}"><span class="gl mob"><img src="${picture(m.n, "m." + k) ?? ""}" alt=""></span><span><b>${esc(m.n)}</b><small>Creature, all known spots</small></span></button></li>`).join("")}${ps.map(p => `<li><button type="button" data-map="${p[0]},${p[1]}"><span><b>${esc(p[3])}</b><small>${esc(T[p[2]][0])}, ${esc(regionAt(p[0], p[1]) || "Embervale")}</small></span></button></li>`).join("")}</ul>${ty.length + rs.length + ms.length + ps.length ? "" : "<p>No match. Try part of the name.</p>"}`; wire(out); }; }); };
  const ro = new ResizeObserver(size); ro.observe(cv); addEventListener("mapgo", jump); addEventListener("basechange", draw);
  const skin = async () => { const k = STYLE[S.mapStyle] ? S.mapStyle : "game"; pic[k] ??= await load(STYLE[k][0]); draw(); };
  (async () => { await skin(); loadHeights().then(draw, () => { }); if (!sh) { const i = await load("img/shroud.png"); sh = i && { img: i }; } tint(); draw(); })(); size(); jump(); note();
  return () => { clearTimeout(later); page.classList.remove("full"); ro.disconnect(); removeEventListener("mapgo", jump); removeEventListener("basechange", draw); placing = null; page.classList.remove("placing"); };
}
