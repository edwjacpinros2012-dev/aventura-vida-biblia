"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { VictoryPanel, useGameCompletion } from "@/components/games/game-shell";

type Cell = string | null;
type Board = Cell[][];
type Piece = { shape: number[][]; x: number; y: number; color: string };

const WIDTH = 10;
const HEIGHT = 20;
const SHAPES = [
  { color: "#38bdf8", shape: [[1, 1, 1, 1]] },
  { color: "#facc15", shape: [[1, 1], [1, 1]] },
  { color: "#a78bfa", shape: [[0, 1, 0], [1, 1, 1]] },
  { color: "#4ade80", shape: [[0, 1, 1], [1, 1, 0]] },
  { color: "#fb7185", shape: [[1, 1, 0], [0, 1, 1]] },
  { color: "#fb923c", shape: [[1, 0, 0], [1, 1, 1]] },
  { color: "#60a5fa", shape: [[0, 0, 1], [1, 1, 1]] },
] as const;

function emptyBoard(): Board {
  return Array.from({ length: HEIGHT }, () => Array<Cell>(WIDTH).fill(null));
}
function newPiece(): Piece {
  const selected = SHAPES[Math.floor(Math.random() * SHAPES.length)];
  return { shape: selected.shape.map((row) => [...row]), x: Math.floor((WIDTH - selected.shape[0].length) / 2), y: 0, color: selected.color };
}
function fits(board: Board, piece: Piece): boolean {
  return piece.shape.every((row, y) => row.every((cell, x) => {
    if (!cell) return true;
    const bx = piece.x + x;
    const by = piece.y + y;
    return bx >= 0 && bx < WIDTH && by < HEIGHT && (by < 0 || board[by][bx] === null);
  }));
}
function rotate(shape: number[][]): number[][] {
  return shape[0].map((_, x) => shape.map((row) => row[x]).reverse());
}

export function BlockFallEndlessGame() {
  const { result, finish, resetCompletion } = useGameCompletion("block-fall-endless");
  const [board, setBoard] = useState<Board>(emptyBoard);
  const [piece, setPiece] = useState<Piece>(newPiece);
  const [score, setScore] = useState(0);
  const [lines, setLines] = useState(0);
  const [level, setLevel] = useState(1);
  const [running, setRunning] = useState(false);
  const [paused, setPaused] = useState(false);
  const [visible, setVisible] = useState(true);
  const [best, setBest] = useState(0);
  const boardRef = useRef(board);
  const pieceRef = useRef(piece);
  const runningRef = useRef(false);
  const overRef = useRef(false);
  const scoreRef = useRef(0);
  const linesRef = useRef(0);
  const levelRef = useRef(1);

  const setCurrentBoard = (next: Board) => { boardRef.current = next; setBoard(next); };
  const setCurrentPiece = (next: Piece) => { pieceRef.current = next; setPiece(next); };
  const endGame = useCallback(() => {
    if (overRef.current) return;
    overRef.current = true;
    runningRef.current = false;
    setRunning(false);
    const finalScore = scoreRef.current;
    try {
      const saved = Number(localStorage.getItem("av-block-fall-best") ?? 0);
      const record = Math.max(saved, finalScore);
      localStorage.setItem("av-block-fall-best", String(record));
      setBest(record);
    } catch { /* El juego sigue funcionando si el almacenamiento está lleno o bloqueado. */ }
    finish({ points: Math.max(20, finalScore), xp: Math.max(10, Math.floor(finalScore / 25)) });
  }, [finish]);

  const lockPiece = useCallback((current: Piece) => {
    const nextBoard = boardRef.current.map((row) => [...row]);
    current.shape.forEach((row, y) => row.forEach((cell, x) => {
      if (cell && current.y + y >= 0) nextBoard[current.y + y][current.x + x] = current.color;
    }));
    const remaining = nextBoard.filter((row) => row.some((cell) => cell === null));
    const cleared = HEIGHT - remaining.length;
    const compacted = [...Array.from({ length: cleared }, () => Array<Cell>(WIDTH).fill(null)), ...remaining];
    setCurrentBoard(compacted);
    if (cleared > 0) {
      const points = [0, 100, 300, 500, 800][cleared] ?? cleared * 200;
      scoreRef.current += points * levelRef.current;
      setScore(scoreRef.current);
      linesRef.current += cleared;
      setLines(linesRef.current);
      levelRef.current = Math.floor(linesRef.current / 10) + 1;
      setLevel(levelRef.current);
    }
    const nextPiece = newPiece();
    if (!fits(compacted, nextPiece)) {
      endGame();
      return;
    }
    setCurrentPiece(nextPiece);
  }, [endGame]);

  const step = useCallback((dx: number, dy: number) => {
    if (!runningRef.current || overRef.current) return;
    const current = pieceRef.current;
    const next = { ...current, x: current.x + dx, y: current.y + dy };
    if (fits(boardRef.current, next)) setCurrentPiece(next);
    else if (dy > 0) lockPiece(current);
  }, [lockPiece]);

  const turn = useCallback(() => {
    if (!runningRef.current) return;
    const current = pieceRef.current;
    const rotated = rotate(current.shape);
    for (const offset of [0, -1, 1, -2, 2]) {
      const candidate = { ...current, shape: rotated, x: current.x + offset };
      if (fits(boardRef.current, candidate)) { setCurrentPiece(candidate); break; }
    }
  }, []);

  const hardDrop = useCallback(() => {
    if (!runningRef.current) return;
    let current = pieceRef.current;
    let next = { ...current, y: current.y + 1 };
    while (fits(boardRef.current, next)) {
      current = next;
      next = { ...current, y: current.y + 1 };
    }
    lockPiece(current);
  }, [lockPiece]);

  const start = () => {
    const freshBoard = emptyBoard();
    const freshPiece = newPiece();
    boardRef.current = freshBoard;
    pieceRef.current = freshPiece;
    runningRef.current = true;
    overRef.current = false;
    scoreRef.current = 0;
    linesRef.current = 0;
    levelRef.current = 1;
    setBoard(freshBoard);
    setPiece(freshPiece);
    setScore(0);
    setLines(0);
    setLevel(1);
    setRunning(true);
    setPaused(false);
    resetCompletion();
  };

  useEffect(() => {
    try { setBest(Number(localStorage.getItem("av-block-fall-best") ?? 0)); } catch { setBest(0); }
  }, []);

  useEffect(() => {
    const updateVisibility = () => setVisible(document.visibilityState === "visible");
    updateVisibility();
    document.addEventListener("visibilitychange", updateVisibility);
    return () => document.removeEventListener("visibilitychange", updateVisibility);
  }, []);

  useEffect(() => {
    if (!running || paused || !visible) return;
    const timer = window.setInterval(() => step(0, 1), Math.max(110, 760 - (level - 1) * 55));
    return () => window.clearInterval(timer);
  }, [level, paused, running, step, visible]);

  useEffect(() => {
    if (!running || paused || !visible) return;
    const onKey = (event: KeyboardEvent) => {
      const actions: Record<string, () => void> = {
        ArrowLeft: () => step(-1, 0),
        ArrowRight: () => step(1, 0),
        ArrowDown: () => step(0, 1),
        ArrowUp: turn,
        Space: hardDrop,
      };
      const action = actions[event.code];
      if (!action) return;
      event.preventDefault();
      action();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [hardDrop, paused, running, step, turn, visible]);

  if (result) return <VictoryPanel title="¡Buen récord de bloques!" description="Cada fila despejada suma puntos. Puedes volver a jugar para superar tu marca." result={result} points={Math.max(20, score)} xp={Math.max(10, Math.floor(score / 25))} onPlayAgain={start} actionLabel="Jugar otra vez" />;

  const display = board.map((row) => [...row]);
  piece.shape.forEach((row, y) => row.forEach((cell, x) => {
    const bx = piece.x + x;
    const by = piece.y + y;
    if (cell && by >= 0 && by < HEIGHT && bx >= 0 && bx < WIDTH) display[by][bx] = piece.color;
  }));

  return (
    <section className="mt-6 rounded-[1.7rem] border border-white/10 bg-[#071b2b] p-4 text-white shadow-card sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><p className="text-xs font-black uppercase tracking-[.18em] text-cyan-300">Arcade · sin fin</p><h2 className="mt-1 font-display text-3xl font-black">Bloques sin fin</h2><p className="mt-1 text-sm text-white/65">Completa filas y mantén el tablero despejado.</p></div>
        <div className="grid grid-cols-3 gap-2 text-center text-xs font-bold"><div className="rounded-xl bg-white/10 px-3 py-2"><b className="block text-xl text-amber-300">{score}</b>Puntos</div><div className="rounded-xl bg-white/10 px-3 py-2"><b className="block text-xl text-cyan-300">{lines}</b>Filas</div><div className="rounded-xl bg-white/10 px-3 py-2"><b className="block text-xl text-emerald-300">{level}</b>Nivel</div></div>
      </div>
      <div className="mt-5 grid gap-5 md:grid-cols-[minmax(0,1fr)_210px]">
        <div className="mx-auto w-full max-w-[340px] rounded-xl border border-white/15 bg-[#0b2638] p-2">
          <div className="grid grid-cols-10 gap-[2px]" aria-label="Tablero de bloques">
            {display.flatMap((row, y) => row.map((cell, x) => <div key={y * WIDTH + x} className="aspect-square rounded-[2px] border border-white/5" style={{ backgroundColor: cell ?? "#102f43", boxShadow: cell ? "inset 0 1px 2px #ffffff55" : undefined }} />))}
          </div>
        </div>
        <aside className="flex flex-col gap-3">
          <div className="rounded-xl bg-white/10 p-3"><p className="text-xs font-black uppercase tracking-wider text-amber-300">Tu mejor marca</p><p className="mt-1 text-2xl font-black">{best}</p></div>
          <p className="text-xs leading-5 text-white/65">← → mover · ↑ girar · ↓ bajar · Espacio caída rápida</p>
          {running && <button type="button" aria-pressed={paused} onClick={() => setPaused((value) => !value)} className="rounded-xl border border-white/15 bg-white/10 px-4 py-3 font-black text-white">{paused ? "Continuar" : "Pausar"}</button>}
          {paused && <p role="status" className="rounded-xl bg-amber-300/15 p-3 text-xs font-bold text-amber-200">Partida en pausa. Continúa cuando estés listo.</p>}
          {!visible && running && <p role="status" className="rounded-xl bg-white/10 p-3 text-xs font-bold text-white/70">Pausa automática al salir de esta pestaña.</p>}
          {!running && <button type="button" onClick={start} className="rounded-xl bg-amber-300 px-4 py-3 font-black text-[#142536]">{overRef.current ? "Volver a jugar" : "Empezar"}</button>}
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-2">
            <button type="button" disabled={!running || paused || !visible} onClick={() => step(-1, 0)} className="rounded-xl bg-white/10 py-3 text-xl font-black disabled:opacity-30">←</button>
            <button type="button" disabled={!running || paused || !visible} onClick={turn} className="rounded-xl bg-white/10 py-3 text-xl font-black disabled:opacity-30">↻</button>
            <button type="button" disabled={!running || paused || !visible} onClick={() => step(1, 0)} className="rounded-xl bg-white/10 py-3 text-xl font-black disabled:opacity-30">→</button>
            <button type="button" disabled={!running || paused || !visible} onClick={() => step(0, 1)} className="rounded-xl bg-white/10 py-3 text-xl font-black disabled:opacity-30">↓</button>
            <button type="button" disabled={!running || paused || !visible} onClick={hardDrop} className="col-span-2 rounded-xl bg-cyan-500 py-3 text-sm font-black text-[#062033] disabled:opacity-30 sm:col-span-2">Caída rápida</button>
          </div>
        </aside>
      </div>
      <p className="mt-4 text-center text-[11px] text-white/45">Partida interminable · dificultad progresiva · controles táctiles y teclado</p>
    </section>
  );
}
