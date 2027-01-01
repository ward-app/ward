const CACHE = 'ward-v6';
const ASSETS = ['./','./manifest.json','./icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE)
      .then(c => c.addAll(ASSETS).catch(() => {}))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

function put(req, resp){
  const copy = resp.clone();
  caches.open(CACHE).then(c => c.put(req, copy)).catch(() => {});
  return resp;
}

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const accept = e.request.headers.get('accept') || '';
  const isPage = e.request.mode === 'navigate' || accept.indexOf('text/html') !== -1;

  if (isPage) {
    // network first: the newest build shows on the first open, cache is the offline fallback
    e.respondWith(
      fetch(e.request)
        .then(resp => put(e.request, resp))
        .catch(() => caches.match(e.request, { ignoreSearch: true })
          .then(hit => hit || caches.match('./')))
    );
    return;
  }

  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then(hit => {
      if (hit) return hit;
      return fetch(e.request)
        .then(resp => put(e.request, resp))
        .catch(() => caches.match('./'));
    })
  );
});
