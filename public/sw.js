// ── Service Worker（オフラインでも開けるようにする）──────────────────────────
// ・画面（HTML）と API のデータ：まずネットから取り、失敗したら前回の保存分を使う
// ・ビルドしたファイル（/assets/ はファイル名にハッシュが付く）とアイコン：保存分を優先
// ・ログイン情報・利用者のデータ（/api/me /api/auth /api/calendar）は保存しない
// 旧バージョンの問題（古いファイルが残り続ける）を防ぐため、更新時に古い保存分を消す。

const VERSION = "2.0.0";
const SHELL = `gomi-shell-${VERSION}`;
const RUNTIME = `gomi-runtime-${VERSION}`;

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(SHELL).then((c) => c.addAll(["/", "/manifest.webmanifest", "/icons/icon.svg", "/icons/icon-192.png"])));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== SHELL && k !== RUNTIME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

async function networkFirst(request, cacheName, fallbackUrl) {
  const cache = await caches.open(cacheName);
  try {
    const res = await fetch(request);
    if (res.ok) cache.put(fallbackUrl ?? request, res.clone());
    return res;
  } catch (e) {
    const cached = await cache.match(fallbackUrl ?? request);
    if (cached) return cached;
    throw e;
  }
}

async function cacheFirst(request) {
  const cache = await caches.open(RUNTIME);
  const cached = await cache.match(request);
  if (cached) return cached;
  const res = await fetch(request);
  if (res.ok) cache.put(request, res.clone());
  return res;
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  const p = url.pathname;
  if (p.startsWith("/api/me") || p.startsWith("/api/auth") || p.startsWith("/api/calendar")) return;

  if (req.mode === "navigate") {
    event.respondWith(networkFirst(req, SHELL, "/"));
  } else if (p.startsWith("/api/")) {
    event.respondWith(networkFirst(req, RUNTIME));
  } else if (p.startsWith("/assets/") || p.startsWith("/icons/")) {
    event.respondWith(cacheFirst(req));
  }
});
