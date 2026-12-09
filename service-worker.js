// ── service-worker.js: オフラインキャッシュ ─────────────────────────────
const CACHE_NAME    = "gomi-app-v1";
const CACHE_VERSION = 1;

// キャッシュするリソース一覧
const PRECACHE_URLS = [
  "./index.html",
  "./manifest.json",
  "./data/waste.js",
  "./data/municipalities.js",
  "./js/utils.js",
  "./js/search.js",
  "./js/ui.js",
  "./js/region.js",
  "./js/calendar.js",
  "./js/app.js",
];

// Tailwind CDN はネットワーク優先でキャッシュフォールバック
const CDN_PATTERN = /cdn\.tailwindcss\.com/;

// ── インストール: プリキャッシュ ─────────────────────────────────────────
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(PRECACHE_URLS);
    })
  );
  // 古いSWを待たずに即座にアクティベート
  self.skipWaiting();
});

// ── アクティベート: 古いキャッシュを削除 ─────────────────────────────────
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    )
  );
  self.clients.claim();
});

// ── フェッチ: キャッシュファースト（CDNはネットワークファースト） ───────────
self.addEventListener("fetch", (event) => {
  // GET 以外はスキップ
  if (event.request.method !== "GET") return;

  const url = new URL(event.request.url);

  // Tailwind CDN: ネットワーク優先、失敗時キャッシュ
  if (CDN_PATTERN.test(url.host)) {
    event.respondWith(
      fetch(event.request)
        .then((response) => {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
          return response;
        })
        .catch(() => caches.match(event.request))
    );
    return;
  }

  // ローカルリソース: キャッシュファースト
  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(event.request).then((response) => {
        // 正常レスポンスのみキャッシュ
        if (response && response.status === 200 && response.type === "basic") {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        }
        return response;
      });
    })
  );
});
