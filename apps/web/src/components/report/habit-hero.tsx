import { mainMotif, motifGroup, type MistakeReport } from '@chess-prep/engine';
import Link from 'next/link';
import { StaticBoard } from '@/components/analysis/static-board';
import { Icon } from '@/components/icons';
import { sanToUci } from '@/lib/analysis/variation';
import { ARROW_BEST, ARROW_PLAYED } from '@/lib/board-style';
import { figurine, figurineText } from '@/lib/figurine';
import { formatDate, plural, TIME_CLASS_LABEL } from '@/lib/format';
import { MOTIF_HABIT, motifSentence } from '@/lib/motif-text';
import type { Perspective } from '@/lib/perspective';
import { moveUrl } from './mistake-row';

const LABEL: Record<Perspective, string> = {
  self: 'Главная ошибка',
  opponent: 'Главная слабость соперника',
};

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
  const count = group
    ? section.motifs.filter((s) => motifGroup(s.type) === group).reduce((n, s) => n + s.count, 0)
    : main.count;
  const what = motifSentence(m.motif, m.san);
  const played = sanToUci(m.fenBefore, m.san);
  const times = `${count} ${plural(count, ['раз', 'раза', 'раз'])}`;
  const games = `${section.analyzedGames} ${plural(section.analyzedGames, ['партию', 'партии', 'партий'])}`;
  return (
    <section
      className={`relative grid items-center gap-6 overflow-hidden rounded-3xl border border-stone-200 bg-linear-to-br from-raised via-sheet to-[#1b1840] p-4 sm:grid-cols-[minmax(0,300px)_1fr] sm:p-6 ${className ?? ''}`}
    >
      <span
        aria-hidden
        className="pointer-events-none absolute -right-6 -bottom-16 hidden text-[260px] leading-none text-white/[0.04] select-none sm:block"
      >
        ♚
      </span>
      <div className="w-full max-w-[300px] justify-self-center rounded-xl shadow-2xl shadow-black/40">
        <StaticBoard
          id={`hero-${m.gameId}-${m.ply}`.replace(/[^A-Za-z0-9-]/g, '-')}
          fen={m.fenBefore}
          orientation={m.color}
          arrows={[...arrow(m.evalAfter.best, ARROW_BEST), ...arrow(played, ARROW_PLAYED)]}
        />
      </div>
      <div className="relative grid content-center gap-4">
        <p className="inline-flex w-fit items-center gap-2 rounded-full bg-red-100 px-3 py-1 text-sm font-medium text-red-900">
          <Icon name="alert" className="h-4 w-4" />
          {LABEL[perspective]}
        </p>
        <div className="grid gap-1">
          <h2 className="text-3xl leading-tight font-semibold tracking-tight text-balance 2xl:text-[2.5rem]">
            {capitalize(MOTIF_HABIT[perspective][main.type])}
          </h2>
          <p className="text-xl text-stone-700">
            {times} за {games}
          </p>
        </div>
        <p className="max-w-prose text-[15px] leading-relaxed text-muted">
          {formatDate(m.playedAt)}, {TIME_CLASS_LABEL[m.timeClass].toLowerCase()}, ход{' '}
          {m.moveNumber}. {what && figurineText(what)}
          {m.bestSan && (
            <>
              {' '}
              Правильно — <span className="font-medium text-win">{figurine(m.bestSan)}</span>{' '}
              (зелёная стрелка).
            </>
          )}
        </p>
        <div className="mt-1 flex flex-wrap items-center gap-x-5 gap-y-3">
          {perspective === 'self' && (
            <Link
              href={`${trainHref}&focus=${group ?? 'blunders'}`}
              className="inline-flex items-center gap-2.5 rounded-full bg-ink px-5 py-3 text-[15px] font-semibold text-paper transition-colors hover:bg-white"
            >
              <Icon name="play" className="h-4 w-4" />
              Решить такие позиции
            </Link>
          )}
          <a
            href={moveUrl(m)}
            target="_blank"
            rel="noreferrer"
            className="text-sm text-stone-700 underline decoration-stone-400 underline-offset-4 hover:text-ink"
          >
            Открыть партию
          </a>
        </div>
      </div>
    </section>
  );
}
