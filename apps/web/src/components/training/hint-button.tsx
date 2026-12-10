'use client';

import { Button } from '@/components/ui/button';
import type { PuzzleHint } from '@/lib/puzzle-hint';
import { useGuest } from '@/lib/training-history';

/** Подсказка в две ступени: сначала идея словами, затем фигура (её поле подсвечено на доске). */
export function HintButton({
  hint,
  step,
  onStep,
}: {
  hint: PuzzleHint;
  step: 0 | 1 | 2;
  onStep: (step: 1 | 2) => void;
}) {
  const guest = useGuest();
  return (
    <div className="grid gap-2">
      {step >= 1 && (
        <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800" role="status">
          {hint.idea}
          {step === 2 && ` Ходит ${hint.piece} с ${hint.from}.`}
        </p>
      )}
      {step < 2 && (
        <Button
          className="w-fit border border-stone-200 bg-sheet text-ink hover:bg-stone-50"
          onClick={() => onStep(step === 0 ? 1 : 2)}
        >
          {step === 0 ? 'Подсказка' : 'Какой фигурой?'}
        </Button>
      )}
      {step >= 1 && (
        <p className="text-xs text-muted">
          {guest
            ? 'С подсказкой позиция не засчитывается как решённая.'
            : 'С подсказкой позиция вернётся в конце тренировки и завтра — чтобы решить её самому.'}
        </p>
      )}
    </div>
  );
}
