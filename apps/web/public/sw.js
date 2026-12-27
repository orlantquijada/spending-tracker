// Opens the app without internet. Pages come from the network first, so a new
// version shows at once. Convex and Clerk are on other sites, and pass through.

const CACHE = "app";
/** How long to wait for a weak signal before opening the saved version. */
const PATIENCE_MS = 3000;

const ASSETS = /"(?<file>\/assets\/[^"]+)"/gu;
const CODE = /\.(?:css|js)$/u;

/** Saves a version: its page last, once the files it needs are here. */
async function save(page) {
  const cache = await caches.open(CACHE);
  const html = await page.clone().text();
  const files = Array.from(html.matchAll(ASSETS), ({ groups }) => groups.file);
  await Promise.all(
    files.map(async (file) => (await cache.match(file)) ?? cache.add(file))
  );
  await cache.put("/", page);
  // Fonts stay, because the page doesn't name them.
  const old = (await cache.keys()).filter(({ url }) => {
    const { pathname } = new URL(url);
    return CODE.test(pathname) && !files.includes(pathname);
  });
  await Promise.all(old.map((request) => cache.delete(request)));
}

async function keep(page) {
  try {
    await save(page);
  } catch {
    // The last saved version stays.
  }
}

const isPage = (response) =>
  response.ok &&
  !response.redirected &&
  response.headers.get("Content-Type")?.startsWith("text/html");

async function open(event) {
  const saved = await caches.match("/");
  try {
    const signal = saved && AbortSignal.timeout(PATIENCE_MS);
    const page = await fetch(event.request, { signal });
    if (isPage(page)) {
      // Waits for all of it, because a weak signal can stop halfway.
      await page.clone().text();
      event.waitUntil(keep(page.clone()));
      return page;
    }
    return saved ?? page;
  } catch (error) {
    if (saved) {
      return saved;
    }
    throw error;
  }
}

/** Every build names its files differently, so a saved one is never old, even
 * if the server says that it varies. */
async function asset(request) {
  const saved = await caches.match(request, { ignoreVary: true });
  if (saved) {
    return saved;
  }
  const response = await fetch(request);
  // A missing file comes back as the page.
  if (response.ok && !isPage(response)) {
    const cache = await caches.open(CACHE);
    await cache.put(request, response.clone());
  }
  return response;
}

self.addEventListener("install", (event) => {
  event.waitUntil(fetch("/").then(save));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("fetch", (event) => {
  const { method, mode, url } = event.request;
  const { origin, pathname } = new URL(url);
  if (method !== "GET" || origin !== self.location.origin) {
    return;
  }
  if (mode === "navigate") {
    event.respondWith(open(event));
  } else if (pathname.startsWith("/assets/")) {
    event.respondWith(asset(event.request));
  }
});
