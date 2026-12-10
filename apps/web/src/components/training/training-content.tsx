import Link from 'next/link';
import { DAILY_SIZE, type PlayerAccount } from '@chess-prep/engine';
import { Icon } from '@/components/icons';
import { dailyParts, minutesLabel } from '@/lib/daily-text';
import { loadTraining } from '@/lib/load-training';
import { openingNameRu } from '@/lib/opening-names';
import { FOCUS_LABEL, type TrainingFocus } from '@/lib/training-focus';
import { FocusTabs, type TabFocus } from './focus-tabs';
import { sessionNext } from '@/lib/training-next';
import { StreakCard } from './streak-card';
import { DailyDoneNote } from './today-status';
import { TrainingSessionView } from './training-session';
import { TrainingStats } from './training-stats';

const LINK = 'text-felt underline-offset-2 hover:underline';
const CARD = 'rounded-xl border border-stone-200 bg-sheet';

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Тренировка: темы слева, серия и сводка, справа — сессия (по умолчанию — на сегодня). */
const GAME_EMPTY = {
  missing: 'Партия не найдена среди ваших последних партий — откройте её из «Моей игры».',
  unanalyzed: 'Эта партия ещё не разобрана. Откройте её в «Моей игре» — разбор начнётся сам.',
  analyzed: 'В этой партии нет позиций для тренировки: ошибок с известным лучшим ходом не было.',
} as const;

export async function TrainingContent({
  accounts,
  focus,
  opening,
  showAll,
  game,
  week = false,
  habits = false,
  baseQuery,
}: {
  accounts: PlayerAccount[];
  focus?: TrainingFocus;
  opening?: string;
  /** ?focus=all — все позиции вместо тренировки на сегодня. */
  showAll: boolean;
  /** ?game=… — ошибки одной партии (из «Последней партии»). */
  game?: string;
  /** ?week=1 — ошибки последних 7 дней (из «Итогов недели»). */
  week?: boolean;
  /** ?habits=1 — привычные слабые ходы в дебютах (со страницы своего дебюта). */
  habits?: boolean;
  /** Ники из адреса — без темы и дебюта. */
  baseQuery: string;
}) {
  const isDaily = !focus && !opening && !showAll && !game && !week && !habits;
  const {
    session,
    daily,
    effectSection,
    counts,
    totalGames,
    analyzedGames,
    signedIn,
    attempts,
    errors,
    gameState,
  } = await loadTraining(accounts, focus, opening, isDaily, {
    ...(game && { game }),
    ...(week && { week }),
    ...(habits && { habits }),
  });
  // Ника нет на площадке или партий нет: темы из нулей ни к чему — только причина и выход.
  if (totalGames === 0) {
    return (
      <section className={`${CARD} grid gap-3 p-5 text-sm`}>
        {errors.map((e) => (
          <p key={e.account.platform} className="text-loss">
            {e.message}
          </p>
        ))}
        <p className="text-muted">
          Партий не найдено — тренироваться пока не на чем. Позиции появятся из ваших партий, когда
          они будут разобраны: проверьте ник в{' '}
          <Link href={`/me?${baseQuery}`} className={LINK}>
            «Моей игре»
          </Link>
          .
        </p>
      </section>
    );
  }
  const tabsQuery = new URLSearchParams(baseQuery);
  if (opening) tabsQuery.set('opening', opening);
  // Ошибки партии и недели — не тема: ни одна вкладка не выделена.
  const current: TabFocus | null =
    game || week || habits ? null : (focus ?? (isDaily ? 'today' : 'all'));
  const items = daily ? daily.items : session.items;
  const next = sessionNext(baseQuery, { game, week, habits });
  const title = daily
    ? 'Тренировка на сегодня'
    : game
      ? 'Ошибки этой партии'
      : week
        ? 'Самые дорогие ошибки недели'
        : habits
          ? 'Привычки в дебюте'
          : focus
            ? capitalize(FOCUS_LABEL[focus])
            : 'Все позиции';
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[260px_minmax(0,1fr)] lg:items-start">
      <aside className="contents lg:sticky lg:top-6 lg:grid lg:gap-6">
        <div className="min-w-0">
          <FocusTabs
            current={current}
            counts={{ ...counts, today: daily?.items.length ?? Math.min(DAILY_SIZE, counts.all) }}
            baseQuery={tabsQuery.toString()}
          />
        </div>
        <div className="order-last grid min-w-0 gap-6 lg:order-none">
          <StreakCard server={attempts} />
          <TrainingStats
            session={session}
            signedIn={signedIn}
            allPositions={counts.all}
            analyzedGames={analyzedGames}
            totalGames={totalGames}
            {...(daily && {
              today: {
                due: daily.counts.review,
                fresh: daily.items.length - daily.counts.review,
              },
            })}
          />
        </div>
      </aside>

      <section className={`${CARD} grid gap-5 p-5`}>
        <header className="grid gap-1">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <Icon name="target" className="h-[18px] w-[18px] text-muted" />
            <h2 className="text-base font-semibold">{title}</h2>
            {daily && items.length > 0 && (
              <span className="text-sm text-muted">{minutesLabel(items.length)}</span>
            )}
            {opening && (
              <p className="ml-auto flex items-center gap-2 text-sm text-muted">
                Дебют: <span className="text-ink">{openingNameRu(opening)}</span>
                <Link href={`/train?${baseQuery}&focus=all`} className={LINK}>
                  Все дебюты
                </Link>
              </p>
            )}
          </div>
          {daily && items.length > 0 && (
            <details className="text-sm text-muted">
              <summary className="w-fit cursor-pointer text-xs select-none hover:text-stone-700">
                Что внутри
              </summary>
              <p className="mt-1">{dailyParts(daily).join(' · ')}</p>
            </details>
          )}
          {daily && items.length > 0 && <DailyDoneNote size={items.length} />}
        </header>
        {errors.map((e) => (
          <p key={e.account.platform} className="text-sm text-loss">
            {e.message}
          </p>
        ))}
        {items.length > 0 ? (
          <TrainingSessionView
            key={items.map((p) => p.id).join()}
            items={items}
            signedIn={signedIn}
            step={focus === 'check' || focus === 'idea' ? focus : undefined}
            {...(next && { next })}
            {...(daily && {
              daily: {
                reasons: daily.reasons,
                steps: daily.steps,
                habit: daily.habit,
                section: effectSection,
              },
            })}
          />
        ) : (
          <p className="text-[15px] text-stone-700">
            {game
              ? GAME_EMPTY[gameState ?? 'analyzed']
              : week
                ? 'За последние 7 дней позиций для тренировки нет: ошибок не было или партии ещё не разобраны.'
                : habits
                  ? 'Слабых привычных ходов в дебютах не нашли — или партии ещё не разобраны.'
                  : session.total === 0 && focus
                    ? `Позиций по теме «${FOCUS_LABEL[focus]}» пока нет — выберите другую тему.`
                    : session.total === 0
                      ? 'Пока нечего тренировать: позиции появятся, когда партии будут разобраны.'
                      : 'На сегодня всё повторено. Следующие позиции вернутся позже — загляните завтра.'}
          </p>
        )}
        {!signedIn && (
          <p className="border-t border-stone-200 pt-4 text-sm text-muted">
            <Link href="/login" className={LINK}>
              Войдите
            </Link>
            , чтобы прогресс сохранялся и позиции возвращались на повторение.
          </p>
        )}
      </section>
    </div>
  );
}
