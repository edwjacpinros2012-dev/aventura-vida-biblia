"use client";

import { useEffect, useMemo, useState } from "react";
import { VictoryPanel, useGameCompletion } from "@/components/games/game-shell";
import { isStraightSelection, WORD_SEARCH_BOARDS, WORD_SEARCH_LEVELS } from "@/lib/games/word-search-data";

export function WordSearchGame() {
  const { result, finish, resetCompletion } = useGameCompletion("word-search-bible");
  const [difficulty, setDifficulty] = useState<keyof typeof WORD_SEARCH_LEVELS>("Inicial");
  const [variant, setVariant] = useState(0);
  const [timerOn, setTimerOn] = useState(true);
  const [seconds, setSeconds] = useState(180);
  const [selected, setSelected] = useState<number[]>([]);
  const [found, setFound] = useState<string[]>([]);
  const [score, setScore] = useState(0);
  const [message, setMessage] = useState("Toca las letras en orden para formar una palabra.");
  const targetWords = WORD_SEARCH_LEVELS[difficulty];
  const letters = useMemo(() => WORD_SEARCH_BOARDS[variant].join("").split(""), [variant]);

  useEffect(() => {
    if (!timerOn || result) return;
    const timer = window.setInterval(() => setSeconds((value) => Math.max(0, value - 1)), 1000);
    return () => window.clearInterval(timer);
  }, [result, timerOn]);

  const reset = (nextDifficulty = difficulty, nextVariant = variant) => {
    setDifficulty(nextDifficulty); setVariant(nextVariant); setSeconds(nextDifficulty === "Inicial" ? 180 : 240); setSelected([]); setFound([]); setScore(0); setMessage("Toca las letras en orden para formar una palabra."); resetCompletion();
  };

  const chooseLetter = (index: number) => {
    if (result || (timerOn && seconds === 0) || selected.includes(index)) return;
    const candidate = [...selected, index];
    if (!isStraightSelection(candidate)) {
      setSelected([]);
      setMessage("Sigue letras vecinas en una sola línea recta para formar la palabra.");
      return;
    }
    const text = candidate.map((item) => letters[item]).join("");
    const reverse = text.split("").reverse().join("");
    const matched = targetWords.find((word) => word === text || word === reverse);
    if (matched && !found.includes(matched)) {
      const nextFound = [...found, matched];
      const nextScore = score + 50;
      setFound(nextFound); setScore(nextScore); setSelected([]); setMessage(`¡Encontraste ${matched}!`);
      if (nextFound.length === targetWords.length) finish({ points: nextScore + (timerOn ? Math.floor(seconds / 3) : 0), xp: difficulty === "Inicial" ? 90 : 120 });
      return;
    }
    const isPrefix = targetWords.some((word) => word.startsWith(text) || word.startsWith(reverse));
    if (isPrefix) { setSelected(candidate); setMessage(`Buscando: ${text}`); return; }
    setSelected([]); setMessage("Esa ruta no forma una palabra del nivel. ¡Intenta otra vez!");
  };

  const time = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
  if (timerOn && seconds === 0 && !result) return <section className="mx-auto mt-6 max-w-xl rounded-[1.7rem] bg-white p-6 text-center shadow-card sm:p-8"><span className="text-5xl">⏱️</span><h2 className="mt-4 font-display text-2xl font-black text-ink">Terminó el tiempo</h2><p className="mt-2 text-sm leading-6 text-ink/65">Puedes volver a intentarlo con el reloj o continuar sin límite de tiempo.</p><div className="mt-5 flex flex-wrap justify-center gap-3"><button type="button" onClick={() => reset(difficulty, variant)} className="rounded-xl bg-violet px-5 py-3 text-sm font-extrabold text-white">Reintentar</button><button type="button" onClick={() => { setTimerOn(false); setSeconds(0); setSelected([]); setMessage("Modo sin reloj: encuentra las palabras con calma."); }} className="rounded-xl border border-ink/10 bg-sky px-5 py-3 text-sm font-extrabold text-ink">Seguir sin reloj</button></div></section>;
  if (result) return <VictoryPanel description="Encontraste todas las palabras y encendiste el mapa con nuevas ideas." result={result} points={score + (timerOn ? Math.floor(seconds / 3) : 0)} xp={difficulty === "Inicial" ? 90 : 120} onPlayAgain={() => reset(difficulty, (variant + 1) % WORD_SEARCH_BOARDS.length)} />;
  return <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_280px]"><div className="rounded-[1.7rem] bg-white p-4 shadow-card sm:p-6"><div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-xs font-black uppercase tracking-[.16em] text-violet">Sopa de letras · Ruta {variant + 1}</p><p className="mt-1 text-sm font-bold text-ink/65">{message}</p></div>{timerOn && <span className={`rounded-xl px-3 py-2 font-display text-xl font-black ${seconds < 30 ? "bg-coral/15 text-coral" : "bg-sky text-ink"}`}>⏱ {time}</span>}</div><div className="mx-auto mt-6 grid max-w-xl grid-cols-10 gap-1.5 rounded-2xl bg-[#eef7ff] p-2 sm:gap-2 sm:p-3">{letters.map((letter, index) => <button type="button" key={`${letter}-${index}`} onClick={() => chooseLetter(index)} aria-label={`Letra ${letter}`} className={`aspect-square min-w-0 rounded-lg text-sm font-black outline-none transition-all focus-visible:ring-4 focus-visible:ring-violet/35 sm:text-base ${selected.includes(index) ? "bg-violet text-white scale-95" : "bg-white text-ink hover:bg-sun/50"}`}>{letter}</button>)}</div></div><aside className="rounded-[1.7rem] bg-[#edfaff] p-5 shadow-card"><p className="text-xs font-black uppercase tracking-[.16em] text-violet">Nivel y progreso</p><label className="mt-4 block text-sm font-bold text-ink">Dificultad<select value={difficulty} onChange={(event) => reset(event.target.value as keyof typeof WORD_SEARCH_LEVELS)} className="mt-2 h-11 w-full rounded-xl border border-ink/10 bg-white px-3 font-bold outline-none focus:border-violet focus:ring-4 focus:ring-violet/15"><option>Inicial</option><option>Explorador</option></select></label><label className="mt-4 flex items-center justify-between gap-3 rounded-xl bg-white p-3 text-sm font-bold text-ink"><span>Temporizador</span><input type="checkbox" checked={timerOn} onChange={(event) => setTimerOn(event.target.checked)} className="h-5 w-5 accent-violet" /></label><div className="mt-5"><p className="text-sm font-black text-ink">Palabras</p><div className="mt-3 grid grid-cols-2 gap-2">{targetWords.map((word) => <span key={word} className={`rounded-lg px-2.5 py-2 text-center text-xs font-black ${found.includes(word) ? "bg-leaf text-white" : "bg-white text-ink/60"}`}>{found.includes(word) ? "✓ " : ""}{word}</span>)}</div></div><p className="mt-5 rounded-xl bg-white p-3 text-sm font-bold text-violet">{score} puntos</p><button type="button" onClick={() => reset(difficulty, (variant + 1) % WORD_SEARCH_BOARDS.length)} className="mt-4 w-full rounded-xl border border-ink/10 bg-white px-4 py-3 text-sm font-extrabold text-ink hover:bg-sky focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-violet/25">Cambiar tablero</button></aside></div>;
}
