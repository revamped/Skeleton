/*
 * Offline support: the app's own files are cached on first visit and served cache-first, refreshed in the
 * background. Map, routing and VIN requests always go to the network (they need live data).
 * Bump CACHE when the file list changes.
 */
var CACHE = 'appraiser-v4';
var APP = ['./', 'index.html', 'manifest.webmanifest', 'css/app.css',
  'js/config.js', 'js/data/checklists.js', 'js/data/gotchas.js', 'js/data/dtc.js', 'js/obd.js', 'js/shield.js', 'js/vin.js', 'js/route.js', 'js/score.js', 'js/store.js', 'js/market.js', 'js/pass.js', 'js/ui.js', 'js/app.js',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png', 'icons/apple-touch-icon.png', 'icons/favicon.png'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(APP); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  var key = req.mode === 'navigate' ? 'index.html' : req;
  e.respondWith(caches.open(CACHE).then(function (c) {
    return c.match(key, { ignoreSearch: true }).then(function (hit) {
      var fresh = fetch(req, { cache: 'no-cache' }).then(function (res) {
        if (res.ok && res.type === 'basic') c.put(key, res.clone());
        return res;
      });
      if (hit) { e.waitUntil(fresh.catch(function () {})); return hit; }
      return fresh;
    });
  }));
});
