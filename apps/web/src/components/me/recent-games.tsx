import type { RecentGame } from '@chess-prep/engine';
import Link from 'next/link';
import { formatDate } from '@/lib/format';
import { cn } from '@/lib/utils';

const MARK = { win: '+', draw: '=', loss: '−' } as const;
/** Для экранного диктора: символ «+ = −» он прочитал бы как «плюс» и «минус». */
const OUTCOME_WORD = { win: 'Победа', draw: 'Ничья', loss: 'Поражение' } as const;
const MARK_CLASS = { win: 'text-win', draw: 'text-stone-500', loss: 'text-loss' } as const;

/** Переключатель свежих партий над «Последней партией»: сыграли несколько подряд — разберите любую. */
export function RecentGames({
  games,
  current,
  href,
}: {
  games: RecentGame[];
  current: string;
  href: (gameId: string) => string;
}) {
  if (games.length < 2) return null;
  return (
    <nav aria-label="Свежие партии">
      <ul className="flex flex-wrap gap-2 text-sm">
        {games.map((g) => {
          const active = g.gameId === current;
          return (
            <li key={g.gameId}>
              <Link
                href={href(g.gameId)}
                scroll={false}
                aria-current={active ? 'true' : undefined}
                title={formatDate(g.playedAt)}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-full border px-3 py-1 whitespace-nowrap',
                  active
                    ? 'border-felt/50 bg-felt-soft text-ink'
                    : 'border-stone-200 bg-stone-50 text-stone-700 hover:border-stone-400',
                )}
              >
                <span aria-hidden className={cn('font-semibold', MARK_CLASS[g.outcome])}>
                  {MARK[g.outcome]}
                </span>
                <span className="sr-only">{OUTCOME_WORD[g.outcome]}, соперник</span>
                <span className="max-w-[8.5rem] truncate">{g.opponent}</span>
                {!g.analyzed && (
                  <span className="text-muted" title="Ещё не разобрана">
                    ·…
                  </span>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
