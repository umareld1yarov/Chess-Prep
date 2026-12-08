import { formatClock, type AnswerEval, type TrainingPosition } from '@chess-prep/engine';
import { KIND_LABEL, PHASE_LABEL } from '@/components/report/mistake-row';
import type { CheckedAnswer } from '@/lib/analysis/check-answer';
import { formatScore } from '@/lib/analysis/uci-info';
import { formatDate, TIME_CLASS_LABEL } from '@/lib/format';
import { motifSentence } from '@/lib/motif-text';
import type { PuzzleStatus } from './puzzle';

const SIDE = { white: 'белыми', black: 'чёрными' } as const;

const score = (e: AnswerEval) => (e.checkmate ? 'мат' : formatScore(e));
const Mono = ({ children }: { children: string }) => <span className="font-mono">{children}</span>;

/** Условие задачи и разбор после ответа. */
export function PuzzleFeedback({
  position: p,
  status,
  tried,
  checked,
}: {
  position: TrainingPosition;
  status: PuzzleStatus;
  tried: string | null;
  checked: CheckedAnswer | null;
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
  const inGame = (
    <>
      В {source} вы сыграли <Mono>{p.playedSan}</Mono>.
    </>
  );
  const alternative = status === 'correct' && tried !== null && tried !== p.bestSan;
  // Подсказку «что случилось» показываем только после ответа: до него это спойлер.
  const what =
    status === 'correct' || status === 'wrong' ? motifSentence(p.motif, p.playedSan) : null;

  return (
    <div className="grid gap-2 text-sm">
      <p className="text-muted">
        {TIME_CLASS_LABEL[p.timeClass]}, {PHASE_LABEL[p.phase]}, ход {p.moveNumber}
        {p.timeTrouble && p.clock !== null && `, на часах было ${formatClock(p.clock)}`}. Вы играете{' '}
        {SIDE[p.color]}.
      </p>
      {status === 'solving' && (
        <p className="text-base font-medium">
          В этой позиции вы допустили {KIND_LABEL[p.kind]}. Найдите лучший ход.
        </p>
      )}
      {status === 'checking' && (
        <p className="text-base font-medium">
          Проверяю ход <Mono>{tried ?? ''}</Mono>…
        </p>
      )}
      {status === 'correct' && !alternative && (
        <p className="text-base font-medium text-win">
          Лучший ход: <Mono>{p.bestSan}</Mono>. {inGame}
        </p>
      )}
      {alternative && (
        <>
          <p className="text-base font-medium text-win">
            Тоже сильный ход: <Mono>{tried}</Mono> — засчитано.
          </p>
          <p>
            {checked?.verdict.slowerMate ? 'Мат есть, но быстрее ставит ' : 'Движок предпочитает '}
            <Mono>{p.bestSan}</Mono> (зелёная стрелка). {inGame}
          </p>
        </>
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
                ? `Ваш ход ${tried} заметно слабее.`
                : 'Позиция вернётся на повторение позже.'}{' '}
            {checked && (
              <>
                Оценка после него <Mono>{score(checked.tried)}</Mono>, после лучшего —{' '}
                <Mono>{score(checked.best)}</Mono>.{' '}
              </>
            )}
            {inGame}
          </p>
        </>
      )}
      {what && (
        <p className="font-medium text-amber-800">
          Что было в партии: {what.charAt(0).toLowerCase() + what.slice(1)}
        </p>
      )}
      <p className="text-xs text-muted">
        Засчитывается лучший ход Stockfish и любой почти равный ему.
      </p>
    </div>
  );
}
