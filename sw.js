/* Service worker: app disponible sin señal y fotos de Google guardadas en el teléfono */
const V='rutea-v10',SHELL=['./','index.html','css/app.css?v=10','js/app.js?v=10','js/core.js?v=10','js/store.js?v=10','js/gmaps.js?v=10','js/ai.js?v=10','js/config.js?v=10','js/photos.js?v=10','manifest.webmanifest','icons/icon-192.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V&&k!=='rutea-img').map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET')return;
  /* Fotos de lugares: primero la copia guardada (evita volver a cobrar la misma foto) */
  if(/googleusercontent\.com$/.test(u.hostname)||u.hostname==='upload.wikimedia.org'||(u.hostname==='places.googleapis.com'&&u.pathname.includes('/media'))){
    e.respondWith(caches.open('rutea-img').then(async c=>{const hit=await c.match(e.request);if(hit)return hit;const r=await fetch(e.request);if(r.ok||r.type==='opaque')c.put(e.request,r.clone());return r;}));return;}
  if(u.origin===location.origin){e.respondWith(fetch(e.request,{cache:'no-cache'}).then(r=>{const cp=r.clone();caches.open(V).then(c=>c.put(e.request,cp));return r;}).catch(()=>caches.match(e.request).then(r=>r||caches.match('index.html'))));}
});
