/* Service worker SPKRT Maluku — cache aplikasi & data agar bisa dibuka offline. */
const VERSION = 'spkrt-20261220-0318';
const SHELL = ['./', 'index.html', 'manifest.webmanifest', 'config.js',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png', 'icons/apple-touch-icon.png', 'icons/favicon-32.png',
  'data/app.json', 'data/kualitas.json', 'data/poin.json'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(
    keys.filter(k => k !== VERSION && k !== 'spkrt-data' && k !== 'spkrt-fonts').map(k => caches.delete(k))
  )).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (/script\.google\.com|googleusercontent\.com/.test(url.host)) return;        // sinkronisasi Apps Script diurus aplikasi
  if (/fonts\.(googleapis|gstatic)\.com/.test(url.host)) {                          // font: simpan saat pertama dipakai
    e.respondWith(caches.open('spkrt-fonts').then(c => c.match(req).then(hit => hit || fetch(req).then(r => { c.put(req, r.clone()); return r; }).catch(() => hit))));
    return;
  }
  if (url.origin !== location.origin) return;
  e.respondWith(caches.open(VERSION).then(async c => {
    const hit = await c.match(req, { ignoreSearch: true });
    const net = fetch(req).then(r => { if (r && r.ok) c.put(req, r.clone()); return r; }).catch(() => null);
    if (hit) { e.waitUntil(net); return hit; }                                          // cepat dari cache, perbarui di latar belakang
    const r = await net;
    if (r) return r;
    if (req.mode === 'navigate') return (await c.match('index.html')) || Response.error();
    return Response.error();
  }));
});
