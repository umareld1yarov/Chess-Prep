import { formatClock, type AnswerEval, type TrainingPosition } from '@chess-prep/engine';
import { moveUrl, PHASE_LABEL } from '@/components/report/mistake-row';
import type { CheckedAnswer } from '@/lib/analysis/check-answer';
import { formatScore } from '@/lib/analysis/uci-info';
import { formatDate, TIME_CLASS_LABEL } from '@/lib/format';
import { figurine, figurineText } from '@/lib/figurine';
import { motifSentence } from '@/lib/motif-text';
import { openingNameRu } from '@/lib/opening-names';
import { useGuest } from '@/lib/training-history';
import type { PuzzleStatus } from './puzzle';

/** «Вы допустили зевок / ошибку» — винительный падеж. */
const MADE = { blunder: 'зевок', mistake: 'ошибку' } as const;

const SIDE = { white: 'белыми', black: 'чёрными' } as const;

const score = (e: AnswerEval) => (e.checkmate ? 'мат' : formatScore(e));
/** Ход фигурками: ♘f3 вместо Nf3. */
const Mono = ({ children }: { children: string }) => (
  <span className="font-semibold">{figurine(children)}</span>
);

/** Условие задачи и разбор после ответа. */
export function PuzzleFeedback({
  position: p,
  status,
  tried,
  checked,
  prompt,
}: {
  position: TrainingPosition;
  status: PuzzleStatus;
  tried: string | null;
  checked: CheckedAnswer | null;
  /** Свой вопрос вместо обычного «Найдите лучший ход» (например, после шага с угрозой). */
  prompt?: string;
}) {
  const guest = useGuest();
  // Ссылка сразу на этот ход в партии: не нужно запоминать номер и искать его.
  const ply = (p.moveNumber - 1) * 2 + (p.color === 'black' ? 1 : 0);
  const source = (
    <a
      href={moveUrl({ url: p.url, ply })}
      target="_blank"
      rel="noreferrer"
      className="font-medium text-felt underline decoration-felt/40 underline-offset-2 hover:decoration-felt"
    >
      партии {formatDate(p.playedAt)}, ход {p.moveNumber} ↗
    </a>
  );
  const inGame = p.habit ? (
    <>
      Ваш обычный ход в дебюте «{openingNameRu(p.habit.family)}»: последний раз — в {source}
    </>
  ) : (
    <>
      В {source} вы сыграли <Mono>{p.playedSan}</Mono>.
    </>
  );
  const alternative = status === 'correct' && tried !== null && tried !== p.bestSan;
  // Подсказку «что случилось» показываем только после ответа: до него это спойлер.
  const answered = status === 'correct' || status === 'wrong' || status === 'unchecked';
  const what = answered ? motifSentence(p.motif, p.playedSan) : null;
  const whatText = what ? figurineText(what) : '';

  return (
    <div className="grid gap-2 text-sm">
      <p className="text-muted">
        {TIME_CLASS_LABEL[p.timeClass]}, {PHASE_LABEL[p.phase]}, ход {p.moveNumber}
        {p.timeTrouble && p.clock !== null && `, на часах было ${formatClock(p.clock)}`}. Вы играете{' '}
        {SIDE[p.color]}.
      </p>
      {status === 'solving' && (
        <p className="text-lg leading-snug font-semibold">
          {prompt ??
            (p.habit
              ? `Ваш привычный ход здесь — ${figurine(p.playedSan)}: в ${p.habit.times} из ${p.habit.analyzed} разобранных партий он слабее лучшего. Найдите ход лучше.`
              : p.gift
                ? `Соперник только что ошибся — ${figurine(p.gift.san)}. В партии вы это упустили — найдите, как наказать.`
                : p.sacrifice
                  ? 'Здесь была сильная жертва, а вы её упустили. Найдите её.'
                  : p.winning
                    ? 'Здесь у вас был выигрыш, но перевес начал уходить. Найдите ход, который его сохраняет.'
                    : `В этой позиции вы допустили ${MADE[p.kind]}. Найдите лучший ход.`)}
        </p>
      )}
      {status === 'checking' && (
        <p className="text-base font-medium">
          Проверяю ход <Mono>{tried ?? ''}</Mono>…
        </p>
      )}
      {(status === 'correct' || alternative) && (
        <div className="grid gap-1.5 rounded-lg border border-green-200 bg-green-50 p-4 text-green-800">
          <p className="text-lg font-semibold">
            {alternative ? (
              <>
                Тоже сильный ход: <Mono>{tried ?? ''}</Mono> — засчитано
              </>
            ) : (
              <>
                Верно: <Mono>{p.bestSan}</Mono>
              </>
            )}
          </p>
          {alternative && (
            <p>
              {checked?.verdict.slowerMate
                ? 'Мат есть, но быстрее ставит '
                : 'Движок предпочитает '}
              <Mono>{p.bestSan}</Mono> (зелёная стрелка).
            </p>
          )}
          <p>
            {inGame} {what && whatText}
          </p>
        </div>
      )}
      {status === 'wrong' && (
        <div className="grid gap-1.5 rounded-lg border border-stone-200 bg-stone-50 p-4">
          <p className="text-lg font-semibold">
            Лучший ход — <span className="text-win">{figurine(p.bestSan)}</span>
          </p>
          <p>
            {tried === p.playedSan ? (
              p.habit ? (
                'Это и есть ваш привычный ход — он слабее лучшего.'
              ) : (
                'Это тот же ход, что в партии, — он и был ошибкой.'
              )
            ) : tried ? (
              <>
                Ваш ход <Mono>{tried}</Mono> заметно слабее.
              </>
            ) : guest ? (
              'Разберите продолжение на доске ниже — подвигайте фигуры.'
            ) : (
              'Позиция вернётся на повторение позже.'
            )}{' '}
            {checked && (
              <>
                Оценка после него {score(checked.tried)}, после лучшего — {score(checked.best)}
                .{' '}
              </>
            )}
          </p>
          <p>
            {inGame} {what && whatText}
          </p>
        </div>
      )}
      {status === 'unchecked' && (
        <div className="grid gap-1.5 rounded-lg border border-stone-200 bg-stone-50 p-4">
          <p className="text-lg font-semibold">
            Лучший ход — <span className="text-win">{figurine(p.bestSan)}</span>
          </p>
          <p>
            Ваш ход <Mono>{tried ?? ''}</Mono> не успел проверить: движок в браузере не ответил
            вовремя. Засчитать его не могу, но и ошибкой не считаю — позиция вернётся в следующей
            сессии.
          </p>
          <p>
            {inGame} {what && whatText}
          </p>
        </div>
      )}
      <p className="text-xs text-muted">
        Засчитывается лучший ход Stockfish и любой почти равный ему.
      </p>
    </div>
  );
}
