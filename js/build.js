import { D, id, nm, expand, makes } from "./data.js";
import { S, save, uid } from "./store.js";
import { $, $$, esc, num, open, shut, close, toast, copy, mini } from "./ui.js";
import { generate, bill, DEFAULT, PARTS, K, XYZ } from "./house.js";
import { surface, swatch } from "./tex.js";
import { wire, addPlan } from "./item.js";
const M = (a, b, c, d, e, x) => ({ 1: a, 2: b, 3: c, 4: d, 5: e, 6: x ?? c });
export const IDEAS = [
  ["Starter cabin", "Anyone, first night", {}, M("Rough Stone Block", "Rough Wood Block", "Rough Wood Block", "Rough Wood Block", "Plant Fiber Roof Block")],
  ["Smithy", "Blacksmith", { w: 9, d: 6, h: 3.500, f: 1, frame: 1, roof: "gable", steep: 0, dbl: 1, chim: 1 }, M("Rough Stone Block", "Regular Stone Block", "Roughly Cut Stone Block", "Tarred Wood Block", "Stone Shingle Roof Block")],
  ["Potion tower", "Alchemist", { w: 6, d: 6, h: 3.500, st: 2, f: 2, frame: 1, roof: "hip", steep: 1, chim: 0 }, M("Roughly Cut Stone Block", "Refined Wood Block", "Weathered Stone Block", "Refined Stone Block", "Roof Tiles Block")],
  ["Hunter's lodge", "Hunter", { w: 8, d: 6, h: 3, f: 2, frame: 1, steep: 1, ov: 2, porch: 1 }, M("Rough Flintstone Block", "Refined Wood Block", "Conifer Wood Block", "Tarred Wood Block", "Tarred Shingle Roof Block")],
  ["Carpenter's workshop", "Carpenter", { w: 10, d: 7, h: 3.500, f: 1, frame: 2, steep: 0, dbl: 1, win: 2 }, M("Rough Stone Block", "Refined Wood Block", "Half-Timbered Block", "Refined Wood Block", "Tarred Shingle Roof Block")],
  ["Farm cottage", "Farmer", { w: 8, d: 6, h: 3, f: 1, frame: 2, steep: 1, ov: 2, porch: 1, chim: 1 }, M("Rough Stone Block", "Refined Wood Block", "Half-Timbered Block", "Refined Wood Block", "Straw Roof Block")],
  ["Collector's crypt", "Collector", { w: 6, d: 7, h: 4, f: 2, frame: 1, roof: "tower", win: 1 }, M("Hollow Halls Block", "Ectoplasm Block", "Roughly Cut Stone Block", "Hollow Halls Block", "Hollow Halls Block")],
  ["Bard's tavern", "Bard", { w: 10, d: 7, h: 3, st: 2, f: 1, frame: 2, steep: 1, ov: 1, dbl: 1, win: 2, chim: 1 }, M("Regular Stone Block", "Refined Wood Block", "Brick-Timbered Block", "Refined Wood Block", "Roof Tiles Block")],
  ["Fisher's shack", "Fisher", { w: 6, d: 5, h: 3, f: 4, frame: 1, roof: "shed", steep: 1, ov: 2, porch: 1 }, M("Rough Wood Block", "Palm Wood Block", "Bamboo Wood Block", "Palm Wood Block", "Palm Leaf Roof Block")],
  ["Barber shop", "Barber", { w: 6, d: 5, h: 3, f: 1, frame: 1, roof: "flat", win: 2 }, M("Regular Stone Block", "Red Marble Block", "Limestone Block", "Red Marble Block", "Refined Stone Block")],
  ["Researcher's pavilion", "Ancient Researcher", { w: 8, d: 8, h: 4, f: 2, frame: 1, roof: "hip", steep: 0, ov: 2, dbl: 1 }, M("Ancient Stone Block", "Polished Granite Block", "Ancient Stone Block", "Ancient Gold Block", "Granite Ornamented Roof Block")],
  ["Moon-year stall", "Lunar New Year Trader", { w: 6, d: 5, h: 3, f: 1, frame: 1, roof: "hip", steep: 0, ov: 2, dbl: 1 }, M("Regular Stone Block", "Refined Wood Block", "Red Marble Block", "Ornate Wood Block", "Desert Shingle Roof Block")],
  ["Row house", "Assistants and villagers", { w: 5, d: 5, h: 3, st: 2, f: 1, frame: 2, steep: 1, win: 1 }, M("Rough Stone Block", "Refined Wood Block", "Half-Timbered Block", "Tarred Wood Block", "Roof Tiles Block")]
];
const keys = m => Object.fromEntries(Object.entries(m).map(([p, n]) => [p, id(n) ?? n]));
export function fromIdea(i) { const [n, who, p, m] = IDEAS[i]; return { id: "", n, who, p: { ...DEFAULT, ...p }, m: keys(m), e: {} }; }
const per = k => (makes[k] ?? []).find(r => D.stations[r.w].n === "Workbench")?.q ?? 100;
let three, undo = [], tool = "look", brush = 1, paintPart = 6, cut = 99, spare = true, view;
export default function (page) {
  let h = S.draft ??= fromIdea(0), v; tool = "look"; cut = 99;
  const keep = () => { S.draft = h; save(); };
  page.innerHTML = `<div class="wrap"><div class="row sp"><h1 id="hn"></h1><button class="lk" id="hr" type="button">Rename</button></div>
  <div class="house" style="margin-top:8px"><canvas id="hc" aria-label="3D view of the house"></canvas><div class="tools">${[["look", "Look"], ["add", "Add"], ["cut", "Remove"], ["paint", "Paint"]].map(([a, b]) => `<button class="fab" type="button" data-tool="${a}">${b}</button>`).join("")}<button class="fab" type="button" id="un">Undo</button></div><div class="cnt" id="cnt"></div></div><p class="dim small" id="hint"></p><div id="tb"></div>
  <label class="f"><span>Show up to height <b id="cv"></b></span><input type="range" id="cr" min="1" max="40"></label>
  <div class="row" style="margin-top:8px"><button class="btn grow" id="idea" type="button">Start from an idea</button><button class="btn q" id="rand" type="button">Surprise me</button><button class="btn q" id="sv" type="button">Save</button><button class="btn q" id="mine" type="button">My houses</button></div>
  <h2>Shape</h2><div id="ctl"></div><h2>Materials</h2><div id="mat"></div><h2>What it takes</h2><div id="bill"></div><div id="inside"></div></div>`;
  const R = (k, label, min, max, step, f) => `<label class="f"><span>${label} <b>${f(h.p[k])}</b></span><input type="range" data-r="${k}" min="${min}" max="${max}" step="${step}" value="${h.p[k]}"></label>`;
  const C = (k, label, o) => `<div class="f" style="margin-top:12px"><span class="dim small">${label}</span><div class="seg">${o.map(([v, n]) => `<button type="button" data-c="${k}" data-v="${v}" aria-pressed="${String(h.p[k]) === String(v)}">${n}</button>`).join("")}</div></div>`;
  const FM = { w: x => x + " m", d: x => x + " m", h: x => x + " m", st: x => x, f: x => x / 2 + " m", ov: x => x / 2 + " m" };
  function controls() {
    $("#ctl").innerHTML = R("w", "Width", 4, 16, .5, FM.w) + R("d", "Depth", 4, 16, .5, FM.d) + R("h", "Wall height per floor", 2.500, 6, .5, FM.h) + R("st", "Floors", 1, 3, 1, FM.st) + R("f", "Foundation height", 0, 4, 1, FM.f)
      + C("roof", "Roof", [["gable", "Gable"], ["hip", "Hipped"], ["shed", "Lean-to"], ["flat", "Flat"], ["tower", "Battlements"]]) + (/flat|tower/.test(h.p.roof) ? "" : C("steep", "Roof pitch", [[1, "Steep"], [0, "Gentle"]]) + R("ov", "Roof overhang", 0, 2, 1, FM.ov) + (h.p.roof === "hip" ? "" : C("turn", "Roof direction", [[0, "Along"], [1, "Across"]])) + C("loft", "Attic floor", [[0, "Open to the roof"], [1, "Attic with stairs"]]))
      + C("frame", "Timber frame", [[0, "None"], [1, "Corners"], [2, "Full"]]) + C("door", "Door on", [[0, "Front"], [1, "Right"], [2, "Back"], [3, "Left"]]) + C("dbl", "Doorway", [[0, "1 m wide"], [1, "2 m wide"]]) + C("win", "Windows", [[0, "None"], [1, "Some"], [2, "Lots"]]) + C("chim", "Chimney", [[0, "No"], [1, "Yes"]]) + C("porch", "Porch", [[0, "No"], [1, "Yes"]]);
    $$("[data-r]").forEach(i => i.oninput = () => { const k = i.dataset.r; h.p[k] = +i.value; $("b", i.parentNode).textContent = FM[k](h.p[k]); reshape(); });
    $$("[data-c]").forEach(b => b.onclick = () => { const x = b.dataset.v; h.p[b.dataset.c] = isNaN(x) ? x : +x; reshape(); controls(); });
  }
  let warned = false;
  function reshape() { if (Object.keys(h.e).length) { undo.push({ e: h.e, p: h.p }); h.e = {}; if (!warned) { warned = true; const old = undo.at(-1); toast("Changing the shape cleared your hand edits", "Undo", () => { h.e = old.e; make(); }); } } make(); }
  function make() { v = generate(h.p, h.e); view?.build(v, h.m, cut); totals(); keep(); }
  function mats() {
    $("#mat").innerHTML = PARTS.slice(1).map((n, i) => `<button class="part" type="button" data-p="${i + 1}"><canvas width="88" height="88"></canvas><span class="li" style="min-height:0;padding:0"><span><b>${n}</b><small>${esc(nm(h.m[i + 1]))}${i === 5 ? ", for painting by hand" : ""}</small></span></span><span class="end">Change</span></button>`).join("");
    $$("[data-p]").forEach(b => { const x = D.items[h.m[b.dataset.p]]; if (x) swatch($("canvas", b), x.c, x.tx); b.onclick = () => pick(+b.dataset.p); });
  }
  function pick(p) {
    const roof = p === 5, l = Object.entries(D.items).filter(([, x]) => x.g === 1 && x.c && (!roof || true)).sort((a, b) => ((b[1].sl === "Roof") - (a[1].sl === "Roof")) * (roof ? 1 : -1) || a[1].n.localeCompare(b[1].n));
    const cost = k => { const r = (makes[k] ?? []).find(r => r.w != null); return r ? r.i.map(([a, q]) => `${q} ${nm(a)}`).join(", ") : ""; };
    open(`<h2>${PARTS[p]} material</h2><p class="dim">Cost shown is for one craft: ${roof ? "50 roof blocks" : "100 blocks"}.</p><div class="sw">${l.map(([k, x]) => `<button type="button" data-m="${k}" aria-pressed="${h.m[p] === k}"><canvas width="128" height="128"></canvas><b>${esc(x.n.replace(/ Block$/, ""))}</b><br><span class="dim">${esc(cost(k))}</span></button>`).join("")}</div>`, r => $$("[data-m]", r).forEach(b => { const x = D.items[b.dataset.m]; swatch($("canvas", b), x.c, x.tx); b.onclick = () => { h.m[p] = b.dataset.m; shut(); mats(); make(); }; }));
  }
  function totals() {
    const b = bill(v, h.m, per, spare ? .1 : 0), all = expand(b.map(x => [x.k, x.batches * per(x.k)]));
    $("#cnt").textContent = `${num(v.size)} blocks`; $("#hn").textContent = h.n;
    $("#bill").innerHTML = `<ul class="l">${b.map(x => `<li><button type="button" data-item="${x.k}"><span><b>${esc(nm(x.k))}</b><small>craft ${x.batches}× at the Workbench</small></span><span class="end">${num(x.need)}</span></button></li>`).join("")}</ul>
    <h3 style="margin-top:14px">Go and gather</h3><ul class="l">${all.raw.map(([k, n]) => `<li><button type="button" data-item="${esc(k)}">${mini(nm(k))}<b>${esc(nm(k))}</b><span class="end">${num(n)}</span></button></li>`).join("")}</ul>
    <label class="tick"><input type="checkbox" id="sp" ${spare ? "checked" : ""}><span>Include 10% spare for mistakes</span></label>
    <p class="dim small">Counted at half a metre per block, which is how the game prices its shapes. Sloped roof pieces in the game may use a few blocks more or less.</p>
    <div class="row"><button class="btn grow" id="tp" type="button">Add blocks to plan</button><button class="btn q" id="cl" type="button">Copy list</button></div>`;
    const el = $("#bill"); wire(el); $("#sp").onchange = e => { spare = e.target.checked; totals(); };
    $("#tp").onclick = () => { b.forEach(x => addPlan(x.k, x.need)); toast(`${h.n}: blocks added to your plan`); };
    $("#cl").onclick = () => copy(`${h.n} (${h.p.w} x ${h.p.d} m)\n\nBlocks\n${b.map(x => `${x.need} ${nm(x.k)} (craft ${x.batches}x)`).join("\n")}\n\nGather\n${all.raw.map(([k, n]) => `${n} ${nm(k)}`).join("\n")}`);
    const who = D.people.find(p => p.role === h.who), need = who?.need;
    $("#inside").innerHTML = `<h2>Put inside</h2><p>${who ? `Made with ${esc(who.n)} in mind. ` : ""}Every survivor needs a bed under a roof.</p><ul class="l"><li><button type="button" data-item="${id("Crude Wooden Bed")}"><b>A bed</b><span class="end">required</span></button></li>${(need ?? []).map(([n, c]) => id(n) ? `<li><button type="button" data-item="${id(n)}"><b>${esc(n)}</b><span class="end">opens ${c} recipes</span></button></li>` : "").join("")}</ul><button class="lk" type="button" data-go="comfort">Plan the furniture for comfort</button>`; wire($("#inside"));
  }
  function tools() {
    $$("[data-tool]").forEach(b => { b.setAttribute("aria-pressed", b.dataset.tool === tool); b.onclick = () => { tool = b.dataset.tool; tools(); }; });
    $("#hint").textContent = { look: "Drag to turn, pinch to zoom.", add: "Tap a surface to add blocks there. Drag still turns the view.", cut: "Tap blocks to remove them, such as a new window or door.", paint: "Tap blocks to change their material." }[tool];
    $("#tb").innerHTML = tool === "look" ? "" : `<div class="seg">${[[1, "0.5 m"], [2, "1 m"], [4, "2 m"]].map(([n, l]) => `<button type="button" data-b="${n}" aria-pressed="${brush === n}">${l}</button>`).join("")}</div>${tool === "cut" ? "" : `<div class="seg" style="margin-top:6px">${PARTS.slice(1).map((n, i) => `<button type="button" data-pp="${i + 1}" aria-pressed="${paintPart === i + 1}">${n}</button>`).join("")}</div>`}`;
    $$("[data-b]").forEach(b => b.onclick = () => { brush = +b.dataset.b; tools(); }); $$("[data-pp]").forEach(b => b.onclick = () => { paintPart = +b.dataset.pp; tools(); });
  }
  function edit(key, n) { // n: the direction the tapped face points
    if (tool === "look") return; undo.push({ e: { ...h.e }, p: h.p }); if (undo.length > 60) undo.shift(); warned = false;
    let [x, y, z] = XYZ(key); if (tool === "add") { x += n[0]; y += n[1]; z += n[2]; }
    const o = Math.floor((brush - 1) / 2), flat = n.findIndex(q => q);
    for (let a = 0; a < brush; a++) for (let b = 0; b < brush; b++) { const q = [x, y, z], [i, j] = [0, 1, 2].filter(s => s !== flat); q[i] += a - o; q[j] += b - o; if (q[1] < 0 || q[1] > 60 || q[0] < -30 || q[0] > 60 || q[2] < -30 || q[2] > 60) continue; const k = K(...q); if (tool === "add" ? v.has(k) : !v.has(k)) continue; h.e[k] = tool === "cut" ? 0 : paintPart; }
    make();
  }
  $("#un").onclick = () => { const u = undo.pop(); if (!u) return toast("Nothing to undo"); h.e = u.e; h.p = u.p; controls(); make(); };
  const use = x => { h = x; undo = []; controls(); mats(); make(); view?.home(h.p); };
  $("#idea").onclick = () => open(`<h2>Ideas for your people</h2><ul class="l">${IDEAS.map(([n, w, p], i) => `<li><button type="button" data-i="${i}"><span><b>${esc(n)}</b><small>${esc(w)}, ${({ ...DEFAULT, ...p }).w} by ${({ ...DEFAULT, ...p }).d} m</small></span></button></li>`).join("")}</ul>`, r => $$("[data-i]", r).forEach(b => b.onclick = () => { shut(); use(fromIdea(+b.dataset.i)); }));
  $("#rand").onclick = () => { const r = n => Math.floor(Math.random() * n), i = fromIdea(r(IDEAS.length)), j = fromIdea(r(IDEAS.length)); use({ ...i, n: ["Mossy", "Crooked", "Quiet", "Smoky", "Lucky", "Windy", "Sunny"][r(7)] + " " + ["cottage", "hall", "nook", "lodge", "house"][r(5)], m: Math.random() < .5 ? i.m : { ...j.m, 6: i.m[3] }, p: { ...i.p, w: 5 + r(12) / 2, d: 5 + r(8) / 2, st: 1 + (r(3) === 0), roof: ["gable", "gable", "hip", "shed", "tower"][r(5)], steep: r(2), ov: r(3), chim: r(2), porch: r(2), frame: r(3), win: 1 + r(2) } }); };
  $("#hr").onclick = () => open(`<h2>Name this house</h2><input id="nn" type="text" value="${esc(h.n)}" aria-label="Name"><button class="btn wide" id="no" type="button" style="margin-top:12px">Rename</button>`, r => { $("#no", r).onclick = () => { h.n = $("#nn", r).value.trim() || h.n; keep(); shut(); $("#hn").textContent = h.n; }; });
  $("#sv").onclick = () => { const c = JSON.parse(JSON.stringify(h)); c.id = h.id ||= uid(); const i = S.houses.findIndex(x => x.id === c.id); i < 0 ? S.houses.push(c) : S.houses[i] = c; keep(); toast(`${h.n} saved`); };
  $("#mine").onclick = () => open(`<h2>My houses</h2>${S.houses.length ? `<ul class="l">${S.houses.map((x, i) => `<li class="row" style="flex-wrap:nowrap"><button type="button" data-i="${i}"><span><b>${esc(x.n)}</b><small>${x.p.w} by ${x.p.d} m</small></span></button><button class="lk" type="button" data-x="${i}">Delete</button></li>`).join("")}</ul>` : "<p>Nothing saved yet. Tap Save under the house to keep one here.</p>"}`, r => {
    $$("[data-i]", r).forEach(b => b.onclick = () => { shut(); use(JSON.parse(JSON.stringify(S.houses[b.dataset.i]))); });
    $$("[data-x]", r).forEach(b => b.onclick = () => { const [x] = S.houses.splice(b.dataset.x, 1); save(); shut(); toast(`${x.n} deleted`, "Undo", () => { S.houses.push(x); save(); }); });
  });
  const cr = $("#cr"), lab = () => { $("#cv").textContent = cut >= 40 ? "everything" : cut / 2 + " m"; }; cr.value = 40; cr.oninput = () => { cut = +cr.value; lab(); view?.build(v, h.m, cut); }; lab();
  controls(); mats(); tools(); make(); let gone = false;
  (async () => { try { three ??= await import("./scene.js"); if (gone) return; view = three.scene($("#hc"), edit); view.build(v, h.m, cut); view.home(h.p); } catch (e) { console.error(e); $("#hint").textContent = "The 3D view could not start here. The materials list still works."; } })();
  return () => { gone = true; view?.stop(); view = null; };
}
