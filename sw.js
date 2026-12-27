// Saves the whole app on the phone, so it opens with no signal.
// The deploy job replaces "dev" with the commit id, which is how phones notice a new version.
const VERSION = "dev", CACHE = "emberbook-" + VERSION;
self.addEventListener("install", e => e.waitUntil((async () => {
  const files = await (await fetch("files.json", { cache: "no-store" })).json(), c = await caches.open(CACHE);
  await c.addAll(files.map(f => new Request(f, { cache: "reload" })));
})()));
self.addEventListener("activate", e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith("emberbook-") && k !== CACHE) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener("message", e => { if (e.data === "go") self.skipWaiting(); });
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url); if (e.request.method !== "GET" || u.origin !== location.origin || !u.href.startsWith(self.registration.scope)) return;
  e.respondWith((async () => { const c = await caches.open(CACHE); return (await c.match(e.request, { ignoreSearch: true })) ?? (e.request.mode === "navigate" ? await c.match("./") : null) ?? fetch(e.request); })());
});
