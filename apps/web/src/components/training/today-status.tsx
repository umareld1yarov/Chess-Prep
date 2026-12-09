'use client';

import Link from 'next/link';
import { DAILY_SIZE, todayProgress } from '@chess-prep/engine';
import { localDay } from '@/lib/day';
import { useHistory } from '@/lib/training-history';

const PRIMARY =
  'inline-flex w-fit items-center rounded-lg bg-felt px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-felt-dark';
const SECONDARY =
  'inline-flex w-fit items-center rounded-lg border border-stone-200 bg-sheet px-4 py-2.5 text-sm font-medium transition-colors hover:bg-stone-50';

/** Норма дня: 12 позиций или все, что собрались, если их меньше. */
const normOf = (size: number) => Math.min(DAILY_SIZE, size);

/**
 * Кнопка тренировки на сегодня с учётом сделанного: не начинали — «Начать», начали —
 * «Продолжить», норма выполнена — «Сегодня сделано» и дополнительные позиции.
 * История попыток подгружается рядом (`StreakCard`).
 */
export function TodayAction({ size, trainHref }: { size: number; trainHref: string }) {
  const { attempts, ready } = useHistory();
  const today = todayProgress(attempts, localDay(), normOf(size));
  if (ready && today.done) {
    return (
      <div className="grid gap-2">
        <p className="font-semibold text-win">
          ✓ Сегодня сделано: решено {today.solved} из {today.attempts}
        </p>
        <Link href={trainHref} className={SECONDARY}>
          Ещё позиции
        </Link>
      </div>
    );
  }
  return (
    <div className="grid gap-2">
      {ready && today.attempts > 0 && (
        <p className="text-sm text-muted">
          Сегодня решено {today.solved} из {today.attempts} — до нормы{' '}
          {normOf(size) - today.attempts}.
        </p>
      )}
      <Link href={trainHref} className={PRIMARY}>
        {ready && today.attempts > 0 ? 'Продолжить тренировку' : 'Начать тренировку'}
      </Link>
    </div>
  );
}

/** В «Тренировке»: норма на сегодня уже выполнена — дальше дополнительные позиции. */
export function DailyDoneNote({ size }: { size: number }) {
  const { attempts, ready } = useHistory();
  const today = todayProgress(attempts, localDay(), normOf(size));
  if (!ready || !today.done) return null;
  return (
    <p className="text-sm font-medium text-win">
      ✓ Норма на сегодня выполнена (решено {today.solved} из {today.attempts}) — дальше
      дополнительные позиции, по желанию.
    </p>
  );
}
