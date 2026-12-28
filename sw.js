// Bump on releases that change the offline bundle.
const base = new URL(self.registration.scope).pathname;
const prefix = base === "/" ? "kuranty-v" : "kuranty-" + base + "-v";
const version = prefix + "4";
const files = [
  "/", "/style.css", "/time.js", "/app.js", "/sky.js",
  "/assets/clock.svg", "/assets/moscow.webp", "/assets/kuranty.mp4",
  "/assets/chimes.js", "/assets/anthem.js",
  ...["manrope", "prata"].flatMap(font => ["latin", "cyrillic"].map(
    script => "/assets/fonts/" + font + "-" + script + ".woff2"))
].map(path => base + path.slice(1));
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
  const page = req.mode === "navigate" && !/\.\w+$/.test(url.pathname);
  const path = page || url.pathname === base + "index.html" ? base : url.pathname;
  if (req.method !== "GET" || url.origin !== self.location.origin || !files.includes(path)) return;
  event.respondWith((async () => {
    const cached = await caches.match(path, {cacheName:version});
    if (!cached) return fetch(req);
    const range = /^bytes=(\d+)-(\d*)$/.exec(req.headers.get("Range"));
    if (!range) return cached;
    const blob = await cached.blob();
    const start = Number(range[1]);
    const end = Math.min(blob.size - 1, Number(range[2] || Infinity));
    if (start > end) return new Response(null, {status:416, headers:{"Content-Range":"bytes */" + blob.size}});
    return new Response(blob.slice(start,end+1), {status:206, headers:{
      "Content-Type":blob.type, "Content-Length":String(end-start+1),
      "Content-Range":"bytes "+start+"-"+end+"/"+blob.size, "Accept-Ranges":"bytes"
    }});
  })());
});
