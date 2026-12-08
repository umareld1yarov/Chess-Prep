import { Suspense } from 'react';
import type { PlayerAccount } from '@chess-prep/engine';
import Link from 'next/link';
import { MyGame } from '@/components/me/my-game';
import { parseLimit, parseView } from '@/components/me/views';
import { getSavedAccounts } from '@/lib/auth';
import { accountsToQuery, loadReport, parseQuery } from '@/lib/load-report';
import { PERSPECTIVE_TEXT, type Perspective } from '@/lib/perspective';
import { cn } from '@/lib/utils';
import { HabitHero } from './habit-hero';
import { MistakesCard } from './mistakes-card';
import { isAnalysisRunning, localAnalysisAvailable } from '@/lib/local-analysis';
import { AnalyzeButton } from './analyze-button';
import { ReportSummary } from './report-summary';
import { ReportView } from './report-view';
import { SearchForm } from './search-form';
import { TiltCard } from './tilt-card';
import { TimeCard } from './time-card';

export type SearchParams = Promise<Record<string, string | string[] | undefined>>;

/** Отчёт по сопернику: карточки одна под другой. «Моя игра» — дашборд, см. MyGame. */
async function OpponentReport({ accounts }: { accounts: PlayerAccount[] }) {
  const perspective = 'opponent';
  const { report, tilt, mistakes, time, errors } = await loadReport(accounts, perspective);
  const trainHref = `/train?${new URLSearchParams({ ...accountsToQuery(accounts) }).toString()}`;
  return (
    <div className="grid gap-6">
      <ReportSummary report={report} errors={errors} />
      <HabitHero report={mistakes} perspective={perspective} trainHref={trainHref} />
      {report.totalGames === 0 ? (
        <p className="text-sm text-muted">Партий не найдено — отчёт строить не из чего.</p>
      ) : (
        <>
          {localAnalysisAvailable() && (
            <AnalyzeButton
              perspective={perspective}
              query={accountsToQuery(accounts)}
              analyzed={mistakes.analyzedGames}
              total={mistakes.totalGames}
              initiallyRunning={isAnalysisRunning(accounts)}
            />
          )}
          <MistakesCard report={mistakes} perspective={perspective} trainHref={trainHref} />
          <TimeCard time={time} perspective={perspective} />
          <TiltCard tilt={tilt} perspective={perspective} />
          <ReportView report={report} perspective={perspective} trainHref={trainHref} />
        </>
      )}
    </div>
  );
}

function ReportSkeleton({ perspective }: { perspective: Perspective }) {
  return (
    <div className="grid gap-6" aria-busy="true">
      <p className="text-sm text-muted">{PERSPECTIVE_TEXT[perspective].loading}</p>
      <div className="h-10 w-1/3 animate-pulse rounded-xl bg-stone-100" />
      <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <div className="h-80 animate-pulse rounded-3xl bg-stone-100" />
        <div className="h-80 animate-pulse rounded-2xl bg-stone-100" />
      </div>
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
  const raw = await searchParams;
  let parsed = parseQuery(raw);
  // «Моя игра» без ников в адресе — берём сохранённые аккаунты вошедшего пользователя.
  if (perspective === 'self' && parsed.kind === 'empty') {
    const saved = await getSavedAccounts();
    if (saved.length > 0) parsed = { kind: 'ok', accounts: saved, query: accountsToQuery(saved) };
  }
  const query = parsed.kind === 'empty' ? undefined : parsed.query;
  const self = perspective === 'self';
  const limit = self ? parseLimit(raw.last) : undefined;
  const view = self ? parseView(raw.view) : undefined;

  return (
    <main
      className={cn(
        'mx-auto grid grid-cols-[minmax(0,1fr)] gap-8 px-4 py-8 sm:px-8 sm:py-10',
        self ? 'max-w-[1360px]' : 'max-w-5xl',
      )}
    >
      {/* У «Моей игры» с отчётом своя шапка — с аккаунтами и выбором периода. */}
      {!(self && parsed.kind === 'ok') && (
        <>
          <header className="grid gap-2">
            <h1 className="text-4xl font-semibold tracking-tight">{text.title}</h1>
            {parsed.kind !== 'ok' && <p className="max-w-2xl text-muted">{text.intro}</p>}
            {self && parsed.kind === 'empty' && (
              <p className="text-sm text-muted">
                <Link href="/account" className="text-ink underline underline-offset-2">
                  Сохраните свои ники
                </Link>{' '}
                — и этот отчёт будет открываться сразу.
              </p>
            )}
          </header>
          <SearchForm query={query} perspective={perspective} />
        </>
      )}

      {parsed.kind === 'invalid' && <p className="text-sm text-loss">{parsed.message}</p>}
      {parsed.kind === 'ok' && (
        <Suspense
          key={JSON.stringify({ q: parsed.query, limit, view })}
          fallback={<ReportSkeleton perspective={perspective} />}
        >
          {self ? (
            <MyGame accounts={parsed.accounts} {...(limit && { limit })} {...(view && { view })} />
          ) : (
            <OpponentReport accounts={parsed.accounts} />
          )}
        </Suspense>
      )}
    </main>
  );
}
