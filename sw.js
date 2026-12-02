// Marschbegleiter – Offline-Unterstützung
const V='marsch-v1';
const SHELL=['./','./index.html','./manifest.webmanifest','./icon-192.png','./icon-512.png','./icon-maskable.png','./apple-touch-icon.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V&&k!=='tiles'&&k!=='fonts').map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
const timeout=(p,ms)=>new Promise((res,rej)=>{const t=setTimeout(()=>rej(new Error('timeout')),ms);p.then(v=>{clearTimeout(t);res(v)},e=>{clearTimeout(t);rej(e)})});
async function trimTiles(){const c=await caches.open('tiles');const ks=await c.keys();if(ks.length>1500)for(const k of ks.slice(0,ks.length-1200))await c.delete(k)}
self.addEventListener('fetch',e=>{const req=e.request;if(req.method!=='GET')return;const u=new URL(req.url);
 // Kartenkacheln: nur gesehene Kacheln werden zwischengespeichert (kein Vorab-Download)
 if(u.hostname==='tile.openstreetmap.org'){e.respondWith(caches.open('tiles').then(async c=>{const hit=await c.match(req);if(hit)return hit;const r=await fetch(req);if(r.ok){c.put(req,r.clone());if(Math.random()<0.05)trimTiles()}return r}));return}
 if(u.hostname==='fonts.googleapis.com'||u.hostname==='fonts.gstatic.com'){e.respondWith(caches.open('fonts').then(async c=>{const hit=await c.match(req);const net=fetch(req).then(r=>{if(r.ok||r.type==='opaque')c.put(req,r.clone());return r}).catch(()=>hit);return hit||net}));return}
 if(u.origin!==self.location.origin)return;
 // App selbst: erst Netz (max. 3 s), sonst gespeicherte Version
 e.respondWith(timeout(fetch(req),3000).then(r=>{if(r.ok){const cp=r.clone();caches.open(V).then(c=>c.put(req,cp))}return r}).catch(async()=>(await caches.match(req,{ignoreSearch:true}))||(req.mode==='navigate'?caches.match('./index.html'):Response.error())))});
