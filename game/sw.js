/* optional: keeps the single game file available with no connection after the first visit */
const C = 'midnight-motel';
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.add(new Request('./', { cache: 'reload' }))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.mode !== 'navigate' || u.origin !== location.origin) return;
  /* show the saved copy at once, refresh it quietly for the next start */
  e.respondWith(caches.open(C).then(async c => { const old = await c.match('./'), net = fetch(e.request).then(r => { if (r.ok) c.put('./', r.clone()); return r; }); if (old) { e.waitUntil(net.catch(() => 0)); return old; } return net; }));
});
