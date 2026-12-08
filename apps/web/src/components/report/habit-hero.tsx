import { mainMotif, motifGroup, type MistakeReport } from '@chess-prep/engine';
import Link from 'next/link';
import { StaticBoard } from '@/components/analysis/static-board';
import { sanToUci } from '@/lib/analysis/variation';
import { ARROW_BEST, ARROW_PLAYED } from '@/lib/board-style';
import { figurine, figurineText } from '@/lib/figurine';
import { formatDate, plural, TIME_CLASS_LABEL } from '@/lib/format';
import { MOTIF_HEADLINE, motifSentence } from '@/lib/motif-text';
import type { Perspective } from '@/lib/perspective';
import { moveUrl } from './mistake-row';

const LABEL: Record<Perspective, string> = {
  self: 'Главная ошибка',
  opponent: 'Главная слабость соперника',
};

const arrow = (uci: string | null | undefined, color: string) =>
  uci ? [{ startSquare: uci.slice(0, 2), endSquare: uci.slice(2, 4), color }] : [];

/**
 * Первое, что видно в отчёте: позиция из партии, где случилась главная ошибка,
 * и одна фраза простыми словами. Цифры — ниже, в карточках.
 */
export function HabitHero({
  report,
  perspective,
  trainHref,
}: {
  report: MistakeReport;
  perspective: Perspective;
  trainHref: string;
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
    <section className="grid items-center gap-6 rounded-2xl bg-felt p-4 text-white sm:p-6 md:grid-cols-[minmax(0,340px)_1fr]">
      <div className="w-full max-w-[340px]">
        <StaticBoard
          id={`hero-${m.gameId}-${m.ply}`.replace(/[^A-Za-z0-9-]/g, '-')}
          fen={m.fenBefore}
          orientation={m.color}
          arrows={[...arrow(m.evalAfter.best, ARROW_BEST), ...arrow(played, ARROW_PLAYED)]}
        />
      </div>
      <div className="grid gap-3">
        <p className="text-sm text-felt-soft">{LABEL[perspective]}</p>
        <h2 className="text-2xl leading-tight font-semibold tracking-tight sm:text-3xl">
          {MOTIF_HEADLINE[main.type]}: {times} за {games}
        </h2>
        <p className="max-w-prose leading-relaxed text-stone-100">
          {formatDate(m.playedAt)}, {TIME_CLASS_LABEL[m.timeClass].toLowerCase()}, ход{' '}
          {m.moveNumber}. {what && figurineText(what)}
          {m.bestSan && <> Правильно — {figurine(m.bestSan)} (зелёная стрелка).</>}
        </p>
        <div className="mt-1 flex flex-wrap items-center gap-4">
          {perspective === 'self' && (
            <Link
              href={`${trainHref}&focus=${group ?? 'blunders'}`}
              className="rounded-lg bg-sheet px-4 py-2 text-sm font-medium text-felt hover:bg-white"
            >
              Решить такие позиции
            </Link>
          )}
          <a
            href={moveUrl(m)}
            target="_blank"
            rel="noreferrer"
            className="text-sm text-stone-100 underline underline-offset-4 hover:text-white"
          >
            Открыть партию
          </a>
        </div>
      </div>
    </section>
  );
}
