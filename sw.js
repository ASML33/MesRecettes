self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const nom of await caches.keys())if(nom.startsWith('mesrecettes-poire-vanille-'))await caches.delete(nom)
 await self.clients.claim()
 await self.registration.unregister()
})()))