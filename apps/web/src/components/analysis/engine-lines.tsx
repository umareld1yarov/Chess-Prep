import { MULTI_PV } from '@/lib/analysis/browser-engine';
import { formatScore, type EngineLine } from '@/lib/analysis/uci-info';
import { moveLabels } from '@/lib/analysis/variation';
import { figurine } from '@/lib/figurine';

/** Лучшие линии движка; клик по линии делает её первый ход на доске. */
export function EngineLines({
  fen,
  lines,
  gameOver,
  onPlay,
}: {
  fen: string;
  lines: EngineLine[];
  gameOver: boolean;
  onPlay: (san: string) => void;
}) {
  const depth = lines[0]?.depth;
  return (
    <div className="grid gap-1 rounded-lg bg-stone-100 p-2 text-sm">
      <p className="flex justify-between text-xs text-muted">
        <span>Stockfish 19</span>
        {depth !== undefined && <span>глубина {depth}</span>}
      </p>
      {gameOver && <p>Партия окончена в этой позиции.</p>}
      {!gameOver && lines.length === 0 && <p className="text-muted">Движок думает…</p>}
      {!gameOver &&
        lines.slice(0, MULTI_PV).map((line) => {
          const first = line.san[0];
          return (
            <button
              key={line.multipv}
              type="button"
              disabled={!first}
              onClick={() => first && onPlay(first)}
              className="flex gap-2 truncate rounded px-1 text-left hover:bg-stone-200"
              title="Сделать первый ход этой линии"
            >
              <span className="w-12 shrink-0 font-semibold tabular-nums">{formatScore(line)}</span>
              <span className="truncate">{figurine(moveLabels(fen, line.san).join(' '))}</span>
            </button>
          );
        })}
    </div>
  );
}
