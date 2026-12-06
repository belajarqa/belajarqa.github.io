/* Belajar QA: service worker (dijana oleh _src/build.py, jangan edit sw.js terus).
   - Simpan semua page, CSS, JS dan data supaya website boleh dibuka offline lepas lawatan pertama.
   - Page & data: cuba internet dulu (sentiasa terkini), guna salinan simpanan bila offline.
   - CSS/JS ada ?v=<hash>, jadi salinan simpanan selamat diguna terus.
   - Google Analytics/Tag Manager tak disentuh langsung. */
var CACHE = 'bqa-__VERSION__';
var FONTS = 'bqa-fonts';
var PRECACHE = __PRECACHE__;

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(PRECACHE); }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k.indexOf('bqa-') === 0 && k !== CACHE && k !== FONTS; })
      .map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

function pageKey(url) {
  var p = url.pathname.replace(/\.html$/, '').replace(/\/index$/, '/');
  return p;
}

function networkFirst(req, key, fallback) {
  return fetch(req).then(function (res) {
    if (res && res.ok && res.type === 'basic') {
      var copy = res.clone();
      caches.open(CACHE).then(function (c) { c.put(key, copy); });
    }
    return res;
  }).catch(function () {
    return caches.match(key, { ignoreSearch: true }).then(function (m) { return m || (fallback ? caches.match(fallback) : undefined); })
      .then(function (m) { return m || Response.error(); });
  });
}

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);

  if (url.origin === self.location.origin) {
    if (req.mode === 'navigate') {
      var fb = url.pathname.indexOf('/en/') === 0 ? '/en/' : '/';
      e.respondWith(networkFirst(req, pageKey(url), fb));
      return;
    }
    if (url.pathname.indexOf('/data/') === 0) {
      e.respondWith(networkFirst(req, url.pathname));
      return;
    }
    e.respondWith(caches.match(req).then(function (m) {
      return m || fetch(req).then(function (res) {
        if (res && res.ok && res.type === 'basic') {
          var copy = res.clone();
          caches.open(CACHE).then(function (c) { c.put(req, copy); });
        }
        return res;
      });
    }));
    return;
  }

  /* Font Google: guna simpanan, kemas kini di belakang */
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    e.respondWith(caches.open(FONTS).then(function (c) {
      return c.match(req).then(function (m) {
        var net = fetch(req).then(function (res) { if (res && (res.ok || res.type === 'opaque')) c.put(req, res.clone()); return res; })
          .catch(function () { return m; });
        return m || net;
      });
    }));
  }
});
