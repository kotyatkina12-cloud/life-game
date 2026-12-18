const C='lg-v1',F=['./','index.html','style.css','js/app.js','js/store.js','js/cycle.js','manifest.json','icons/icon.svg'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F))));
self.addEventListener('fetch',e=>e.respondWith(fetch(e.request).catch(()=>caches.match(e.request))));
