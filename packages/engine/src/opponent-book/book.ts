import { Chess } from 'chess.js';
import type { Color, Game, PlayerAccount, TimeClass } from '../game';
import { positionKey } from '../opening-book/position-key';
import { outcomeFor, playerColor } from '../player';
import { recencyWeight } from '../recency';

/** Ход в позиции из партий соперника: его собственный или ход его противников. */
export interface BookMove {
  san: string;
  uci: string;
  /** Сколько партий соперника прошло через этот ход. */
  games: number;
  /** То же с учётом свежести: свежие партии весят больше. */
  weight: number;
  /** Очки соперника в этих партиях, 0..1 (победа — 1, ничья — ½). */
  score: number;
}

/** Все позиции дебюта, в которых бывал соперник одним цветом в одном контроле. */
export interface OpponentBook {
  /** Цвет соперника. */
  color: Color;
  timeClass: TimeClass;
  games: number;
  /** Ключ позиции (`positionKey`) → ходы, самые частые первыми. */
  positions: Record<string, BookMove[]>;
}

/** Глубина книги в полуходах: дальше прогон дебюта заканчивается. */
export const BOOK_MAX_PLY = 16;

const POINTS = { win: 1, draw: 0.5, loss: 0 } as const;

type Tally = { san: string; uci: string; games: number; weight: number; points: number };

/**
 * Книга соперника по позициям (а не по порядку ходов): перестановки ходов сходятся
 * в одну позицию. Ходы — и его, и его противников: свои он выбирает, а по ходам
 * противников видно, как ему игралось против каждого продолжения.
 */
export function buildOpponentBook(
  games: readonly Game[],
  accounts: readonly PlayerAccount[],
  options: { color: Color; timeClass: TimeClass; now: number; maxPly?: number },
): OpponentBook {
  const maxPly = options.maxPly ?? BOOK_MAX_PLY;
  const tallies = new Map<string, Map<string, Tally>>();
  let count = 0;
  for (const game of games) {
    if (game.timeClass !== options.timeClass) continue;
    if (playerColor(game, accounts) !== options.color) continue;
    count += 1;
    const points = POINTS[outcomeFor(game, options.color)];
    const weight = recencyWeight(game.playedAt, options.now);
    const chess = new Chess();
    for (const san of game.moves.slice(0, maxPly)) {
      const key = positionKey(chess.fen());
      let move;
      try {
        move = chess.move(san);
      } catch {
        break; // Битая запись партии: дальше позиции не доверяем.
      }
      const atPosition = tallies.get(key) ?? new Map<string, Tally>();
      tallies.set(key, atPosition);
      const tally = atPosition.get(move.san) ?? {
        san: move.san,
        uci: move.lan,
        games: 0,
        weight: 0,
        points: 0,
      };
      tally.games += 1;
      tally.weight += weight;
      tally.points += points;
      atPosition.set(move.san, tally);
    }
  }

  const positions: Record<string, BookMove[]> = {};
  for (const [key, atPosition] of tallies) {
    positions[key] = [...atPosition.values()]
      .map(({ points, ...t }) => ({ ...t, score: points / t.games }))
      .sort((a, b) => b.weight - a.weight || b.games - a.games);
  }
  return { color: options.color, timeClass: options.timeClass, games: count, positions };
}

/** Ходы книги в позиции `fen`; пусто — соперник здесь не бывал. */
export function bookMoves(book: OpponentBook, fen: string): BookMove[] {
  return book.positions[positionKey(fen)] ?? [];
}
