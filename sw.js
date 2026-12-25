/* ==========================================================================
   C.執勤員的工作派遣與休假管制系統 - PWA Service Worker (v1.9.9 - 由 宮驍衛 製作)
   採用「網路優先＋2.5秒弱網逾時備援」策略：
   有良好網路時立即更新最新版；飛場無訊號或弱網時快速切換離線快取不卡頓！
   ========================================================================== */

const CACHE_NAME = "drone-dispatch-pwa-v1.9.9";
const ASSETS = [
  "./",
  "./index.html",
  "./manifest.json?v=1.9.9",
  "./styles.css?v=1.9.9",
  "./data.js?v=1.9.9",
  "./canvas-export.js?v=1.9.9",
  "./app.js?v=1.9.9",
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

  const networkPromise = fetch(new Request(event.request, { cache: "no-cache" })).then((networkResp) => {
    if (networkResp && networkResp.status === 200) {
      const respClone = networkResp.clone();
      caches.open(CACHE_NAME).then((cache) => cache.put(event.request, respClone));
    }
    return networkResp;
  });

  const timeoutPromise = new Promise((_, reject) => {
    setTimeout(() => reject(new Error("network-timeout")), 2500);
  });

  event.respondWith(
    Promise.race([networkPromise, timeoutPromise]).catch(() =>
      caches
        .match(event.request, { ignoreSearch: true })
        .then((cached) => cached || networkPromise.catch(() => caches.match("./index.html")))
    )
  );
});
