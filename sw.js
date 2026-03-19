/* Service Worker — দৈনিক উৎপাদনশীলতা শিট */
const CACHE = 'productivity-v1';
const ASSETS = [
  '/',
  '/index.html',
  'https://fonts.googleapis.com/css2?family=Hind+Siliguri:wght@300;400;500;600&family=Playfair+Display:wght@400;500&display=swap'
];

/* ── Install: cache করুন ── */
self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE).then(c => c.addAll(ASSETS).catch(() => {}))
  );
  self.skipWaiting();
});

/* ── Activate: পুরনো cache মুছুন ── */
self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))
    )
  );
  self.clients.claim();
});

/* ── Fetch: offline-এও কাজ করবে ── */
self.addEventListener('fetch', e => {
  // Google Fonts — network first, cache fallback
  if(e.request.url.includes('fonts.googleapis') || e.request.url.includes('fonts.gstatic')){
    e.respondWith(
      fetch(e.request)
        .then(r => { caches.open(CACHE).then(c => c.put(e.request, r.clone())); return r; })
        .catch(() => caches.match(e.request))
    );
    return;
  }

  // HTML/local assets — cache first, network fallback
  if(e.request.method === 'GET'){
    e.respondWith(
      caches.match(e.request).then(cached => {
        if(cached) return cached;
        return fetch(e.request).then(r => {
          if(r && r.status === 200){
            const clone = r.clone();
            caches.open(CACHE).then(c => c.put(e.request, clone));
          }
          return r;
        }).catch(() => cached);
      })
    );
  }
});

/* ── Background Sync — offline-এ save হলে পরে sync ── */
self.addEventListener('sync', e => {
  if(e.tag === 'sync-data'){
    // Firebase sync trigger হবে main thread থেকে
    self.clients.matchAll().then(clients =>
      clients.forEach(c => c.postMessage({type: 'SYNC_NOW'}))
    );
  }
});
