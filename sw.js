const SHARE_CACHE = "voffice-share-cache-v1";

self.addEventListener("install", (event) => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);

  if (request.method === "POST" && url.pathname.endsWith("/")) {
    event.respondWith((async () => {
      try {
        const formData = await request.formData();
        const title = formData.get("title") || "";
        const text = formData.get("text") || "";
        const sharedUrl = formData.get("url") || "";
        const files = formData.getAll("shared_files") || [];

        const cache = await caches.open(SHARE_CACHE);
        const savedFiles = [];

        for (let i = 0; i < files.length; i++) {
          const file = files[i];
          if (file && typeof file === "object" && file.name) {
            const key = "/shared-file-" + Date.now() + "-" + i;
            await cache.put(key, new Response(file, {
              headers: { "Content-Type": file.type || "application/octet-stream" }
            }));
            savedFiles.push({
              key: key,
              name: file.name,
              type: file.type || "application/octet-stream"
            });
          }
        }

        await cache.put("/shared-meta.json", new Response(JSON.stringify({
          title: title,
          text: text,
          url: sharedUrl,
          files: savedFiles
        }), {
          headers: { "Content-Type": "application/json" }
        }));
      } catch (err) {
        // Ignore malformed share payloads and continue redirect
      }

      return Response.redirect("./?shared=1", 303);
    })());
  }
});