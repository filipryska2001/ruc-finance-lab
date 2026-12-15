// Offline support: network first (so updates always show), with the last copy as a fallback when offline.
// Files are always re-checked with the server (cache: 'no-cache'), so a new version shows on the next load
// instead of after GitHub Pages' 10-minute browser cache runs out.
// On a very slow connection we do not wait forever: after SLOW ms the saved copy is used, and the fresh file
// still goes into the cache for next time.
// Only one copy of each file is kept (saved without its ?v= part), so an old copy can never come back:
// before, every version piled up and the oldest one won, which once gave the new spreadsheet the
// stylesheet from before its ribbon existed. While online, a slow load only uses a saved copy of the
// exact same version; a different version is used only when the network fails (offline).
const CACHE = 'rfl-v7';
const SLOW = 3000;
self.addEventListener('install', (e) => { self.skipWaiting(); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('rfl-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
const key = (req) => { const u = new URL(req.url); u.search = ''; u.hash = ''; return u.href; };
// exact: only the same version (same ?v=) counts. Not exact: the last saved copy of the file, any version.
const cached = (req, exact) => caches.open(CACHE).then((c) => c.match(key(req)).then((hit) => {
  if (hit && exact && hit.headers.get('x-sw-v') !== new URL(req.url).search) hit = undefined;
  return hit || (req.mode === 'navigate' ? c.match(key(new Request('./'))) : undefined);
}));
const save = (req, res) => {
  const h = new Headers(res.headers); h.set('x-sw-v', new URL(req.url).search);
  return res.blob().then((b) => caches.open(CACHE).then((c) => c.put(key(req), new Response(b, { status: res.status, statusText: res.statusText, headers: h }))));
};
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const same = url.origin === self.location.origin;
  if (!same) return; // only this site's own files are cached (the leaderboard is never cached)
  const net = (req.mode === 'navigate' ? fetch(req) : fetch(req.url, { cache: 'no-cache', credentials: 'same-origin' })).then((res) => {
    if (res && res.ok && res.type === 'basic') e.waitUntil(save(req, res.clone()).catch(() => {}));
    return res;
  });
  e.waitUntil(net.catch(() => {}));
  e.respondWith(new Promise((resolve) => {
    let done = false;
    const give = (r) => { if (!done && r) { done = true; resolve(r); } };
    const timer = setTimeout(() => cached(req, true).then(give), SLOW);
    net.then((r) => { clearTimeout(timer); give(r); })
      .catch(() => { clearTimeout(timer); cached(req, false).then((hit) => { give(hit); if (!done) { done = true; resolve(Response.error()); } }); });
  }));
});
