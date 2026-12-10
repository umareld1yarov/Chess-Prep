import {
  analyzeFastErrors,
  buildDailySession,
  buildWeeklyPlan,
  giftStats,
  giftTask,
  giftTrend,
  missesGifts,
  openingHabits,
  habitGroup,
  lastGameReview,
  recentGames,
  trainingPositions,
  visitGames,
  type PlayerAccount,
} from '@chess-prep/engine';
import { AnalyzeButton } from '@/components/report/analyze-button';
import { accountsToQuery, loadReport } from '@/lib/load-report';
import { meTiles, type TileKey } from '@/lib/me-tiles';
import { nextGameTip } from '@/lib/next-game';
import { habitStats } from '@/lib/scout';
import { getAdminDb } from '@/lib/supabase/server';
import { positionGame } from '@/lib/training-focus';
import { loadUserTraining } from '@/lib/user-training';
import { DetailPage } from './detail-page';
import { EffectPanel } from './effect-panel';
import { EffectTile } from './effect-tile';
import { HabitExample, habitExampleGroup } from './habit-example';
import { LastGamePanel } from './last-game-panel';
import { MeHeader } from './me-header';
import { PlanPanel } from './plan-panel';
import { SinceVisit } from './since-visit';
import { StatTiles } from './stat-tiles';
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
  const { report, mistakes, tilt, time } = data;
  const query = accountsToQuery(accounts);
  const params: MeParams = { query, ...(limit && { limit }) };
  const detailHref = (v: DetailView) => meHref(params, { view: v });
  const trainHref = `/train?${new URLSearchParams({ ...query }).toString()}`;
  const plan = buildWeeklyPlan(mistakes, report, tilt, time, giftTask(data.games, accounts));
  const now = Date.now();
  const effectSection = data.progress.sections.find((s) => s.timeClass === data.weekly.timeClass);
  const gifts = giftTrend(data.games, accounts, now);
  const effect = (
    <EffectPanel
      section={effectSection}
      attempts={user.attempts}
      trainHref={trainHref}
      gifts={gifts}
      titleHidden={view === 'effect'}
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
        {...((view === 'progress' || view === 'effect') && { after: effect })}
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
  const pageHref = (path: string) => `${path}?${new URLSearchParams({ ...query }).toString()}`;
  const tileHref = (key: TileKey) =>
    key === 'week'
      ? pageHref('/me/week')
      : key === 'scout'
        ? pageHref('/me/scout')
        : detailHref(key);

  return (
    <div className="grid gap-6">
      <MeHeader report={report} errors={data.errors} params={params} />
      {report.totalGames === 0 ? (
        <p className="text-muted">Партий не найдено — отчёт строить не из чего.</p>
      ) : (
        <>
          <SinceVisit
            games={visitGames(data.games, accounts, openingHabits(data.games, accounts))}
            visitKey={new URLSearchParams({ ...query }).toString()}
            habitsHref={`/train?${new URLSearchParams({ ...query, habits: '1' }).toString()}`}
          />
          {getAdminDb() && (
            <AnalyzeButton
              perspective="self"
              query={query}
              analyzed={mistakes.analyzedGames}
              total={mistakes.totalGames}
              autoStart
            />
          )}
          <div
            className={
              last
                ? 'grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(300px,360px)]'
                : 'grid gap-6 lg:grid-cols-2'
            }
          >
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
            <div className="grid content-start gap-6">
              <TodayPanel daily={daily} attempts={user.attempts} trainHref={trainHref} />
              <PlanPanel
                plan={plan}
                now={now}
                trainHref={trainHref}
                detailHref={detailHref}
                habit={{
                  group: habitExampleGroup(mistakes),
                  example: <HabitExample report={mistakes} />,
                }}
              />
            </div>
          </div>
          <StatTiles
            tiles={meTiles(data, now)}
            href={tileHref}
            bodies={{
              effect: <EffectTile section={effectSection} server={user.attempts} gifts={gifts} />,
            }}
          />
        </>
      )}
    </div>
  );
}
