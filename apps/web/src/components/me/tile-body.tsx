import type { TileTone } from '@/lib/me-tiles';
import { cn } from '@/lib/utils';

const TONE: Record<TileTone, string> = {
  good: 'text-win',
  bad: 'text-loss',
  neutral: 'text-ink',
};

/** Цифра крупно и что она значит; без цифры — одна строка текста потемнее. */
export function TileBody({
  value,
  note,
  tone,
}: {
  value: string | null;
  note: string;
  tone: TileTone;
}) {
  return (
    <>
      {value !== null && (
        <span className={cn('text-2xl font-semibold tabular-nums', TONE[tone])}>{value}</span>
      )}
      <span
        className={cn('text-sm leading-snug', value === null ? 'text-stone-700' : 'text-muted')}
      >
        {note}
      </span>
    </>
  );
}
