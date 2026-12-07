'use client';

import { useEffect, useState } from 'react';
import { Chess } from 'chess.js';
import { browserEngine } from '@/lib/analysis/browser-engine';
import type { EngineLine } from '@/lib/analysis/uci-info';

/** Линии Stockfish для позиции; пересчитываются при каждой смене позиции. */
export function useEngineLines(fen: string): { lines: EngineLine[]; gameOver: boolean } {
  const [state, setState] = useState<{ fen: string; lines: EngineLine[] }>({ fen, lines: [] });
  const gameOver = new Chess(fen).isGameOver();

  useEffect(() => {
    if (gameOver) return;
    return browserEngine().analyze(fen, (lines) => setState({ fen, lines }));
  }, [fen, gameOver]);

  // Линии от прошлой позиции не показываем, пока не пришли новые.
  return { lines: state.fen === fen ? state.lines : [], gameOver };
}
