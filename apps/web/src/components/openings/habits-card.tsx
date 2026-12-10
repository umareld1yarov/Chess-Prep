import Link from 'next/link';
import type { OpeningHabit } from '@chess-prep/engine';
import { figurine } from '@/lib/figurine';
import { moveLabel } from '@/lib/format';
import { openingNameRu } from '@/lib/opening-names';

const SHOWN = 3;

/** «Что поменять в ваших дебютах»: привычные слабые ходы и тренировка на них. */
export function HabitsCard({
  habits,
  page,
  trainHref,
}: {
  habits: readonly OpeningHabit[];
  page: (color: string, family: string) => string;
  trainHref: string;
}) {
  if (habits.length === 0) return null;
  return (
    <div className="grid gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm">
      <p className="font-semibold text-stone-900">Что поменять в ваших дебютах</p>
      <ul className="grid gap-1">
        {habits.slice(0, SHOWN).map((h) => (
          <li key={`${h.fen}-${h.san}`}>
            <Link href={page(h.color, h.family)} className="hover:underline">
              <span className="font-semibold text-loss">
                {figurine(moveLabel(h.ply + 1, h.san))}
              </span>{' '}
              — {openingNameRu(h.family)}, {h.color === 'white' ? 'белыми' : 'чёрными'}: слабее
              лучшего в {h.times} из {h.analyzed} разобранных партий
            </Link>
          </li>
        ))}
      </ul>
      <Link
        href={trainHref}
        className="w-fit rounded-lg bg-felt px-3 py-1.5 font-medium text-white hover:bg-felt-dark"
      >
        Исправить привычки
      </Link>
    </div>
  );
}
