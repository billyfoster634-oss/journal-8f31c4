const prefix='personal-statistika-';
const cacheName=prefix+'20261229-v10';
const base=new URL('./',self.registration.scope);
const basePath=base.pathname.endsWith('/')?base.pathname:base.pathname+'/';
const navigationPaths=new Set([basePath,basePath+'index.html',basePath.slice(0,-1)]);
const paths=['./','./manifest.webmanifest','./apple-touch-icon.png','./icon-192.png','./icon-512.png'];
const assets=new Set(paths.map(name=>new URL(name,base).href));
async function install(){
  const cache=await caches.open(cacheName);
  for(const name of paths){
    const url=new URL(name,base);
    const response=await fetch(url,{credentials:'same-origin',cache:'reload',redirect:'error'});
    if(!response.ok)throw Error('Asset not available: '+name);
    const type=response.headers.get('content-type')||'';
    if(name==='./' && !(await response.clone().text()).includes('id="private-journal-shell"'))throw Error('Login required');
    if(name.endsWith('png')&&!type.startsWith('image/png'))throw Error('Icon missing');
    if(name.endsWith('webmanifest')&&(await response.clone().json()).display!=='standalone')throw Error('Manifest missing');
    await cache.put(url.href,response);
  }
  await self.skipWaiting();
}
self.addEventListener('install',event=>event.waitUntil(install()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  await self.clients.claim();
  for(const name of await caches.keys())if(name.startsWith(prefix)&&name!==cacheName)await caches.delete(name);
})()));
self.addEventListener('fetch',event=>{
  const url=new URL(event.request.url);
  if(event.request.method!=='GET'||url.origin!==base.origin)return;
  if(event.request.mode==='navigate'&&navigationPaths.has(url.pathname)){
    event.respondWith(caches.open(cacheName).then(async cache=>(await cache.match(base.href))||fetch(event.request)));
  }else if(assets.has(url.href)){
    event.respondWith(caches.open(cacheName).then(async cache=>(await cache.match(url.href))||fetch(event.request)));
  }
});
self.addEventListener('message',event=>{
  if(event.data==='check-offline')event.waitUntil((async()=>{
    const cache=await caches.open(cacheName);
    const present=await cache.match(base.href);
    event.ports[0]?.postMessage(Boolean(present));
  })());
});
