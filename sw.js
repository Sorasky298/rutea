/* Service worker: app disponible sin señal y fotos de Google guardadas en el teléfono */
const V='rutea-v17',SHELL=['./','index.html','css/app.css?v=17','js/app.js?v=17','js/core.js?v=17','js/store.js?v=17','js/gmaps.js?v=17','js/ai.js?v=17','js/config.js?v=17','js/photos.js?v=17','manifest.webmanifest','icons/icon-192.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V&&k!=='rutea-img').map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET')return;
  /* Fotos de lugares: primero la copia guardada (evita volver a cobrar la misma foto) */
  if(/googleusercontent\.com$/.test(u.hostname)||u.hostname==='upload.wikimedia.org'||/staticflickr\.com$/.test(u.hostname)||(u.hostname==='maps.googleapis.com'&&u.pathname.includes('/streetview'))||(u.hostname==='places.googleapis.com'&&u.pathname.includes('/media'))){
    e.respondWith(caches.open('rutea-img').then(async c=>{const hit=await c.match(e.request);if(hit)return hit;const r=await fetch(e.request);if(r.ok||r.type==='opaque')c.put(e.request,r.clone());return r;}));return;}
  if(u.origin===location.origin){const rq=e.request.mode==='navigate'?new Request(u.href,{cache:'no-cache',credentials:'same-origin'}):new Request(e.request,{cache:'no-cache'});e.respondWith(fetch(rq).then(r=>{const cp=r.clone();caches.open(V).then(c=>c.put(e.request,cp));return r;}).catch(()=>caches.match(e.request).then(r=>r||caches.match('index.html'))));}
});
