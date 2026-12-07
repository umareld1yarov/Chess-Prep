import { Suspense } from 'react';
import type { PlayerAccount } from '@chess-prep/engine';
import { loadReport, parseQuery } from '@/lib/load-report';
import { PERSPECTIVE_TEXT, type Perspective } from '@/lib/perspective';
import { ReportSummary } from './report-summary';
import { ReportView } from './report-view';
import { SearchForm } from './search-form';
import { TiltCard } from './tilt-card';

export type SearchParams = Promise<Record<string, string | string[] | undefined>>;

async function Report({
  accounts,
  perspective,
}: {
  accounts: PlayerAccount[];
  perspective: Perspective;
}) {
  const { report, tilt, errors } = await loadReport(accounts, perspective);
  return (
    <div className="grid gap-6">
      <ReportSummary report={report} errors={errors} />
      {report.totalGames === 0 ? (
        <p className="text-sm text-muted">Партий не найдено — отчёт строить не из чего.</p>
      ) : (
        <>
          <TiltCard tilt={tilt} perspective={perspective} />
          <ReportView report={report} perspective={perspective} />
        </>
      )}
    </div>
  );
}

function ReportSkeleton({ perspective }: { perspective: Perspective }) {
  return (
    <div className="grid gap-4" aria-busy="true">
      <p className="text-sm text-muted">{PERSPECTIVE_TEXT[perspective].loading}</p>
      <div className="h-8 w-2/3 animate-pulse rounded bg-stone-200" />
      <div className="h-64 animate-pulse rounded-xl bg-stone-200" />
    </div>
  );
}

/** Общая страница «форма с никами → отчёт» для своей игры и для соперника. */
export async function ReportPage({
  perspective,
  searchParams,
}: {
  perspective: Perspective;
  searchParams: SearchParams;
}) {
  const text = PERSPECTIVE_TEXT[perspective];
  const parsed = parseQuery(await searchParams);
  const query = parsed.kind === 'empty' ? undefined : parsed.query;

  return (
    <main className="mx-auto grid max-w-5xl gap-8 px-4 py-10 sm:px-6">
      <header className="grid gap-2">
        <h1 className="text-3xl font-semibold tracking-tight">{text.title}</h1>
        <p className="max-w-2xl text-muted">{text.intro}</p>
      </header>

      <SearchForm query={query} perspective={perspective} />

      {parsed.kind === 'invalid' && <p className="text-sm text-loss">{parsed.message}</p>}
      {parsed.kind === 'ok' && (
        <Suspense
          key={JSON.stringify(parsed.query)}
          fallback={<ReportSkeleton perspective={perspective} />}
        >
          <Report accounts={parsed.accounts} perspective={perspective} />
        </Suspense>
      )}
    </main>
  );
}
