const CACHE_NAME = "fayda-v514";
const CDN_CACHE = "fayda-cdn-v1";
const ASSETS = [
  "./",
  "./index.html",
  "./app.js",
  "./i18n.js",
  "./shell.js",
  "./fayda-bridge.js",
  "./fayda_staging_buffer.json",
  "./star_watermark_v411.png"
];

self.addEventListener("install", (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE_NAME).then((c) => c.addAll(ASSETS).catch(() => {})));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME && k !== CDN_CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  const url = e.request.url || "";
  const isImmutableCdn =
    url.startsWith("https://cdn.jsdelivr.net/") ||
    url.startsWith("https://cdnjs.cloudflare.com/") ||
    url.startsWith("https://unpkg.com/") ||
    url.startsWith("https://fonts.googleapis.com/") ||
    url.startsWith("https://fonts.gstatic.com/");
  if (isImmutableCdn) {
    e.respondWith(
      caches.open(CDN_CACHE).then((c) =>
        c.match(e.request).then((hit) => hit || fetch(e.request).then((res) => {
          if (res && res.ok) c.put(e.request, res.clone()).catch(() => {});
          return res;
        }))
      )
    );
    return;
  }
  e.respondWith(
    fetch(e.request).then((res) => {
      if (res && res.ok) {
        const copy = res.clone();
        caches.open(CACHE_NAME).then((c) => c.put(e.request, copy)).catch(() => {});
      }
      return res;
    }).catch(() => caches.match(e.request, { ignoreSearch: true }))
  );
});
