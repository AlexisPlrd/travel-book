const C='travel-book-v110';
const CORE=['./','./index.html','./manifest.json','./icon.png','./icon-192.png','./grain.png'];
const EXT_PRE=['https://unpkg.com/leaflet@1.9.4/dist/leaflet.css','https://unpkg.com/leaflet@1.9.4/dist/leaflet.js'];
const EXT=/^https:\/\/(unpkg\.com|fonts\.googleapis\.com|fonts\.gstatic\.com|upload\.wikimedia\.org)\//;
const put=(r,res)=>{if(res&&(res.ok||res.type==='opaque')&&res.status!==206)caches.open(C).then(c=>c.put(r,res.clone())).catch(()=>{});return res};

self.addEventListener('install',e=>e.waitUntil(
  caches.open(C).then(async c=>{
    await c.addAll(CORE);
    await Promise.all(EXT_PRE.map(u=>fetch(u,{mode:'no-cors'}).then(r=>c.put(u,r)).catch(()=>{})));
  }).then(()=>self.skipWaiting())
));
self.addEventListener('activate',e=>e.waitUntil(
  caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('travel-book-')&&x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())
));
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET')return;
  const u=new URL(r.url);
  if(u.origin===self.location.origin){
    // Fichiers de l'app : réseau d'abord (toujours à jour), cache si hors ligne ou si le serveur répond une erreur
    e.respondWith(fetch(r,{cache:'no-cache'}).then(res=>res.ok?put(r,res):caches.match(r).then(m=>m||res))
      .catch(()=>caches.match(r).then(m=>m||(r.mode==='navigate'?caches.match('./index.html'):Response.error()))));
  }else if(EXT.test(r.url)){
    // Leaflet et polices : cache d'abord, mis à jour en arrière-plan
    e.respondWith(caches.match(r).then(m=>{const n=fetch(r).then(res=>put(r,res)).catch(()=>m);return m||n}));
  }
});
