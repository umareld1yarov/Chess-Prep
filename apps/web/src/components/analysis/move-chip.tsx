import { ARROW_BEST, ARROW_PLAYED } from '@/lib/board-style';
import { figurineText } from '@/lib/figurine';
import type { MomentMove } from '@/lib/last-game-text';

const DOT: Record<MomentMove['tone'], string> = {
  good: ARROW_BEST,
  bad: ARROW_PLAYED,
  neutral: 'rgba(120, 113, 108, 0.8)',
};

/** Ход плашкой: точка того же цвета, что стрелка на доске («Вы 56. ♖b5», «Лучше 56. ♗xa3»). */
export function MoveChip({ m }: { m: MomentMove }) {
  return (
    <li className="inline-flex items-center gap-1.5 rounded-md border border-stone-200 bg-stone-50 px-2 py-1 text-sm">
      <span
        aria-hidden
        className="h-2.5 w-2.5 shrink-0 rounded-full"
        style={{ background: DOT[m.tone] }}
      />
      <span className="text-muted">{m.who}</span>
      <span className="font-semibold whitespace-nowrap">{figurineText(m.move)}</span>
    </li>
  );
}

/** Ряд плашек ходов. */
export function MoveChips({ moves }: { moves: MomentMove[] }) {
  return (
    <ul className="flex flex-wrap gap-1.5">
      {moves.map((m) => (
        <MoveChip key={m.who} m={m} />
      ))}
    </ul>
  );
}
