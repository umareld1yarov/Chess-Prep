import { Chess } from 'chess.js';
import {
  BOOK_MAX_PLY,
  bookMoves,
  moveShare,
  type BookMove,
  type Color,
  type OpponentBook,
} from '@chess-prep/engine';
import type { BoardMove } from './analysis/board-input';

export const START_FEN = new Chess().fen();

/** Полуход прогона: кто сходил и было ли так в партиях соперника. */
export interface DrillPly {
  san: string;
  uci: string;
  /** Позиция после хода. */
  fen: string;
  by: 'me' | 'opponent';
  /** Ход из книги соперника; null — так в его партиях не играли. */
  book: BookMove | null;
  /** Как часто ход играли в этой позиции, 0..1. */
  share: number;
}

/** Почему линия закончилась. */
export type DrillEnd =
  /** Дебют пройден: книга дальше не строится. */
  | { kind: 'depth' }
  /** Вы сыграли ход, которого против него ещё не было. */
  | { kind: 'new-move' }
  /** Дальше этой позиции его партии не шли. */
  | { kind: 'no-games' }
  /** Мат или ничья прямо в дебюте. */
  | { kind: 'game-over' };

const sideToMove = (fen: string): Color => (fen.split(' ')[1] === 'w' ? 'white' : 'black');

/** Сделать ход и отметить, есть ли он в книге; null — ход невозможен. */
export function drillMove(
  book: OpponentBook,
  fen: string,
  move: BoardMove | string,
  by: DrillPly['by'],
): DrillPly | null {
  const chess = new Chess(fen);
  let played;
  try {
    played = chess.move(move);
  } catch {
    return null;
  }
  const options = bookMoves(book, fen);
  const known = options.find((m) => m.san === played.san) ?? null;
  return {
    san: played.san,
    uci: played.lan,
    fen: chess.fen(),
    by,
    book: known,
    share: known ? moveShare(options, known) : 0,
  };
}

/** Закончилась ли линия; null — играем дальше. */
export function drillEnd(
  book: OpponentBook,
  history: readonly DrillPly[],
  myColor: Color,
): DrillEnd | null {
  const fen = history.at(-1)?.fen ?? START_FEN;
  if (new Chess(fen).isGameOver()) return { kind: 'game-over' };
  if (history.length >= BOOK_MAX_PLY) return { kind: 'depth' };
  if (sideToMove(fen) === myColor || bookMoves(book, fen).length > 0) return null;
  const last = history.at(-1);
  return last?.by === 'me' && !last.book ? { kind: 'new-move' } : { kind: 'no-games' };
}

/** Самый глубокий ход линии, который был в его партиях: сколько их и как он в них сыграл. */
export function lineRecord(history: readonly DrillPly[]): BookMove | null {
  for (let i = history.length - 1; i >= 0; i--) {
    const book = history[i]?.book;
    if (book) return book;
  }
  return null;
}

/** Ваш ход: да, если сейчас очередь `myColor`. */
export const isMyTurn = (history: readonly DrillPly[], myColor: Color) =>
  sideToMove(history.at(-1)?.fen ?? START_FEN) === myColor;

/** Меньше партий — по очкам соперника вывода не делаем. */
export const MIN_GAMES_FOR_VERDICT = 3;
/** «Выгоднее» — только если соперник набирает заметно меньше половины. */
const GOOD_FOR_ME = 0.4;

/** Ход, после которого соперник набирает меньше всего (среди сыгранных хотя бы 3 раза). */
export function bestForMe(options: readonly BookMove[]): BookMove | undefined {
  return options
    .filter((m) => m.games >= MIN_GAMES_FOR_VERDICT)
    .sort((a, b) => a.score - b.score)[0];
}

/** Против соперника этот ход выгоден: от 3 партий и он набирает не больше 40%. */
export const isGoodForMe = (m: BookMove) =>
  m.games >= MIN_GAMES_FOR_VERDICT && m.score <= GOOD_FOR_ME;
