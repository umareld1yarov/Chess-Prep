import { cn } from '@/lib/utils';
import type { PuzzleResult } from './puzzle';

const CELL: Record<PuzzleResult, string> = {
  correct: 'bg-win',
  wrong: 'bg-loss',
  unchecked: 'bg-stone-400',
};

/**
 * Ход сессии полосой из отрезков: зелёный — решено, красный — нет, серый — ход
 * не успели проверить, акцент — текущая позиция.
 */
export function SessionProgress({
  total,
  index,
  answers,
}: {
  total: number;
  index: number;
  answers: PuzzleResult[];
}) {
  const solved = answers.filter((a) => a === 'correct').length;
  return (
    <div className="grid gap-2 text-sm text-muted">
      <div className="flex gap-1" aria-hidden>
        {Array.from({ length: total }, (_, i) => {
          const answer = answers[i];
          return (
            <span
              key={i}
              className={cn(
                'h-1.5 flex-1 rounded-full',
                answer ? CELL[answer] : i === index ? 'bg-felt/50' : 'bg-stone-200',
              )}
            />
          );
        })}
      </div>
      <span>
        Позиция {Math.min(index + 1, total)} из {total}, решено {solved}
      </span>
    </div>
  );
}
