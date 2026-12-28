// Life OS – works offline. The version below changes automatically on every build (scripts/build-dist.ps1).
const VERSION = 'lifeos-dev';
const SHELL = ['./', 'index.html', 'styles.css', 'config.js', 'manifest.webmanifest', 'icon.png', 'icon-192.png', 'icon-512.png',
  'js/lang.js', 'js/pl.js', 'js/pldemo.js', 'js/core.js', 'js/tasks.js', 'js/focus.js', 'js/home.js', 'js/goals.js', 'js/body.js', 'js/money.js', 'js/journal.js', 'js/vault.js', 'js/sync.js', 'js/settings.js', 'js/extra.js', 'js/timetable.js', 'js/days.js', 'js/draw.js', 'js/pair.js', 'js/half.js', 'js/calendar.js', 'js/review.js', 'js/plan.js', 'js/study.js', 'js/backup.js', 'js/push.js', 'js/touch.js', 'js/music.js', 'js/audio.js', 'js/zen.js', 'js/play.js', 'js/win.js', 'js/bg.js', 'js/demo.js', 'js/main.js'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  // sync library and fonts from CDNs: keep a copy so the app also starts offline
  if (['cdn.jsdelivr.net', 'fonts.googleapis.com', 'fonts.gstatic.com'].includes(url.hostname)) {
    e.respondWith(caches.open(VERSION).then(async c => (await c.match(e.request)) || fetch(e.request).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; })));
    return;
  }
  if (url.origin !== location.origin) return; // data requests always go to the network
  if (url.pathname.endsWith('version.json')) return;
  // network first (fresh version), cached copy only when offline
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(r => { if (r.ok) { const copy = r.clone(); caches.open(VERSION).then(c => c.put(e.request, copy)); } return r; })
    .catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('index.html'))));
});

// ---------- push: messages from the server while the app is closed ----------
self.addEventListener('push', e => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch (x) {}
  e.waitUntil(self.registration.showNotification(d.title || 'Life OS', { body: d.body || '', tag: d.tag || 'lifeos', icon: 'icon-192.png', badge: 'icon-192.png', data: { url: d.url || './#today' } }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close(); const u = (e.notification.data && e.notification.data.url) || './#today', h = u.split('#')[1] || 'today';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(l => { const c = l.find(x => new URL(x.url).pathname.startsWith(new URL(self.registration.scope).pathname)); if (c) { c.postMessage({ go: h }); return c.focus(); } return self.clients.openWindow('./#' + h); }));
});
