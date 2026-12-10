import Link from 'next/link';
import { percent, plural } from '@/lib/format';
import { openingNameRu } from '@/lib/opening-names';
import { SLOT_SHORT, type OpeningTile } from '@/lib/opening-tiles';
import { cn } from '@/lib/utils';

/** «Где теряете очки»: одна большая цифра на дебют против обычного результата этим цветом. */
export function OpeningTiles({
  tiles,
  page,
}: {
  tiles: readonly OpeningTile[];
  page: (color: string, family: string) => string;
}) {
  if (tiles.length === 0) return null;
  const lossOnly = tiles.every((t) => t.tone === 'loss');
  return (
    <div className="grid gap-2">
      <h3 className="font-semibold">
        {tiles.some((t) => t.tone === 'loss') ? 'Где теряете очки' : 'Где у вас лучше всего'}
      </h3>
      <div className={cn('grid gap-3', lossOnly ? 'sm:grid-cols-2' : 'sm:grid-cols-3')}>
        {tiles.map((t) => (
          <Link
            key={`${t.slot}-${t.opening.family}`}
            href={page(t.color, t.opening.family)}
            className="grid content-start gap-0.5 rounded-xl border border-stone-200 bg-sheet p-4 hover:border-stone-300"
          >
            <span className="truncate text-sm text-stone-700">
              {openingNameRu(t.opening.family)} · {SLOT_SHORT[t.slot]}
            </span>
            <span
              className={cn(
                'text-3xl font-semibold tabular-nums',
                t.tone === 'loss' ? 'text-loss' : 'text-win',
              )}
            >
              {percent(t.rate)}
            </span>
            <span className="text-xs text-muted">
              {t.tone === 'win' ? 'лучший дебют' : `обычно ${percent(t.baseline)}`} ·{' '}
              {t.opening.games} {plural(t.opening.games, ['партия', 'партии', 'партий'])}
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}
