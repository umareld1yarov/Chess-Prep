import Link from 'next/link';
import {
  motifGroup,
  type KeyMoment,
  type LastGameReview,
  type MotifGroup,
} from '@chess-prep/engine';
import { MoveChips } from '@/components/analysis/move-chip';
import { StaticBoard, type BoardArrow } from '@/components/analysis/static-board';
import { sanToUci } from '@/lib/analysis/variation';
import { ARROW_BEST, ARROW_PLAYED } from '@/lib/board-style';
import { figurineText } from '@/lib/figurine';
import { momentClockText, momentMoves, momentNote, momentText } from '@/lib/last-game-text';
import type { ReportQuery } from '@/lib/load-report';
import { replayHref } from '@/lib/replay-params';
import { FOCUS_LABEL } from '@/lib/training-focus';
import { cn } from '@/lib/utils';

const arrow = (uci: string | null | undefined, color: string): BoardArrow[] =>
  uci ? [{ startSquare: uci.slice(0, 2), endSquare: uci.slice(2, 4), color }] : [];

/** Стрелки: у своей ошибки — лучший ход и сыгранный, у наказанной — ваш ответ. */
function arrowsOf(moment: KeyMoment): BoardArrow[] {
  const m = moment.mistake;
  if (moment.kind === 'punished') {
    return arrow(moment.replySan && sanToUci(moment.fen, moment.replySan), ARROW_BEST);
  }
  const played = sanToUci(m.fenBefore, m.san);
  const best = m.evalAfter.best;
  return [...arrow(best, ARROW_BEST), ...(played !== best ? arrow(played, ARROW_PLAYED) : [])];
}

/** Своя ошибка той же темы, что главная привычка недели. */
const isHabit = (m: KeyMoment, habit: MotifGroup | null) =>
  habit !== null && m.kind !== 'punished' && motifGroup(m.mistake.motif.type) === habit;

const BUTTON = 'rounded-lg px-3 py-1.5 text-sm transition-colors';
const LINK = 'underline underline-offset-4 hover:text-ink';

/** Один ключевой момент: доска со стрелками, что случилось, «Разобрать» и «Переиграть». */
export function Moment({
  moment,
  game,
  query,
  habit,
  trainHref,
  open,
  onToggle,
}: {
  moment: KeyMoment;
  game: LastGameReview;
  query: ReportQuery;
  habit: MotifGroup | null;
  trainHref?: string;
  open: boolean;
  onToggle: () => void;
}) {
  const { title } = momentText(moment);
  const note = momentNote(moment);
  const good = moment.kind === 'punished';
  return (
    <div className="grid items-start gap-4 sm:grid-cols-[minmax(0,240px)_1fr]">
      <div className="w-full max-w-[240px] justify-self-center">
        <StaticBoard
          id={`last-${game.gameId}-${moment.ply}`.replace(/[^A-Za-z0-9-]/g, '-')}
          fen={moment.fen}
          orientation={game.color}
          arrows={arrowsOf(moment)}
        />
      </div>
      <div className="grid content-start gap-3">
        <div className="grid gap-1">
          <p className={cn('font-semibold', good ? 'text-win' : 'text-loss')}>{title}</p>
          <MoveChips moves={momentMoves(moment)} />
          {note && <p className="text-sm text-stone-700">{figurineText(note)}</p>}
          {moment.clock && (
            <p className={cn('text-sm', moment.clock.fast ? 'text-amber-800' : 'text-muted')}>
              {momentClockText(moment.clock)}
              {moment.clock.fast && ' — слишком быстро для такого момента.'}
            </p>
          )}
          {habit && isHabit(moment, habit) && (
            <p className="text-sm text-amber-800">
              Снова ваша главная привычка — {FOCUS_LABEL[habit]}.{' '}
              {trainHref && (
                <Link href={`${trainHref}&focus=${habit}`} className={LINK}>
                  Тренировать
                </Link>
              )}
            </p>
          )}
          {moment.kind === 'missed-punish' && trainHref && !isHabit(moment, habit) && (
            <p className="text-sm text-muted">
              Такие позиции — в теме{' '}
              <Link href={`${trainHref}&focus=gift`} className={LINK}>
                «Подарки соперника»
              </Link>
              .
            </p>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onToggle}
            aria-expanded={open}
            className={cn(BUTTON, 'border border-stone-200 bg-sheet hover:bg-stone-50')}
          >
            {open ? 'Скрыть' : 'Разобрать'}
          </button>
          {!good && (
            <Link
              href={replayHref(query, game.gameId, moment.ply)}
              className={cn(BUTTON, 'bg-felt text-white hover:bg-felt-dark')}
            >
              Переиграть с этого момента
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
