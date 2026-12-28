// Build injects id and digests. A failed install never replaces the active release.
const prefix = "wake-rush-v1-";
const name = prefix + id;
const root = self.registration.scope;
const entries = Object.entries(files);
async function valid(response, hash) {
  if (!response?.ok) return false;
  const buffer = await crypto.subtle.digest(
    "SHA-256",
    await response.clone().arrayBuffer(),
  );
  return (
    Array.from(new Uint8Array(buffer), (x) =>
      x.toString(16).padStart(2, "0"),
    ).join("") === hash
  );
}
let watcher;
async function verify(client) {
  const cache = await caches.open(name);
  let count = 0;
  const results = await Promise.allSettled(
    entries.map(async ([path, hash]) => {
      const url = root + path;
      if (!(await valid(await cache.match(url), hash))) {
        const fresh = await fetch(url, { cache: "no-store" });
        if (!(await valid(fresh, hash)))
          throw Error("Incomplete release: " + path);
        await cache.put(url, fresh);
        if (!(await valid(await cache.match(url), hash)))
          throw Error("Cache write failed");
      }
      count++;
      const progress = Math.floor((count * 100) / entries.length);
      if (client) client.postMessage({ id, progress });
      else watcher?.postMessage({ download: progress });
    }),
  );
  if (results.some((r) => r.status === "rejected"))
    throw Error("Missing offline files");
}
self.oninstall = (e) => e.waitUntil(verify());
self.onactivate = (e) =>
  e.waitUntil(
    (async () => {
      await self.clients.claim();
      for (const key of await caches.keys()) {
        if (key.startsWith(prefix) && key !== name) await caches.delete(key);
      }
    })(),
  );
self.onmessage = (e) => {
  if (e.data === "watch") watcher = e.source;
  if (e.data === "activate") e.waitUntil(self.skipWaiting());
  if (e.data === "verify")
    e.waitUntil(
      verify(e.source)
        .then(() => e.source.postMessage({ id, ready: true }))
        .catch(() => e.source.postMessage({ id, ready: false })),
    );
};
self.onfetch = (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || !url.href.startsWith(root)) return;
  const path =
    url.pathname.slice(new URL(root).pathname.length) || "index.html";
  if (!Object.hasOwn(files, path)) return;
  e.respondWith(
    (async () => {
      const cached = await caches.match(root + path, { cacheName: name });
      if (cached) return cached;
      try {
        const fresh = await fetch(root + path, { cache: "no-store" });
        if (await valid(fresh, files[path])) {
          await (await caches.open(name)).put(root + path, fresh.clone());
          return fresh;
        }
      } catch {}
      return new Response(
        "Wake Rush needs a connection to repair its offline files. Reopen online.",
        { status: 503, headers: { "Content-Type": "text/plain" } },
      );
    })(),
  );
};
