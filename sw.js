// Legt den Öffner auf dem Gerät ab, damit er ohne Internet startet. Enthält und speichert kein Unterrichtsmaterial.
// Immer zuerst die abgelegte Fassung (startet auch bei schlechtem WLAN sofort), neue Fassung im Hintergrund holen.
var LAGER = 'abo-oeffner-1';
var SEITE = new URL('./', self.location).href;
function holen() {
  return fetch(SEITE, { cache: 'no-cache' }).then(function (r) {
    if (!r.ok || r.redirected) throw new Error('Antwort ' + r.status);
    return r.clone().text().then(function (t) {   // Anmeldeseiten o. Ä. nie ablegen
      if (t.indexOf('abo:blaetter') < 0) throw new Error('fremde Seite');
      return caches.open(LAGER).then(function (c) { return c.put(SEITE, r.clone()); }).then(function () { return r; });
    });
  });
}
self.addEventListener('install', function (e) { e.waitUntil(holen().then(function () { return self.skipWaiting(); })); });
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k.indexOf('abo-oeffner-') === 0 && k !== LAGER; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  if (e.request.mode !== 'navigate') return;
  var neu = holen();
  e.waitUntil(neu.catch(function () {}));
  e.respondWith(caches.match(SEITE).then(function (alt) { return alt || neu.catch(function () { return fetch(e.request); }); }));
});
