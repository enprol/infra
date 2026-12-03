/* ENPROL — Ficha de Campo: service worker.
   Guarda a página no celular para ela abrir e funcionar SEM internet.
   Estratégia: network-first para a própria página (pega versão nova quando
   há sinal), com cache como reserva. Nada é enviado para lugar nenhum. */
var CACHE = 'enprol-campo-social-v1';
// 03/12/2026: lista de municípios do IBGE (UF → município) também fica no celular
var ARQS  = ['campo-social.html', 'campo-social.webmanifest', './', 'dados/municipios-ibge.js'];

self.addEventListener('install', function (e) {
  self.skipWaiting();
  e.waitUntil(
    caches.open(CACHE).then(function (c) {
      return Promise.all(ARQS.map(function (u) {
        return c.add(new Request(u, { cache: 'reload' })).catch(function () {});
      }));
    })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (ks) {
      return Promise.all(ks.map(function (k) { return k === CACHE ? null : caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  e.respondWith(
    fetch(req).then(function (res) {
      if (res && res.ok) {
        var copia = res.clone();
        caches.open(CACHE).then(function (c) { c.put(req, copia); });
      }
      return res;
    }).catch(function () {
      return caches.match(req).then(function (hit) {
        if (hit) return hit;
        if (req.mode === 'navigate') return caches.match('campo-social.html');
        return new Response('offline', { status: 503, statusText: 'offline' });
      });
    })
  );
});
