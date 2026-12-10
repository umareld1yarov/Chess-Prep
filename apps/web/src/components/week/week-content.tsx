import Link from 'next/link';
import {
  analyzeFastErrors,
  buildWeeklyPlan,
  giftTask,
  giftTrend,
  recentPositions,
  trainingPositions,
  WEEK_SIZE,
  weekGames,
  type PlayerAccount,
} from '@chess-prep/engine';
import { EffectPanel } from '@/components/me/effect-panel';
import { NoData, Panel } from '@/components/me/panel';
import { PlanPanel } from '@/components/me/plan-panel';
import { ProgressPanel } from '@/components/me/progress-panel';
import { meHref, type DetailView } from '@/components/me/views';
import { accountsToQuery, loadReport } from '@/lib/load-report';
import { loadUserTraining } from '@/lib/user-training';
import { gamesWord, giftsNote, giftsTrendText } from '@/lib/week-text';
import { HastePanel } from './haste-panel';
import { WeekMistakes } from './week-mistakes';
import { WeekSummaryCard } from './week-summary-card';

const LINK = 'text-felt hover:text-felt-dark';

const PLATFORM_NAME = { lichess: 'Lichess', chesscom: 'Chess.com' } as const;

/**
 * Итоги недели: партии и тренировка, прогресс, самые дорогие ошибки с «Переиграть»,
 * лучшие и упущенные моменты, работает ли тренировка и план на следующую неделю.
 */
export async function WeekContent({ accounts }: { accounts: PlayerAccount[] }) {
  const [data, user] = await Promise.all([loadReport(accounts, 'self'), loadUserTraining()]);
  const query = accountsToQuery(accounts);
  if (data.games.length === 0) {
    return (
      <div className="grid gap-3 text-sm">
        {data.errors.map((e) => (
          <p
            key={e.account.platform}
            className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-red-900"
          >
            {PLATFORM_NAME[e.account.platform]}: {e.message}
          </p>
        ))}
        <p className="text-muted">
          Партий не найдено — подводить итоги не из чего. Проверьте ник в{' '}
          <Link href={meHref({ query })} className={LINK}>
            «Моей игре»
          </Link>
          .
        </p>
      </div>
    );
  }
  const now = Date.now();
  const week = weekGames(data.games, accounts, now);
  const detailHref = (view: DetailView) => meHref({ query }, { view });
  const trainHref = `/train?${new URLSearchParams({ ...query }).toString()}`;
  const brilliant = data.brilliant.played.filter((b) => b.playedAt >= week.from);
  const missed = data.missedWins.missed.filter((m) => m.playedAt >= week.from);
  const plan = buildWeeklyPlan(
    data.mistakes,
    data.report,
    data.tilt,
    data.time,
    giftTask(data.games, accounts),
  );
  const notAnalyzed = week.games - week.analyzed;
  const giftsWeek = giftTrend(data.games, accounts, now);
  const gifts = giftsWeek.recent;
  const giftsTrend = giftsTrendText(giftsWeek);
  const toSolve = recentPositions(trainingPositions(data.games, accounts), now).length;
  const fast = analyzeFastErrors(data.games, accounts).find(
    (f) => f.timeClass === data.weekly.timeClass,
  );

  return (
    <div className="grid gap-6">
      <WeekSummaryCard week={week} server={user.attempts} />
      {notAnalyzed > 0 && (
        <p className="text-sm text-muted">
          {notAnalyzed} {gamesWord(notAnalyzed)} недели ещё не разобраны —{' '}
          <Link href={meHref({ query })} className={LINK}>
            откройте «Мою игру»
          </Link>
          , Stockfish разберёт их на вашем устройстве.
        </p>
      )}

      <Panel
        icon="alert"
        iconClass="text-loss"
        title="Самые дорогие ошибки недели"
        {...(toSolve > 0 && {
          more: {
            href: `${trainHref}&week=1`,
            label:
              toSolve < WEEK_SIZE
                ? `Решить ошибки недели · ${toSolve}`
                : `Решить ${WEEK_SIZE} самых дорогих`,
          },
        })}
      >
        {week.costliest.length > 0 ? (
          <WeekMistakes items={week.costliest} query={query} />
        ) : (
          <NoData>
            {week.analyzed > 0
              ? 'В разобранных партиях недели нет ни ошибок, ни зевков — чистая неделя.'
              : 'Разобранных партий за неделю нет.'}
          </NoData>
        )}
      </Panel>

      {fast && <HastePanel fast={fast} checkHref={`${trainHref}&focus=check`} />}

      <div className="grid gap-6 xl:grid-cols-2">
        <ProgressPanel
          progress={data.progress}
          weekly={data.weekly.weeks}
          timeClass={data.weekly.timeClass}
          moreHref={detailHref('progress')}
        />
        <Panel icon="spark" title="Лучшее и упущенное">
          <ul className="grid gap-3 text-sm">
            {gifts.total > 0 && (
              <li>
                <span className="font-semibold">
                  Наказали ошибок соперника: {gifts.punished} из {gifts.total}
                </span>{' '}
                <span className="text-muted">
                  {giftsNote(gifts)}
                  {giftsTrend && ` ${giftsTrend}`}
                </span>
                {gifts.punished < gifts.total && (
                  <>
                    {' '}
                    <Link href={`${trainHref}&focus=gift`} className={LINK}>
                      Тренировать подарки
                    </Link>
                  </>
                )}
              </li>
            )}
            <li>
              <span className="font-semibold">Блестящих ходов: {brilliant.length}</span>{' '}
              <span className="text-muted">
                {brilliant.length > 0
                  ? '— жертвы, которые сработали.'
                  : week.analyzed === 0
                    ? '— разобранных партий за неделю нет.'
                    : '— жертв с перевесом на этой неделе не было.'}
              </span>
            </li>
            <li>
              <span className="font-semibold">Упущенных побед: {missed.length}</span>{' '}
              <span className="text-muted">
                {missed.length > 0 ? (
                  <>
                    — был выигрыш, а итог хуже.{' '}
                    <Link href={`${trainHref}&focus=convert`} className={LINK}>
                      Тренировать перевес
                    </Link>
                  </>
                ) : week.analyzed === 0 ? (
                  '— разобранных партий за неделю нет.'
                ) : (
                  '— выигранное доводили до победы.'
                )}
              </span>
            </li>
          </ul>
        </Panel>
      </div>

      <EffectPanel
        section={data.progress.sections.find((s) => s.timeClass === data.weekly.timeClass)}
        attempts={user.attempts}
        trainHref={trainHref}
        gifts={giftsWeek}
      />
      <PlanPanel plan={plan} now={now} trainHref={trainHref} detailHref={detailHref} />
    </div>
  );
}
