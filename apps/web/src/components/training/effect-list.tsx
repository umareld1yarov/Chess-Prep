'use client';

import { trainingEffects, type Attempt, type ProgressSection } from '@chess-prep/engine';
import { gamesLine, trainingLine, VERDICT_CLASS, VERDICT_LABEL } from '@/lib/effect-text';
import { FOCUS_LABEL } from '@/lib/training-focus';
import { initHistory, useHistory } from '@/lib/training-history';
import { cn } from '@/lib/utils';
import { useEffect } from 'react';

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/**
 * «Тренировка работает?» по темам ошибок: точность в тренировке и частота той же ошибки
 * в партиях — было → стало. `server` — история вошедшего, null — гость (из браузера).
 */
export function EffectList({
  section,
  server,
}: {
  section: ProgressSection | undefined;
  server: Attempt[] | null;
}) {
  useEffect(() => initHistory(server), [server]);
  const { attempts, ready } = useHistory();
  const effects = trainingEffects(attempts, section);
  if (!ready) return <div className="h-24" aria-busy="true" />;
  if (effects.length === 0) {
    return (
      <p className="text-sm text-muted">
        Решите несколько позиций в тренировке — здесь будет видно, становится ли ошибок меньше.
      </p>
    );
  }
  // Ни одной темы ещё не тренировали: одна строка сверху вместо «ещё не решали» в каждой.
  const untrained = effects.every((e) => e.attempts === 0);
  return (
    <div className="grid gap-3">
      {untrained && (
        <p className="text-sm text-muted">
          Позиции этих тем вы ещё не решали. Пока видно только, как часто такие ошибки в партиях;
          после тренировки здесь появится, помогает ли она.
        </p>
      )}
      <ul className="grid gap-4 md:grid-cols-3">
        {effects.map((e) => (
          <li
            key={e.theme}
            className="grid content-start gap-2 rounded-lg border border-stone-200 p-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold">{cap(FOCUS_LABEL[e.theme])}</span>
              <span
                className={cn(
                  'rounded-full px-2.5 py-0.5 text-xs font-medium',
                  VERDICT_CLASS[e.verdict],
                )}
              >
                {VERDICT_LABEL[e.verdict]}
              </span>
            </div>
            {!untrained && <p className="text-sm text-stone-700">{trainingLine(e)}</p>}
            <p className="text-sm text-stone-700">{gamesLine(e)}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
