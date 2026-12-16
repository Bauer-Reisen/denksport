// Offline-Speicher für Denksport. Zuerst das Netz fragen (damit Updates ankommen),
// ohne Netz die gespeicherte Kopie nehmen.
const VERSION = '1.1.3';
const CACHE = 'denksport-' + VERSION;
const DATEIEN = [
  './', 'index.html', 'manifest.webmanifest', 'css/app.css',
  'js/app.js', 'js/ui.js', 'js/logik.js', 'js/speicher.js', 'js/uebungen.js',
  'js/daten/deutschland.js', 'js/daten/deutschland-teil2.js', 'js/daten/raetsel.js', 'js/daten/raetsel-teil1.js',
  'js/daten/raetsel-teil2.js', 'js/daten/bewegung.js', 'js/daten/knobel.js',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png',
];

self.addEventListener('install', ev => {
  ev.waitUntil(caches.open(CACHE).then(c => c.addAll(DATEIEN.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', ev => {
  ev.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith('denksport-') && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', ev => {
  const req = ev.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  ev.respondWith((async () => {
    const cache = await caches.open(CACHE);
    // no-cache: beim Server nachfragen, ob es eine neuere Fassung gibt (sonst hält der Browser bis zu 10 Minuten die alte)
    const netz = fetch(req, { cache: 'no-cache' }).then(async res => {
      if (res.ok && res.type === 'basic') await cache.put(req, res.clone());
      return res;
    });
    ev.waitUntil(netz.catch(() => {}));
    const zeit = new Promise(r => setTimeout(r, req.mode === 'navigate' ? 3000 : 1500, null));
    try { const res = await Promise.race([netz, zeit]); if (res) return res; } catch { /* offline */ }
    const kopie = await cache.match(req, { ignoreSearch: req.mode === 'navigate' });
    return kopie || netz;
  })());
});
