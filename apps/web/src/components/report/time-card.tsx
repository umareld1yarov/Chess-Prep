import {
  formatClock,
  OPENING_MOVES,
  TIME_MIN_GAMES,
  type TimeExample,
  type TimeReport,
  type TimeSection,
} from '@chess-prep/engine';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { formatDate, gamesLabel, ofGamesLabel, percent, TIME_CLASS_LABEL } from '@/lib/format';
import { figurine } from '@/lib/figurine';
import type { Perspective } from '@/lib/perspective';
import { KIND_LABEL, moveUrl } from './mistake-row';
import { TIME_TEXT } from './time-text';

/** Ошибок и зевков на 100 ходов. */
const per100 = (errors: number, moves: number) =>
  ((errors / Math.max(1, moves)) * 100).toFixed(1).replace('.', ',');

function Example({ e }: { e: TimeExample }) {
  const href = e.ply === undefined ? e.url : moveUrl({ url: e.url, ply: e.ply });
  return (
    <li className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-sm">
      {e.kind === 'flag' ? (
        <span className="text-loss">проигрыш по времени</span>
      ) : (
        <>
          <span className="font-mono font-medium">
            {e.moveNumber}
            {e.color === 'white' ? '.' : '…'} {figurine(e.san ?? '')}
          </span>
          <span className={e.kind === 'blunder' ? 'text-loss' : 'text-amber-700'}>
            {KIND_LABEL[e.kind]}
          </span>
          {e.clock !== undefined && (
            <span className="text-xs text-muted">на часах {formatClock(e.clock)}</span>
          )}
        </>
      )}
      <a
        href={href}
        target="_blank"
        rel="noreferrer"
        className="text-xs text-stone-500 underline decoration-stone-300 underline-offset-2 hover:text-ink"
      >
        {formatDate(e.playedAt)}
      </a>
    </li>
  );
}

function Facts({ section: s, perspective }: { section: TimeSection; perspective: Perspective }) {
  const self = perspective === 'self';
  const e = s.errors;
  return (
    <ul className="grid gap-1 text-sm">
      <li>
        В цейтнот {self ? 'попадали' : 'попадал'} в {s.troubleGames} из {ofGamesLabel(s.games)} (
        {percent(s.troubleGames / s.games)}).
      </li>
      {s.losses > 0 && (
        <li>
          Проиграно по времени: {s.lostOnTime} из {s.losses}{' '}
          {s.losses === 1 ? 'поражения' : 'поражений'}.
        </li>
      )}
      {s.opening && (
        <li>
          На первые {OPENING_MOVES} ходов уходит {percent(s.opening.you)} времени, у{' '}
          {self ? 'соперников' : 'его соперников'} — {percent(s.opening.opponents)}.
        </li>
      )}
      {e && (
        <li>
          Ошибок и зевков на 100 ходов: спокойно {per100(e.calmErrors, e.calmMoves)} · в цейтноте{' '}
          <span className="font-medium">{per100(e.troubleErrors, e.troubleMoves)}</span>
        </li>
      )}
    </ul>
  );
}

function Section({ section: s, perspective }: { section: TimeSection; perspective: Perspective }) {
  const text = TIME_TEXT[perspective];
  return (
    <div className="grid gap-2">
      <h3 className="font-medium">
        {TIME_CLASS_LABEL[s.timeClass]} · {gamesLabel(s.games)}
      </h3>
      <Facts section={s} perspective={perspective} />
      {s.insufficientData ? (
        <p className="text-xs text-muted">
          Выводы — от {gamesLabel(TIME_MIN_GAMES)} с часами в этом контроле.
        </p>
      ) : s.problems.length === 0 ? (
        <p className="text-sm text-muted">{text.ok}</p>
      ) : (
        s.problems.map((p) => (
          <p key={p} className="text-sm font-medium text-amber-800">
            {text.problem[p](s.errors)}
          </p>
        ))
      )}
      {s.examples.length > 0 && (
        <ul className="grid gap-1">
          {s.examples.map((e) => (
            <Example key={`${e.gameId}-${e.ply ?? 'flag'}`} e={e} />
          ))}
        </ul>
      )}
    </div>
  );
}

/** Часы: цейтноты, проигрыши по времени, ошибки в цейтноте, время на дебют — по контролям. */
export function TimeCard({ time, perspective }: { time: TimeReport; perspective: Perspective }) {
  const hasProblems = time.sections.some((s) => s.problems.length > 0);
  return (
    <Card className={hasProblems ? 'border-amber-300' : undefined}>
      <CardHeader>
        <CardTitle>{TIME_TEXT[perspective].title}</CardTitle>
        <CardDescription>
          По часам в {time.gamesWithClocks} из {ofGamesLabel(time.totalGames)}. Цейтнот — когда
          осталось меньше 10% стартового времени.
        </CardDescription>
      </CardHeader>
      <CardContent className="grid gap-6">
        {time.sections.length === 0 ? (
          <p className="text-sm text-muted">
            В партиях нет данных о времени — обновите отчёт, часы скачаются заново.
          </p>
        ) : (
          time.sections.map((s) => (
            <Section key={s.timeClass} section={s} perspective={perspective} />
          ))
        )}
      </CardContent>
    </Card>
  );
}
