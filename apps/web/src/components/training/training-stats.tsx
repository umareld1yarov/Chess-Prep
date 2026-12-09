import type { TrainingSession } from '@chess-prep/engine';
import { ofGamesLabel } from '@/lib/format';

/** Сводка повторения: сколько позиций всего, выучено и что в сегодняшней сессии. */
export function TrainingStats({
  session,
  analyzedGames,
  totalGames,
  today,
}: {
  session: TrainingSession;
  /** Состав тренировки на сегодня: повторы и новые в ней (вместо обычной сессии). */
  today?: { due: number; fresh: number };
  analyzedGames: number;
  totalGames: number;
}) {
  const share = session.total > 0 ? session.learned / session.total : 0;
  const rows = [
    { label: 'Пора повторить', value: today?.due ?? session.due },
    { label: 'Новых в сессии', value: today?.fresh ?? session.fresh },
  ];
  return (
    <section className="grid gap-4 rounded-xl border border-stone-200 bg-sheet p-5">
      <h2 className="text-base font-semibold">Ваши позиции</h2>
      <div className="grid gap-2">
        <p className="flex items-baseline justify-between gap-3">
          <span className="text-2xl font-semibold">{session.learned}</span>
          <span className="text-sm text-muted">выучено из {session.total}</span>
        </p>
        <div className="h-1.5 overflow-hidden rounded-full bg-stone-100" aria-hidden>
          <div className="h-full rounded-full bg-felt" style={{ width: `${share * 100}%` }} />
        </div>
      </div>
      <dl className="grid gap-1.5 text-sm">
        {rows.map((r) => (
          <div key={r.label} className="flex justify-between gap-3">
            <dt className="text-muted">{r.label}</dt>
            <dd className="font-medium tabular-nums">{r.value}</dd>
          </div>
        ))}
      </dl>
      <p className="text-xs leading-relaxed text-muted">
        Позиции взяты из {ofGamesLabel(analyzedGames)}, разобранных Stockfish (всего партий{' '}
        {totalGames}). Решённые возвращаются всё реже, нерешённые — скоро.
      </p>
    </section>
  );
}
