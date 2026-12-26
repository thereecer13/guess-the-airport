/* Offline support. Bump VERSION when you change the game files. */
var VERSION = 'v10';
var SHELL = 'gta-shell-' + VERSION;
var PHOTOS = 'gta-photos-2';
var FILES = ['./', 'index.html', 'style.css', 'game.js', 'airports.js', 'manifest.webmanifest', 'icons/icon-192.png'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(SHELL).then(function (c) { return c.addAll(FILES); }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== SHELL && k !== PHOTOS; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

/* The page sends the photo list so every photo is saved for offline play. */
self.addEventListener('message', function (e) {
  var list = e.data && e.data.cachePhotos;
  if (!list) return;
  e.waitUntil(caches.open(PHOTOS).then(function (c) {
    return list.reduce(function (p, url) {
      return p.then(function () {
        return c.match(url).then(function (hit) { return hit || c.add(url).catch(function () {}); });
      });
    }, Promise.resolve());
  }));
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  if (req.url.indexOf('/photos/') >= 0) {
    // Photos never change: use the saved copy first.
    e.respondWith(caches.open(PHOTOS).then(function (c) {
      return c.match(req).then(function (hit) {
        return hit || fetch(req).then(function (res) { if (res.ok) c.put(req, res.clone()); return res; });
      });
    }));
  } else {
    // Game files: try the network first so updates show up, fall back to the saved copy.
    // 'no-cache' makes the browser check with the server instead of trusting its own old copy.
    e.respondWith(fetch(req.url, { cache: 'no-cache' }).then(function (res) {
      if (res.ok) { var copy = res.clone(); caches.open(SHELL).then(function (c) { c.put(req, copy); }); }
      return res;
    }).catch(function () { return caches.match(req, { ignoreSearch: true }); }));
  }
});
