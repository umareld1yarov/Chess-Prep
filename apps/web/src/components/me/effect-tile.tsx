'use client';

import { useEffect } from 'react';
import type { Attempt, GiftTrend, ProgressSection } from '@chess-prep/engine';
import { effectSummary } from '@/lib/effect-summary';
import { initHistory, useHistory } from '@/lib/training-history';
import { TileBody } from './tile-body';

/**
 * Цифра плитки «Тренировка работает?»: история решений гостя — в браузере, поэтому
 * считаем здесь, а не на сервере (у вошедшего — история из базы).
 */
export function EffectTile({
  section,
  server,
  gifts,
}: {
  section: ProgressSection | undefined;
  server: Attempt[] | null;
  gifts?: GiftTrend;
}) {
  useEffect(() => initHistory(server), [server]);
  const { attempts, ready } = useHistory();
  if (!ready) return <span className="h-12" aria-busy="true" />;
  return <TileBody {...effectSummary(attempts, section, gifts)} />;
}
