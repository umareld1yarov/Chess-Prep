'use client';

import type { Color } from '@chess-prep/engine';
import { PROMOTION_PIECES, type PromotionPiece } from '@/lib/analysis/board-input';

const GLYPH: Record<Color, Record<PromotionPiece, string>> = {
  white: { q: '♕', r: '♖', b: '♗', n: '♘' },
  black: { q: '♛', r: '♜', b: '♝', n: '♞' },
};

const NAME: Record<PromotionPiece, string> = { q: 'Ферзь', r: 'Ладья', b: 'Слон', n: 'Конь' };

/** Выбор фигуры при превращении пешки — поверх доски. */
export function PromotionPicker({
  color,
  onChoose,
  onCancel,
}: {
  color: Color;
  onChoose: (piece: PromotionPiece) => void;
  onCancel: () => void;
}) {
  return (
    <div
      role="dialog"
      aria-label="Превращение пешки"
      className="absolute inset-0 z-10 grid place-items-center rounded-md bg-ink/55"
      onKeyDown={(e) => e.key === 'Escape' && onCancel()}
    >
      <div className="grid gap-3 rounded-xl bg-sheet p-4 shadow-lg">
        <p className="text-center text-sm font-medium">Во что превратить пешку?</p>
        <div className="flex gap-2">
          {PROMOTION_PIECES.map((piece, i) => (
            <button
              key={piece}
              type="button"
              autoFocus={i === 0}
              aria-label={NAME[piece]}
              title={NAME[piece]}
              onClick={() => onChoose(piece)}
              className="grid h-14 w-14 place-items-center rounded-lg bg-stone-100 text-4xl leading-none hover:bg-amber-100"
            >
              {GLYPH[color][piece]}
            </button>
          ))}
        </div>
        <button type="button" onClick={onCancel} className="text-sm text-muted underline">
          Отмена
        </button>
      </div>
    </div>
  );
}
