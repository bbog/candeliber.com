// Temporary: removes the old offline service worker and its saved files.
// Keep serving this file while offline support is off, so returning visitors
// get the cleanup too. Don't register it in js/main.js: each reload could
// register it again and cause a reload loop.
self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.map((key) => caches.delete(key)));
    await self.registration.unregister();

    // Reload open pages. Don't await this: it could block activation.
    const pages = await self.clients.matchAll({ type: 'window' });
    pages.forEach((page) => page.navigate(page.url).catch(() => {}));
  })());
});
