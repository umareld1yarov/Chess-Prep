import type { DebutGame } from '@chess-prep/engine';
import { formatDate, TIME_CLASS_LABEL } from '@/lib/format';
import { cn } from '@/lib/utils';

const RESULT = { win: '+', draw: '=', loss: '−' } as const;

/** Партии в дебюте: итог, соперник, контроль, ссылка на площадку. */
export function DebutGames({ games }: { games: readonly DebutGame[] }) {
  return (
    <ul className="grid text-sm">
      {games.map((g) => (
        <li key={g.id}>
          <a
            href={g.url}
            target="_blank"
            rel="noreferrer"
            className="-mx-2 flex items-baseline gap-3 rounded-md px-2 py-1.5 hover:bg-stone-100"
          >
            <span
              className={cn(
                'w-4 shrink-0 text-center font-semibold',
                g.outcome === 'win'
                  ? 'text-win'
                  : g.outcome === 'loss'
                    ? 'text-loss'
                    : 'text-muted',
              )}
            >
              {RESULT[g.outcome]}
            </span>
            <span className="min-w-0 flex-1 truncate">
              {g.opponent.username}
              {g.opponent.rating ? ` (${g.opponent.rating})` : ''}
            </span>
            <span className="shrink-0 text-xs text-muted">
              {TIME_CLASS_LABEL[g.timeClass]} · {formatDate(g.playedAt)}
            </span>
          </a>
        </li>
      ))}
    </ul>
  );
}
