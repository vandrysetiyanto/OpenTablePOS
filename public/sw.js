const CACHE = 'tom-v3';
const STATIC_ASSETS = [
  '/',
  '/manifest.json',
  '/icons/icon-192.svg',
  '/icons/icon-512.svg'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(STATIC_ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Always skip non-GET and browser-extension requests
  if (request.method !== 'GET' || !url.protocol.startsWith('http')) return;

  // CDN resources — Cache-first (fonts, Tailwind, html2canvas)
  if (url.hostname.includes('googleapis') || url.hostname.includes('gstatic') || url.hostname.includes('tailwindcss') || url.hostname.includes('cdnjs.cloudflare')) {
    event.respondWith(cacheFirst(request));
    return;
  }

  // Vite dev server (local) — Network-first with cache fallback
  if (url.origin === location.origin) {
    // Hashed assets (fonts, JS chunks) — Cache-first
    if (url.pathname.includes('/assets/')) {
      event.respondWith(cacheFirst(request));
      return;
    }
    // Navigation / app shell — Network-first
    event.respondWith(networkFirst(request));
    return;
  }

  // Everything else — Network-only
});

async function cacheFirst(request) {
  const cached = await caches.match(request);
  if (cached) return cached;
  try {
    const response = await fetch(request);
    if (response.ok) {
      const cache = await caches.open(CACHE);
      cache.put(request, response.clone());
    }
    return response;
  } catch {
    return new Response('Offline', { status: 503 });
  }
}

async function networkFirst(request) {
  try {
    const response = await fetch(request);
    if (response.ok) {
      const cache = await caches.open(CACHE);
      cache.put(request, response.clone());
    }
    return response;
  } catch {
    const cached = await caches.match(request);
    if (cached) return cached;
    return new Response('Offline', { status: 503 });
  }
}
