/**
 * sw.js — Service Worker SI-TKA PWA (gas-scale-turbo2 §4.7).
 * Strategi: Cache-first + background refresh untuk aset statis saja.
 * API Google Apps Script (script.google.com / /exec) TIDAK PERNAH di-cache SW.
 */
const CACHE_NAME = 'sitka-shell-v1.0.13';
const STATIC_ASSETS = [
  './',
  './manifest.json',
  './css/style.css?v=1.0.13',
  './js/config.js?v=1.0.13',
  './js/ikon.js?v=1.0.13',
  './js/core.js?v=1.0.13',
  './js/mock.js?v=1.0.13',
  './js/views-auth.js?v=1.0.13',
  './js/views-murid.js?v=1.0.13',
  './js/views-admin.js?v=1.0.13',
  './js/app.js?v=1.0.13',
  './icons/favicon.svg',
  './icons/icon-192x192.png',
  './icons/icon-512x512.png',
  './icons/icon-maskable-192x192.png',
  './icons/icon-maskable-512x512.png',
  './icons/apple-touch-icon.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(STATIC_ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // Jangan pernah cache panggilan API GAS atau layanan Google eksternal
  if (url.hostname.includes('script.google.com') || url.hostname.includes('googleusercontent.com') || url.pathname.endsWith('/exec')) {
    return;
  }

  // Navigasi: Network-first dengan fallback cache shell './' (hindari ./index.html redirect cleanUrls)
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req).then((res) => {
        if (res && res.ok && !res.redirected) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put('./', copy));
        }
        return res;
      }).catch(() => caches.match('./'))
    );
    return;
  }

  // Aset statis: Cache-first sesuai versi aktif + segarkan di latar (SWR)
  if (url.origin === self.location.origin) {
    event.respondWith(
      caches.open(CACHE_NAME).then((cache) =>
        cache.match(req).then((cached) => {
          const net = fetch(req).then((res) => {
            if (res && res.ok && !res.redirected) cache.put(req, res.clone());
            return res;
          }).catch(() => cached);
          return cached || net;
        })
      )
    );
  }
});
