/**
 * sw.js — Service Worker SI-TKA PWA (gas-scale-turbo2 §4.7).
 * Strategi: Cache-first + background refresh untuk aset statis saja.
 * API Google Apps Script (script.google.com / /exec) TIDAK PERNAH di-cache SW.
 */
const CACHE_NAME = 'sitka-shell-v1.0.10';
const STATIC_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './css/style.css',
  './js/config.js',
  './js/ikon.js',
  './js/core.js',
  './js/mock.js',
  './js/views-auth.js',
  './js/views-murid.js',
  './js/views-admin.js',
  './js/app.js',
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

  // Navigasi: Network-first dengan fallback cache shell
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req).catch(() => caches.match('./index.html'))
    );
    return;
  }

  // Aset statis: Cache-first + segarkan di latar (SWR)
  if (url.origin === self.location.origin) {
    event.respondWith(
      caches.match(req).then((cached) => {
        const net = fetch(req).then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(req, copy));
          }
          return res;
        }).catch(() => cached);
        return cached || net;
      })
    );
  }
});
