type OfflineGameEntry = {
  slug: string;
  isPlayable?: boolean;
};

/** Rutas públicas para preparar cada juego publicado y el mundo 3D. */
export function offlinePathsForGames(games: readonly OfflineGameEntry[]) {
  const gamePaths = games
    .filter((game) => game.isPlayable && /^[a-z0-9-]+$/.test(game.slug))
    .flatMap((game) => [`/juegos/${game.slug}`, `/juegos/${game.slug}/jugar`]);
  return [...new Set(["/mundo-3d", ...gamePaths])];
}
