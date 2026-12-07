import type { TrainingPosition } from '@chess-prep/engine';
import { KIND_LABEL, PHASE_LABEL } from '@/components/report/mistake-row';
import { formatDate, TIME_CLASS_LABEL } from '@/lib/format';
import type { PuzzleStatus } from './puzzle';

const SIDE = { white: 'белыми', black: 'чёрными' } as const;

/** Условие задачи и разбор после ответа. */
export function PuzzleFeedback({
  position: p,
  status,
  tried,
}: {
  position: TrainingPosition;
  status: PuzzleStatus;
  tried: string | null;
}) {
  const source = (
    <a
      href={p.url}
      target="_blank"
      rel="noreferrer"
      className="underline decoration-stone-300 underline-offset-2 hover:text-ink"
    >
      партии {formatDate(p.playedAt)}
    </a>
  );
  return (
    <div className="grid gap-2 text-sm">
      <p className="text-muted">
        {TIME_CLASS_LABEL[p.timeClass]}, {PHASE_LABEL[p.phase]}, ход {p.moveNumber}. Вы играете{' '}
        {SIDE[p.color]}.
      </p>
      {status === 'solving' && (
        <p className="text-base font-medium">
          В этой позиции вы допустили {KIND_LABEL[p.kind]}. Найдите лучший ход.
        </p>
      )}
      {status === 'correct' && (
        <p className="text-base font-medium text-win">
          Верно: <span className="font-mono">{p.bestSan}</span>. В {source} вы сыграли{' '}
          <span className="font-mono">{p.playedSan}</span>.
        </p>
      )}
      {status === 'wrong' && (
        <>
          <p className="text-base font-medium">
            Лучший ход — <span className="font-mono text-win">{p.bestSan}</span> (зелёная стрелка).
          </p>
          <p>
            {tried === p.playedSan
              ? 'Это тот же ход, что в партии, — он и был ошибкой.'
              : tried
                ? `Ваш ход ${tried} — не тот, что предлагает движок.`
                : 'Позиция вернётся на повторение позже.'}{' '}
            В {source} было <span className="font-mono">{p.playedSan}</span>.
          </p>
        </>
      )}
      <p className="text-xs text-muted">Засчитывается лучший ход по оценке Stockfish.</p>
    </div>
  );
}
