// Makes Game Baithak Wide installable and able to open without network; game data always comes live from the server
// the build stamps a new name in (vite.config.ts swVersion), so a deploy drops the old cache on activate
const CACHE = 'bluff-shell-__BUILD__';
const MAX_ENTRIES = 40;
// offline play: the shell, offline screens, the 9 games' tables, the engine and chess worker (vite.config.ts swPrecache); never trimmed
const PRECACHE_NAME = 'bluff-pre-__BUILD__';
const PRECACHE = [/*__PRECACHE__*/];

// each file on its own, so one failed download doesn't stop the install; only what's missing is downloaded
let precached = false;
async function precache() {
  if (precached) return;
  const cache = await caches.open(PRECACHE_NAME);
  const have = new Set((await cache.keys()).map((r) => new URL(r.url).pathname));
  const done = await Promise.allSettled(PRECACHE.filter((u) => !have.has(u)).map((u) => cache.add(new Request(u, { cache: 'reload' }))));
  precached = done.every((d) => d.status === 'fulfilled');
}

self.addEventListener('install', (event) => {
  // a second go for files that failed
  event.waitUntil(precache().then(precache).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE && k !== PRECACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

async function remember(request, response) {
  const cache = await caches.open(CACHE);
  await cache.put(request, response);
  // drop the oldest files so old deploys don't pile up
  const keys = await cache.keys();
  await Promise.all(keys.slice(0, Math.max(0, keys.length - MAX_ENTRIES)).map((k) => cache.delete(k)));
}

// Network first so a new deploy shows up right away; the cache is only an offline fallback
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;
  // opening the app downloads any offline files still missing
  if (request.mode === 'navigate') event.waitUntil(precache().catch(() => {}));
  // avatar pictures use the browser's own cache, so they never push the app's files out of this one
  if (url.pathname.startsWith('/avatars/')) return;
  // invite preview pictures are for chat apps: never cached here
  if (url.pathname.startsWith('/og/')) return;
  // built files have their hash in the name and never change: cache first, so a reopened app starts at once
  if (url.pathname.startsWith('/assets/')) {
    // ignoreVary: module scripts ask with an Origin header that the precache request didn't send
    event.respondWith(
      caches.match(request, { ignoreVary: true }).then(
        (hit) =>
          hit ||
          fetch(request).then((response) => {
            if (response.ok) event.waitUntil(remember(request, response.clone()));
            return response;
          }),
      ),
    );
    return;
  }
  event.respondWith(
    fetch(request)
      .then((response) => {
        // opened from the other app (?from=, src/handoff): the same page again, under an address with a one-time key
        if (response.ok && !url.searchParams.has('from')) event.waitUntil(remember(request, response.clone()));
        return response;
      })
      .catch(async () => {
        const navigate = request.mode === 'navigate';
        const hit = await caches.match(request, { ignoreSearch: navigate, ignoreVary: true });
        return hit || (navigate ? caches.match('/', { ignoreSearch: true, ignoreVary: true }) : Response.error());
      }),
  );
});

// Friend invites arrive as push messages, even when the app is closed
self.addEventListener('push', (event) => {
  let msg = null;
  try {
    msg = event.data ? event.data.json() : null;
  } catch {
    msg = null;
  }
  const ok = msg && typeof msg.title === 'string';
  const tag = ok && typeof msg.tag === 'string' ? msg.tag : undefined;
  const url = ok && typeof msg.url === 'string' && msg.url.startsWith('/') ? msg.url : '/';
  // every push must show something, or the phone may stop delivering them
  event.waitUntil(
    self.registration.showNotification(ok ? msg.title : 'Game Baithak Wide', {
      body: ok && typeof msg.body === 'string' ? msg.body : 'Open Game Baithak Wide',
      icon: '/icons/icon-192.png',
      // the small status-bar icon: Android paints it from the alpha only, so it's white cards on transparent
      badge: '/icons/badge-96.png',
      tag,
      renotify: Boolean(tag),
      data: { url },
    }),
  );
});

// Tapping it opens the app on the invite; an open app window is reused
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = new URL((event.notification.data && event.notification.data.url) || '/', self.location.origin).href;
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(async (wins) => {
      const win = wins.find((w) => new URL(w.url).origin === self.location.origin);
      if (!win) return self.clients.openWindow(url);
      await win.focus();
      return win.navigate(url).catch(() => self.clients.openWindow(url));
    }),
  );
});
