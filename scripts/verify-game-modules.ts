import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { games } from "@/lib/content";
import { internalGameRegistry } from "@/lib/games/registry";
import { WORD_SEARCH_BOARDS, WORD_SEARCH_LEVELS, wordExists } from "@/lib/games/word-search-data";

const playable = games.filter((game) => game.isPlayable);
assert.equal(playable.length, 17, "El catálogo debe conservar los 17 juegos jugables.");

const playerSource = readFileSync("components/games/game-player.tsx", "utf8");
const seedSource = readFileSync("prisma/seed.ts", "utf8");
for (const game of playable) {
  assert.ok(game.gameKey, `Falta gameKey en ${game.slug}`);
  assert.ok(internalGameRegistry[game.gameKey], `Falta registro interno para ${game.gameKey}`);
  assert.ok(playerSource.includes(game.gameKey), `GamePlayer no contiene el adaptador ${game.gameKey}`);
  assert.ok(seedSource.includes(`slug: "${game.slug}"`), `Falta el juego ${game.slug} en el seed de Prisma`);
  assert.ok(seedSource.includes(`moduleKey: "${game.gameKey}"`), `Falta el módulo ${game.gameKey} en el seed de Prisma`);
}

for (const [boardIndex, board] of WORD_SEARCH_BOARDS.entries()) {
  assert.equal(board.length, 10, `El tablero ${boardIndex + 1} debe tener 10 filas`);
  assert.ok(board.every((row) => row.length === 10), `El tablero ${boardIndex + 1} debe tener exactamente 10 columnas por fila`);
  for (const word of WORD_SEARCH_LEVELS.Explorador) {
    assert.ok(wordExists(board, word), `No se encuentra la palabra ${word} en el tablero ${boardIndex + 1}`);
  }
}

console.log(`PASS: ${playable.length} juegos tienen adaptador y registro; ambos tableros 10×10 contienen todas las palabras.`);
