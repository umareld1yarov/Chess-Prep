import {
  MISTAKES_MIN_GAMES,
  type GamePhase,
  type MistakeReport,
  type MistakeSection,
} from '@chess-prep/engine';
import Link from 'next/link';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { gamesLabel, ofGamesLabel, TIME_CLASS_LABEL } from '@/lib/format';
import type { Perspective } from '@/lib/perspective';
import { MistakeList } from './mistake-list';
import { PHASE_LABEL } from './mistake-row';
import { MotifSummary } from './motif-summary';

const TEXT: Record<Perspective, { title: string; worst: string; weak: (p: GamePhase) => string }> =
  {
    self: {
      title: 'Ваши ошибки',
      worst: 'Самые дорогие ошибки — позиции для разбора:',
      weak: (p) => `Чаще всего вы ошибаетесь в фазе «${PHASE_LABEL[p]}» — начните работу с неё.`,
    },
    opponent: {
      title: 'Где соперник ошибается',
      worst: 'Его самые дорогие ошибки:',
      weak: (p) =>
        `Соперник заметно чаще ошибается в фазе «${PHASE_LABEL[p]}» — ведите партию туда.`,
    },
  };

const perGame = (x: number) => x.toFixed(1).replace('.', ',');
/** Ошибок и зевков на 100 ходов. */
const per100 = (rate: number) => (rate * 100).toFixed(1).replace('.', ',');

function Section({
  section: s,
  perspective,
}: {
  section: MistakeSection;
  perspective: Perspective;
}) {
  const text = TEXT[perspective];
  return (
    <div className="grid gap-2">
      <h3 className="font-medium">
        {TIME_CLASS_LABEL[s.timeClass]} · {gamesLabel(s.analyzedGames)}
      </h3>
      <p className="text-sm">
        За партию в среднем: зевков {perGame(s.perGame.blunder)}, ошибок{' '}
        {perGame(s.perGame.mistake)}, неточностей {perGame(s.perGame.inaccuracy)}.
      </p>
      <p className="text-xs text-muted">
        Ошибок и зевков на 100 ходов:{' '}
        {s.phases
          .filter((p) => p.moves > 0)
          .map((p) => `${PHASE_LABEL[p.phase]} ${per100(p.rate)}`)
          .join(' · ')}
      </p>
      {s.insufficientData ? (
        <p className="text-xs text-muted">
          Выводы о фазах — от {ofGamesLabel(MISTAKES_MIN_GAMES)} в этом контроле.
        </p>
      ) : (
        s.weakPhase && (
          <p className="text-sm font-medium text-amber-800">{text.weak(s.weakPhase)}</p>
        )
      )}
      <MotifSummary section={s} perspective={perspective} />
      {s.worst.length > 0 && (
        <>
          <p className="text-xs text-muted">{text.worst}</p>
          <MistakeList mistakes={s.worst} />
        </>
      )}
    </div>
  );
}

/** Ошибки по оценкам Stockfish (Lichess или наш воркер), контроли времени — отдельно. */
export function MistakesCard({
  report,
  perspective,
  trainHref,
}: {
  report: MistakeReport;
  perspective: Perspective;
  trainHref: string;
}) {
  const pending = report.totalGames - report.analyzedGames;
  return (
    <Card>
      <CardHeader>
        <CardTitle>{TEXT[perspective].title}</CardTitle>
        <CardDescription>
          По оценкам Stockfish: разобрано {report.analyzedGames} из{' '}
          {ofGamesLabel(report.totalGames)}
          {pending > 0 && ' — остальные ещё в очереди на разбор'}.
          {perspective === 'self' && report.analyzedGames > 0 && (
            <>
              {' '}
              <Link href={trainHref} className="text-ink underline underline-offset-2">
                Тренировать эти позиции
              </Link>
            </>
          )}
        </CardDescription>
      </CardHeader>
      <CardContent className="grid gap-6">
        {report.sections.length === 0 ? (
          <p className="text-sm text-muted">
            Партии ещё не разобраны движком — ошибки появятся здесь после разбора.
          </p>
        ) : (
          report.sections.map((s) => (
            <Section key={s.timeClass} section={s} perspective={perspective} />
          ))
        )}
      </CardContent>
    </Card>
  );
}
