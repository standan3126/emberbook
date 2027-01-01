import { D } from "./data.js";
import { S, save, uid } from "./store.js";
import { labels } from "./labels.js";
import { $, $$, esc, open, shut, toast, copy, panzoom } from "./ui.js";
const FOUND = 114, COL = ["#ff9a4d", "#9fb8b0", "#7cc7ff", "#ffd75e"];
export const spent = a => D.skills.reduce((n, s) => n + (a[s.id] ?? 0) * s.c, 0);
const budget = () => (S.skillLevel - 1) * 2 + S.skillFound;
const cap = s => Math.max(1, s.m);
function reach(a) { const seen = new Set(), q = []; D.skills.forEach((s, i) => { if (s.t === 0) { seen.add(i); q.push(i); } }); while (q.length) for (const j of D.skills[q.pop()].l) if (!seen.has(j) && a[D.skills[j].id]) { seen.add(j); q.push(j); } return seen; }
function path(i, a) { // cheapest way in from what is already taken
  const N = D.skills, dist = N.map(() => 1e9), prev = N.map(() => -1), done = new Set(), start = reach(a); for (const s of start) dist[s] = 0;
  for (; ;) { let b = -1; for (let j = 0; j < N.length; j++) if (!done.has(j) && dist[j] < 1e9 && (b < 0 || dist[j] < dist[b])) b = j; if (b < 0 || b === i) break; done.add(b); for (const j of N[b].l) { const c = dist[b] + (start.has(j) ? 0 : N[j].c); if (c < dist[j]) { dist[j] = c; prev[j] = b; } } }
  const out = []; let j = i; while (j >= 0 && !start.has(j)) { out.push(j); j = prev[j]; } return dist[i] < 1e9 ? { cost: dist[i], list: out } : null;
}
export default function (page) {
  page.classList.add("full"); let sel = -1; const a = S.skills, N = D.skills;
  const x0 = Math.min(...N.map(s => s.x)), x1 = Math.max(...N.map(s => s.x)), y0 = Math.min(...N.map(s => s.y)), y1 = Math.max(...N.map(s => s.y));
  page.innerHTML = `<div class="stage" style="background:radial-gradient(circle at 50% 45%,#7a2f72,#3a1f4f 55%,#21143a)"><svg id="sk" role="img" aria-label="Skill tree"><g id="wg"></g></svg><div class="over"><button class="fab grow" id="pt" type="button" style="flex:1;text-align:left"></button><button class="fab" id="bs" type="button">Builds</button></div><div class="zoom"><button class="fab" id="zi" type="button" aria-label="Zoom in">+</button><button class="fab" id="zo" type="button" aria-label="Zoom out">−</button></div><div class="panel" id="pn" hidden></div></div>`;
  const svg = $("#sk"), g = $("#wg"), seen = new Set(), ar = {}; N.forEach(s => { (ar[s.a] ??= []).push(s); });
  g.innerHTML = N.map((s, i) => s.l.filter(j => j > i).map(j => `<line data-e="${i}-${j}" x1="${s.x}" y1="${s.y}" x2="${N[j].x}" y2="${N[j].y}"/>`).join("")).join("")
    + Object.entries(ar).filter(([n]) => n !== "Centre").map(([n, l]) => { const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2; let x = 0, y = 0; l.forEach(s => { x += s.x; y += s.y; }); x = x / l.length - cx; y = y / l.length - cy; const f = 2520 / Math.hypot(x, y); return `<text x="${cx + x * f}" y="${cy + y * f * 1.04 + 50}" font-size="180" font-weight="700" fill="#fff" text-anchor="middle" font-family="Alegreya Sans,sans-serif">${n}</text>`; }).join("")
    + N.map((s, i) => { const r = [58, 38, 52, 66][s.t]; return `<g data-n="${i}" transform="translate(${s.x} ${s.y})">${s.t === 3 ? `<rect x="${-r * .8}" y="${-r * .8}" width="${r * 1.600}" height="${r * 1.600}" transform="rotate(45)"/>` : `<circle r="${r}"/>`}<text y="15" text-anchor="middle" font-size="44" font-weight="700" font-family="Alegreya Sans,sans-serif"></text></g>`; }).join("")
    + labels(N).map(q => `<text class="sn t${N[q.i].t}" y="${q.y}" font-size="${q.f}">${q.l.map((w, j) => `<tspan x="${q.x}" dy="${j ? q.f : 0}">${esc(w)}</tspan>`).join("")}</text>`).join("");
  const el = $$("[data-n]", g), ln = $$("[data-e]", g).map(e => [e, ...e.dataset.e.split("-").map(Number)]);
  const paint = () => {
    const R = reach(a); el.forEach((e, i) => { const s = N[i], on = R.has(i), next = !on && s.l.some(j => R.has(j)), c = COL[s.t], q = e.firstElementChild; q.setAttribute("fill", on ? c : next ? "#7a4478" : "#3d2450"); q.setAttribute("stroke", sel === i ? "#fff" : c); q.setAttribute("stroke-width", sel === i ? 20 : next ? 12 : 6); e.setAttribute("opacity", on || next || sel === i ? 1 : .8); const t = e.lastElementChild; t.textContent = s.m > 1 && on ? `${a[s.id]}/${s.m}` : ""; t.setAttribute("fill", "#10292c"); });
    ln.forEach(([e, i, j]) => { const on = R.has(i) && R.has(j); e.setAttribute("stroke", on ? "#ffd9a0" : "#a678ac"); e.setAttribute("stroke-width", on ? 16 : 7); });
    const u = spent(a), b = budget(); $("#pt").innerHTML = `<b style="${u > b ? "color:var(--flame)" : ""}">${u}</b> of ${b} points, level ${S.skillLevel}`; save();
  };
  function panel() {
    const p = $("#pn"); if (sel < 0) { p.hidden = true; return; } const s = N[sel], n = a[s.id] ?? 0, R = reach(a), near = R.has(sel) || s.l.some(j => R.has(j)), w = near ? null : path(sel, a); p.hidden = false;
    p.innerHTML = `<div class="row sp" style="flex-wrap:nowrap"><h3>${esc(s.n)}</h3><button class="lk" id="pc" type="button">Close</button></div><p class="dim small">${esc(s.a)}, ${["starting point", "attribute", "passive skill", "active skill"][s.t]}${s.t ? `, ${s.c} ${s.c === 1 ? "point" : "points"}${s.m > 1 ? " per rank" : ""}` : ""}</p><p style="white-space:pre-line">${esc(s.d)}</p>${s.w ? `<p class="dim small">Works with: ${esc(s.w.join(", "))}</p>` : ""}
    ${s.t ? `<div class="row">${n < cap(s) ? `<button class="btn grow" id="pa" type="button">${near ? (n ? `Rank ${n + 1} of ${s.m}` : "Take it") : w ? `Take the path here, ${w.cost} points` : "Out of reach"}</button>` : `<b class="grow">Fully taken</b>`}${n ? `<button class="btn q" id="pr" type="button">Remove${n > 1 ? " a rank" : ""}</button>` : ""}</div>` : ""}`;
    $("#pc").onclick = () => { sel = -1; panel(); paint(); };
    $("#pa")?.addEventListener("click", () => { if (near) a[s.id] = n + 1; else if (w) w.list.forEach(j => a[N[j].id] = 1); else return; if (spent(a) > budget()) toast(`That is ${spent(a) - budget()} over your points. Fine for dreaming.`); panel(); paint(); });
    $("#pr")?.addEventListener("click", () => { const old = { ...a }; n > 1 ? a[s.id] = n - 1 : delete a[s.id]; const R2 = reach(a), lost = Object.keys(a).filter(k => !R2.has(N.findIndex(q => q.id === k))); lost.forEach(k => delete a[k]); if (lost.length) toast(`${lost.length} skills beyond it came off too`, "Undo", () => { Object.assign(a, old); panel(); paint(); }); panel(); paint(); });
  }
  const t = { x: 0, y: 0, k: .1 }, draw = () => { g.setAttribute("transform", `translate(${t.x} ${t.y}) scale(${t.k})`); svg.classList.toggle("near", t.k >= .27); svg.classList.toggle("close", t.k >= .33); };
  const fit = () => { const w = svg.clientWidth, h = svg.clientHeight; t.k = Math.min(w / (x1 - x0 + 1250), h / (y1 - y0 + 1300)) * 1.050; t.x = w / 2 - (x0 + x1) / 2 * t.k; t.y = h / 2 - (y0 + y1) / 2 * t.k + 20; draw(); };
  const zoom = panzoom(svg, t, { min: .04, max: 1.400, draw, tap(x, y) { const wx = (x - t.x) / t.k, wy = (y - t.y) / t.k; let b = -1, d = Math.max(90, 24 / t.k); N.forEach((s, i) => { const e = Math.hypot(s.x - wx, s.y - wy); if (e < d) { d = e; b = i; } }); sel = b; panel(); paint(); } });
  $("#zi").onclick = () => zoom(svg.clientWidth / 2, svg.clientHeight / 2, 1.500); $("#zo").onclick = () => zoom(svg.clientWidth / 2, svg.clientHeight / 2, 1 / 1.500);
  $("#pt").onclick = () => open(() => { const at = {}; const taken = N.filter(s => a[s.id]); taken.filter(s => s.t === 1).forEach(s => { const m = s.d.match(/your (.+?) attribute by (\d+)/i); if (m) at[m[1]] = (at[m[1]] ?? 0) + +m[2]; }); return `<h2>Your points</h2><label class="f"><span>Character level <b>${S.skillLevel}</b></span><input id="sl" type="range" min="1" max="50" value="${S.skillLevel}"></label><label class="f"><span>Points found in the world <b>${S.skillFound} of ${FOUND}</b></span><input id="sf" type="range" min="0" max="${FOUND}" value="${S.skillFound}"></label><p class="dim small">Two points per level, plus first-time Shroud Roots (1), Elixir Wells (3) and a few more places. The most anyone can have is 212.</p>
    ${Object.keys(at).length ? `<h3>Attributes from this tree</h3><dl class="stat">${Object.entries(at).map(([k, v]) => `<dt>${esc(k)}</dt><dd>+${v}</dd>`).join("")}</dl>` : ""}${taken.some(s => s.t > 1) ? `<h3>Skills taken</h3><p>${taken.filter(s => s.t > 1).map(s => esc(s.n) + (s.m > 1 ? ` ${a[s.id]}` : "")).join(", ")}</p>` : ""}<button class="btn q wide" id="cl" type="button" style="margin-top:14px">Clear the tree</button>`; }, r => {
    for (const [q, k, f] of [["#sl", "skillLevel", v => v], ["#sf", "skillFound", v => `${v} of ${FOUND}`]]) $(q, r).oninput = e => { S[k] = +e.target.value; $("b", e.target.parentNode).textContent = f(S[k]); paint(); };
    $("#cl", r).onclick = () => { const old = { ...a }; for (const k in a) delete a[k]; shut(); sel = -1; panel(); paint(); toast("Tree cleared", "Undo", () => { Object.assign(a, old); paint(); }); };
  });
  $("#bs").onclick = () => open(`<h2>Saved builds</h2><p class="dim">Keep a few and switch between them to compare.</p><div class="row"><input id="bn" type="text" class="grow" placeholder="Name this build" aria-label="Build name"><button class="btn" id="bk" type="button">Save</button></div>${S.builds.length ? `<ul class="l" style="margin-top:12px">${S.builds.map((b, i) => `<li class="row" style="flex-wrap:nowrap"><button type="button" data-i="${i}"><span><b>${esc(b.n)}</b><small>${spent(b.a)} points, level ${b.l}</small></span></button><button class="lk" type="button" data-x="${i}">Delete</button></li>`).join("")}</ul>` : ""}`, r => {
    $("#bk", r).onclick = () => { const n = $("#bn", r).value.trim() || `Build ${S.builds.length + 1}`; S.builds.push({ id: uid(), n, a: { ...a }, l: S.skillLevel, f: S.skillFound }); save(); shut(); toast(`${n} saved`); };
    $$("[data-i]", r).forEach(b => b.onclick = () => { const s = S.builds[b.dataset.i]; for (const k in a) delete a[k]; Object.assign(a, s.a); S.skillLevel = s.l; S.skillFound = s.f; shut(); sel = -1; panel(); paint(); });
    $$("[data-x]", r).forEach(b => b.onclick = () => { const [s] = S.builds.splice(b.dataset.x, 1); save(); shut(); toast(`${s.n} deleted`, "Undo", () => { S.builds.push(s); save(); }); });
  });
  fit(); paint(); return () => page.classList.remove("full");
}
