import type { PlayerAccount, RepertoireReport } from '@chess-prep/engine';
import type { AccountError } from '@chess-prep/game-sources';
import { SearchForm } from '@/components/report/search-form';
import { formatDate, gamesLabel } from '@/lib/format';
import { PeriodSelect } from './period-select';
import { meHref, PERIOD_LIMITS, type MeParams } from './views';

const PLATFORM = { lichess: 'Lichess', chesscom: 'Chess.com' } as const;

/** Подключённые аккаунты и «Сменить»: форма с никами спрятана, пока не нужна. */
function Accounts({ accounts, params }: { accounts: PlayerAccount[]; params: MeParams }) {
  return (
    <details className="group relative">
      <summary className="flex cursor-pointer list-none items-center gap-1 rounded-full border border-stone-200 bg-sheet p-1 text-sm [&::-webkit-details-marker]:hidden">
        {accounts.map((a) => (
          <span key={a.platform} className="flex items-center gap-2 rounded-full px-3 py-1">
            <span className="h-2 w-2 rounded-full bg-win" aria-hidden />
            <span className="text-muted">{PLATFORM[a.platform]}</span>
            <span className="font-medium">{a.username}</span>
          </span>
        ))}
        <span className="rounded-full px-3 py-1 text-muted group-open:text-ink">Сменить</span>
      </summary>
      <div className="absolute top-full right-0 z-10 mt-2 w-[min(92vw,560px)] rounded-2xl border border-stone-200 bg-raised p-4 shadow-2xl shadow-black/50">
        <SearchForm query={params.query} perspective="self" />
      </div>
    </details>
  );
}

/** Шапка «Моей игры»: чьи партии, за какой период, какие аккаунты. */
export function MeHeader({
  report,
  errors,
  params,
}: {
  report: RepertoireReport;
  errors: AccountError[];
  params: MeParams;
}) {
  const options = [
    { value: 'all', label: 'Все партии', href: meHref({ query: params.query }) },
    ...PERIOD_LIMITS.map((n) => ({
      value: String(n),
      label: `Последние ${n} партий`,
      href: meHref({ query: params.query, limit: n }),
    })),
  ];
  return (
    <header className="grid gap-4">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
        <div className="grid gap-1">
          <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">Моя игра</h1>
          <p className="text-muted">
            {gamesLabel(report.totalGames)}
            {report.period &&
              `, ${formatDate(report.period.from)} — ${formatDate(report.period.to)}`}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Accounts accounts={report.accounts} params={params} />
          <PeriodSelect options={options} selected={params.limit ? String(params.limit) : 'all'} />
        </div>
      </div>
      {errors.map((e) => (
        <p
          key={e.account.platform}
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900"
        >
          {PLATFORM[e.account.platform]}: {e.message}
        </p>
      ))}
    </header>
  );
}
