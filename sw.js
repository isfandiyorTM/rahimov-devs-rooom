// Lets the game open without internet. The first visit saves the game's files; later visits
// open from that copy straight away and fetch fresh copies in the background, so a new version
// shows on the visit after it is pushed. The leaderboard always goes to the network.
const CACHE = 'bell-v1';
const FILES = ['./', 'index.html', 'css/style.css', 'js/lang.js', 'js/game.js', 'sites.js', 'assets.js',
  'vendor/three.module.min.js', 'vendor/three.core.min.js', 'vendor/jsm/utils/BufferGeometryUtils.js',
  'vendor/jsm/geometries/RoundedBoxGeometry.js', 'vendor/jsm/environments/RoomEnvironment.js',
  'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];
const FONTS = /^https:\/\/fonts\.(googleapis|gstatic)\.com\//;

self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys()
  .then(keys => Promise.all(keys.filter(k => k.startsWith('bell-') && k !== CACHE).map(k => caches.delete(k))))
  .then(() => self.clients.claim())));

self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET') return;
  const own = url.origin === location.origin;
  if (!own && !FONTS.test(req.url)) return; // the leaderboard and anything else: straight to the network
  e.respondWith(caches.open(CACHE).then(async c => {
    // a page visit is answered with the saved index.html; the address may carry ?query or #hash
    const key = req.mode === 'navigate' ? new URL('index.html', self.registration.scope).href : req;
    const saved = await c.match(key, { ignoreSearch: req.mode === 'navigate' });
    const fresh = fetch(req).then(r => { if (r.ok || r.type === 'opaque') c.put(key, r.clone()); return r; });
    if (saved) { e.waitUntil(fresh.catch(() => {})); return saved; }
    return fresh;
  }));
});
