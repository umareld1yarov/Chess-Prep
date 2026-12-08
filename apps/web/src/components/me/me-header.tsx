import type { PlayerAccount, RepertoireReport } from '@chess-prep/engine';
import type { AccountError } from '@chess-prep/game-sources';
import { SearchForm } from '@/components/report/search-form';
import { formatDate, gamesLabel } from '@/lib/format';
import { PERSPECTIVE_TEXT, type Perspective } from '@/lib/perspective';
import { PeriodSelect } from './period-select';
import { meHref, PERIOD_LIMITS, type MeParams } from './views';

const PLATFORM = { lichess: 'Lichess', chesscom: 'Chess.com' } as const;

/** Подключённые аккаунты и «Сменить»: форма с никами спрятана, пока не нужна. */
function Accounts({
  accounts,
  params,
  perspective,
}: {
  accounts: PlayerAccount[];
  params: MeParams;
  perspective: Perspective;
}) {
  return (
    <details className="group relative">
      <summary className="flex cursor-pointer list-none items-center gap-1 rounded-lg border border-stone-200 bg-sheet p-1 text-sm [&::-webkit-details-marker]:hidden">
        {accounts.map((a) => (
          <span key={a.platform} className="flex items-center gap-2 rounded-md px-2.5 py-1">
            <span className="h-2 w-2 rounded-full bg-win" aria-hidden />
            <span className="text-muted">{PLATFORM[a.platform]}</span>
            <span className="font-medium">{a.username}</span>
          </span>
        ))}
        <span className="rounded-md px-2.5 py-1 text-felt group-open:text-ink">Сменить</span>
      </summary>
      <div className="absolute top-full right-0 z-10 mt-2 w-[min(92vw,560px)] rounded-xl border border-stone-200 bg-raised p-4 shadow-lg">
        <SearchForm query={params.query} perspective={perspective} />
      </div>
    </details>
  );
}

/** Шапка отчёта: чьи партии, за какой период, какие аккаунты. */
export function MeHeader({
  report,
  errors,
  params,
  perspective = 'self',
}: {
  report: RepertoireReport;
  errors: AccountError[];
  params: MeParams;
  perspective?: Perspective;
}) {
  const base = { query: params.query, ...(params.path && { path: params.path }) };
  const options = [
    { value: 'all', label: 'Все партии', href: meHref(base) },
    ...PERIOD_LIMITS.map((n) => ({
      value: String(n),
      label: `Последние ${n} партий`,
      href: meHref({ ...base, limit: n }),
    })),
  ];
  return (
    <header className="grid gap-4">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
        <div className="grid gap-1">
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            {PERSPECTIVE_TEXT[perspective].title}
          </h1>
          <p className="text-muted">
            {gamesLabel(report.totalGames)}
            {report.period &&
              `, ${formatDate(report.period.from)} — ${formatDate(report.period.to)}`}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Accounts accounts={report.accounts} params={params} perspective={perspective} />
          <PeriodSelect options={options} selected={params.limit ? String(params.limit) : 'all'} />
        </div>
      </div>
      {errors.map((e) => (
        <p
          key={e.account.platform}
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900"
        >
          {PLATFORM[e.account.platform]}: {e.message}
        </p>
      ))}
    </header>
  );
}
