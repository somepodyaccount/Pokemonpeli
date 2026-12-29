// verkko ensin, välimuisti varalla (toimii ilman nettiä)
self.addEventListener('fetch', e => {
  if(e.request.method!=='GET') return;
  e.respondWith(caches.open('monsterimaa').then(async v => {
    try { const r=await fetch(e.request); if(r.ok) v.put(e.request,r.clone()); return r; }
    catch { return (await v.match(e.request)) || Response.error(); }
  }));
});
self.addEventListener('install', e => e.waitUntil(caches.open('monsterimaa').then(v =>
  v.addAll(['./','index.html','style.css','data.js','game.js','manifest.json']))));
