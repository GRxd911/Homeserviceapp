// Minimal Service Worker to enable PWA installation
self.addEventListener('install', (event) => {
    console.log('Service Worker: Installed');
});

self.addEventListener('fetch', (event) => {
    // Simple pass-through fetch
    event.respondWith(fetch(event.request));
});
