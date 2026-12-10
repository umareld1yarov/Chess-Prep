'use client';

import {
  giftEffect,
  trainingEffects,
  type Attempt,
  type EffectVerdict,
  type GiftTrend,
  type ProgressSection,
} from '@chess-prep/engine';
import {
  gamesLine,
  giftGamesLine,
  trainingLine,
  VERDICT_CLASS,
  VERDICT_LABEL,
} from '@/lib/effect-text';
import { FOCUS_LABEL } from '@/lib/training-focus';
import { initHistory, useHistory } from '@/lib/training-history';
import { cn } from '@/lib/utils';
import { useEffect } from 'react';

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

type Row = { key: string; title: string; verdict: EffectVerdict; training: string; games: string };

/**
 * «Тренировка работает?» по темам ошибок: точность в тренировке и частота той же ошибки
 * в партиях — было → стало; «Подарки соперника» — доля наказанных его ошибок.
 * `server` — история вошедшего, null — гость (из браузера).
 */
export function EffectList({
  section,
  server,
  gifts,
}: {
  section: ProgressSection | undefined;
  server: Attempt[] | null;
  /** Подарки соперника: неделя против 4 недель до (giftTrend). */
  gifts?: GiftTrend;
}) {
  useEffect(() => initHistory(server), [server]);
  const { attempts, ready } = useHistory();
  if (!ready) return <div className="h-24" aria-busy="true" />;
  const rows: Row[] = trainingEffects(attempts, section).map((e) => ({
    key: e.theme,
    title: cap(FOCUS_LABEL[e.theme]),
    verdict: e.verdict,
    training: trainingLine(e),
    games: gamesLine(e),
  }));
  const gift = gifts && giftEffect(attempts, gifts);
  // Подарки — когда есть что сравнить в партиях или их уже тренировали.
  if (gift && (gift.attempts > 0 || gift.games.trend !== null)) {
    rows.push({
      key: 'gift',
      title: 'Подарки соперника',
      verdict: gift.verdict,
      training: trainingLine(gift),
      games: giftGamesLine(gift.games),
    });
  }
  if (rows.length === 0) {
    return (
      <p className="text-sm text-muted">
        Решите несколько позиций в тренировке — здесь будет видно, становится ли ошибок меньше.
      </p>
    );
  }
  // Ни одной темы ещё не тренировали: одна строка сверху вместо «ещё не решали» в каждой.
  const untrained = rows.every((r) => r.training.includes('ещё не решали'));
  return (
    <div className="grid gap-3">
      {untrained && (
        <p className="text-sm text-muted">
          Позиции этих тем вы ещё не решали. Пока видно только, как часто такие ошибки в партиях;
          после тренировки здесь появится, помогает ли она.
        </p>
      )}
      <ul
        className={cn(
          'grid gap-4',
          rows.length > 3 ? 'md:grid-cols-2 xl:grid-cols-4' : 'md:grid-cols-3',
        )}
      >
        {rows.map((r) => (
          <li
            key={r.key}
            className="grid content-start gap-2 rounded-lg border border-stone-200 p-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold">{r.title}</span>
              <span
                className={cn(
                  'rounded-full px-2.5 py-0.5 text-xs font-medium',
                  VERDICT_CLASS[r.verdict],
                )}
              >
                {VERDICT_LABEL[r.verdict]}
              </span>
            </div>
            {!untrained && <p className="text-sm text-stone-700">{r.training}</p>}
            <p className="text-sm text-stone-700">{r.games}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
