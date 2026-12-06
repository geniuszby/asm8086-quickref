const CACHE_PREFIX = 'asm8086-quickref-';
const CACHE_NAME = CACHE_PREFIX + '729fa094951fd096';
const HOME = new URL('./', self.registration.scope).href;
const ASSETS = [
  './', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-maskable.png', 'apple-touch-icon.png'
].map(file => new URL(file, HOME).href);
const SHELL = ASSETS[0];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const requests = ASSETS.map(url => new Request(url, {cache:'reload', credentials:'same-origin'}));
    const responses = await Promise.all(requests.map(request => fetch(request)));
    for (const [index,response] of responses.entries()) {
      const contentType = response.headers.get('content-type') || '';
      if (!response.ok || response.redirected || (index === 0 && !(await response.clone().text()).includes('name="asm-quickref-shell"')) ||
          (index > 1 && !contentType.includes('image/png'))) {
        throw new Error('Unexpected offline asset: '+ requests[index].url);
      }
    }
    const cache = await caches.open(CACHE_NAME);
    await Promise.all(requests.map((request,index)=>cache.put(request,responses[index])));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const oldVersions=(await caches.keys()).filter(name=>name.startsWith(CACHE_PREFIX)&&name!==CACHE_NAME);
    await Promise.all(oldVersions.map(name=>caches.delete(name)));
    await self.clients.claim();
  })());
});
self.addEventListener('message', event => {
  if (event.data?.type!=='offline-check' || !event.ports[0]) return;
  event.waitUntil((async()=>{
    const cache=await caches.open(CACHE_NAME);
    const files=await Promise.all(ASSETS.map(url=>cache.match(url)));
    event.ports[0].postMessage({ready:files.every(Boolean)});
  })());
});
self.addEventListener('fetch',event=>{
  const {request}=event;
  if (request.method!=='GET') return;
  const url=new URL(request.url);
  if (url.origin!==location.origin) return;
  if (request.mode==='navigate' && (url.pathname===new URL(HOME).pathname||url.pathname===new URL('index.html',HOME).pathname)) {
    event.respondWith((async()=>{
      const cache=await caches.open(CACHE_NAME);
      return await cache.match(SHELL)||await fetch(request);
    })());
  } else if (ASSETS.includes(url.href) && url.href!==SHELL) {
    event.respondWith((async()=>{
      const cache=await caches.open(CACHE_NAME);
      return await cache.match(request)||await fetch(request);
    })());
  }
});

