// Basit servis çalışanı: uygulamanın kurulabilir olması için. Veri her zaman ağdan gelir.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', () => {});
