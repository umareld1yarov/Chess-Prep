import type { LastGameReview, MotifGroup, RecentGame } from '@chess-prep/engine';
import Link from 'next/link';
import { Icon } from '@/components/icons';
import { advantage, formatDate, TIME_CLASS_LABEL } from '@/lib/format';
import { errorsText, giftsText, OUTCOME_LABEL, timeControlLabel } from '@/lib/last-game-text';
import type { ReportQuery } from '@/lib/load-report';
import type { NextGameTip } from '@/lib/next-game';
import { openingNameRu } from '@/lib/opening-names';
import { figurineText } from '@/lib/figurine';
import { verdictText } from '@/lib/verdict-text';
import { GameCurveChart } from './game-curve';
import { LastGameMoments } from './last-game-moments';
import type { GameFact } from './moment-filters';
import { RecentGames } from './recent-games';

const OUTCOME_CLASS = { win: 'text-win', draw: 'text-stone-600', loss: 'text-loss' } as const;
const COLOR_TEXT = { white: 'белыми', black: 'чёрными' } as const;

/**
 * Первое в «Моей игре»: самая свежая партия — что в ней решило исход, 2–3 момента
 * с доской, «Разобрать» и «Переиграть с этого момента». Сыграл → зашёл → понял.
 */
export function LastGamePanel({
  game,
  query,
  habit,
  trainHref,
  positions,
  recent = [],
  gameHref,
  tip,
}: {
  game: LastGameReview;
  query: ReportQuery;
  habit: MotifGroup | null;
  trainHref: string;
  /** Сколько позиций для тренировки дали ваши ошибки в этой партии. */
  positions: number;
  /** Свежие партии для переключателя и адрес выбранной. */
  recent?: RecentGame[];
  gameHref?: (gameId: string) => string;
  /** Что взять с собой в следующую партию. */
  tip?: NextGameTip | null;
}) {
  const gifts = giftsText(game.gifts);
  const verdict = verdictText(game);
  const kind = game.verdict?.kind;
  // Итог уже говорит про часы и упущенный выигрыш — плашки не повторяют его.
  const saysTime = kind === 'won-on-time-lost' || kind === 'won-on-time' || kind === 'lost-on-time';
  const saysWin = kind === 'lost-won' || kind === 'drew-won';
  const latest = !recent[0] || recent[0].gameId === game.gameId;
  const opponent = `${game.opponent.username}${game.opponent.rating ? ` (${game.opponent.rating})` : ''}`;
  // Факты без действия — текстом; нажимаемые плашки — в LastGameMoments.
  const facts: GameFact[] = [
    { text: `У соперника: ${errorsText(game.errors.opponent)}` },
    ...(game.missedWin && !saysWin
      ? [
          {
            text: `Был выигрыш: ${advantage(game.missedWin.peak, game.color)} на ${game.missedWin.moveNumber}-м ходу`,
            warn: true,
          },
        ]
      : []),
    ...(game.onTime && !saysTime
      ? [
          {
            text: game.onTime === 'me' ? 'Вы проиграли по времени' : 'Соперник проиграл по времени',
          },
        ]
      : []),
  ];
  const details = [
    `${TIME_CLASS_LABEL[game.timeClass]} ${timeControlLabel(game.timeControl)}`.trim(),
    COLOR_TEXT[game.color],
    // Только семейство: «Сицилианская защита», без длинного варианта.
    game.opening && openingNameRu(game.opening.split(':')[0] ?? game.opening),
    formatDate(game.playedAt),
  ].filter(Boolean);
  return (
    <section
      id="last-game"
      className="grid scroll-mt-32 gap-4 rounded-xl lg:scroll-mt-4 border border-stone-200 bg-sheet p-4 sm:p-5"
    >
      {gameHref && <RecentGames games={recent} current={game.gameId} href={gameHref} />}
      <header className="flex flex-wrap items-start gap-x-4 gap-y-2">
        <div className="grid gap-1">
          <p className="inline-flex items-center gap-2 text-sm font-medium text-felt">
            <Icon name="play" className="h-4 w-4" />
            {latest ? 'Последняя партия' : 'Партия'}
          </p>
          <h2 className="text-xl font-semibold tracking-tight sm:text-2xl">
            <span className={OUTCOME_CLASS[game.outcome]}>{OUTCOME_LABEL[game.outcome]}</span>{' '}
            против {opponent}
          </h2>
          <p className="text-sm text-muted">{details.join(' · ')}</p>
        </div>
        <a
          href={game.url}
          target="_blank"
          rel="noreferrer"
          className="ml-auto text-sm text-muted underline decoration-stone-300 underline-offset-4 hover:text-ink"
        >
          Открыть партию
        </a>
      </header>

      {game.analyzed ? (
        <>
          {verdict && (
            <p className="text-[15px] leading-relaxed font-medium text-ink">
              {figurineText(verdict)}
            </p>
          )}
          {game.moments.length > 0 ? (
            <LastGameMoments
              filters={{
                mine: {
                  label: `У вас: ${errorsText(game.errors.me)}`,
                  count: game.lists?.mine.length ?? 0,
                },
                gifts: gifts
                  ? {
                      label: gifts,
                      count: game.lists?.gifts.length ?? 0,
                      missed: Boolean(game.gifts && game.gifts.punished < game.gifts.total),
                    }
                  : null,
                facts,
              }}
              game={game}
              query={query}
              habit={habit}
              trainHref={trainHref}
              {...(game.verdict?.turn && { focusPly: game.verdict.turn.ply })}
            />
          ) : (
            <>
              {facts.length > 0 && (
                <p className="flex flex-wrap gap-x-3 text-sm text-muted">
                  {facts.map((f) => (
                    <span key={f.text}>{f.text}</span>
                  ))}
                </p>
              )}
              {game.curve && <GameCurveChart curve={game.curve} id={game.gameId} />}
              <p className="text-sm text-muted">
                Ни вы, ни соперник всерьёз не ошиблись — чистая партия.
              </p>
            </>
          )}
          {positions > 0 && (
            <Link
              href={`${trainHref}&game=${encodeURIComponent(game.gameId)}`}
              className="inline-flex w-fit items-center gap-1 rounded-lg border border-felt/40 bg-felt-soft px-3 py-1.5 text-sm font-medium text-felt hover:border-felt"
            >
              Решить ошибки этой партии · {positions}
              <Icon name="chevron" className="h-4 w-4" />
            </Link>
          )}
        </>
      ) : (
        <p className="text-sm text-muted">
          Stockfish разбирает эту партию на вашем устройстве — ключевые моменты появятся здесь через
          минуту.
        </p>
      )}
      {tip && <TipBox tip={tip} />}
    </section>
  );
}

function TipBox({ tip }: { tip: NextGameTip }) {
  return (
    <div className="grid gap-1 rounded-lg border border-amber-300 bg-amber-50 p-3 sm:p-4">
      <p className="text-xs font-medium tracking-wide text-amber-800 uppercase">
        На следующую партию
      </p>
      <p className="font-semibold text-ink">{tip.title}</p>
      {tip.action && (
        <Link
          href={tip.action.href}
          className="mt-1 inline-flex w-fit items-center gap-1 text-sm font-medium text-amber-800 underline-offset-4 hover:underline"
        >
          {tip.action.label}
          <Icon name="chevron" className="h-4 w-4" />
        </Link>
      )}
      <details className="text-sm text-stone-700">
        <summary className="w-fit cursor-pointer text-xs text-amber-800/80 select-none">
          Почему?
        </summary>
        <p className="mt-1 leading-relaxed">{tip.text}</p>
      </details>
    </div>
  );
}
