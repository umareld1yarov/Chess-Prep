import { Chess, type Color as ChessColor, type PieceSymbol, type Square } from 'chess.js';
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

/**
 * Выгодные взятия соперника (ходит он): сколько он выигрывает на каждом поле, если за взятую
 * фигуру её тут же отыграют (берущая фигура теряется). Ходы — по правилам (шах, связки).
 */
function captures(chess: Chess): Map<Square, Capture> {
  const taker = chess.turn();
  const result = new Map<Square, Capture>();
  for (const move of chess.moves({ verbose: true })) {
    if (!move.captured || move.captured === 'k') continue;
    const after = new Chess(chess.fen());
    after.move(move);
    const recaptured = after.attackers(move.to, taker === 'w' ? 'b' : 'w').length > 0;
    const gain = PIECE_VALUE[move.captured] - (recaptured ? PIECE_VALUE[move.piece] : 0);
    const prev = result.get(move.to);
    if (!prev || gain > prev.gain)
      result.set(move.to, { gain, piece: move.captured, square: move.to });
  }
  return result;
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
  const before = capturesBefore(chess);
  const played = playMove(chess, move);
  if (!played || chess.isCheckmate()) return null;
  const took = played.captured ? PIECE_VALUE[played.captured] : 0;
  const promoted = played.promotion ? PIECE_VALUE[played.promotion] - PIECE_VALUE.p : 0;
  // Оставить фигуру под боем тихим ходом (королём в сторону) — не жертва; со взятием или шахом — да.
  const forcing = Boolean(played.captured) || chess.inCheck();
  let best: Capture | null = null;
  for (const c of captures(chess).values()) {
    const fresh = c.square === played.to || (forcing && c.gain > (before.get(c.square)?.gain ?? 0));
    if (fresh && (!best || c.gain > best.gain)) best = c;
  }
  if (!best) return null;
  const net = best.gain - took - (best.square === played.to ? promoted : 0);
  return net >= SACRIFICE_MIN ? { piece: best.piece, square: best.square, net } : null;
}
