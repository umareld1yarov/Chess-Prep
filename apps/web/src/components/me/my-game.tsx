import {
  analyzeFastErrors,
  buildDailySession,
  buildWeeklyPlan,
  giftStats,
  giftTask,
  giftTrend,
  missesGifts,
  habitGroup,
  lastGameReview,
  recentGames,
  trainingPositions,
  type PlayerAccount,
} from '@chess-prep/engine';
import { AnalyzeButton } from '@/components/report/analyze-button';
import { HabitHero } from '@/components/report/habit-hero';
import { accountsToQuery, loadReport } from '@/lib/load-report';
import { nextGameTip } from '@/lib/next-game';
import { habitStats } from '@/lib/scout';
import { getAdminDb } from '@/lib/supabase/server';
import { positionGame } from '@/lib/training-focus';
import { loadUserTraining } from '@/lib/user-training';
import { BrilliantPanel } from './brilliant-panel';
import { MissedWinsPanel } from './missed-wins-panel';
import { DetailPage } from './detail-page';
import { EffectPanel } from './effect-panel';
import { LastGamePanel } from './last-game-panel';
import { MeHeader } from './me-header';
import { MistakesPanel } from './mistakes-panel';
import { OpeningsPanel } from './openings-panel';
import { PlanPanel } from './plan-panel';
import { ProgressPanel } from './progress-panel';
import { LinkBanner } from './link-banner';
import { TiltPanel } from './tilt-panel';
import { TimePanel } from './time-panel';
import { TodayPanel } from './today-panel';
import { meHref, type DetailView, type MeParams, type PeriodLimit } from './views';

/** «Моя игра»: дашборд или один подробный раздел (?view=…). */
export async function MyGame({
  accounts,
  limit,
  view,
  game,
}: {
  accounts: PlayerAccount[];
  limit?: PeriodLimit;
  view?: DetailView;
  /** Какую из свежих партий разобрать вместо последней (?game=…). */
  game?: string;
}) {
  const [data, user] = await Promise.all([loadReport(accounts, 'self', limit), loadUserTraining()]);
  const { report, mistakes, progress, tilt, time } = data;
  const query = accountsToQuery(accounts);
  const params: MeParams = { query, ...(limit && { limit }) };
  const detailHref = (v: DetailView) => meHref(params, { view: v });
  const trainHref = `/train?${new URLSearchParams({ ...query }).toString()}`;
  const plan = buildWeeklyPlan(mistakes, report, tilt, time, giftTask(data.games, accounts));
  const now = Date.now();
  const effect = (
    <EffectPanel
      section={data.progress.sections.find((s) => s.timeClass === data.weekly.timeClass)}
      attempts={user.attempts}
      trainHref={trainHref}
      gifts={giftTrend(data.games, accounts, now)}
    />
  );

  if (view) {
    return (
      <DetailPage
        view={view}
        data={data}
        plan={plan}
        trainHref={trainHref}
        backHref={meHref(params)}
        {...(view === 'progress' && { after: effect })}
      />
    );
  }
  const habit = habitGroup(mistakes);
  const positions = trainingPositions(data.games, accounts);
  const daily = buildDailySession(positions, user.cards, now, habit, {
    gifts: missesGifts(giftStats(data.games, accounts)),
  });
  const last = game ? lastGameReview(data.games, accounts, game) : data.lastGame;
  const recent = recentGames(data.games, accounts);
  const tip =
    last &&
    nextGameTip({
      last,
      habit: habitStats(mistakes),
      tilt,
      fast: analyzeFastErrors(data.games, accounts).find((f) => f.timeClass === last.timeClass),
      gifts: giftStats(data.games, accounts),
      now,
      trainHref,
    });
  const gameHref = (id: string) =>
    `${meHref(params, id === recent[0]?.gameId ? {} : { game: id })}#last-game`;
  const lastPositions = last ? positions.filter((p) => positionGame(p) === last.gameId).length : 0;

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
          {last && (
            <LastGamePanel
              game={last}
              recent={recent}
              gameHref={gameHref}
              tip={tip}
              query={query}
              habit={habit}
              trainHref={trainHref}
              positions={lastPositions}
            />
          )}
          <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]">
            <TodayPanel daily={daily} attempts={user.attempts} trainHref={trainHref} />
            <PlanPanel plan={plan} now={now} trainHref={trainHref} detailHref={detailHref} />
          </div>
          <HabitHero report={mistakes} perspective="self" trainHref={trainHref} />
          <div className="grid gap-6 lg:grid-cols-2">
            <LinkBanner
              href={`/me/week?${new URLSearchParams({ ...query })}`}
              icon="calendar"
              title="Итоги недели"
              text="Партии и тренировка за 7 дней, самые дорогие ошибки и что дальше."
            />
            <LinkBanner
              href={`/me/scout?${new URLSearchParams({ ...query })}`}
              icon="versus"
              title="Как вас будут готовить соперники"
              text="Куда вас поведут, на чём будут ловить — и партия против самого себя."
            />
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
          {effect}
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
