'use client';

import { useActionState, useEffect, useState } from 'react';
import { saveGoal, type GoalState } from '@/app/account/goal-actions';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { suggestTarget, targetChoices, type RatingTrack } from '@/lib/rating-goal';
import { trackPhrase } from './labels';

const INITIAL: GoalState = { status: 'idle' };

/** Цель одной фразой: «Хочу [1500] [в рапиде на Chess.com]» и быстрый выбор сотен. */
export function GoalForm({
  tracks,
  initial,
  onSaved,
  onCancel,
}: {
  /** Главный контроль первым. */
  tracks: RatingTrack[];
  initial?: { track: string; target: number };
  onSaved?: () => void;
  onCancel?: () => void;
}) {
  const [state, action, pending] = useActionState(saveGoal, INITIAL);
  const [track, setTrack] = useState(initial?.track ?? tracks[0]?.value ?? '');
  const current = tracks.find((t) => t.value === track)?.rating;
  const [target, setTarget] = useState(
    String(initial?.target ?? (current !== undefined ? suggestTarget(current) : '')),
  );

  useEffect(() => {
    if (state.status === 'saved') onSaved?.();
  }, [state, onSaved]);

  return (
    <form action={action} className="grid gap-4">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-lg">
        <span>Хочу</span>
        <Input
          name="target"
          type="number"
          inputMode="numeric"
          aria-label="Цель по рейтингу"
          min={100}
          max={3500}
          step={10}
          value={target}
          onChange={(e) => setTarget(e.target.value)}
          required
          className="h-11 w-24 text-lg font-semibold tabular-nums"
        />
        <select
          name="track"
          aria-label="Контроль времени и площадка"
          value={track}
          onChange={(e) => {
            setTrack(e.target.value);
            const next = tracks.find((t) => t.value === e.target.value)?.rating;
            if (next !== undefined) setTarget(String(suggestTarget(next)));
          }}
          className="h-11 max-w-full rounded-lg border border-stone-300 bg-sheet px-3 text-base focus-visible:border-stone-500 focus-visible:ring-2 focus-visible:ring-stone-200 focus-visible:outline-none"
        >
          {tracks.map((t) => (
            <option key={t.value} value={t.value}>
              {trackPhrase(t.platform, t.timeClass)}
            </option>
          ))}
        </select>
      </div>
      {current !== undefined && (
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="text-muted">Сейчас {current}. Быстрый выбор:</span>
          {targetChoices(current).map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => setTarget(String(n))}
              aria-pressed={target === String(n)}
              className={cn(
                'rounded-full border px-3 py-1 tabular-nums transition-colors',
                target === String(n)
                  ? 'border-felt bg-felt-soft text-felt-dark'
                  : 'border-stone-200 hover:border-stone-400',
              )}
            >
              {n} <span className="text-muted">+{n - current}</span>
            </button>
          ))}
        </div>
      )}
      {state.status === 'error' && <p className="text-sm text-loss">{state.message}</p>}
      <div className="flex flex-wrap items-center gap-4">
        <Button type="submit" disabled={pending}>
          {pending ? 'Сохраняем…' : 'Поставить цель'}
        </Button>
        {onCancel && (
          <button type="button" onClick={onCancel} className="text-sm text-muted hover:text-ink">
            Отмена
          </button>
        )}
      </div>
    </form>
  );
}
