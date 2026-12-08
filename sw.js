/* ==========================================================================
   C.執勤員的工作派遣與休假管制系統 - PWA Service Worker (v1.6.2 - 由 宮驍衛 製作)
   採用「強制繞過舊 HTTP 快取 (no-cache) 網路優先、離線備援」策略：
   確保每次上傳新版至 GitHub Pages 後，手機與電腦皆立即取得最新程式與樣式！
   ========================================================================== */

const CACHE_NAME = "drone-dispatch-pwa-v1.6.2";
const ASSETS = [
  "./",
  "./index.html",
  "./manifest.json?v=1.6.2",
  "./styles.css?v=1.6.2",
  "./data.js?v=1.6.2",
  "./canvas-export.js?v=1.6.2",
  "./app.js?v=1.6.2",
  "./apple-touch-icon.png",
  "./icon-192.png",
  "./icon-512.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.map((k) => {
          if (k !== CACHE_NAME) return caches.delete(k);
        })
      )
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;

  event.respondWith(
    fetch(new Request(event.request, { cache: "no-cache" }))
      .then((networkResp) => {
        if (networkResp && networkResp.status === 200) {
          const respClone = networkResp.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, respClone));
        }
        return networkResp;
      })
      .catch(() =>
        caches
          .match(event.request, { ignoreSearch: true })
          .then((cached) => cached || caches.match("./index.html"))
      )
  );
});
