// The ribbon above the tabs: hidden mechanics, facts worked out from the data, and nudges about your own plan.
import { D, nm, expand, uses } from "./data.js";
import { S, save } from "./store.js";
import { wick } from "./world.js";
import { $, esc, open, shut, toast, num } from "./ui.js";
let now = null, timer, bag = [], turn = 0;
const pick = a => a[Math.floor(Math.random() * a.length)];
function fact() { // made fresh from the game data
  const l = D.list, r = Math.floor(Math.random() * 6);
  if (r === 0) { const [k, v] = pick(l.filter(([k, v]) => v.g === 0 && (uses[k]?.length ?? 0) > 4)); return `${v.n} goes into ${uses[k].length} different recipes${v.s ? ` and stacks to ${num(v.s)}` : ""}.`; }
  if (r === 1) { const [, v] = pick(l.filter(([, v]) => v.ch)); return `${/^[AEIOU]/.test(v.n) ? "An" : "A"} ${v.n} has ${v.ch} slots. That is room for ${num(v.ch * 1000)} stone or ${num(v.ch * 250)} wood logs.`; }
  if (r === 2) { const c = D.recipes.filter(x => D.items[x.o]?.g === 1), x = pick(c); return `${x.i.map(([k, q]) => `${q} ${nm(k)}`).join(", ").replace(/, ([^,]*)$/, " and $1")} make ${x.q} ${nm(x.o)}${/s$/.test(nm(x.o)) ? "" : "s"}, enough for ${Math.floor(x.q / 16)} wall pieces of 2 by 2 m.`; }
  if (r === 3) { const p = pick(D.people.filter(p => p.need)); const [n, c] = p.need[0]; return `${n} opens ${c} more recipes with ${p.n}.`; }
  if (r === 4) { const [, v] = pick(l.filter(([, v]) => v.cf?.[1] > 5)); return `${v.n} is worth ${v.cf[1]} comfort, one of the better picks in its category.`; }
  const [, v] = pick(l.filter(([, v]) => v.g === 0 && v.h && v.h.length < 60 && v.s)); return `${v.n}: ${v.h}. Stacks to ${num(v.s)}.`;
}
function nudge() {
  const o = []; if (S.plan.length) { const m = expand(S.plan.map(x => [x.k, x.q])).raw.filter(([k, n]) => !(S.have[k] >= n)); if (m.length) { const [k, n] = pick(m); o.push(`For your plan you still need ${num(n)} ${nm(k)}.`); } }
  if (S.resume) o.push(`You left yourself a note: ${S.resume}`); const f = D.flame.find(x => x.l === S.flame + 1); if (f) { const m = f.m.filter(([k]) => !S.done[`f${f.l}:${k}`]); if (m.length && S.flame > 1) { const [k, n] = pick(m); o.push(`Flame level ${f.l} still wants ${n} ${nm(k)}.`); } }
  const h = S.changes.filter(c => !c.done).length; if (h > 2) o.push(`You have ${h} app changes waiting to be sent to Claude.`); return o.length ? { k: "Your reminder", t: pick(o) } : null;
}
export function next() {
  turn++; let t = turn % 5 === 0 ? nudge() : null; if (!t && turn % 3 === 0) t = { k: "Fact", t: fact() };
  if (!t) { if (!bag.length) bag = [...D.tips.map(([k, t]) => ({ k, t })), ...S.tipOwn.map(t => ({ k: "Your tip", t }))].filter(x => !S.tipHid.includes(x.t)).sort(() => Math.random() - .5); t = bag.pop() ?? { k: "Fact", t: fact() }; }
  now = t; const b = $("#tip"); b.innerHTML = `${wick}<span>${esc(t.t)}</span>`; b.classList.remove("new"); void b.offsetWidth; b.classList.add("new");
}
export function start() {
  clearInterval(timer); const b = $("#tip"), on = S.tipEvery > 0; b.hidden = !on; document.body.classList.toggle("notip", !on); if (!on) return;
  next(); timer = setInterval(() => { if (!document.hidden && $("#sheet").hidden) next(); }, S.tipEvery * 1000);
  b.onclick = () => { const t = now, kept = S.tipKept.includes(t.t); open(`<div class="says">${wick}</div><h2>${esc(t.k)}</h2><p style="font-size:20px">${esc(t.t)}</p><div class="row" style="margin-top:16px"><button class="btn grow" id="tn" type="button">Another one</button>${kept ? "" : `<button class="btn q" id="tk" type="button">Keep it</button>`}<button class="btn q" id="th" type="button">Don't show again</button></div>`, r => { $("#tn", r).onclick = () => { shut(); next(); b.onclick(); }; $("#tk", r)?.addEventListener("click", () => { S.tipKept.push(t.t); save(); shut(); toast("Kept. Find it under Change the app."); }); $("#th", r).onclick = () => { S.tipHid.push(t.t); save(); shut(); next(); }; }); };
}
