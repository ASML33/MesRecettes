// Seuls la recette publique et ses deux icônes sont conservées ici.
const root=new URL('./',self.location.href)
const prefix='mesrecettes-poire-vanille-'
const version=prefix+'v1'
const files=['./','favicon.ico?v=piment','mesrecettes-192.png?v=piment'].map(path=>new URL(path,root))
function download(cache){
 return cache.addAll(files.map(url=>new Request(url.href,{cache:'reload'})))
}
self.addEventListener('install',event=>{
 event.waitUntil(caches.open(version).then(download).then(()=>self.skipWaiting()))
})
self.addEventListener('activate',event=>{
 event.waitUntil((async()=>{
  for(const name of await caches.keys()){
   if(name.startsWith(prefix)&&name!==version)await caches.delete(name)
  }
  await self.clients.claim()
 })())
})
// Vérifier les fichiers avant de promettre une lecture hors connexion.
self.addEventListener('message',event=>{
 if(event.data!=='check-recipe'||!event.ports[0])return
 const reply=event.ports[0]
 event.waitUntil((async()=>{
  try{
   const cache=await caches.open(version)
   const saved=await cache.keys()
   if(!files.every(file=>saved.some(item=>item.url===file.href)))await download(cache)
   reply.postMessage(true)
  }catch{reply.postMessage(false)}
 })())
})
self.addEventListener('fetch',event=>{
 const request=event.request
 if(request.method!=='GET'||request.headers.has('range'))return
 const url=new URL(request.url)
 if(url.origin!==root.origin)return
 const path=url.pathname===root.pathname+'index.html'?root.pathname:url.pathname
 const file=files.find(item=>item.pathname===path)
 if(!file)return
 const key=file.href
 const cache=caches.open(version)
 const saved=cache.then(c=>c.match(key)).catch(()=>null)
 // Revalider en ligne sans bloquer la cuisine si le réseau est lent.
 const live=fetch(key,{cache:'no-cache'})
 const valid=res=>res.status===200&&!res.redirected&&
  (res.headers.get('Content-Type')||'').startsWith(file===files[0]?'text/html':'image/')
 event.waitUntil(live.then(res=>{
  if(!valid(res))return
  const copy=res.clone()
  return cache.then(c=>c.put(key,copy))
 }).catch(()=>{}))
 const best=live.then(async res=>valid(res)?res:(await saved||res)).catch(async()=>await saved||Response.error())
 const fallback=new Promise(resolve=>setTimeout(resolve,3000)).then(()=>saved).then(res=>res||best)
 event.respondWith(Promise.race([best,fallback]))
})
