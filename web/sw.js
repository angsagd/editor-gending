/* GND Bali — service worker (PWA).
 * Semua berkas aplikasi (halaman, skrip, glyph, dan sampel suara, ±7,5 MB) disimpan di cache saat
 * dipasang, sehingga editor bisa dipakai tanpa internet.
 *  - index.html, app.js, style.css, manifest: jaringan dulu (pembaruan langsung terpakai), cache bila luring.
 *  - assets/: cache dulu. NAIKKAN VERSION setiap kali glyph/suara/ikon diganti.
 *  - share.php: selalu dari jaringan, tidak di-cache.
 *  - download/: tidak pernah di-cache (berkas installer desktop berukuran besar).
 */
const VERSION = 'gnd-2026-12-24-1';

const CORE = ['./', 'index.html', 'app.js', 'style.css', 'manifest.webmanifest', 'version.json'];
const ICONS = ['icon-192', 'icon-512', 'maskable-192', 'maskable-512', 'apple-touch-icon', 'favicon-32']
  .map((n) => `assets/icons/${n}.png`).concat('assets/favicon.ico');
const NAMES = { a: 'dang', i: 'ding', o: 'dong', e: 'deng', u: 'dung', w: 'deung', y: 'daing' };
const GLYPHS = Object.values(NAMES)
  .flatMap((n) => ['B1', '', 'A1'].flatMap((o) => [`${n}${o}`, `${n}${o}p`]))
  .concat('spasi', 'spasip')
  .map((g) => `assets/glyph/${g}.png`);
const TONES = { pelog: 'ioeua', slendro: 'ioeua', gambangan: 'ioewuay' };
const AUDIO = ['gangsa', 'jublag'].flatMap((inst) => Object.entries(TONES).flatMap(([laras, tones]) =>
  [...tones].flatMap((n) => [1, 2, 3, 4, 5].map((o) => `assets/audio/${inst}/${laras}/${n}${o}.m4a`))));
const PRECACHE = [...CORE, ...ICONS, ...GLYPHS, ...AUDIO];

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const cache = await caches.open(VERSION);
    // satu per satu dengan cache:'reload' agar tidak mengambil salinan lama dari cache HTTP
    await Promise.all(PRECACHE.map(async (url) => {
      const res = await fetch(new Request(url, { cache: 'reload' }));
      if (!res.ok) throw new Error(`${url}: ${res.status}`);
      await cache.put(url, res);
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== VERSION) await caches.delete(k);
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  const path = url.pathname.slice(new URL(self.registration.scope).pathname.length);
  if (path.startsWith('download/') || path === 'share.php') return;   // langsung dari jaringan

  if (path.startsWith('assets/')) {
    e.respondWith((async () => {
      const hit = await caches.match(req, { ignoreSearch: true });
      if (hit) return hit;
      const res = await fetch(req);
      if (res.ok) (await caches.open(VERSION)).put(req, res.clone());
      return res;
    })());
    return;
  }

  e.respondWith((async () => {
    try {
      // no-cache: selalu tanya server, karena hosting memberi app.js/style.css max-age 30 hari
      const res = await fetch(req, { cache: req.cache === 'default' ? 'no-cache' : req.cache });
      if (res.ok && (req.mode === 'navigate' || CORE.includes(path))) {
        // disimpan tanpa ?v= agar tiap berkas hanya punya satu salinan
        (await caches.open(VERSION)).put(req.mode === 'navigate' ? './' : path, res.clone());
      }
      return res;
    } catch (err) {
      const hit = await caches.match(req.mode === 'navigate' ? './' : req, { ignoreSearch: true });
      if (hit) return hit;
      throw err;
    }
  })());
});
