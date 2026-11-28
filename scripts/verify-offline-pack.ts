import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { games } from "@/lib/content";
import { offlinePathsForGames } from "@/lib/offline/pack";

const paths = offlinePathsForGames(games);
const playable = games.filter((game) => game.isPlayable);

assert.equal(paths.length, new Set(paths).size, "No debe haber rutas offline duplicadas.");
assert.ok(paths.includes("/mundo-3d"), "El mundo 3D debe incluirse en el paquete offline.");
for (const game of playable) {
  assert.ok(paths.includes(`/juegos/${game.slug}`), `Falta la ficha de ${game.slug}`);
  assert.ok(paths.includes(`/juegos/${game.slug}/jugar`), `Falta la ruta jugable de ${game.slug}`);
}
const worker = readFileSync("public/sw.js", "utf8");
assert.match(worker, /aventura-vida-shell-v8/, "Debe invalidarse la caché antigua.");
assert.match(worker, /cacheOfflineApi/, "El Service Worker debe leer el manifiesto dinámico.");
assert.match(worker, /Promise\.allSettled\(assetPaths/, "Debe comprobar todos los recursos de cada página.");
assert.match(worker, /OFFLINE_PACK_RESULT/, "Debe devolver el resultado de la descarga.");
assert.match(worker, /failedAssets\.length/, "No debe declarar éxito si fallan recursos.");
console.log(`PASS: ${playable.length} juegos jugables, ${paths.length} rutas offline únicas y validación de recursos del Service Worker.`);
