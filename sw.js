// Bump on releases that change the offline bundle.
const base = new URL(self.registration.scope).pathname;
const prefix = base === "/" ? "kuranty-v" : "kuranty-" + base + "-v";
const tv = new URL(self.location.href).searchParams.has("tv") ||
  /smart[- ]?tv|tizen|hbbtv|web[o0]s|netcast|viera|googletv|aft[a-z]+\b/i.test(self.navigator.userAgent);
// build.mjs fills this in when scripts and media are served from jsDelivr.
const release = "";
const page = self.location.origin + base;
const version = prefix + "14-" + (tv ? "tv" : "desktop");
const tvFiles = [
  "/assets/tv/tower.jpg", "/assets/tv/show.mp3", "/assets/tv/show.m4a",
  "/assets/tv/show-with-anthem.mp3", "/assets/tv/show-with-anthem.m4a",
  ...Array.from({ length: 11 }, (_, i) => "/assets/tv/frames-" + String(i).padStart(2, "0") + ".jpg")
];
const desktopFiles = [
  // jsDelivr refuses files over 20 MB.
  ...(release ? [] : ["/assets/kuranty.mp4"]),
  "/assets/kuranty-tv-show.mp4", "/assets/kuranty-tv-show.webm",
  "/assets/chimes.js", "/assets/anthem.js", "/assets/chimes.mp3", "/assets/anthem.mp3",
  "/assets/countdown-beeps.mp3"
];
const files = [page, ...[
  "/style.css", "/time.js", "/tv.js", "/app.js", "/sky.js",
  "/assets/clock.svg", "/assets/moscow.jpg", "/assets/test-strike.mp3",
  ...(tv ? tvFiles : desktopFiles),
  "/assets/fonts/manrope-latin.woff2", "/assets/fonts/manrope-cyrillic.woff2",
  "/assets/fonts/prata-latin.woff2", "/assets/fonts/prata-cyrillic.woff2"
].map(path => (release || page) + path.slice(1))];
const bootFiles = ["style.css", "time.js", "tv.js", "app.js", "sky.js"].map(path => page + path);
self.addEventListener("install", event => event.waitUntil((async () => {
  const cache = await caches.open(version);
  await cache.addAll(files.map(path => new Request(path, {cache:"no-cache"})));
  await self.skipWaiting();
})()));
self.addEventListener("activate", event => event.waitUntil((async () => {
  for (const name of await caches.keys()) {
    if (name.startsWith(prefix) && name !== version) await caches.delete(name);
  }
  await self.clients.claim();
})()));
self.addEventListener("fetch", event => {
  const req = event.request;
  const url = new URL(req.url);
  const isPage = req.mode === "navigate" && (!/\.\w+$/.test(url.pathname) || url.pathname === base + "index.html");
  const path = url.origin === self.location.origin && (isPage || url.pathname === base + "index.html") ? page : url.origin + url.pathname;
  if (req.method !== "GET" || !files.includes(path)) return;
  event.respondWith((async () => {
    const cached = await caches.match(path, {cacheName:version});
    if (path === page || bootFiles.includes(path)) {
      try {
        const fresh = await fetch(req, { cache: "no-cache" });
        if (fresh.ok || !cached) return fresh;
      } catch (error) {
        if (!cached) throw error;
      }
    }
    if (!cached) return fetch(req);
    const header = req.headers.get("Range");
    if (!header) return cached;
    const range = /^bytes=(\d*)-(\d*)$/.exec(header);
    if (!range || !(range[1] || range[2])) return fetch(req);
    const blob = await cached.blob();
    const start = range[1] ? Number(range[1]) : Math.max(0, blob.size - Number(range[2]));
    const end = range[1] && range[2] ? Math.min(blob.size - 1, Number(range[2])) : blob.size - 1;
    if (start > end) return new Response(null, {status:416, headers:{"Content-Range":"bytes */" + blob.size}});
    return new Response(blob.slice(start,end+1), {status:206, headers:{
      "Content-Type":blob.type, "Content-Length":String(end-start+1),
      "Content-Range":"bytes "+start+"-"+end+"/"+blob.size, "Accept-Ranges":"bytes"
    }});
  })());
});
