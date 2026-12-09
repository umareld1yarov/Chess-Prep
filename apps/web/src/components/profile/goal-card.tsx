'use client';

import { useActionState, useCallback, useState } from 'react';
import type { RatingGoal } from '@chess-prep/db';
import { removeGoal, saveGoal, type GoalState } from '@/app/account/goal-actions';
import { Icon } from '@/components/icons';
import { Panel } from '@/components/me/panel';
import { Button } from '@/components/ui/button';
import { suggestTarget, type GoalProgress, type RatingTrack } from '@/lib/rating-goal';
import { GoalForm } from './goal-form';
import { GoalProgress as Progress } from './goal-progress';
import { trackPhrase } from './labels';

const INITIAL: GoalState = { status: 'idle' };

/** Пока цели нет — одна строка с готовым предложением по главному контролю. */
function GoalInvite({ main, onCustom }: { main: RatingTrack; onCustom: () => void }) {
  const [state, action, pending] = useActionState(saveGoal, INITIAL);
  const target = suggestTarget(main.rating);
  return (
    <form
      action={action}
      className="flex flex-wrap items-center gap-x-4 gap-y-3 rounded-xl border border-stone-200 bg-sheet px-5 py-4"
    >
      <input type="hidden" name="track" value={main.value} />
      <input type="hidden" name="target" value={target} />
      <Icon name="target" className="h-5 w-5 shrink-0 text-felt" />
      <p className="min-w-0 flex-1">
        Поставьте цель:{' '}
        <span className="font-semibold tabular-nums">
          {main.rating} → {target}
        </span>{' '}
        {trackPhrase(main.platform, main.timeClass)}
      </p>
      <div className="flex items-center gap-4">
        <button type="button" onClick={onCustom} className="text-sm text-muted hover:text-ink">
          Другая цель
        </button>
        <Button type="submit" disabled={pending}>
          {pending ? 'Ставим…' : 'Поставить'}
        </Button>
      </div>
      {state.status === 'error' && <p className="basis-full text-sm text-loss">{state.message}</p>}
    </form>
  );
}

/** Цель по рейтингу: приглашение, форма или путь к цели. */
export function GoalCard({
  goal,
  progress,
  tracks,
}: {
  goal: RatingGoal | null;
  /** null — цель есть, но текущий рейтинг узнать не удалось. */
  progress: GoalProgress | null;
  /** Главный контроль первым. */
  tracks: RatingTrack[];
}) {
  const [editing, setEditing] = useState(false);
  const close = useCallback(() => setEditing(false), []);
  const main = tracks[0];

  if (!goal && !main) return null;
  if (!goal && main && !editing)
    return <GoalInvite main={main} onCustom={() => setEditing(true)} />;

  const title = goal
    ? `Цель: ${goal.target} ${trackPhrase(goal.platform, goal.timeClass)}`
    : 'Цель по рейтингу';
  return (
    <Panel
      icon="target"
      iconClass="text-felt"
      title={editing ? 'Цель по рейтингу' : title}
      aside={
        goal &&
        !editing && (
          <>
            <button type="button" onClick={() => setEditing(true)} className="hover:text-ink">
              Изменить
            </button>
            <button type="button" onClick={() => removeGoal()} className="hover:text-loss">
              Убрать
            </button>
          </>
        )
      }
    >
      {goal && !editing ? (
        progress ? (
          <Progress goal={goal} p={progress} />
        ) : (
          <p className="text-sm text-muted">
            Не удалось узнать текущий рейтинг — попробуйте обновить страницу.
          </p>
        )
      ) : (
        <GoalForm
          tracks={tracks}
          {...(goal && {
            initial: { track: `${goal.platform}:${goal.timeClass}`, target: goal.target },
          })}
          onSaved={close}
          onCancel={close}
        />
      )}
    </Panel>
  );
}
