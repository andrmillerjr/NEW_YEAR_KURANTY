function sliceStream(body, start, end) {
  const reader = body.getReader();
  let position = 0;
  return new ReadableStream({
    async pull(controller) {
      try {
        while (position <= end) {
          const { value, done } = await reader.read();
          if (done) throw new Error("Asset ended before the requested range");
          const next = position + value.byteLength;
          if (next > start) {
            controller.enqueue(value.subarray(Math.max(0, start - position), end - position + 1));
            position = next;
            if (position > end) {
              controller.close();
              await reader.cancel();
            }
            return;
          }
          position = next;
        }
      } catch (error) {
        controller.error(error);
      }
    },
    cancel(reason) {
      return reader.cancel(reason);
    }
  });
}

const releasePaths = {
  "/live-style.css": "/style.css",
  "/live-time.js": "/time.js",
  "/live-tv.js": "/tv.js",
  "/live-app.js": "/app.js",
  "/live-sky.js": "/sky.js",
  "/tv-layout.js": "/tv-basic.js"
};
const releaseAliases = Object.fromEntries(Object.entries(releasePaths).map(([alias, path]) => [path, alias]));

async function freshRelease(request, assets, pathname) {
  const url = new URL(request.url);
  url.pathname = pathname === "/live.html" ? "/" : releasePaths[pathname];
  const asset = await assets.fetch(new Request(url, { method: request.method }));
  const headers = new Headers(asset.headers);
  headers.set("Cache-Control", "no-store");
  headers.delete("ETag");
  const response = new Response(asset.body, { status: asset.status, headers });
  if (pathname !== "/live.html" || request.method !== "GET" || !asset.ok) return response;
  function rewrite(attribute) {
    return { element(element) {
      const path = "/" + element.getAttribute(attribute);
      if (releaseAliases[path]) element.setAttribute(attribute, releaseAliases[path]);
    }};
  }
  return new HTMLRewriter()
    .on("link[rel=stylesheet]", rewrite("href"))
    .on("script[src]", rewrite("src"))
    .transform(response);
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const pathname = url.pathname;
    const tvBrowser = /smart[- ]?tv|tizen|hbbtv|web[o0]s|netcast|viera|googletv|aft[a-z]+\b/i.test(request.headers.get("User-Agent") || "");
    if (request.method === "GET" || request.method === "HEAD") {
      if (pathname === "/tv.html" || pathname === "/usb.html") {
        url.pathname = pathname === "/tv.html" ? "/tv-basic" : "/tv-usb";
        const page = await env.ASSETS.fetch(new Request(url, { method: request.method }));
        const headers = new Headers(page.headers);
        headers.set("Cache-Control", "no-store");
        const response = new Response(page.body, { status: page.status, headers });
        if (pathname === "/usb.html" && request.method === "GET" && tvBrowser && page.ok) {
          return new HTMLRewriter().on(".usb-downloads", { element: element => element.remove() }).transform(response);
        }
        return response;
      }
      if ((pathname === "/" || pathname === "/live.html") && url.searchParams.get("desktop") !== "1" &&
          tvBrowser) {
        return new Response(null, { status: 302, headers: { Location: "/tv.html", "Cache-Control": "no-store" } });
      }
    }
    if ((request.method === "GET" || request.method === "HEAD") &&
        (pathname === "/live.html" || Object.hasOwn(releasePaths, pathname))) {
      return freshRelease(request, env.ASSETS, pathname);
    }
    const range = /^bytes=(\d*)-(\d*)$/i.exec(request.headers.get("Range") || "");
    if (request.method !== "GET" || !range || !(range[1] || range[2])) {
      return env.ASSETS.fetch(request);
    }

    const assetRequest = new Request(request);
    assetRequest.headers.delete("Range");
    assetRequest.headers.delete("If-Range");
    const asset = await env.ASSETS.fetch(assetRequest);
    const validator = request.headers.get("If-Range");
    if (asset.status !== 200 || !asset.body ||
        (validator && validator !== asset.headers.get("ETag") && validator !== asset.headers.get("Last-Modified"))) {
      return asset;
    }

    // The Assets binding can omit the length even when the public response has it.
    const headerLength = Number(asset.headers.get("Content-Length"));
    const buffered = Number.isSafeInteger(headerLength) && headerLength > 0 ? null : await asset.arrayBuffer();
    const length = buffered ? buffered.byteLength : headerLength;
    const start = range[1] ? Number(range[1]) : Math.max(0, length - Number(range[2]));
    const end = range[1] && range[2] ? Math.min(length - 1, Number(range[2])) : length - 1;
    if (start > end) {
      if (!buffered) ctx.waitUntil(asset.body.cancel());
      return new Response(null, { status: 416, headers: { "Content-Range": "bytes */" + length } });
    }

    const size = end - start + 1;
    const headers = new Headers(asset.headers);
    headers.set("Content-Length", String(size));
    headers.set("Content-Range", "bytes " + start + "-" + end + "/" + length);
    headers.set("Accept-Ranges", "bytes");
    if (buffered) return new Response(buffered.slice(start, end + 1), { status: 206, headers });
    const stream = new FixedLengthStream(size);
    ctx.waitUntil(sliceStream(asset.body, start, end).pipeTo(stream.writable).catch(() => {}));
    return new Response(stream.readable, { status: 206, headers });
  }
};
