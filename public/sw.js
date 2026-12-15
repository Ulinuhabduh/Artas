const CACHE = "artas-v1";
const STATIC_ASSETS = [
  "/manifest.json",
  "/logo-artas.png",
  "/icon-192.png",
  "/icon-512.png",
  "/icon-maskable-512.png",
  "/apple-icon.png",
];

self.addEventListener("install", (e) => {
  self.skipWaiting();
  e.waitUntil(
    caches.open(CACHE).then((c) => c.addAll(STATIC_ASSETS)).catch(() => {})
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.map((k) => {
            if (k !== CACHE) {
              return caches.delete(k);
            }
          })
        )
      )
      .then(() => self.clients.claim())
      .then(async () => {
        try {
          const clients = await self.clients.matchAll({ type: "window" });
          for (const client of clients) {
            if (client.url && "navigate" in client) {
              client.navigate(client.url);
            }
          }
        } catch {
          // Abaikan jika tidak didukung
        }
      })
  );
});

self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;

  const url = new URL(e.request.url);

  // Abaikan request internal dev Next.js / Turbopack / HMR
  if (
    url.pathname.includes("_next/webpack-hmr") ||
    url.pathname.includes("__turbopack__") ||
    url.pathname.includes("_next/static/development")
  ) {
    return;
  }

  // 1. Permintaan Dokumen / Navigasi Halaman (HTML): SELALU NETWORK FIRST
  // Ini memastikan HTML terbaru dari server selalu dimuat, tidak pernah terjebak di cache usang.
  if (e.request.mode === "navigate") {
    e.respondWith(
      fetch(e.request)
        .then((response) => {
          if (response && response.status === 200) {
            const clone = response.clone();
            caches.open(CACHE).then((cache) => cache.put(e.request, clone));
          }
          return response;
        })
        .catch(async () => {
          const hit = await caches.match(e.request);
          if (hit) return hit;
          const fallback = await caches.match("/");
          if (fallback) return fallback;
          return new Response("Aplikasi offline.", {
            status: 503,
            headers: { "Content-Type": "text/plain; charset=utf-8" },
          });
        })
    );
    return;
  }

  // 2. Aset Statis (JS, CSS, Gambar): Network First dengan fallback cache
  e.respondWith(
    fetch(e.request)
      .then((response) => {
        if (response && response.status === 200) {
          const clone = response.clone();
          caches.open(CACHE).then((cache) => cache.put(e.request, clone));
        }
        return response;
      })
      .catch(async () => {
        const hit = await caches.match(e.request);
        return hit || Response.error();
      })
  );
});
