import type { PlayerProfile, RatingStat } from '@chess-prep/game-sources';
import { TIME_CLASS_LABEL, gamesLabel } from '@/lib/format';
import { cn } from '@/lib/utils';
import { PLATFORM_NAME, signed } from './labels';

/** Счёт в шахматной записи: +232 =8 −199, с полоской долей. */
function Record({ record }: { record: NonNullable<RatingStat['record']> }) {
  const total = record.win + record.draw + record.loss;
  if (total === 0) return null;
  const pct = (n: number) => `${(n / total) * 100}%`;
  return (
    <div className="grid gap-1">
      <span
        className="text-sm tabular-nums"
        title={`${record.win} побед, ${record.draw} ничьих, ${record.loss} поражений`}
      >
        <span className="text-win">+{record.win}</span>{' '}
        <span className="text-muted">={record.draw}</span>{' '}
        <span className="text-loss">−{record.loss}</span>
      </span>
      <span
        className="flex h-1.5 w-full max-w-36 overflow-hidden rounded-full bg-stone-100"
        aria-hidden
      >
        <span className="bg-win" style={{ width: pct(record.win) }} />
        <span className="bg-draw" style={{ width: pct(record.draw) }} />
        <span className="bg-loss" style={{ width: pct(record.loss) }} />
      </span>
    </div>
  );
}

function Row({ r, main }: { r: RatingStat; main: boolean }) {
  return (
    <li
      className={cn(
        'grid grid-cols-[6.5rem_1fr] items-center gap-x-4 gap-y-1 rounded-lg px-3 py-2.5 sm:grid-cols-[7rem_7rem_1fr_10rem]',
        main && 'bg-felt-soft',
      )}
    >
      <span className={cn('text-sm', main ? 'font-medium text-felt-dark' : 'text-muted')}>
        {TIME_CLASS_LABEL[r.timeClass]}
      </span>
      <span className="flex items-baseline gap-2">
        <span className={cn('font-semibold tabular-nums', main ? 'text-2xl' : 'text-xl')}>
          {r.rating}
          {r.provisional && (
            <span
              className="ml-0.5 text-sm font-medium text-muted"
              title="Рейтинг ещё не устоялся: мало партий"
            >
              ?
            </span>
          )}
        </span>
        {r.progress !== undefined && r.progress !== 0 && (
          <span className={cn('text-xs font-medium', r.progress > 0 ? 'text-win' : 'text-loss')}>
            {signed(r.progress)}
          </span>
        )}
      </span>
      <span className="col-start-2 text-sm text-muted sm:col-start-auto">
        {gamesLabel(r.games)}
        {r.best !== undefined && `, лучший ${r.best}`}
      </span>
      <span className="col-start-2 sm:col-start-auto">
        {r.record && <Record record={r.record} />}
      </span>
    </li>
  );
}

/** Рейтинги на одной площадке строками; главный контроль выделен, задачи — отдельной строкой. */
export function ProfileCard({
  profile: p,
  mainTimeClass,
}: {
  profile: PlayerProfile;
  /** Главный контроль игрока, если он на этой площадке. */
  mainTimeClass?: RatingStat['timeClass'];
}) {
  return (
    <section className="grid gap-3 rounded-xl border border-stone-200 bg-sheet p-5">
      <header className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <h2 className="text-base font-semibold">{PLATFORM_NAME[p.platform]}</h2>
        <span className="text-sm text-muted">{p.username}</span>
        <a
          href={p.url}
          target="_blank"
          rel="noreferrer"
          className="text-sm text-felt hover:text-felt-dark sm:ml-auto"
        >
          Открыть профиль
        </a>
      </header>
      {p.ratings.length === 0 ? (
        <p className="text-sm text-muted">Рейтинговых партий пока нет.</p>
      ) : (
        <ul className="grid gap-1">
          {p.ratings.map((r) => (
            <Row key={r.timeClass} r={r} main={r.timeClass === mainTimeClass} />
          ))}
        </ul>
      )}
      {p.puzzles !== undefined && (
        <p className="border-t border-stone-100 px-3 pt-3 text-sm text-muted">
          {p.platform === 'lichess' ? 'Рейтинг в задачах' : 'Тактика, лучший результат'}:{' '}
          <span className="font-semibold text-ink tabular-nums">{p.puzzles}</span>
        </p>
      )}
    </section>
  );
}
