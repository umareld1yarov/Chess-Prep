import type { Color } from '@chess-prep/engine';
import { formatScore, whiteShare, type EngineLine } from '@/lib/analysis/uci-info';

/**
 * Цвета полосы — как фигуры, а не токены темы: в тёмной теме шкала stone перевёрнута,
 * и «белая» часть стала бы тёмной.
 */
const WHITE = '#f5f5f4';
const BLACK = '#2a2b30';

/** Вертикальная полоса оценки: белая часть — шансы белых; снизу цвет игрока. */
export function EvalBar({ line, orientation }: { line?: EngineLine; orientation: Color }) {
  const share = line ? whiteShare(line) : 0.5;
  const whitePct = `${(share * 100).toFixed(1)}%`;
  const whiteBottom = orientation === 'white';
  const label = line ? formatScore(line) : '…';
  const whiteAhead = share >= 0.5;

  return (
    <div
      className="relative w-5 shrink-0 overflow-hidden rounded-sm ring-1 ring-stone-300"
      style={{ background: BLACK }}
      title="Оценка Stockfish"
      aria-label={`Оценка ${label}`}
    >
      <div
        className="absolute inset-x-0 transition-[height] duration-300"
        style={{ background: WHITE, height: whitePct, [whiteBottom ? 'bottom' : 'top']: 0 }}
      />
      <span
        className="absolute inset-x-0 text-center text-[9px] leading-4 font-semibold"
        style={{
          color: whiteAhead ? BLACK : WHITE,
          [whiteAhead === whiteBottom ? 'bottom' : 'top']: 2,
        }}
      >
        {label}
      </span>
    </div>
  );
}
