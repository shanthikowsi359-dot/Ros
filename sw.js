/* RISHI service worker: network-first app shell (updates arrive instantly), offline fallback from cache. */
const CACHE = "rishi-shell-v3.7.0";
const SHELL = ["./", "./index.html", "./logo.png", "./icon-192.png", "./icon-512.png", "./manifest.webmanifest"];
self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL).catch(() => {})).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.hostname.endsWith("supabase.co")) return; // never cache API / storage
  const sameOrigin = url.origin === location.origin;
  const lib = /cdn\.jsdelivr\.net|cdnjs\.cloudflare\.com|fonts\.(googleapis|gstatic)\.com/.test(url.hostname);
  if (!sameOrigin && !lib) return;
  e.respondWith((async () => {
    try {
      const fresh = await fetch(req, sameOrigin ? { cache: "no-store" } : undefined);
      if (fresh && (fresh.ok || fresh.type === "opaque")) { const c = await caches.open(CACHE); c.put(req, fresh.clone()); }
      return fresh;
    } catch (err) {
      const hit = await caches.match(req, { ignoreSearch: true });
      if (hit) return hit;
      if (req.mode === "navigate") { const idx = await caches.match("./index.html"); if (idx) return idx; }
      throw err;
    }
  })());
});
