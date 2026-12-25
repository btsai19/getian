/* 每次改版都要換這個版本號，手機才會拿到新的檔案 */
const V = 'getian-v3';
const FILES = ['./', 'style.css', 'app.js', 'manifest.webmanifest',
  ...['text', 'clock', 'day', 'store', 'camera', 'sound', 'gl', 'film', 'bag', 'pickup', 'bath', 'stamp', 'save', 'album', 'mark', 'opening', 'guide', 'settings', 'backup', 'test'].map(n => `js/${n}.js`),
  ...['cam', 'noflash', 'shut', 'wheel', 'count', 'film', 'flip', 'flash', 'album', 'desk', 'front', 'back', 'strip', 'whole', 'paper', 'gloss', 'shade', 'tray'].map(n => `img/${n}.webp`),
  'img/icon-180.png', 'img/icon-192.png', 'img/icon-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('getian-') && n !== V).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const key = e.request.mode === 'navigate' ? new URL('./', self.registration.scope).href : e.request;
  e.respondWith(caches.open(V).then(c => c.match(key, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
