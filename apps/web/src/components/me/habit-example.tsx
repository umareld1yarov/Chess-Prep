import { mainMotif, motifGroup, type MistakeReport, type MotifGroup } from '@chess-prep/engine';
import { moveUrl } from '@/components/report/mistake-row';
import { figurine, figurineText } from '@/lib/figurine';
import { formatDate } from '@/lib/format';
import { motifSentence } from '@/lib/motif-text';
import { MiniBoard } from './mini-board';

/** Тема главной ошибки: под задачей плана той же темы показываем её пример. */
export function habitExampleGroup(report: MistakeReport): MotifGroup | null {
  const section = report.sections.find((s) => !s.insufficientData);
  const main = section && mainMotif(section.motifs);
  return main ? motifGroup(main.type) : null;
}

/**
 * Пример главной ошибки одной строкой: миниатюра позиции и что случилось — ссылка на ход
 * в партии. Самый дорогой случай, как раньше в карточке «Главная ошибка».
 */
export function HabitExample({ report }: { report: MistakeReport }) {
  const section = report.sections.find((s) => !s.insufficientData);
  const m = section && mainMotif(section.motifs)?.examples[0];
  if (!m) return null;
  const what = motifSentence(m.motif, m.san);
  return (
    <a
      href={moveUrl(m)}
      target="_blank"
      rel="noreferrer"
      className="mt-2 flex items-center gap-3 rounded-md border border-stone-200 p-2 text-sm hover:bg-stone-50"
    >
      <MiniBoard fen={m.fenBefore} orientation={m.color} />
      <span className="grid gap-0.5">
        <span className="text-stone-700">
          Ход {m.moveNumber}. {what && figurineText(what)}
        </span>
        {m.bestSan && (
          <span className="text-muted">
            Лучше — <span className="font-medium text-win">{figurine(m.bestSan)}</span> ·{' '}
            {formatDate(m.playedAt)} · открыть партию
          </span>
        )}
      </span>
    </a>
  );
}
