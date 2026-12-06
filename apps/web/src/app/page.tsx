import { Suspense } from 'react';
import { ReportSummary } from '@/components/report/report-summary';
import { ReportView } from '@/components/report/report-view';
import { SearchForm } from '@/components/report/search-form';
import { loadReport, parseQuery } from '@/lib/load-report';
import type { PlayerAccount } from '@chess-prep/engine';

// Скачивание партий может занять десятки секунд; позже уедет в фоновый воркер.
export const maxDuration = 60;

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

async function Report({ accounts }: { accounts: PlayerAccount[] }) {
  const { report, errors } = await loadReport(accounts);
  return (
    <div className="grid gap-6">
      <ReportSummary report={report} errors={errors} />
      {report.totalGames === 0 ? (
        <p className="text-sm text-muted">Партий не найдено — отчёт строить не из чего.</p>
      ) : (
        <ReportView report={report} />
      )}
    </div>
  );
}

function ReportSkeleton() {
  return (
    <div className="grid gap-4" aria-busy="true">
      <p className="text-sm text-muted">Скачиваем партии и считаем репертуар…</p>
      <div className="h-8 w-2/3 animate-pulse rounded bg-stone-200" />
      <div className="h-64 animate-pulse rounded-xl bg-stone-200" />
    </div>
  );
}

export default async function HomePage({ searchParams }: { searchParams: SearchParams }) {
  const parsed = parseQuery(await searchParams);
  const query = parsed.kind === 'empty' ? undefined : parsed.query;

  return (
    <main className="mx-auto grid max-w-5xl gap-8 px-4 py-10 sm:px-6">
      <header className="grid gap-2">
        <h1 className="text-3xl font-semibold tracking-tight">Подготовка к сопернику</h1>
        <p className="max-w-2xl text-muted">
          Введите ник соперника на Lichess и/или Chess.com — покажем, какие дебюты он играет каждым
          цветом и в каждом контроле времени, со ссылками на реальные партии.
        </p>
      </header>

      <SearchForm query={query} />

      {parsed.kind === 'invalid' && <p className="text-sm text-loss">{parsed.message}</p>}
      {parsed.kind === 'ok' && (
        <Suspense key={JSON.stringify(parsed.query)} fallback={<ReportSkeleton />}>
          <Report accounts={parsed.accounts} />
        </Suspense>
      )}
    </main>
  );
}
