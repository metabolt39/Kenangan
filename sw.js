const C='kk-v6';
const SHELL=['./','badge-96.png','index.html','app.js','firebase-config.js','manifest.webmanifest','icon-192.png','icon-512.png','icon-180.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(SHELL)).catch(()=>{}));self.skipWaiting();});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C&&x!=='kk-share').map(x=>caches.delete(x)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method==='POST'&&u.origin===location.origin&&u.searchParams.get('a')==='kongsi'){
    e.respondWith((async()=>{
      try{
        const fd=await e.request.formData();
        const fs=fd.getAll('photos').filter(f=>f&&f.type&&f.type.indexOf('image/')===0).slice(0,8);
        const c=await caches.open('kk-share');
        for(const k of await c.keys())await c.delete(k);
        for(let i=0;i<fs.length;i++){
          await c.put(new URL('share/'+i,self.registration.scope).href,new Response(fs[i],{headers:{'Content-Type':fs[i].type,'X-Name':encodeURIComponent(fs[i].name||('kongsi'+i+'.jpg')),'X-Mod':String(fs[i].lastModified||Date.now())}}));
        }
      }catch(x){}
      return Response.redirect(new URL('./?a=kongsi',self.registration.scope).href,303);
    })());
    return;
  }
  if(e.request.method!=='GET'||u.origin!==location.origin)return;
  const nav=e.request.mode==='navigate';
  const core=nav||/\/(index\.html|app\.js|firebase-config\.js)$/.test(u.pathname);
  e.respondWith((async()=>{
    const cache=await caches.open(C);
    const hit=await cache.match(e.request,{ignoreSearch:nav})||(nav?await cache.match('index.html'):null);
    const net=fetch(e.request,{cache:'no-cache'}).then(async r=>{
      if(r&&r.ok){
        const tag=r.headers.get('etag')||r.headers.get('last-modified')||r.headers.get('content-length')||'';
        const old=hit&&(hit.headers.get('etag')||hit.headers.get('last-modified')||hit.headers.get('content-length')||'');
        await cache.put(e.request,r.clone());
        if(core&&hit&&tag&&old&&tag!==old){const cl=await self.clients.matchAll({type:'window'});cl.forEach(c=>c.postMessage({t:'upd'}));}
      }
      return r;
    });
    if(hit){e.waitUntil(net.catch(()=>{}));return hit;}
    try{return await net;}catch(x){return (await cache.match('index.html'))||Response.error();}
  })());
});

self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(l=>{for(const c of l){if('focus' in c)return c.focus();}return self.clients.openWindow('./');}));});

self.addEventListener('push',e=>{
  let d={};try{d=e.data?e.data.json():{};}catch(x){d={title:'Kenangan Keluarga',body:e.data?e.data.text():''};}
  e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(list=>{
    if(list.some(c=>c.visibilityState==='visible'))return;
    return self.registration.showNotification(d.title||'Kenangan Keluarga',{body:d.body||'',icon:'icon-192.png',badge:'badge-96.png',tag:d.tag||'kk',renotify:true});
  }));
});
