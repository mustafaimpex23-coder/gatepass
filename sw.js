// Mustafa Impex Gate Pass: lets the app install on the home screen, open fast,
// and receive a PO shared from WhatsApp or Files (Android: Share → Gate Pass).
// Pages always come fresh from the internet when online, so updates show straight away.
const CACHE = 'gatepass-v2';
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(['/', '/manifest.webmanifest', '/icon-192.png'])).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && k !== 'gatepass-share').map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  // a shared PO: keep the files for the page, then open the app to read them
  if (e.request.method === 'POST' && url.pathname === '/share-target') {
    e.respondWith((async () => {
      const form = await e.request.formData();
      const files = form.getAll('po').filter(f => f && typeof f !== 'string');
      const c = await caches.open('gatepass-share');
      for (const k of await c.keys()) await c.delete(k);
      for (let i = 0; i < files.length; i++) {
        await c.put('/shared/' + i, new Response(files[i], { headers: { 'Content-Type': files[i].type || 'application/octet-stream', 'X-Name': encodeURIComponent(files[i].name || 'po-' + i) } }));
      }
      return Response.redirect('/?shared=' + files.length, 303);
    })());
    return;
  }
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => {
    const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); return r;
  }).catch(() => caches.match(e.request).then(r => r || caches.match('/'))));
});
