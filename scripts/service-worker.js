// Keeps the website in the browser, so that it opens fast and works without internet.
// scripts/finish-web.mjs puts SITE in front of this and writes both to dist/sw.js:
//   base     the address of the website
//   page     the web page of this version
//   needed   the files that every page needs
//   files    all files of this version. Each name holds a mark of the content, so a file never changes.
/* global SITE, clients */
const open = () => caches.open('taqwa');

self.addEventListener('install', (e) => {
  e.waitUntil(open().then((store) => Promise.all(SITE.needed.map(async (url) => (await store.match(url)) ?? store.add(url)))));
});

// A new version waits until nobody has the old one open. Only then the old files go.
self.addEventListener('activate', (e) => {
  const files = new Set(SITE.files.map((url) => new URL(url, self.location.href).href));
  const tidy = async () => {
    const store = await open();
    for (const { url } of await store.keys()) if (!files.has(url)) await store.delete(url);
    await clients.claim();
  };
  e.waitUntil(tidy());
});

self.addEventListener('fetch', (e) => {
  const { request } = e;
  const { origin, pathname } = new URL(request.url);
  if (request.method !== 'GET' || origin !== self.location.origin || request.headers.has('range')) return;
  if (request.mode === 'navigate') {
    if (pathname.startsWith(`${SITE.base}/`)) e.respondWith(page(request));
  } else if (/[-.][0-9a-f]{32}\.\w+$/.test(pathname)) e.respondWith(file(e));
});

/** The newest page. Without internet, or on a line that is too slow, the page of this version. */
function page(request) {
  const own = () => new Response(SITE.page, { headers: { 'content-type': 'text/html; charset=utf-8' } });
  const patience = new Promise((done) => setTimeout(done, 4000)).then(own);
  return Promise.race([fetch(request).catch(own), patience]);
}

async function file(e) {
  const store = await open();
  const kept = await store.match(e.request.url);
  if (kept) return kept;
  const answer = await fetch(e.request);
  if (answer.status === 200) e.waitUntil(store.put(e.request.url, answer.clone()));
  return answer;
}
