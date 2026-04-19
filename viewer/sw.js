// Minimal service worker: cache static shell so the PWA opens fast offline.
// Does NOT cache GitHub API (always fresh).

const CACHE = "kiduki-shell-v1";
const SHELL = [
  "./",
  "./index.html",
  "./styles.css",
  "./app.js",
  "./settings.html",
  "./manifest.webmanifest",
];

self.addEventListener("install", (ev) => {
  ev.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).catch(() => {}));
  self.skipWaiting();
});

self.addEventListener("activate", (ev) => {
  ev.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (ev) => {
  const url = new URL(ev.request.url);
  if (url.origin === location.origin) {
    ev.respondWith(
      caches.match(ev.request).then((hit) => hit || fetch(ev.request))
    );
  }
});
