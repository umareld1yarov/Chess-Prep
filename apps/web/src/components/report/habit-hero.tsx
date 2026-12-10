import { mainMotif, motifGroup, type MistakeReport } from '@chess-prep/engine';
import Link from 'next/link';
import { MoveChips } from '@/components/analysis/move-chip';
import { StaticBoard } from '@/components/analysis/static-board';
import { Icon } from '@/components/icons';
import { sanToUci } from '@/lib/analysis/variation';
import { ARROW_BEST, ARROW_PLAYED } from '@/lib/board-style';
import { figurineText } from '@/lib/figurine';
import { formatDate, moveLabel, plural, TIME_CLASS_LABEL } from '@/lib/format';
import { MOTIF_HABIT, MOTIF_LABEL, motifSentence } from '@/lib/motif-text';
import type { Perspective } from '@/lib/perspective';
import { moveUrl } from './mistake-row';

const LABEL: Record<Perspective, string> = {
  self: 'Главная ошибка',
  opponent: 'Главная слабость соперника',
};

const WHO: Record<Perspective, 'Вы' | 'Он'> = { self: 'Вы', opponent: 'Он' };

const arrow = (uci: string | null | undefined, color: string) =>
  uci ? [{ startSquare: uci.slice(0, 2), endSquare: uci.slice(2, 4), color }] : [];

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/**
 * Первое, что видно в отчёте: позиция из партии, где случилась главная ошибка,
 * и одна фраза простыми словами. Цифры — ниже, в карточках.
 */
export function HabitHero({
  report,
  perspective,
  trainHref,
  className,
}: {
  report: MistakeReport;
  perspective: Perspective;
  trainHref: string;
  className?: string;
}) {
  // Основной контроль — как в плане недели; пример — самый дорогой случай главной ошибки.
  const section = report.sections.find((s) => !s.insufficientData);
  const main = section && mainMotif(section.motifs);
  const m = main?.examples[0];
  if (!section || !main || !m) return null;
  const group = motifGroup(main.type);
  // Счёт по теме, как в задаче недели: «фигура без защиты» — и своя, и незабранная чужая.
  const inGroup = group
    ? section.motifs.filter((s) => motifGroup(s.type) === group && s.count > 0)
    : [main];
  const count = inGroup.reduce((n, s) => n + s.count, 0);
  // Из чего сложилось число — чтобы оно сходилось с «Все ошибки», где виды считаются отдельно.
  const parts =
    inGroup.length > 1
      ? `${[...inGroup]
          .sort((a, b) => b.count - a.count)
          .map((s) => `${MOTIF_LABEL[s.type]} — ${s.count}`)
          .join(', ')}.`
      : '';
  const what = motifSentence(m.motif, m.san);
  const played = sanToUci(m.fenBefore, m.san);
  const times = `${count} ${plural(count, ['раз', 'раза', 'раз'])}`;
  const games = `${section.analyzedGames} ${plural(section.analyzedGames, ['партию', 'партии', 'партий'])}`;
  return (
    <section
      className={`grid items-center gap-6 rounded-xl border border-stone-200 bg-sheet p-4 sm:grid-cols-[minmax(0,280px)_1fr] sm:p-5 ${className ?? ''}`}
    >
      <div className="w-full max-w-[280px] justify-self-center">
        <StaticBoard
          id={`hero-${m.gameId}-${m.ply}`.replace(/[^A-Za-z0-9-]/g, '-')}
          fen={m.fenBefore}
          orientation={m.color}
          arrows={[...arrow(m.evalAfter.best, ARROW_BEST), ...arrow(played, ARROW_PLAYED)]}
        />
      </div>
      <div className="grid content-center gap-4">
        <p className="inline-flex w-fit items-center gap-2 text-sm font-medium text-loss">
          <Icon name="alert" className="h-4 w-4" />
          {LABEL[perspective]}
        </p>
        <div className="grid gap-1">
          <h2 className="text-2xl leading-tight font-semibold tracking-tight text-balance sm:text-[1.75rem]">
            {capitalize(MOTIF_HABIT[perspective][main.type])}
          </h2>
          <p className="text-lg text-stone-600" title={parts || undefined}>
            {times} за {games}
          </p>
        </div>
        <div className="grid gap-2">
          <p className="text-sm text-muted">
            {formatDate(m.playedAt)} · {TIME_CLASS_LABEL[m.timeClass].toLowerCase()}
          </p>
          <MoveChips
            moves={[
              { who: WHO[perspective], move: moveLabel(m.ply + 1, m.san), tone: 'bad' },
              ...(m.bestSan
                ? [{ who: 'Лучше', move: moveLabel(m.ply + 1, m.bestSan), tone: 'good' } as const]
                : []),
            ]}
          />
          {what && <p className="text-[15px] text-stone-700">{figurineText(what)}</p>}
        </div>
        <div className="mt-1 flex flex-wrap items-center gap-x-5 gap-y-3">
          {perspective === 'self' && (
            <Link
              href={`${trainHref}&focus=${group ?? 'blunders'}`}
              className="inline-flex items-center rounded-lg bg-felt px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-felt-dark"
            >
              Решить такие позиции
            </Link>
          )}
          <a
            href={moveUrl(m)}
            target="_blank"
            rel="noreferrer"
            className="text-sm text-muted underline decoration-stone-300 underline-offset-4 hover:text-ink"
          >
            Открыть партию
          </a>
        </div>
      </div>
    </section>
  );
}
