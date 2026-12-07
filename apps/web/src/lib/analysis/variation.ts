import { Chess } from 'chess.js';

/** Вариант на доске анализа: ходы от стартовой позиции и сколько из них сыграно сейчас. */
export interface Variation {
  moves: string[];
  cursor: number;
}

/** Позиция после первых `step` ходов (невозможный ход обрывает линию). */
export function fenAfter(startFen: string, moves: readonly string[], step: number): string {
  const chess = new Chess(startFen);
  for (const san of moves.slice(0, step)) {
    try {
      chess.move(san);
    } catch {
      break;
    }
  }
  return chess.fen();
}

/**
 * Новый ход на доске: совпал со следующим ходом варианта — просто идём вперёд,
 * иначе хвост варианта отрезается и начинается новый («а что если так?»).
 */
export function playMove(v: Variation, san: string): Variation {
  if (v.moves[v.cursor] === san) return { moves: v.moves, cursor: v.cursor + 1 };
  return { moves: [...v.moves.slice(0, v.cursor), san], cursor: v.cursor + 1 };
}

/** Перейти к ходу `step` (в пределах варианта). */
export function goTo(v: Variation, step: number): Variation {
  return { moves: v.moves, cursor: Math.max(0, Math.min(v.moves.length, step)) };
}

/** Подписи ходов с номерами: «12.», «12…» у первого хода чёрных, дальше только номера белых. */
export function moveLabels(startFen: string, moves: readonly string[]): string[] {
  const [, side, , , , full] = startFen.split(' ');
  const offset = side === 'b' ? 1 : 0;
  const first = Number(full ?? 1) || 1;
  return moves.map((san, i) => {
    const ply = i + offset;
    const number = first + Math.floor(ply / 2);
    if (ply % 2 === 0) return `${number}. ${san}`;
    return i === 0 ? `${number}… ${san}` : san;
  });
}
