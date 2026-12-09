import { BOOK_MAX_PLY, bookMoves, type BookMove, type OpponentBook } from '@chess-prep/engine';
import { bestForMe, isGoodForMe, START_FEN } from '../drill-line';
import type { GamePly } from './game';

/** Как прошёл дебют относительно партий соперника. */
export type OpeningReview =
  /** Весь дебют (или вся партия) — по его партиям. */
  | { kind: 'whole' }
  /** Вы сыграли ход, которого против него не было. */
  | {
      kind: 'you-left';
      ply: number;
      san: string;
      /** Ход, после которого он набирал меньше всего (если выгоден вам). */
      better?: BookMove;
      /** Чаще всего против него играли так. */
      usual?: BookMove;
    }
  /** В этой позиции его партии кончились: дальше он думал сам. */
  | { kind: 'he-left'; ply: number };

/** Где партия вышла из партий соперника и что было выгоднее в этот момент. */
export function reviewOpening(book: OpponentBook, history: readonly GamePly[]): OpeningReview {
  let fen = START_FEN;
  for (const [ply, move] of history.slice(0, BOOK_MAX_PLY).entries()) {
    const options = bookMoves(book, fen);
    if (!options.some((m) => m.san === move.san)) {
      if (move.by === 'opponent') return { kind: 'he-left', ply };
      const best = bestForMe(options);
      const better = best && isGoodForMe(best) && best.san !== move.san ? best : undefined;
      const usual = options[0];
      return {
        kind: 'you-left',
        ply,
        san: move.san,
        ...(better && { better }),
        ...(usual && { usual }),
      };
    }
    fen = move.fen;
  }
  return { kind: 'whole' };
}
