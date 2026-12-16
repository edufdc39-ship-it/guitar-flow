// Guitar Flow: primero busca la versión nueva en internet; si no hay conexión (o tarda mucho), usa la guardada.
const CACHE = 'guitar-flow-v68';
const FILES = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './soundtouch.js'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  const saved = () => caches.match(e.request, { ignoreSearch: true });
  // Solo se guarda una respuesta buena: si el servidor contesta con un error, se usa la copia guardada
  const net = fetch(e.request).then(r => {
    if (r && r.ok){ const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); return r; }
    return saved().then(c => c || r);
  });
  net.catch(() => {});
  // Con señal muy mala: si en 4 segundos no llegó, abre con lo guardado (y la versión nueva queda para la próxima)
  const slow = new Promise(ok => setTimeout(ok, 4000)).then(() => saved());
  e.respondWith(
    Promise.race([net.catch(() => saved()), slow.then(c => c || net)])
      .then(r => r || net)
      .catch(() => saved())
  );
});
