'use client';

import { useEffect, useState } from 'react';
import { browserEngine } from '@/lib/analysis/browser-engine';
import { figurine } from '@/lib/figurine';

/** Глубина хватает для дебютной позиции и считается за пару секунд. */
const DEPTH = 16;

/** Лучший ход Stockfish в позиции, когда в сохранённых оценках его нет. */
export function EngineBest({ fen }: { fen: string }) {
  const [best, setBest] = useState<string | null | undefined>(undefined);
  useEffect(() => {
    let alive = true;
    void browserEngine()
      .evaluate(fen, DEPTH)
      .then((line) => {
        if (alive) setBest(line?.san[0] ?? null);
      });
    return () => {
      alive = false;
    };
  }, [fen]);
  if (best === null) return null;
  if (best === undefined) return <span className="text-muted"> Stockfish ищет ход лучше…</span>;
  return (
    <>
      {' '}
      Stockfish предлагает <span className="font-semibold text-win">{figurine(best)}</span>.
    </>
  );
}
