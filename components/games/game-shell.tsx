"use client";

import Link from "next/link";
import { Component, type ErrorInfo, type ReactNode, useCallback, useEffect, useRef, useState } from "react";
import { CharacterAvatar } from "@/components/character-avatar";
import { usePlayerProgress } from "@/components/player-progress-provider";
import { avatarFallbackFor } from "@/lib/characters/catalog";
import { achievementDetails, levelTitleFor, xpProgressFor, type GameReward, type RewardResult } from "@/types/player-progress";
import type { Game } from "@/types/content";

export function GameShell({ game, children }: { game: Game; children: ReactNode }) {
  const { progress, hydrated, identity } = usePlayerProgress();
  const xpProgress = xpProgressFor(progress.level, progress.xp);
  return (
    <section className="av-page mx-auto max-w-7xl px-4 pb-12 pt-8 sm:px-6 lg:px-8">
      <Link href={`/juegos/${game.slug}`} className="text-sm font-extrabold text-[#67e5e0] outline-none hover:underline focus-visible:ring-4 focus-visible:ring-teal-100/25">← Volver a la ficha</Link>
      <div className="av-panel mt-5 grid gap-5 rounded-[1.7rem] p-5 text-white shadow-lift sm:p-6 lg:grid-cols-[1fr_auto] lg:items-center">
        <div><p className="text-xs font-black uppercase tracking-[.2em] text-sun">Jugando ahora</p><h1 className="mt-2 font-display text-3xl font-black sm:text-4xl">{game.name}</h1><p className="mt-2 text-sm text-white/70">{game.tagline}</p><div className="mt-4 inline-flex items-center gap-2 rounded-xl bg-white/10 px-3 py-2 text-xs font-bold text-white/80"><CharacterAvatar avatarKey={identity.avatarKey} fallback={avatarFallbackFor(identity.avatarKey)} alt={`Avatar de ${identity.nickname}`} imageSizes="32px" className="grid h-8 w-8 place-items-center rounded-lg bg-sun text-base" /><span>{identity.nickname}</span></div></div>
        <div className="grid grid-cols-3 gap-2 text-center text-xs font-bold sm:min-w-72"><div className="rounded-xl bg-white/10 p-3"><p className="font-display text-xl text-sun">{hydrated ? progress.level : "—"}</p><p className="mt-1 text-white/55">{hydrated ? levelTitleFor(progress.level) : "Cargando"}</p></div><div className="rounded-xl bg-white/10 p-3"><p className="font-display text-xl text-sun">{hydrated ? progress.points : "—"}</p><p className="mt-1 text-white/55">Puntos</p></div><div className="rounded-xl bg-white/10 p-3"><p className="font-display text-xl text-sun">{hydrated ? progress.streak : "—"}</p><p className="mt-1 text-white/55">Racha</p></div><div className="col-span-3 rounded-xl bg-white/10 px-3 py-2 text-left"><div className="flex justify-between text-[11px] text-white/65"><span>Próximo nivel</span><span>{xpProgress.current}/{xpProgress.needed} XP</span></div><div className="mt-1.5 h-2 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-sun" style={{ width: `${Math.min(100, (xpProgress.current / xpProgress.needed) * 100)}%` }} /></div></div></div>
      </div>
      <section className="av-panel-soft mt-5 rounded-[1.5rem] p-4 sm:p-5" aria-label="Cómo jugar">
        <p className="text-xs font-black uppercase tracking-[.16em] text-[#67e5e0]">Cómo jugar</p>
        <ol className="mt-3 grid gap-2 sm:grid-cols-3">{game.objectives.slice(0, 3).map((objective, index) => <li key={objective} className="flex items-center gap-2 rounded-xl border border-white/10 bg-[#061923]/60 px-3 py-2 text-sm font-bold text-white/85"><span className="grid h-6 w-6 shrink-0 place-items-center rounded-lg bg-[#0d8795] text-xs text-white">{index + 1}</span>{objective}</li>)}</ol>
        <p className="mt-3 text-xs font-semibold text-white/65">Al terminar correctamente recibirás puntos y XP. Puedes volver a jugar con una nueva partida.</p>
      </section>
      <GameErrorBoundary key={game.slug}>{children}</GameErrorBoundary>
    </section>
  );
}

export function useGameCompletion(gameId: string) {
  const { completeGame, confirmAuthenticatedGame, identity, saveGameProgress, startAuthenticatedGame } = usePlayerProgress();
  const [result, setResult] = useState<RewardResult | null>(null);
  const session = useRef<Promise<string | null> | null>(null);
  const resultRef = useRef<RewardResult | null>(null);

  const ensureSession = useCallback(() => {
    if (!identity.authenticated) return Promise.resolve(null);
    if (!session.current) {
      const pending = startAuthenticatedGame(gameId);
      session.current = pending;
      void pending.catch(() => {
        if (session.current === pending) session.current = null;
      });
    }
    return session.current;
  }, [gameId, identity.authenticated, startAuthenticatedGame]);

  useEffect(() => {
    void ensureSession().catch(() => undefined);
  }, [ensureSession]);

  useEffect(() => {
    if (!identity.authenticated) return;
    let confirming = false;
    const retryConfirmation = () => {
      if (!resultRef.current || !session.current || confirming) return;
      confirming = true;
      void session.current
        .then((sessionId) => sessionId ? confirmAuthenticatedGame(sessionId) : null)
        .catch(() => undefined)
        .finally(() => { confirming = false; });
    };
    window.addEventListener("online", retryConfirmation);
    return () => window.removeEventListener("online", retryConfirmation);
  }, [confirmAuthenticatedGame, identity.authenticated]);

  const finish = useCallback((reward: Omit<GameReward, "gameId">) => {
    if (resultRef.current) return resultRef.current;
    const next = completeGame({ gameId, ...reward });
    resultRef.current = next;
    setResult(next);
    saveGameProgress(gameId, { completedAt: new Date().toISOString(), lastReward: reward });
    // El cliente puede terminar la experiencia visual, pero el resultado de
    // una cuenta no se concede hasta que la sesión es validada por el servidor.
    if (identity.authenticated) {
      void ensureSession()
        .then((sessionId) => sessionId ? confirmAuthenticatedGame(sessionId) : null)
        .catch(() => undefined);
    }
    return next;
  }, [completeGame, confirmAuthenticatedGame, ensureSession, gameId, identity.authenticated, saveGameProgress]);
  const resetCompletion = useCallback(() => {
    session.current = null;
    resultRef.current = null;
    setResult(null);
  }, []);
  return { result, finish, saveGameProgress, resetCompletion };
}

export function VictoryPanel({ title = "¡Aventura completada!", description, result, points, xp, onPlayAgain, actionLabel = "Jugar otra vez", secondaryAction }: { title?: string; description: string; result: RewardResult | null; points: number; xp: number; onPlayAgain: () => void; actionLabel?: string; secondaryAction?: { label: string; onAction: () => void } }) {
  const { identity, progressSyncState } = usePlayerProgress();
  const confirmation = !identity.authenticated ? null
    : progressSyncState === "synced" ? "Recompensa confirmada por tu cuenta."
      : progressSyncState === "error" ? "No pudimos confirmar la recompensa todavía. Revisa tu conexión e inténtalo de nuevo más tarde."
        : "Confirmando la recompensa con tu cuenta…";
  return <div className="av-panel mx-auto mt-6 max-w-2xl overflow-hidden rounded-[1.7rem] p-6 text-center shadow-card sm:p-8"><div className="mx-auto flex w-fit items-center gap-3 rounded-2xl border border-teal-100/15 bg-[#061923]/55 px-3 py-2 text-left"><CharacterAvatar avatarKey={identity.avatarKey} fallback={avatarFallbackFor(identity.avatarKey)} alt={`Avatar de ${identity.nickname}`} imageSizes="40px" className="grid h-10 w-10 place-items-center rounded-xl bg-[#f5bd4d] text-xl" /><div><p className="text-[10px] font-black uppercase tracking-[.16em] text-[#f5bd4d]">Recompensa de</p><p className="text-sm font-extrabold text-[#f5e5b9]">{identity.nickname}</p></div></div><span className="mx-auto mt-4 grid h-16 w-16 place-items-center rounded-[1.5rem] bg-[#f5bd4d] text-4xl shadow-card">🏆</span><p className="mt-5 text-xs font-black uppercase tracking-[.2em] text-[#f5bd4d]">Nivel completado</p><h2 className="mt-2 font-display text-3xl font-black text-[#f5e5b9]">{title}</h2><p className="mx-auto mt-3 max-w-lg text-sm leading-6 text-white/70">{description}</p><div className="mt-5 grid grid-cols-2 gap-3"><div className="rounded-xl border border-teal-100/15 bg-[#061923]/55 p-4"><p className="font-display text-2xl font-black text-[#f5cf74]">+{points}</p><p className="mt-1 text-xs font-bold text-white/55">Puntos</p></div><div className="rounded-xl border border-teal-100/15 bg-[#061923]/55 p-4"><p className="font-display text-2xl font-black text-[#74e2b0]">+{xp}</p><p className="mt-1 text-xs font-bold text-white/55">XP</p></div></div>{confirmation && <p role="status" className={`mt-4 rounded-xl px-4 py-3 text-sm font-bold ${progressSyncState === "error" ? "bg-coral/15 text-[#ffb2a7]" : "bg-teal-100/10 text-[#c8f5da]"}`}>{confirmation}</p>}{result && result.newAchievementIds.length > 0 && <div className="mt-4 rounded-xl border border-teal-100/15 bg-[#061923]/55 p-4 text-left"><p className="text-xs font-black uppercase tracking-[.16em] text-[#67e5e0]">Nuevo logro</p>{result.newAchievementIds.map((id) => <p className="mt-2 text-sm font-bold text-white" key={id}>{achievementDetails[id].icon} {achievementDetails[id].title}</p>)}</div>}<div className="mt-6 flex flex-wrap justify-center gap-3"><button type="button" onClick={onPlayAgain} className="av-gold-button rounded-xl px-5 py-3 text-sm font-extrabold outline-none focus-visible:ring-4 focus-visible:ring-[#f5bd4d]/30">{actionLabel}</button>{secondaryAction && <button type="button" onClick={secondaryAction.onAction} className="rounded-xl border border-white/15 bg-white/10 px-5 py-3 text-sm font-extrabold text-white outline-none transition-colors hover:bg-white/15 focus-visible:ring-4 focus-visible:ring-teal-100/25">{secondaryAction.label}</button>}</div></div>;
}

export function GameLoading() {
  return <div className="mt-6 grid min-h-80 place-items-center rounded-[1.7rem] bg-white shadow-card"><div className="text-center"><span className="mx-auto grid h-12 w-12 animate-pulse place-items-center rounded-2xl bg-violet text-xl text-white">✦</span><p className="mt-4 text-sm font-bold text-ink/65">Preparando la aventura…</p></div></div>;
}

type BoundaryProps = { children: ReactNode };
type BoundaryState = { hasError: boolean };

class GameErrorBoundary extends Component<BoundaryProps, BoundaryState> {
  state: BoundaryState = { hasError: false };
  static getDerivedStateFromError() { return { hasError: true }; }
  componentDidCatch(error: Error, info: ErrorInfo) { console.error("Game module crashed", { error, componentStack: info.componentStack }); }
  render() {
    if (!this.state.hasError) return this.props.children;
    return <div className="mt-6 rounded-[1.7rem] border border-coral/20 bg-white p-8 text-center shadow-card"><span className="text-4xl">🧭</span><h2 className="mt-3 font-display text-2xl font-black text-ink">Esta aventura necesita reiniciarse</h2><p className="mx-auto mt-2 max-w-md text-sm leading-6 text-ink/65">No se perdió ningún dato. Actualiza la página para volver a intentarlo.</p><button type="button" onClick={() => window.location.reload()} className="mt-5 rounded-xl bg-violet px-4 py-3 text-sm font-extrabold text-white">Reintentar</button></div>;
  }
}

export function useReadyGame() {
  const [ready, setReady] = useState(false);
  useEffect(() => { const timer = window.setTimeout(() => setReady(true), 140); return () => window.clearTimeout(timer); }, []);
  return ready;
}
