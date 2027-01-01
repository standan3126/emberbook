import { picture as drawn } from "./pix.js";
import { icon } from "./icons.js";
import { id } from "./data.js";
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
export const num = n => Number(n).toLocaleString("en-US");
const P = { // hand-drawn glyphs, 24 x 24, stroked
  home: "M4 20V11l8-7 8 7v9h-5v-6H9v6z", look: "M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13zM15.5 15.5 21 21", map: "M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14",
  build: "M3 20h18M5 20V10l7-6 7 6v10M10 20v-6h4v6M8 11h2M14 11h2", plan: "M6 3h12v18H6zM9 8h6M9 12h6M9 16h4",
  flame: "M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-4 3-7 1 2 2 2 3-5zM12 20c2 0 3-1.500 3-3s-2-2-3-5c-1 3-3 3.500-3 5s1 3 3 3z", tree: "M12 4v6M12 10l-6 4M12 10l6 4M6 14v4M18 14v4M12 10v8M12 2.500a1.500 1.500 0 1 0 0 3 1.500 1.500 0 0 0 0-3zM6 18a1.500 1.500 0 1 0 0 3 1.500 1.500 0 0 0 0-3zM12 18a1.500 1.500 0 1 0 0 3 1.500 1.500 0 0 0 0-3zM18 18a1.500 1.500 0 1 0 0 3 1.500 1.500 0 0 0 0-3z",
  people: "M8 11a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7zM2 20c0-4 2-7 6-7s6 3 6 7M16 11a3 3 0 1 0 0-6M17 13c3 .500 5 3 5 7", bed: "M3 6v13M3 16h18v3M21 16v-3c0-2-1-3-3-3h-8v6M6.500 13a1.800 1.800 0 1 0 0-3.600 1.800 1.800 0 0 0 0 3.600z", pen: "M4 20l1-5L16 4l4 4L9 19zM14 6l4 4",
  spark: "M12 2l2 7 7 3-7 3-2 7-2-7-7-3 7-3z",
  g0: "M4 15l4-7 5-2 6 4 1 7-6 3H8zM8 8l4 5 7-3M12 13l-1 7", g1: "M3 7l9-4 9 4v10l-9 4-9-4zM3 7l9 4 9-4M12 11v10", g2: "M20 4l-9 9M20 4l-1 5-8 7-3-3 7-8zM8 13l-2-1M11 16l1 2M8.500 15.500 4 20", g3: "M8 3L3 6l2 5 2-1v11h10V10l2 1 2-5-5-3c-1 2-2 3-4 3S9 5 8 3z",
  g4: "M12 3l8 3c0 7-2 12-8 15C6 18 4 13 4 6zM12 3v18M4 10h16", g5: "M9 3h6M10 3v6l-5 8c-1 2 0 4 2 4h10c2 0 3-2 2-4l-5-8V3M7 15h10", g6: "M6 3v18M18 13v8M6 13h12M6 17h12M6 5h3v8", g7: "M12 21V10M12 13C7 13 5 10 5 6c5 0 7 3 7 7zM12 10c0-4 2-6 7-6 0 4-2 7-7 7M7 21h10",
  g8: "M14 4c3-1 5 0 6 2l-3 1-1 3 2 2c-2 1-5 1-6-1L5 20l-2-2 8-7c-1-3 1-6 3-7z", g9: "M4 20L18 6M18 6h-5M18 6v5M4 20v-4M4 20h4M20 3l1 0", g10: "M2 18l6-9 4 5 3-4 7 8zM2 21h20", g11: "M5 11c-2-1-2-6 0-6l3 3h8l3-3c2 0 2 5 0 6 0 6-3 9-7 9s-7-3-7-9zM9 12v1M15 12v1M11 16h2", g12: "M7 4h10l4 6-9 11L3 10zM3 10h18M9 10l3 11 3-11-3-6z",
  pin: "M12 21c5-6 7-9 7-12a7 7 0 0 0-14 0c0 3 2 6 7 12zM12 11.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5z", chest: "M3 10c0-3 2-5 5-5h8c3 0 5 2 5 5v9H3zM3 11h7M14 11h7M10 9h4v5h-4z"
};
export const ic = n => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${P[n]}"/></svg>`;
const img = src => `<img src="${src}" alt="">`;
export const picture = (n, k) => icon(k ?? id(n)) ?? drawn(n); // the picture from the game, or a drawn one until it has loaded
export const glyph = (v, big, k) => { const p = picture(v.n, k); return `<span class="gl ${big ? "big" : ""} f${v.r || 0}">${p ? img(p) : ic("g" + v.g)}</span>`; };
export const mini = (n, k) => { const p = picture(n, k); return p ? `<span class="mi">${img(p)}</span>` : ""; }; // small picture to sit beside a name
const sheet = $("#sheet"), scrim = $("#scrim"); let back = [], from = null;
export function open(html, wire, keep) {
  if (sheet.hidden) { from = document.activeElement; back = []; }
  if (keep && !sheet.hidden) back.push([sheet.cur, sheet.scrollTop]);
  draw(html, wire);
}
function draw(html, wire, top = 0) {
  sheet.cur = [html, wire];
  const body = typeof html === "function" ? html() : html;
  sheet.innerHTML = `<button class="x" type="button" aria-label="${back.length ? "Back" : "Close"}">${back.length ? "‹" : "×"}</button>${body}`;
  sheet.hidden = scrim.hidden = false; sheet.scrollTop = top;
  $(".x", sheet).onclick = close; wire?.(sheet); $(".x", sheet).focus({ preventScroll: true });
}
export const redraw = () => { const t = sheet.scrollTop; if (!sheet.hidden) draw(...sheet.cur, t); };
export function close() { if (back.length) { const [[h, w], t] = back.pop(); draw(h, w, t); } else shut(); }
export function shut() { back = []; sheet.hidden = scrim.hidden = true; sheet.innerHTML = ""; from?.isConnected && from.focus({ preventScroll: true }); }
scrim.onclick = shut; addEventListener("keydown", e => e.key === "Escape" && !sheet.hidden && close());
let tt; export function toast(msg, act, fn) {
  const t = $("#toast"); t.textContent = ""; const s = document.createElement("span"); s.textContent = msg; t.append(s);
  if (act) { const b = document.createElement("button"); b.textContent = act; b.onclick = () => { t.hidden = true; fn(); }; t.append(b); }
  t.hidden = false; clearTimeout(tt); tt = setTimeout(() => t.hidden = true, act ? 9000 : 2600);
}
export async function copy(text) {
  try { await navigator.clipboard.writeText(text); toast("Copied"); }
  catch { open(`<h2>Copy this</h2><p class="dim">Press and hold the text, then Select All and Copy.</p><textarea id="cp" style="min-height:240px" readonly>${esc(text)}</textarea>`, r => $("#cp", r).select(), true); }
}
// Drag, pinch and wheel for the map and the skill tree. t = {x, y, k}: screen = world * k + (x, y)
export function panzoom(el, t, { min, max, draw, tap, hold }) {
  const ps = new Map(); let moved = 0, d0, timer, start;
  const zoom = (cx, cy, f) => { const k = Math.min(max, Math.max(min, t.k * f)), r = k / t.k; t.x = cx - (cx - t.x) * r; t.y = cy - (cy - t.y) * r; t.k = k; draw(); };
  const at = e => { const b = el.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
  el.addEventListener("pointerdown", e => { try { el.setPointerCapture(e.pointerId); } catch { } ps.set(e.pointerId, at(e)); if (ps.size === 1) { moved = 0; start = at(e); clearTimeout(timer); timer = setTimeout(() => { if (moved < 8 && ps.size === 1 && hold) { moved = 99; hold(...start); } }, 550); } else { moved = 99; d0 = 0; } });
  el.addEventListener("pointermove", e => {
    if (!ps.has(e.pointerId)) return; const a = ps.get(e.pointerId), b = at(e);
    if (ps.size === 1) { moved += Math.hypot(b[0] - a[0], b[1] - a[1]); if (moved > 6) { t.x += b[0] - a[0]; t.y += b[1] - a[1]; draw(); } ps.set(e.pointerId, b); }
    else {
      const o = [...ps.entries()].find(([i]) => i !== e.pointerId)[1], m0 = [(a[0] + o[0]) / 2, (a[1] + o[1]) / 2], m1 = [(b[0] + o[0]) / 2, (b[1] + o[1]) / 2];
      const l0 = Math.hypot(a[0] - o[0], a[1] - o[1]), l1 = Math.hypot(b[0] - o[0], b[1] - o[1]); ps.set(e.pointerId, b); t.x += m1[0] - m0[0]; t.y += m1[1] - m0[1]; zoom(...m1, l1 / (l0 || 1));
    }
  });
  const up = e => { clearTimeout(timer); if (!ps.delete(e.pointerId)) return; if (e.type === "pointerup" && moved <= 6 && !ps.size) tap(...at(e)); };
  el.addEventListener("pointerup", up); el.addEventListener("pointercancel", up);
  el.addEventListener("wheel", e => { e.preventDefault(); zoom(...at(e), Math.exp(-e.deltaY * .0015)); }, { passive: false });
  return zoom;
}
