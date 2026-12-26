// Lets the app open with no signal in the gym. Pages come from the network first, so
// a new version always wins when you're online; hashed assets never change, so cache them.
const CACHE = "workout-v2";
self.addEventListener("install", (e) => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    const res = await fetch("/", { cache: "no-store" });
    const html = await res.clone().text();
    await c.put("/", res);
    const files = [...html.matchAll(/(?:src|href)="(\/[^"]+)"/g)].map((m) => m[1]);
    await Promise.all(files.map((f) => c.add(f).catch(() => {})));
    self.skipWaiting();
  })());
});
self.addEventListener("activate", (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin) return;
  const keep = (r) => { if (r.ok) { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(e.request.mode === "navigate" ? "/" : e.request, copy)); } return r; };
  if (e.request.mode === "navigate") e.respondWith(fetch(e.request).then(keep).catch(() => caches.match("/")));
  else if (u.pathname.startsWith("/assets/")) e.respondWith(caches.match(e.request).then((r) => r || fetch(e.request).then(keep)));
});
