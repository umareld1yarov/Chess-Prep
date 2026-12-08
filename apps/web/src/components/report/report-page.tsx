import { Suspense } from 'react';
import { buildWeeklyPlan, type PlayerAccount, type WeeklyPlan } from '@chess-prep/engine';
import Link from 'next/link';
import { getSavedAccounts } from '@/lib/auth';
import { accountsToQuery, loadReport, parseQuery } from '@/lib/load-report';
import { PERSPECTIVE_TEXT, type Perspective } from '@/lib/perspective';
import { HabitHero } from './habit-hero';
import { MistakesCard } from './mistakes-card';
import { isAnalysisRunning, localAnalysisAvailable } from '@/lib/local-analysis';
import { AnalyzeButton } from './analyze-button';
import { ProgressCard, type PlanKey } from './progress-card';
import { ReportSummary } from './report-summary';
import { ReportView } from './report-view';
import { SearchForm } from './search-form';
import { TiltCard } from './tilt-card';
import { TimeCard } from './time-card';
import { WeeklyPlanCard } from './weekly-plan-card';

export type SearchParams = Promise<Record<string, string | string[] | undefined>>;

async function Report({
  accounts,
  perspective,
}: {
  accounts: PlayerAccount[];
  perspective: Perspective;
}) {
  const { report, tilt, mistakes, progress, time, errors } = await loadReport(
    accounts,
    perspective,
  );
  const plan = buildWeeklyPlan(mistakes, report, tilt, time);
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
          {perspective === 'self' && (
            <WeeklyPlanCard plan={plan} trainHref={trainHref} now={Date.now()} />
          )}
          {perspective === 'self' && <ProgressCard progress={progress} planKeys={planKeys(plan)} />}
          <MistakesCard report={mistakes} perspective={perspective} trainHref={trainHref} />
          <TimeCard time={time} perspective={perspective} />
          <TiltCard tilt={tilt} perspective={perspective} />
          <ReportView report={report} perspective={perspective} trainHref={trainHref} />
        </>
      )}
    </div>
  );
}

/** Показатели прогресса, по которым в плане недели есть задача: «blitz:blunders». */
function planKeys(plan: WeeklyPlan): Set<PlanKey> {
  const keys = new Set<PlanKey>();
  for (const t of plan.tasks) {
    if (t.kind === 'phase') keys.add(`${t.timeClass}:${t.phase}`);
    if (t.kind === 'blunders') keys.add(`${t.timeClass}:blunders`);
    if (t.kind === 'time') keys.add(`${t.timeClass}:timeTrouble`);
    if (t.kind === 'motif') keys.add(`${t.timeClass}:${t.group}`);
  }
  return keys;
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
  let parsed = parseQuery(await searchParams);
  // «Моя игра» без ников в адресе — берём сохранённые аккаунты вошедшего пользователя.
  if (perspective === 'self' && parsed.kind === 'empty') {
    const saved = await getSavedAccounts();
    if (saved.length > 0) parsed = { kind: 'ok', accounts: saved, query: accountsToQuery(saved) };
  }
  const query = parsed.kind === 'empty' ? undefined : parsed.query;

  return (
    <main className="mx-auto grid max-w-5xl grid-cols-[minmax(0,1fr)] gap-8 px-4 py-8 sm:px-6 sm:py-10">
      <header className="grid gap-2">
        <h1 className="text-3xl font-semibold tracking-tight">{text.title}</h1>
        {parsed.kind !== 'ok' && <p className="max-w-2xl text-muted">{text.intro}</p>}
        {perspective === 'self' && parsed.kind === 'empty' && (
          <p className="text-sm text-muted">
            <Link href="/account" className="text-ink underline underline-offset-2">
              Сохраните свои ники
            </Link>{' '}
            — и этот отчёт будет открываться сразу.
          </p>
        )}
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
