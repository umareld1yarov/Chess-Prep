import { Chess, type Move } from 'chess.js';
import type { Game } from './game';
import { gameMemo } from './game-memo';

/** Переигранные партии: ~80 ходов с двумя FEN — меньше, чем разборы, поэтому и предел меньше. */
const memo = gameMemo<readonly Move[]>(1000);

/**
 * Ходы партии по правилам (до первого невозможного) с позициями до и после (`before`, `after`).
 * Переигрывание SAN в chess.js — самое дорогое в разборе сотен партий, а нужно оно ошибкам,
 * жертвам, упущенным победам и тренировке: делаем его один раз на партию. Результат общий —
 * менять его нельзя.
 */
export function replayGame(game: Game): readonly Move[] {
  return memo(game, 'replay', () => {
    const chess = new Chess();
    const moves: Move[] = [];
    for (const san of game.moves) {
      try {
        moves.push(chess.move(san));
      } catch {
        break;
      }
    }
    return moves;
  });
}
