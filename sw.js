const CACHE = "fitness-journey-v3";
const ASSETS = ["./", "./index.html", "./styles.css", "./app.js", "./db.js", "./utils.js",
  "./exercises.js", "./coach.js", "./nutrition.js", "./body.js", "./icon.svg", "./manifest.webmanifest"];

self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys
    .filter(key => key.startsWith("fitness-journey-") && key !== CACHE)
    .map(key => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", event => {
  const url = new URL(event.request.url);
  url.hash = "";
  if (event.request.method !== "GET" || url.origin !== self.location.origin ||
      !ASSETS.some(asset => new URL(asset, self.registration.scope).href === url.href)) return;
  event.respondWith((async () => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3000);
    try {
      const response = await fetch(event.request, { signal: controller.signal });
      if (response.ok) {
        const cache = await caches.open(CACHE);
        await cache.put(event.request, response.clone());
      }
      return response;
    } catch (error) {
      const cached = await caches.match(event.request);
      if (cached) return cached;
      console.error("Offline app file unavailable", url.href, error);
      return new Response("This app file is not available offline yet. Reconnect and reload once.", { status: 503 });
    } finally {
      clearTimeout(timeout);
    }
  })());
});
