'use client';

import { useEffect, useState, type ComponentProps } from 'react';
import type { TrainingPosition } from '@chess-prep/engine';
import { Button } from '@/components/ui/button';
import { browserEngine } from '@/lib/analysis/browser-engine';
import { Puzzle } from './puzzle';

/** Глубина для дебютной позиции: пара секунд в браузере. */
const DEPTH = 16;
const MAX_LINE = 10;

type Props = ComponentProps<typeof Puzzle>;

/**
 * Задача, у которой может не быть лучшего хода (привычка в дебюте): сначала его находит
 * Stockfish в браузере, потом — обычная задача. Если движок согласен с привычным ходом,
 * задачи нет — позиция пропускается без записи.
 */
export function ResolvedPuzzle(props: Props) {
  const p = props.position;
  const [resolved, setResolved] = useState<TrainingPosition | null | undefined>(
    p.bestUci ? p : undefined,
  );
  useEffect(() => {
    if (p.bestUci) return;
    let alive = true;
    void browserEngine()
      .evaluate(p.fen, DEPTH)
      .then((line) => {
        if (!alive) return;
        const uci = line?.uci[0];
        const san = line?.san[0];
        setResolved(
          uci && san && san !== p.playedSan
            ? { ...p, bestUci: uci, bestSan: san, line: line.san.slice(0, MAX_LINE) }
            : null,
        );
      });
    return () => {
      alive = false;
    };
  }, [p]);

  if (resolved) return <Puzzle {...props} position={resolved} />;
  if (resolved === undefined) {
    return <p className="text-sm text-muted">Stockfish готовит позицию…</p>;
  }
  return (
    <div className="grid gap-3 text-sm">
      <p>Stockfish не нашёл здесь хода заметно лучше вашего — эту позицию пропускаем.</p>
      <Button className="w-fit" onClick={() => props.onAnswer('unchecked')}>
        Дальше
      </Button>
    </div>
  );
}
