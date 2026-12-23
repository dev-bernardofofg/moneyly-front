// Sem handler de fetch de propósito: o cache-first antigo (moneyly-v1) guardava `/`, que
// responde com redirect, e o navegador recusa servir essa resposta numa navegação (erro de rede).
// Push vive em firebase-messaging-sw.js, outro escopo; este worker só substitui o antigo e limpa o cache.
const LEGACY_CACHE_PREFIX = 'moneyly-';

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((cacheNames) =>
        Promise.all(
          cacheNames
            .filter((cacheName) => cacheName.startsWith(LEGACY_CACHE_PREFIX))
            .map((cacheName) => caches.delete(cacheName))
        )
      )
      .then(() => self.clients.claim())
  );
});
