// Offline support: network first (so updates always show), with the last copy as a fallback when offline.
// Files are always re-checked with the server (cache: 'no-cache'), so a new version shows on the next load
// instead of after GitHub Pages' 10-minute browser cache runs out.
// On a very slow connection we do not wait forever: after SLOW ms the saved copy is used, and the fresh file
// still goes into the cache for next time.
const CACHE = 'rfl-v6';
const SLOW = 3000;
self.addEventListener('install', (e) => { self.skipWaiting(); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('rfl-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
const cached = (req) => caches.match(req, { ignoreSearch: true }).then((hit) => hit || (req.mode === 'navigate' ? caches.match('./', { ignoreSearch: true }) : undefined));
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const same = url.origin === self.location.origin;
  if (!same) return; // only this site's own files are cached (the leaderboard is never cached)
  const net = (req.mode === 'navigate' ? fetch(req) : fetch(req.url, { cache: 'no-cache', credentials: 'same-origin' })).then((res) => {
    if (res && res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
    return res;
  });
  e.waitUntil(net.catch(() => {}));
  e.respondWith(new Promise((resolve) => {
    let done = false;
    const give = (r) => { if (!done && r) { done = true; resolve(r); } };
    const timer = setTimeout(() => cached(req).then(give), SLOW);
    net.then((r) => { clearTimeout(timer); give(r); })
      .catch(() => { clearTimeout(timer); cached(req).then((hit) => { give(hit); if (!done) { done = true; resolve(Response.error()); } }); });
  }));
});
