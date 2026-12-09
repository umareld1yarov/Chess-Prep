import { buildWeeklyPlan, type PlayerAccount } from '@chess-prep/engine';
import { AnalyzeButton } from '@/components/report/analyze-button';
import { HabitHero } from '@/components/report/habit-hero';
import { accountsToQuery, loadReport } from '@/lib/load-report';
import { getAdminDb } from '@/lib/supabase/server';
import { BrilliantPanel } from './brilliant-panel';
import { MissedWinsPanel } from './missed-wins-panel';
import { DetailPage } from './detail-page';
import { LastGamePanel } from './last-game-panel';
import { MeHeader } from './me-header';
import { MistakesPanel } from './mistakes-panel';
import { OpeningsPanel } from './openings-panel';
import { PlanPanel } from './plan-panel';
import { ProgressPanel } from './progress-panel';
import { TiltPanel } from './tilt-panel';
import { TimePanel } from './time-panel';
import { meHref, type DetailView, type MeParams, type PeriodLimit } from './views';

/** «Моя игра»: дашборд или один подробный раздел (?view=…). */
export async function MyGame({
  accounts,
  limit,
  view,
}: {
  accounts: PlayerAccount[];
  limit?: PeriodLimit;
  view?: DetailView;
}) {
  const data = await loadReport(accounts, 'self', limit);
  const { report, mistakes, progress, tilt, time } = data;
  const query = accountsToQuery(accounts);
  const params: MeParams = { query, ...(limit && { limit }) };
  const detailHref = (v: DetailView) => meHref(params, { view: v });
  const trainHref = `/train?${new URLSearchParams({ ...query }).toString()}`;
  const plan = buildWeeklyPlan(mistakes, report, tilt, time);
  const now = Date.now();

  if (view) {
    return (
      <DetailPage
        view={view}
        data={data}
        plan={plan}
        trainHref={trainHref}
        backHref={meHref(params)}
      />
    );
  }

  return (
    <div className="grid gap-6">
      <MeHeader report={report} errors={data.errors} params={params} />
      {report.totalGames === 0 ? (
        <p className="text-muted">Партий не найдено — отчёт строить не из чего.</p>
      ) : (
        <>
          {getAdminDb() && (
            <AnalyzeButton
              perspective="self"
              query={query}
              analyzed={mistakes.analyzedGames}
              total={mistakes.totalGames}
              autoStart
            />
          )}
          {data.lastGame && <LastGamePanel game={data.lastGame} query={query} />}
          <div className="grid gap-6 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
            <HabitHero report={mistakes} perspective="self" trainHref={trainHref} />
            <PlanPanel plan={plan} now={now} trainHref={trainHref} detailHref={detailHref} />
          </div>
          <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]">
            <ProgressPanel
              progress={progress}
              weekly={data.weekly.weeks}
              timeClass={data.weekly.timeClass}
              moreHref={detailHref('progress')}
            />
            <MistakesPanel report={mistakes} moreHref={detailHref('mistakes')} />
          </div>
          <div className="grid gap-6 md:grid-cols-2">
            <MissedWinsPanel report={data.missedWins} trainHref={`${trainHref}&focus=convert`} />
            <BrilliantPanel brilliant={data.brilliant} trainHref={`${trainHref}&focus=sacrifice`} />
          </div>
          <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
            <TimePanel
              time={time}
              mainTimeClass={data.mainTimeClass}
              moreHref={detailHref('time')}
            />
            <TiltPanel tilt={tilt} moreHref={detailHref('tilt')} />
            <OpeningsPanel report={report} moreHref={detailHref('openings')} />
          </div>
        </>
      )}
    </div>
  );
}
