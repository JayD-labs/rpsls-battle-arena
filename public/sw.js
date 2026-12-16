// Static app shell; network-first for code/navigation to avoid stale releases.
const CACHE='rpsls-arena-v14-dev1';
const scope=new URL(self.registration.scope);
const shell=['./','./index.html','./app.js','./engine.js','./progression.js','./arena.css','./arena-base.css','./arena-progression.css','./arena-mobile.css','./arena-v13.css','./game/rules.js','./game/rival-ai.js','./game/economy.js','./game/storage.js','./game/session-lock.js','./game/ui.js','./game/sound.js','./views/shop.js','./views/rivals.js','./views/arena.js','./views/stats.js','./views/progress.js','./views/misc.js','./manifest.webmanifest','./art/app-icon.svg','./art/crest.png','./art/scissors.png','./art/rock.png','./art/paper.png','./art/lizard.png','./art/spock.png','./art/rival-0.png','./art/rival-1.png','./art/rival-2.png','./art/rival-3.png','./art/rival-4.svg','./art/rival-5.svg','./art/rival-6.svg','./art/rival-7.svg','./art/arena.webp','./game/prestige-config.js','./game/prestige.js','./game/statistics.js','./game/migrations.js','./game/prestige-rewards.js','./views/prestige.js','./styles/prestige.css','./art/rival-8.svg','./art/rival-9.svg','./art/rival-10.svg','./art/rival-11.svg','./art/rival-12.svg','./art/prestige-1.svg','./art/prestige-3.svg','./art/prestige-5.svg','./art/prestige-10.svg','./art/prestige-15.svg','./art/prestige-25.svg','./art/prestige-50.svg','./art/prestige-100.svg'];
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(shell))));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('rpsls-arena-')&&k.endsWith('-'+encodeURIComponent(self.registration.scope))&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{
  const request=event.request,url=new URL(request.url);
  if(request.method!=='GET'||url.origin!==scope.origin||!url.pathname.startsWith(scope.pathname))return;
  event.respondWith((async()=>{
    const cache=await caches.open(CACHE);
    let response;
    try{response=await fetch(request);}catch{}
    if(response?.ok&&response.type==='basic')try{await cache.put(request,response.clone());}catch{}
    // A cached release remains usable during temporary server failures. Do
    // not hide ordinary client errors or cache an error response.
    if(response&&response.status<500)return response;
    const stored=await cache.match(request);if(stored)return stored;
    if(request.mode==='navigate'){const entry=await cache.match(new URL('./',scope));if(entry)return entry;}
    return response??new Response('Offline',{status:503});
  })());
});
