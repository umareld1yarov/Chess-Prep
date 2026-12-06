import type { OutcomeStats } from '@chess-prep/engine';
import { percent } from '@/lib/format';

/** Полоса «победы / ничьи / поражения» соперника. */
export function ResultBar({ stats }: { stats: OutcomeStats }) {
  const part = (n: number) => `${(n / stats.games) * 100}%`;
  return (
    <div className="flex items-center gap-2">
      <div
        className="flex h-2 w-24 overflow-hidden rounded-full bg-stone-100"
        title={`+${stats.wins} =${stats.draws} −${stats.losses}`}
      >
        <div className="bg-win" style={{ width: part(stats.wins) }} />
        <div className="bg-draw" style={{ width: part(stats.draws) }} />
        <div className="bg-loss" style={{ width: part(stats.losses) }} />
      </div>
      <span className="w-10 text-right text-xs tabular-nums text-muted">
        {percent(stats.score)}
      </span>
    </div>
  );
}
