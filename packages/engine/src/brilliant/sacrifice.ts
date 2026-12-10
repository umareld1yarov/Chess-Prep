import {
  Chess,
  type Color as ChessColor,
  type Move,
  type PieceSymbol,
  type Square,
} from 'chess.js';
import { PIECE_VALUE, playMove } from '../mistakes/tactics';

/** Жертва — отдать хотя бы на две пешки больше, чем взял: фигуру за пешку, качество и дороже. */
export const SACRIFICE_MIN = 2;
/** Уже ведёт столько материала — жертва ничего не решает, это не «блестящий» ход. */
export const AHEAD_MAX = 5;

export interface Sacrifice {
  /** Что можно забрать после хода: самая дорогая из выгодных для соперника добыч. */
  piece: PieceSymbol;
  square: Square;
  /** Сколько материала (в пешках) отдано с учётом того, что взял сам ход. */
  net: number;
}

/** Материал стороны в пешках, без короля. */
export function material(chess: Chess, color: ChessColor): number {
  let sum = 0;
  for (const row of chess.board()) {
    for (const cell of row)
      if (cell && cell.color === color && cell.type !== 'k') sum += PIECE_VALUE[cell.type];
  }
  return sum;
}

type Capture = { gain: number; piece: PieceSymbol; square: Square };

/** Цена самой дорогой фигуры стороны `color` (без короля), которую бьёт `by`. */
function mostValuableAttacked(chess: Chess, color: ChessColor, by: ChessColor): number {
  let max = 0;
  for (const row of chess.board()) {
    for (const cell of row) {
      if (!cell || cell.color !== color || cell.type === 'k') continue;
      const value = PIECE_VALUE[cell.type];
      if (value > max && chess.isAttacked(cell.square, by)) max = value;
    }
  }
  return max;
}

/**
 * Выгодные взятия соперника (ходит он): сколько он выигрывает на каждом поле, если за взятую
 * фигуру её тут же отыграют (берущая фигура теряется). Ходы — по правилам (шах, связки).
 */
function captures(chess: Chess): Map<Square, Capture> {
  const result = new Map<Square, Capture>();
  // Ход и откат на той же доске: новая доска на каждое взятие стоила секунды на 100 партий.
  for (const move of chess.moves({ verbose: true })) {
    const c = captureGain(chess, move);
    const prev = c && result.get(c.square);
    if (c && (!prev || c.gain > prev.gain)) result.set(c.square, c);
  }
  return result;
}

/** Выгода одного взятия (ходит берущий): цена взятой фигуры минус берущая, если её отыграют. */
function captureGain(chess: Chess, move: Move): Capture | null {
  if (!move.captured || move.captured === 'k') return null;
  const taker = chess.turn();
  chess.move(move);
  const recaptured = chess.isAttacked(move.to, taker === 'w' ? 'b' : 'w');
  chess.undo();
  const gain = PIECE_VALUE[move.captured] - (recaptured ? PIECE_VALUE[move.piece] : 0);
  return { gain, piece: move.captured, square: move.to };
}

/**
 * Лучшее взятие на одном поле: ходы только фигур, которые его бьют, — по правилам, как
 * и полный перебор, но без генерации всех ходов позиции.
 */
function bestCaptureOn(chess: Chess, square: Square): Capture | null {
  let best: Capture | null = null;
  for (const from of chess.attackers(square, chess.turn())) {
    for (const move of chess.moves({ square: from, verbose: true })) {
      if (move.to !== square) continue;
      const c = captureGain(chess, move);
      if (c && (!best || c.gain > best.gain)) best = c;
    }
  }
  return best;
}

/** Что соперник мог забрать ещё до хода (как если бы ход был его). Под шахом — не считаем. */
function capturesBefore(chess: Chess): Map<Square, Capture> {
  if (chess.inCheck()) return new Map();
  const [board, turn, castling] = chess.fen().split(' ');
  try {
    return captures(new Chess(`${board} ${turn === 'w' ? 'b' : 'w'} ${castling} - 0 1`));
  } catch {
    return new Map();
  }
}

/**
 * Жертвует ли ход `move` (SAN или UCI) материал в позиции `fen`: после него соперник может
 * выгодно забрать фигуру, которую отдал именно этот ход (сходившую или оставленную без
 * защиты ходом со взятием или шахом), и отдано больше, чем взято. Фигура, что и так висела, не жертва. null — не жертва.
 * Пешечные гамбиты не считаем; мат — тоже (брать нечего); превращение — по цене пешки.
 */
export function sacrificeOf(fen: string, move: string): Sacrifice | null {
  const chess = new Chess(fen);
  const mover = chess.turn();
  if (material(chess, mover) - material(chess, mover === 'w' ? 'b' : 'w') >= AHEAD_MAX) {
    return null;
  }
  const played = playMove(chess, move);
  if (!played || chess.isCheckmate()) return null;
  // Тихий ход может отдать только саму сходившую фигуру: поле не под боем — не жертва.
  // Отсев до перебора взятий: так проверяется большинство ходов.
  const opponent = mover === 'w' ? 'b' : 'w';
  const forcingMove = Boolean(played.captured) || chess.inCheck();
  if (!forcingMove && !chess.isAttacked(played.to, opponent)) return null;
  const took = played.captured ? PIECE_VALUE[played.captured] : 0;
  // Соперник не выиграет больше самой дорогой фигуры под боем: обычный размен (взял коня,
  // коня отыграют) отсеивается без перебора всех взятий.
  if (mostValuableAttacked(chess, mover, opponent) - took < SACRIFICE_MIN) return null;
  const promoted = played.promotion ? PIECE_VALUE[played.promotion] - PIECE_VALUE.p : 0;
  // Оставить фигуру под боем тихим ходом (королём в сторону) — не жертва; со взятием или шахом — да.
  // Тихий ход отдаёт только саму сходившую фигуру — смотрим одно поле.
  let best: Capture | null = forcingMove ? null : bestCaptureOn(chess, played.to);
  if (forcingMove) {
    const before = capturesBefore(new Chess(fen));
    for (const c of captures(chess).values()) {
      const fresh = c.square === played.to || c.gain > (before.get(c.square)?.gain ?? 0);
      if (fresh && (!best || c.gain > best.gain)) best = c;
    }
  }
  if (!best) return null;
  const net = best.gain - took - (best.square === played.to ? promoted : 0);
  return net >= SACRIFICE_MIN ? { piece: best.piece, square: best.square, net } : null;
}
