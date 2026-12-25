// Garde les fichiers de l'app pour qu'elle s'ouvre sans réseau. Internet d'abord, donc une mise à jour arrive dès l'ouverture suivante.
// Les chiffres ne passent jamais par ici : seuls les fichiers de ce site sont gardés.
const C='mon-budget-1',F=['./','style.css','config.js','exemple.js','base.js','app.js','vendor/supabase.js','vendor/figtree.woff2','icones/icone-192.png','manifest.webmanifest'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(F)))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(l=>Promise.all(l.filter(k=>k.startsWith('mon-budget-')&&k!==C).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;
 e.respondWith(fetch(r,{cache:'no-cache'}).then(x=>{if(x.ok){const y=x.clone();e.waitUntil(caches.open(C).then(c=>c.put(r,y)))}return x}).catch(async()=>await caches.match(r,{ignoreSearch:true})||(r.mode==='navigate'?caches.match('./'):Response.error())))});

// rappels
self.addEventListener('push',e=>{let m={};try{m=e.data.json()}catch{}
 e.waitUntil(self.registration.showNotification(m.titre||'Mon budget',{body:m.texte||'',icon:'icones/icone-192.png',tag:m.id||'rappel',data:{lien:m.lien||'./'}}))});
self.addEventListener('notificationclick',e=>{e.notification.close();const l=e.notification.data?.lien||'./',u=new URL(l,self.registration.scope);if(u.origin!==location.origin)return;
 e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(async c=>{if(!c.length)return self.clients.openWindow(u.href);await c[0].focus().catch(()=>{});c[0].postMessage({lien:l})}))});
