import Link from 'next/link';
import type { OpeningHabit } from '@chess-prep/engine';
import { figurine } from '@/lib/figurine';
import { moveLabel } from '@/lib/format';
import type { RepertoireAdvice } from '@/lib/my-openings-advice';
import { openingNameRu } from '@/lib/opening-names';
import { cn } from '@/lib/utils';

const SHOWN = 3;
const BUTTON =
  'w-fit rounded-lg bg-felt px-4 py-2 text-sm font-medium text-white hover:bg-felt-dark';

/**
 * «Главное в ваших дебютах» — один блок вместо двух: сначала привычные слабые ходы
 * с тренировкой (это действие), ниже одной строкой — где уходит больше всего очков.
 */
export function OpeningsFocus({
  habits,
  advice,
  page,
  trainHref,
}: {
  habits: readonly OpeningHabit[];
  advice: RepertoireAdvice | null;
  page: (color: string, family: string) => string;
  trainHref: string;
}) {
  if (habits.length === 0 && !advice) return null;
  return (
    <div className="grid gap-3 rounded-xl border border-stone-200 bg-sheet p-4">
      <p className="font-semibold">Главное в ваших дебютах</p>
      {habits.length > 0 && (
        <div className="grid gap-2">
          <p className="text-sm text-stone-700">
            Привычные ходы, которые движок считает слабее лучшего:
          </p>
          <ul className="grid gap-1 text-sm">
            {habits.slice(0, SHOWN).map((h) => (
              <li key={`${h.fen}-${h.san}`}>
                <Link href={page(h.color, h.family)} className="hover:underline">
                  <span className="font-semibold text-loss">
                    {figurine(moveLabel(h.ply + 1, h.san))}
                  </span>{' '}
                  — {openingNameRu(h.family)}, {h.color === 'white' ? 'белыми' : 'чёрными'}: в{' '}
                  {h.times} из {h.analyzed} разобранных партий
                </Link>
              </li>
            ))}
          </ul>
          <Link href={trainHref} className={BUTTON}>
            Исправить привычки
          </Link>
        </div>
      )}
      {advice && (
        <div
          className={cn(
            'grid gap-2',
            habits.length > 0 && 'border-t border-stone-100 pt-3 text-sm text-stone-700',
          )}
        >
          <p className={cn(habits.length === 0 && 'text-[15px] text-stone-800')}>{advice.text}</p>
          <Link
            href={page(advice.slot === 'white' ? 'white' : 'black', advice.opening.family)}
            className={habits.length > 0 ? 'w-fit font-medium text-felt hover:underline' : BUTTON}
          >
            Открыть «{openingNameRu(advice.opening.family)}»
          </Link>
        </div>
      )}
    </div>
  );
}
