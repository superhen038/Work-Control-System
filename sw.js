/* ==========================================================================
   無人機工作派遣管制系統 - PWA Service Worker (單層扁平化架構，GitHub 網頁上傳最方便)
   採用「網路優先、離線快取備援 (Network-First)」策略：
   1. 有網路時自動抓取 GitHub Pages 最新修改版本，測試迭代免刪 App 重裝！
   2. 戶外飛場無訊號時，自動由快取載入完整介面離線操作。
   ========================================================================== */

const CACHE_NAME = "drone-dispatch-pwa-v4";
const ASSETS = [
  "./",
  "./index.html",
  "./manifest.json",
  "./styles.css",
  "./data.js",
  "./canvas-export.js",
  "./app.js",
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
    fetch(event.request)
      .then((networkResp) => {
        if (networkResp && networkResp.status === 200) {
          const respClone = networkResp.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, respClone));
        }
        return networkResp;
      })
      .catch(() => caches.match(event.request).then((cached) => cached || caches.match("./index.html")))
  );
});
