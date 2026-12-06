const CACHE = "aventura-vida-shell-v8";
const SHELL = ["/","/juegos","/mision","/offline","/aventuras","/mundo-3d","/juegos/little-big-heroes-run-hero-run","/juegos/little-big-heroes-run-hero-run/jugar","/juegos/vocales-de-luz","/juegos/vocales-de-luz/jugar","/juegos/memoria-biblica","/juegos/memoria-biblica/jugar","/juegos/preguntas-de-aventura","/juegos/preguntas-de-aventura/jugar","/juegos/recolector-de-luz","/juegos/recolector-de-luz/jugar","/juegos/mundo-de-la-creacion","/juegos/mundo-de-la-creacion/jugar","/juegos/guardianes-del-jardin","/juegos/guardianes-del-jardin/jugar","/juegos/el-camino-del-rio","/juegos/el-camino-del-rio/jugar","/juegos/mapa-de-estrellas","/juegos/mapa-de-estrellas/jugar","/juegos/laberinto-biblico","/juegos/laberinto-biblico/jugar","/juegos/sopa-de-letras-biblica","/juegos/sopa-de-letras-biblica/jugar","/juegos/colorear-biblico","/juegos/colorear-biblico/jugar","/juegos/historias-biblicas-interactivas","/juegos/historias-biblicas-interactivas/jugar","/juegos/iq-biblico","/juegos/iq-biblico/jugar","/juegos/aprende-el-versiculo","/juegos/aprende-el-versiculo/jugar","/juegos/rompecabezas-biblico","/juegos/rompecabezas-biblico/jugar","/manifest.webmanifest","/icon","/icon-192","/icon-maskable"];
const OFFLINE_API = "/api/content/offline";

async function cacheRoute(cache, path) {
  const response = await fetch(path, { headers: { Accept: "text/html" }, cache: "no-store" });
  if (!response.ok) throw new Error(`No se pudo descargar ${path} (${response.status})`);
  const html = await response.clone().text();
  await cache.put(path, response);
  const referencedAssets = [
    ...[...html.matchAll(/(?:src|href)=["']([^"']+)["']/g)].map((match) => match[1]),
    ...[...html.matchAll(/url\(["']?([^)"']+)["']?\)/g)].map((match) => match[1]),
  ];
  const assetPaths = [...new Set(referencedAssets
    .map((value) => { try { return new URL(value, self.location.origin); } catch { return null; } })
    .filter((url) => url && url.origin === self.location.origin && (url.pathname.startsWith("/_next/") || /\.(?:js|css|png|jpe?g|webp|avif|gif|svg|woff2?|mp3|m4a|wav|ogg|mp4|webm|glb|gltf|bin|ktx2|basis)(?:\?|$)/i.test(url.pathname)))
    .map((url) => url.href))];
  const assetResults = await Promise.allSettled(assetPaths.map(async (asset) => {
    const assetResponse = await fetch(asset, { cache: "no-store" });
    if (!assetResponse.ok) throw new Error(`HTTP ${assetResponse.status}: ${asset}`);
    await cache.put(asset, assetResponse);
  }));
  const failedAssets = assetResults.flatMap((result, index) => result.status === "rejected" ? [assetPaths[index]] : []);
  if (failedAssets.length) throw new Error(`Fallaron ${failedAssets.length} recursos de ${path}: ${failedAssets.slice(0, 5).join(", ")}`);
  return { path, assets: assetPaths.length };
}

async function cacheOfflineApi(cache) {
  const response = await fetch(OFFLINE_API, { cache: "no-store" });
  if (!response.ok) throw new Error(`No se pudo descargar el catálogo offline (HTTP ${response.status})`);
  const snapshot = await response.clone().json();
  if (!snapshot || snapshot.schemaVersion !== 1 || !Array.isArray(snapshot.offlinePaths)) {
    throw new Error("El servidor devolvió un catálogo offline incompatible.");
  }
  await cache.put(OFFLINE_API, response);
  return snapshot.offlinePaths.filter((path) => typeof path === "string" && path.startsWith("/") && !path.startsWith("//"));
}

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    const results = await Promise.allSettled(["/","/offline","/manifest.webmanifest"].map((url) => cacheRoute(cache, url)));
    if (results.some((result) => result.status === "rejected")) {
      console.warn("La carcasa offline quedó parcial; se completará desde el botón de descarga.");
    }
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((key) => key.startsWith("aventura-vida-shell-") && key !== CACHE).map((key) => caches.delete(key))))
    .then(() => self.clients.claim()));
});

self.addEventListener("message", (event) => {
  if (event.data?.type !== "CACHE_OFFLINE_PACK") return;
  const port = event.ports?.[0];
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    const failed = [];
    let paths = [...SHELL];
    try {
      const dynamicPaths = await cacheOfflineApi(cache);
      paths = [...new Set([...paths, ...dynamicPaths])];
    } catch (error) {
      failed.push({ path: OFFLINE_API, reason: error instanceof Error ? error.message : "No se pudo descargar el catálogo" });
    }
    const results = await Promise.allSettled(paths.map(async (path) => {
      if (path === OFFLINE_API) return;
      if (/\.webmanifest$/.test(path) || /^\/icon(?:-|$)/.test(path)) {
        const response = await fetch(path, { cache: "no-store" });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        await cache.put(path, response);
        return;
      }
      return cacheRoute(cache, path);
    }));
    results.forEach((result, index) => {
      if (result.status === "rejected") failed.push({ path: paths[index], reason: result.reason instanceof Error ? result.reason.message : "Error de descarga" });
    });
    const completed = paths.length - results.filter((result) => result.status === "rejected").length;
    port?.postMessage({
      type: "OFFLINE_PACK_RESULT",
      ok: failed.length === 0,
      cached: completed,
      total: paths.length + (failed.some((item) => item.path === OFFLINE_API) ? 1 : 0),
      failed: failed.map((item) => item.path),
      details: failed.slice(0, 8),
    });
  })());
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;
  const isOfflineContent = url.pathname === OFFLINE_API;
  const isStaticAsset = url.pathname.startsWith("/_next/") || /\.(?:png|jpe?g|webp|avif|gif|svg|woff2?|mp3|m4a|wav|ogg|mp4|webm|glb|gltf|bin|ktx2|basis)$/i.test(url.pathname);
  const isNavigation = event.request.mode === "navigate";
  const isPrivateNavigation = ["/perfil", "/coleccion", "/pvp", "/multiplayer", "/admin"].some((path) => url.pathname === path || url.pathname.startsWith(`${path}/`));
  if (url.pathname.startsWith("/api/") && !isOfflineContent) return;
  if (isPrivateNavigation) return;

  event.respondWith(fetch(event.request).then((response) => {
    if (response.ok && (isOfflineContent || isStaticAsset || isNavigation)) {
      const copy = response.clone();
      void caches.open(CACHE).then((cache) => cache.put(event.request, copy));
    }
    return response;
  }).catch(async () => {
    const cache = await caches.open(CACHE);
    const cached = await cache.match(event.request) || await cache.match(url.pathname);
    if (cached) return cached;
    if (isNavigation) return (await cache.match("/offline")) || (await cache.match("/"));
    return Response.error();
  }));
});
