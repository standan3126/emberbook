// Creatures, meals, timers and how much of Embervale is done.
import { D, nm, id, spots, regionAt } from "./data.js";
import { S, save, uid } from "./store.js";
import { $, $$, esc, num, open, shut, toast, picture, glyph, mini } from "./ui.js";
import { wire, addPlan, home as lives } from "./item.js";
import { head, LAND, tileOf } from "./world.js";
const put = (p, top, body) => { p.innerHTML = `${top}<div class="wrap">${body}</div>`; wire(p); };
// --- creatures ---
let where = "", cq = "";
export function creatures(p) {
  const regs = m => m.regs ??= lives(m), all = D.mobs.slice().sort((a, b) => a.n.localeCompare(b.n));
  const draw = () => {
    const l = all.filter(m => (!where || regs(m).includes(where)) && m.n.toLowerCase().includes(cq.toLowerCase()));
    const card = m => `<button type="button" data-mob="${m.k}" style="--tile:${tileOf(where || regs(m)[0])}"><img src="${picture(m.n, "m." + m.k) ?? ""}" alt=""><b>${esc(m.n)}</b><small>${S.done["b:" + m.k] ? "Defeated" : esc(regs(m)[0] ?? "Dungeons")}</small></button>`;
    $("#cl").innerHTML = [["Bosses", l.filter(m => m.b)], ["Creatures", l.filter(m => !m.b)]].map(([t, a]) => a.length ? `<h2>${t}</h2><div class="beasts">${a.map(card).join("")}</div>` : "").join("") || `<p>No creature by that name${where ? ` in ${esc(where)}` : ""}.</p>`; wire($("#cl"));
    $(".top", p)?.remove(); p.insertAdjacentHTML("afterbegin", head("Creatures", where ? `${l.length} live in ${esc(where)}` : "What they drop and where they live", where || "Blackmire"));
    $$("[data-r]", p).forEach(b => b.setAttribute("aria-pressed", b.dataset.r === where));
  };
  put(p, "", `<input id="cq" type="search" placeholder="Boar, Fell Banshee, Cyclops" aria-label="Search creatures" value="${esc(cq)}" autocomplete="off"><div class="chips">${["", ...Object.keys(LAND)].map(r => `<button type="button" data-r="${esc(r)}">${esc(r || "Everywhere")}</button>`).join("")}</div><div id="cl"></div>`);
  $("#cq").oninput = e => { cq = e.target.value.trim(); draw(); }; $$("[data-r]", p).forEach(b => b.onclick = () => { where = b.dataset.r; draw(); }); draw();
}
// --- meals ---
const WANT = [["Health", "Health"], ["Health Regeneration", "Healing over time"], ["Stamina", "Stamina"], ["Stamina Regeneration", "Stamina recovery"], ["Mana", "Mana"], ["Mana Regeneration", "Mana recovery"], ["Melee Damage", "Melee"], ["Ranged Damage", "Bows"], ["Dagger Damage", "Daggers"], ["Magic Damage", "Magic"], ["Time in the Shroud", "Longer in the Shroud"], ["Maximum Oxygen", "Longer underwater"], ["Frost Resistance", "Warmth"]];
let want = "Health";
export function meals(p) {
  S.meals = S.meals.filter(k => D.items[k]); const slots = S.dessert ? 4 : 3, val = (v, s) => parseFloat(v.v?.find(([a]) => a === s)?.[1]) || 0, sum = {};
  const foods = D.list.filter(([, v]) => v.g === 5 && /min/.test(v.v?.find(([a]) => a === "Duration")?.[1] ?? "") && val(v, want) > 0).sort((a, b) => val(b[1], want) - val(a[1], want));
  for (const k of S.meals) for (const [a, b] of D.items[k].v) if (a !== "Duration") { const x = sum[a] ??= [0, b.replace(/^[-\d.]+/, "")]; x[0] += parseFloat(b) || 0; }
  const facts = v => v.v.map(([a, b]) => a === "Duration" ? b : `${b} ${a.toLowerCase()}`).join(", ");
  put(p, head("Meals", "Pick what you need, fill your plate", "Nomad Highlands"), `<div class="plate">${Array.from({ length: slots }, (_, i) => { const k = S.meals[i]; return k ? `<button type="button" data-off="${i}" aria-label="Take ${esc(nm(k))} off the plate"><img src="${picture(nm(k), k) ?? ""}" alt=""><small>${esc(nm(k))}</small></button>` : `<span><small>Empty</small></span>`; }).join("")}</div>
  ${S.meals.length ? `<dl class="stat">${Object.entries(sum).map(([a, [n, u]]) => `<dt>${esc(a)}</dt><dd>${n > 0 ? "+" : ""}${Math.round(n * 10) / 10}${esc(u)}</dd>`).join("")}</dl><button class="btn wide" id="mp" type="button">Add these meals to my plan</button>` : ""}
  <label class="tick"><input type="checkbox" id="md" ${S.dessert ? "checked" : ""}><span>I have Dessert Stomach (one more food slot)</span></label>
  <h2>I want</h2><div class="chips wrapd">${WANT.map(([k, n]) => `<button type="button" data-w="${k}" aria-pressed="${k === want}">${n}</button>`).join("")}</div>
  <ul class="l">${foods.map(([k, v]) => `<li class="two"><button type="button" data-item="${k}">${glyph(v, 0, k)}<span><b>${esc(v.n)}</b><small>${esc(facts(v))}</small>${v.h ? `<small class="how">${esc(v.h)}</small>` : ""}</span></button><button class="plus" type="button" data-eat="${k}" aria-label="Put ${esc(v.n)} on the plate" ${S.meals.includes(k) ? "disabled" : ""}>${S.meals.includes(k) ? "✓" : "+"}</button></li>`).join("")}</ul><p class="dim small">The totals add up the numbers on each dish. Two dishes of the same kind may replace each other in game; the data does not say which.</p>`);
  const again = () => { save(); const y = p.scrollTop; meals(p); p.scrollTop = y; };
  $$("[data-w]", p).forEach(b => b.onclick = () => { want = b.dataset.w; again(); }); $$("[data-off]", p).forEach(b => b.onclick = () => { S.meals.splice(+b.dataset.off, 1); again(); });
  $$("[data-eat]", p).forEach(b => b.onclick = () => { if (S.meals.length >= slots) return toast("Your plate is full. Tap a dish on it to take it off."); S.meals.push(b.dataset.eat); again(); });
  $("#md").onchange = e => { S.dessert = e.target.checked; if (!S.dessert) S.meals.length = Math.min(3, S.meals.length); again(); };
  $("#mp")?.addEventListener("click", () => { S.meals.forEach(k => addPlan(k, 1)); toast("Your meals are in the plan"); });
}
// --- timers: only the end time is kept, so they go on counting while the app is closed ---
const left = t => { const s = Math.max(0, Math.round((t.end - Date.now()) / 1000)); return s ? `${s >= 3600 ? Math.floor(s / 3600) + ":" : ""}${String(Math.floor(s / 60) % 60).padStart(s >= 3600 ? 2 : 1, "0")}:${String(s % 60).padStart(2, "0")}` : "Ready"; };
export const addTimer = (n, sec, k) => { S.timers.push({ id: uid(), n, k, len: sec, end: Date.now() + sec * 1000 }); save(); toast(`Timer set: ${n}`); };
export const timerCard = t => `<div class="timer ${t.end <= Date.now() ? "done" : ""}" data-end="${t.id}">${t.k ? glyph(D.items[t.k] ?? { n: t.n, g: 7 }, 0, t.k) : ""}<span><b>${esc(t.n)}</b><small data-left>${left(t)}</small><span class="bar"><i></i></span></span><button class="lk" type="button" data-tx="${t.id}">${t.end <= Date.now() ? "Clear" : "Stop"}</button></div>`;
export const wireTimers = (p, again) => { tick(); $$("[data-tx]", p).forEach(b => b.onclick = () => { const o = S.timers; S.timers = o.filter(t => t.id !== b.dataset.tx); save(); again(); toast("Timer removed", "Undo", () => { S.timers = o; save(); again(); }); }); };
function tick() {
  for (const t of S.timers) {
    const e = $(`[data-end="${t.id}"]`), over = t.end <= Date.now();
    if (e) { $("[data-left]", e).textContent = left(t); $(".bar i", e).style.width = Math.min(100, 100 - (t.end - Date.now()) / t.len / 10) + "%"; e.classList.toggle("done", over); }
    if (over && !t.rang) { t.rang = 1; save(); toast(`${t.n} is ready`, "Timers", () => location.hash = "timers"); }
  }
}
export const startTimers = () => { tick(); setInterval(tick, 1000); document.addEventListener("visibilitychange", () => document.hidden || tick()); };
export function timers(p) {
  const crops = D.list.filter(([, v]) => v.g === 7 && / Seedling$/.test(v.n)), again = () => { if (location.hash === "#timers") timers(p); };
  put(p, head("Timers", "They keep counting while the app is closed", "Revelwood"), `${S.timers.length ? S.timers.slice().sort((a, b) => a.end - b.end).map(timerCard).join("") : `<p class="blank">Nothing is cooking or growing. Set one below, or open any slow recipe and tap its timer.</p>`}
  <h2>New timer</h2><label class="f"><span>What for</span><input id="tn" type="text" placeholder="Flax in the south field" list="tl"><datalist id="tl">${crops.map(([, v]) => `<option value="${esc(v.n.replace(/ Seedling$/, ""))}">`).join("")}</datalist></label>
  <label class="f"><span>Minutes</span><input id="tm" type="number" inputmode="decimal" min="0.1" step="any" value="15"></label><div class="chips wrapd">${[5, 10, 15, 30, 60].map(n => `<button type="button" data-m="${n}">${n} min</button>`).join("")}</div><button class="btn wide" id="ta" type="button">Start the timer</button>
  <p class="dim small">Guides disagree on how long crops take, and it changes with the soil. Time one yourself once: the app remembers your number for that name. Your phone will not buzz while the app is closed; you will see what finished when you open it.</p>`);
  $("#tn").oninput = e => { const m = S.grow[e.target.value.trim().toLowerCase()]; if (m) $("#tm").value = m; }; $$("[data-m]", p).forEach(b => b.onclick = () => $("#tm").value = b.dataset.m);
  $("#ta").onclick = () => { const n = $("#tn").value.trim(), m = +$("#tm").value; if (!(m > 0)) return toast("How many minutes?"); if (n) S.grow[n.toLowerCase()] = m; addTimer(n || "Timer", Math.round(m * 60), id(n + " Seedling") ?? id(n)); again(); };
  wireTimers(p, again);
}
// --- how much is done ---
export function overall() {
  const pts = {}; for (const q of D.map.pts) { const n = D.map.types[q[2]][0], x = pts[n] ??= [0, 0]; x[1]++; if (S.done[`m:${q[0]}_${q[1]}`]) x[0]++; }
  const many = (l, f) => [l.filter(f).length, l.length], pieces = [...new Set(D.sets.flatMap(s => s.i))], m = n => pts[n] ?? [0, 0], t = n => "type:" + n;
  return [["Flame levels", [S.flame - 1, 10], "#journey"], ["Survivors rescued", many(D.people, x => S.done["p:" + x.n]), "#people"], ["Bosses defeated", many(D.mobs.filter(x => x.b), x => S.done["b:" + x.k]), "#creatures"], ["Quests", many(D.quests, q => S.done["q:" + q.n]), "#journey:Quests"], ["Hollow Halls", many(D.map.halls, (h, i) => S.done["hall" + i]), "#journey"], ["Collection pieces", many(pieces, k => S.done["c:" + k]), "#journey:Collections"],
    ["Ancient Spires", m("Ancient Spire"), t("Ancient Spire")], ["Shroud Roots", m("Shroud Root"), t("Shroud Root")], ["Elixir Wells", m("Elixir Well"), t("Elixir Well")], ["Journal pages", m("Journal page"), t("Journal page")], ["Unique items", m("Unique item"), t("Unique item")], ["Gold chests", m("Gold chest"), t("Gold chest")]].map(([n, [a, b], go]) => ({ n, a, b, go }));
}
export const share = l => l.reduce((n, x) => n + (x.b ? x.a / x.b : 0), 0) / l.length;
