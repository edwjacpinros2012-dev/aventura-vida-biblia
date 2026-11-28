"use client";

import type { ReactNode } from "react";
import type { Game, BiblicalGameKey } from "@/types/content";
import { BibleMazeGame } from "@/components/games/bible-maze-game";
import { ColoringGame } from "@/components/games/coloring-game";
import { GardenHelpersGame, LightCollectorGame, RiverPathGame, StarMapGame } from "@/components/games/catalog-adventure-games";
import { GameLoading, GameShell, useReadyGame } from "@/components/games/game-shell";
import { IqGame } from "@/components/games/iq-game";
import { MemoryGame } from "@/components/games/memory-game";
import { PuzzleGame } from "@/components/games/puzzle-game";
import { QuizGame } from "@/components/games/quiz-game";
import { StoryGame } from "@/components/games/story-game";
import { VerseGame } from "@/components/games/verse-game";
import { BabyAbcGame } from "@/components/games/baby-abc-game";
import { WordSearchGame } from "@/components/games/word-search-game";
import { LittleBigHeroesGame } from "@/components/games/little-big-heroes-game";
import { CreationWorld } from "@/components/creation-world";
import { BlockFallEndlessGame } from "@/components/games/block-fall-endless-game";

const gameComponents = {
  "word-search": () => <WordSearchGame />,
  coloring: () => <ColoringGame />,
  quiz: (game: Game) => <QuizGame gameSlug={game.slug} />,
  story: () => <StoryGame />,
  memory: () => <MemoryGame />,
  iq: () => <IqGame />,
  verse: () => <VerseGame />,
  puzzle: () => <PuzzleGame />,
  "light-collector": () => <LightCollectorGame />,
  "garden-helpers": () => <GardenHelpersGame />,
  "river-path": () => <RiverPathGame />,
  "star-map": () => <StarMapGame />,
  "bible-maze": () => <BibleMazeGame />,
  vowels: () => <BabyAbcGame />,
  "little-big-heroes": () => <LittleBigHeroesGame />,
  "creation-world": () => <CreationWorld />,
  "block-fall-endless": () => <BlockFallEndlessGame />,
} satisfies Record<BiblicalGameKey, (game: Game) => ReactNode>;

function UnavailableGame({ gameKey }: { gameKey: string }) {
  return (
    <div role="alert" className="mt-6 rounded-3xl border border-amber-200/30 bg-[#092a38] p-8 text-center text-white">
      <p className="text-3xl" aria-hidden="true">🧭</p>
      <h2 className="mt-3 text-xl font-black">Esta aventura no está disponible</h2>
      <p className="mt-2 text-sm text-white/70">No encontramos un módulo válido para esta aventura ({gameKey}). Vuelve a la ficha del juego e inténtalo de nuevo.</p>
    </div>
  );
}

export function GamePlayer({ game }: { game: Game }) {
  const ready = useReadyGame();
  if (!ready) return <GameShell game={game}><GameLoading /></GameShell>;

  const renderGame = game.gameKey ? gameComponents[game.gameKey] : undefined;
  if (!renderGame) {
    return <GameShell game={game}><UnavailableGame gameKey={game.gameKey ?? "sin-clave"} /></GameShell>;
  }

  return <GameShell game={game}>{renderGame(game)}</GameShell>;
}
