/*
 * Minimal service worker.
 *
 * Two jobs, deliberately narrow:
 *   1. Chrome only offers the install prompt when a service worker with a fetch handler is
 *      registered, so this file is what makes Loop installable at all.
 *   2. Speed up repeat visits by caching the content-hashed bundle under /_expo/.
 *
 * What it does NOT do: cache HTML or API responses. The classic PWA failure is a cached app
 * shell pinning users to a stale build, and Loop needs the network anyway (everything lives in
 * Supabase), so offline support would be a false promise. Navigations always hit the network.
 */

const CACHE = 'loop-assets-v1';

// Only content-hashed build output is safe to cache forever — the filename changes on every build.
const isImmutableAsset = (url) =>
  url.origin === self.location.origin && url.pathname.startsWith('/_expo/');

self.addEventListener('install', () => {
  // No precache: the bundle filename is build-specific and picked up on first fetch instead.
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys();
      await Promise.all(names.filter((n) => n !== CACHE).map((n) => caches.delete(n)));
      await self.clients.claim();
    })(),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (!isImmutableAsset(url)) return; // navigations, API calls, everything else → straight to network

  event.respondWith(
    (async () => {
      const cached = await caches.match(request);
      if (cached) return cached;

      const response = await fetch(request);
      // Only store complete, successful responses — a cached opaque/partial one would stick.
      if (response.ok && response.status === 200) {
        const cache = await caches.open(CACHE);
        cache.put(request, response.clone());
      }
      return response;
    })(),
  );
});
