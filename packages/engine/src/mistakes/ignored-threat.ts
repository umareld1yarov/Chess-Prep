import { Chess, type Move } from 'chess.js';
import type { MistakeMotif } from './motif';
import { forkTargets, pinOf, playMove, winsMaterial } from './tactics';

/** Угроза соперника в позиции перед ходом игрока: что он сделал бы, если бы ходил ещё раз. */
export interface ExistingThreat {
  /** Та же позиция, но ходит соперник (взятие на проходе убрано). */
  fen: string;
  uci: string;
  san: string;
}

/** Та же расстановка, ход передан сопернику; null — игрок под шахом или позиция невозможна. */
export function passFen(fen: string): string | null {
  const parts = fen.split(' ');
  if (parts.length < 4) return null;
  try {
    if (new Chess(fen).inCheck()) return null;
    parts[1] = parts[1] === 'w' ? 'b' : 'w';
    parts[3] = '-';
    const swapped = parts.join(' ');
    new Chess(swapped);
    return swapped;
  } catch {
    return null;
  }
}

/** Наказание в позиции «ход соперника» бьёт так же, как в партии после хода игрока. */
function works(motif: MistakeMotif, pass: Chess, move: Move): boolean {
  switch (motif.type) {
    case 'allowed-mate':
      return pass.isCheckmate();
    case 'hanging':
      return move.captured === motif.piece && move.to === motif.square && winsMaterial(pass, move);
    case 'fork':
      return forkTargets(pass, move.to).length >= 2;
    case 'pin':
      return pinOf(pass, move.to) !== null;
    default:
      return false;
  }
}

/**
 * Угроза была на доске ещё до хода игрока: наказание соперника сработало бы и без этого хода.
 * Значит, игрок не заметил, что хочет соперник, а не создал слабость сам. null — угрозу создал
 * сам ход (или наказания одним ходом нет).
 */
export function existingThreat(
  fenBefore: string,
  playedSan: string,
  motif: MistakeMotif,
): ExistingThreat | null {
  if (!motif.move) return null;
  const fen = passFen(fenBefore);
  if (!fen) return null;
  const actual = new Chess(fenBefore);
  const reply = playMove(actual, playedSan) && playMove(actual, motif.move);
  if (!reply) return null;
  const pass = new Chess(fen);
  const threat = playMove(pass, reply.lan);
  if (!threat || !works(motif, pass, threat)) return null;
  return { fen, uci: threat.lan, san: threat.san };
}
