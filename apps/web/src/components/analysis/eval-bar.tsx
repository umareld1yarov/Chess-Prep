import type { Color } from '@chess-prep/engine';
import { formatScore, whiteShare, type EngineLine } from '@/lib/analysis/uci-info';

/** Вертикальная полоса оценки: белая часть — шансы белых; снизу цвет игрока. */
export function EvalBar({ line, orientation }: { line?: EngineLine; orientation: Color }) {
  const share = line ? whiteShare(line) : 0.5;
  const whitePct = `${(share * 100).toFixed(1)}%`;
  const whiteBottom = orientation === 'white';
  const label = line ? formatScore(line) : '…';
  const whiteAhead = share >= 0.5;

  return (
    <div
      className="relative w-5 shrink-0 overflow-hidden rounded-sm bg-stone-700 ring-1 ring-stone-300"
      title="Оценка Stockfish"
      aria-label={`Оценка ${label}`}
    >
      <div
        className="absolute inset-x-0 bg-stone-50 transition-[height] duration-300"
        style={{ height: whitePct, [whiteBottom ? 'bottom' : 'top']: 0 }}
      />
      <span
        className={`absolute inset-x-0 text-center text-[9px] font-semibold leading-4 ${
          whiteAhead ? 'text-stone-700' : 'text-stone-100'
        }`}
        style={{ [whiteAhead === whiteBottom ? 'bottom' : 'top']: 2 }}
      >
        {label}
      </span>
    </div>
  );
}
