import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { games } from "@/lib/content";
import { internalGameRegistry } from "@/lib/games/registry";
import { isStraightSelection, WORD_SEARCH_BOARDS, WORD_SEARCH_LEVELS, wordExists } from "@/lib/games/word-search-data";

const playable = games.filter((game) => game.isPlayable);
assert.equal(playable.length, 17, "El catálogo debe conservar los 17 juegos jugables.");

const playerSource = readFileSync("components/games/game-player.tsx", "utf8");
const seedSource = readFileSync("prisma/seed.ts", "utf8");
const adventureSource = readFileSync("components/games/catalog-adventure-games.tsx", "utf8");
const heroesSource = readFileSync("components/games/little-big-heroes-game.tsx", "utf8");
const shellSource = readFileSync("components/games/game-shell.tsx", "utf8");
const blocksSource = readFileSync("components/games/block-fall-endless-game.tsx", "utf8");
const worldSource = readFileSync("components/creation-world.tsx", "utf8");
const offlineStorageSource = readFileSync("lib/offline/client-storage.ts", "utf8");
const puzzleSource = readFileSync("components/games/puzzle-game.tsx", "utf8");
const vowelsSource = readFileSync("components/games/vowels-game.tsx", "utf8");
const abcSource = readFileSync("components/games/baby-abc-game.tsx", "utf8");
const mazeSource = readFileSync("components/games/bible-maze-game.tsx", "utf8");
for (const game of playable) {
  assert.ok(game.gameKey, `Falta gameKey en ${game.slug}`);
  assert.ok(internalGameRegistry[game.gameKey], `Falta registro interno para ${game.gameKey}`);
  assert.ok(playerSource.includes(game.gameKey), `GamePlayer no contiene el adaptador ${game.gameKey}`);
  assert.match(playerSource, /satisfies Record<BiblicalGameKey/, "El lanzador debe exigir cobertura exhaustiva de todas las claves");
  assert.match(playerSource, /<UnavailableGame/, "Una clave de juego desconocida debe mostrar un error visible y no una pantalla vacía");
  assert.ok(seedSource.includes(`slug: "${game.slug}"`), `Falta el juego ${game.slug} en el seed de Prisma`);
  assert.ok(seedSource.includes(`moduleKey: "${game.gameKey}"`), `Falta el módulo ${game.gameKey} en el seed de Prisma`);
}

assert.ok(isStraightSelection([0, 1, 2]), "Debe aceptar una línea horizontal");
assert.ok(isStraightSelection([0, 11, 22]), "Debe aceptar una línea diagonal");
assert.equal(isStraightSelection([0, 1, 12]), false, "Debe rechazar un giro");
assert.equal(isStraightSelection([0, 2]), false, "Debe rechazar saltos de celdas");
assert.equal(isStraightSelection([0, 0]), false, "Debe rechazar celdas repetidas");
assert.doesNotMatch(adventureSource, /setPosition\(\(current\)\s*=>/, "Recolector de luz no debe ejecutar efectos dentro de un actualizador");
assert.doesNotMatch(heroesSource, /onClick=\{finishRun\}[^>]*>TERMINAR/, "Little Big Heroes no debe permitir reclamar una recompensa al abandonar la carrera");
assert.match(shellSource, /session\.current = null/, "Una sesión fallida debe poder solicitarse de nuevo");
assert.match(shellSource, /addEventListener\("online", retryConfirmation\)/, "Una sesión ya emitida debe reintentar su confirmación al recuperar conexión");
assert.match(blocksSource, /visibilitychange/, "Bloques sin fin debe pausar al ocultar la pestaña");
assert.match(blocksSource, /aria-pressed=\{paused\}/, "Bloques sin fin debe ofrecer pausa explícita");
assert.match(puzzleSource, /visibilitychange/, "El rompecabezas debe detectar cuándo se oculta la pestaña");
assert.match(puzzleSource, /!pageVisible/, "El temporizador del rompecabezas debe detenerse en segundo plano");
assert.ok(vowelsSource.includes("speechSynthesis.cancel"), "Vocales debe cancelar audio al desmontarse");
assert.ok(abcSource.includes("speechSynthesis.cancel"), "ABC debe cancelar audio al desmontarse");
assert.match(mazeSource, /onPointerCancel/, "El laberinto debe limpiar gestos táctiles cancelados");
assert.match(mazeSource, /touch-none/, "Los controles del laberinto deben impedir el scroll accidental");
assert.match(worldSource, /Math\.min\(dt,0\.05\)/, "El delta 3D debe limitarse tras una suspensión de pestaña");
assert.match(worldSource, /restoredComplete/, "El mundo 3D debe restaurar visualmente una misión ya completada");
assert.match(worldSource, /if\(restoredComplete\)return/, "La restauración de una misión completa no debe volver a conceder una recompensa");
assert.match(worldSource, /window\.addEventListener\("blur",clearInput\)/, "El avatar debe liberar teclas al perder el foco");
assert.match(worldSource, /lg:hidden/, "Los controles táctiles deben estar visibles en tabletas");
assert.match(offlineStorageSource, /transaction\.oncomplete = \(\) => \{ db\.close\(\); resolve\(result\); \}/, "IndexedDB solo debe confirmar escrituras tras el commit de la transacción");

for (const [boardIndex, board] of WORD_SEARCH_BOARDS.entries()) {
  assert.equal(board.length, 10, `El tablero ${boardIndex + 1} debe tener 10 filas`);
  assert.ok(board.every((row) => row.length === 10), `El tablero ${boardIndex + 1} debe tener exactamente 10 columnas por fila`);
  for (const word of WORD_SEARCH_LEVELS.Explorador) {
    assert.ok(wordExists(board, word), `No se encuentra la palabra ${word} en el tablero ${boardIndex + 1}`);
  }
}

console.log(`PASS: ${playable.length} juegos tienen adaptador y registro; controles, reintentos y almacenamiento offline endurecidos.`);
