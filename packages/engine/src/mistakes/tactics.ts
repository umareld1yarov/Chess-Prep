import {
  type Chess,
  type Color as ChessColor,
  type Move,
  type PieceSymbol,
  type Square,
} from 'chess.js';

/** Ценность фигур в пешках; король — «бесконечно», нападение на него всегда угроза. */
export const PIECE_VALUE: Record<PieceSymbol, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 100 };

export interface Target {
  piece: PieceSymbol;
  square: Square;
}

const FILES = 'abcdefgh';
const DIRS: Record<'b' | 'r' | 'q', [number, number][]> = {
  b: [
    [1, 1],
    [1, -1],
    [-1, 1],
    [-1, -1],
  ],
  r: [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ],
  q: [
    [1, 1],
    [1, -1],
    [-1, 1],
    [-1, -1],
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ],
};

const other = (c: ChessColor): ChessColor => (c === 'w' ? 'b' : 'w');

function squareAt(file: number, rank: number): Square | null {
  if (file < 0 || file > 7 || rank < 0 || rank > 7) return null;
  return `${FILES[file]}${rank + 1}` as Square;
}

/** Сделать ход в SAN или UCI; null — ход невозможен. Позицию меняет. */
export function playMove(chess: Chess, move: string): Move | null {
  try {
    const uci = /^([a-h][1-8])([a-h][1-8])([qrbn])?$/.exec(move);
    if (uci) return chess.move({ from: move.slice(0, 2), to: move.slice(2, 4), promotion: uci[3] });
    return chess.move(move);
  } catch {
    return null;
  }
}

/** Защищает ли кто-то из `color` поле (фигура на нём уже чужая или своя — неважно). */
export function defended(chess: Chess, square: Square, color: ChessColor): boolean {
  return chess.attackers(square, color).length > 0;
}

/**
 * Взятие `move` выиграло материал: забрали фигуру дороже своей или ничем не защищённую.
 * Вызывать в позиции ПОСЛЕ взятия. Взятие на проходе не считаем.
 */
export function winsMaterial(chess: Chess, move: Move): boolean {
  if (!move.captured || move.isEnPassant()) return false;
  if (PIECE_VALUE[move.captured] > PIECE_VALUE[move.piece]) return true;
  return !defended(chess, move.to, other(move.color));
}

/**
 * Что атакует фигура на `square` после хода: король под шахом, фигуры дороже атакующей
 * и незащищённые фигуры (не пешки). Две цели и больше — вилка.
 */
export function forkTargets(chess: Chess, square: Square): Target[] {
  const attacker = chess.get(square);
  if (!attacker) return [];
  const victim = other(attacker.color);
  const targets: Target[] = [];
  for (const row of chess.board()) {
    for (const cell of row) {
      if (!cell || cell.color !== victim) continue;
      if (!chess.attackers(cell.square, attacker.color).includes(square)) continue;
      const worth =
        cell.type === 'k' ||
        PIECE_VALUE[cell.type] > PIECE_VALUE[attacker.type] ||
        (cell.type !== 'p' && !defended(chess, cell.square, victim));
      if (worth) targets.push({ piece: cell.type, square: cell.square });
    }
  }
  return targets;
}

/**
 * Связка: дальнобойная фигура на `square` бьёт по линии фигуру соперника,
 * а за ней стоит король или фигура дороже. Возвращает связанную фигуру и то, что за ней.
 */
export function pinOf(chess: Chess, square: Square): { pinned: Target; behind: Target } | null {
  const attacker = chess.get(square);
  if (!attacker || !(attacker.type === 'b' || attacker.type === 'r' || attacker.type === 'q')) {
    return null;
  }
  const file0 = FILES.indexOf(square.charAt(0));
  const rank0 = Number(square[1]) - 1;
  for (const [df, dr] of DIRS[attacker.type]) {
    const found: Target[] = [];
    for (let i = 1; i < 8 && found.length < 2; i++) {
      const sq = squareAt(file0 + df * i, rank0 + dr * i);
      if (!sq) break;
      const piece = chess.get(sq);
      if (!piece) continue;
      if (piece.color === attacker.color) break;
      found.push({ piece: piece.type, square: sq });
    }
    const [pinned, behind] = found;
    if (!pinned || !behind || pinned.piece === 'k') continue;
    const behindValue = PIECE_VALUE[behind.piece];
    // За связанной — король или фигура дороже и её, и связывающей (иначе это не угроза).
    if (
      behind.piece === 'k' ||
      (behindValue > PIECE_VALUE[pinned.piece] && behindValue > PIECE_VALUE[attacker.type])
    ) {
      return { pinned, behind };
    }
  }
  return null;
}
