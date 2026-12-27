import { load } from "./data.js";
import { $, $$, ic, toast } from "./ui.js";
import * as pages from "./pages.js";
import look, { setGroup } from "./look.js";
import map from "./map.js";
import * as tips from "./tips.js";
const TABS = [["home", "Home"], ["look", "Look up"], ["map", "Map"], ["build", "Build"], ["plan", "Plan"]];
const page = $("#page"); let off = null, seq = 0;
$("#tabs").innerHTML = TABS.map(([h, n]) => `<button type="button" data-h="${h}">${ic(h)}<span>${n}</span></button>`).join("");
$$("#tabs button").forEach(b => b.onclick = () => { if (location.hash === "#" + b.dataset.h) page.scrollTo({ top: 0, behavior: "smooth" }); else location.hash = b.dataset.h; });
async function route() {
  let h = location.hash.slice(1) || "home"; const mine = ++seq; try { off?.(); } catch (e) { console.error(e); } off = null; page.classList.remove("full"); page.innerHTML = ""; page.scrollTop = 0;
  if (h === "blocks") { setGroup(1); h = "look"; }
  const run = { home: pages.home, plan: pages.plan, journey: pages.journey, people: pages.people, comfort: pages.comfort, notes: pages.notes, look, map, build: async p => { const m = await import("./build.js"); return mine === seq ? m.default(p) : null; }, skills: async p => { const m = await import("./skills.js"); return mine === seq ? m.default(p) : null; } }[h] ?? pages.home;
  $$("#tabs button").forEach(b => b.dataset.h === h ? b.setAttribute("aria-current", "page") : b.removeAttribute("aria-current"));
  const r = await run(page); if (mine === seq) off = typeof r === "function" ? r : null; else typeof r === "function" && r();
}
try { await load(); addEventListener("hashchange", route); await route(); tips.start(); }
catch (e) { console.error(e); page.innerHTML = `<div class="wrap"><h1>The book would not open</h1><p>Its data did not load. If this is the first time you open it, connect to the internet once, then try again.</p><button class="btn" type="button" id="re">Try again</button></div>`; $("#re").onclick = () => location.reload(); }
if ("serviceWorker" in navigator) try {
  const had = !!navigator.serviceWorker.controller, r = await navigator.serviceWorker.register("sw.js");
  const ready = w => w.addEventListener("statechange", () => { if (w.state === "installed" && had) toast("A new version is ready", "Use it", () => w.postMessage("go")); if (w.state === "activated" && !had) toast("Saved for offline use"); });
  r.installing && ready(r.installing); r.addEventListener("updatefound", () => ready(r.installing)); if (r.waiting && had) toast("A new version is ready", "Use it", () => r.waiting.postMessage("go"));
  let once = false; navigator.serviceWorker.addEventListener("controllerchange", () => { if (had && !once) { once = true; location.reload(); } });
  navigator.storage?.persist?.();
} catch { /* previews and plain file viewing have no offline mode */ }
