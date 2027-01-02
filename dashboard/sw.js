// متابعة رفيق الذكر — service worker
// الأيقونات متخزنة .b64 (النشر نصي بس) وبتتفك هنا عند الطلب.
const CACHE = 'rafiq-dashboard-v1';
self.addEventListener('install', e => { self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks =>
    Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))
  ).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  const m = url.pathname.match(/\/(icon-192|icon-512|apple-touch-icon)\.png$/);
  if (m && url.origin === location.origin) {
    e.respondWith((async () => {
      const cache = await caches.open(CACHE);
      const hit = await cache.match(e.request);
      if (hit) return hit;
      const res = await fetch(m[1] + '.png.b64');
      const b64 = (await res.text()).trim();
      const bin = atob(b64);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      const out = new Response(bytes, { headers: { 'Content-Type': 'image/png' } });
      cache.put(e.request, out.clone());
      return out;
    })());
    return;
  }
  if (e.request.mode === 'navigate') {
    e.respondWith(fetch(e.request).then(res => {
      const copy = res.clone();
      caches.open(CACHE).then(c => c.put('index.html', copy));
      return res;
    }).catch(() => caches.match('index.html')));
  }
});
