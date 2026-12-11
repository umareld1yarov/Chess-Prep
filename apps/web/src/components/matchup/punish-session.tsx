'use client';

import { useCallback } from 'react';
import type { TrainingPosition } from '@chess-prep/engine';
import { TrainingSessionView } from '@/components/training/training-session';
import { markPrep } from '@/lib/prep-progress';

/** Сессия «Накажите его ошибки»: без записи в вашу историю, в конце — отметка в подготовке. */
export function PunishSession({
  items,
  back,
  prepKey,
}: {
  items: TrainingPosition[];
  back: string;
  prepKey: string;
}) {
  const onFinish = useCallback(() => markPrep(prepKey, 'punish'), [prepKey]);
  return (
    <TrainingSessionView
      items={items}
      signedIn={false}
      record={false}
      onFinish={onFinish}
      next={[{ href: back, label: '← К подготовке', primary: true }]}
    />
  );
}
