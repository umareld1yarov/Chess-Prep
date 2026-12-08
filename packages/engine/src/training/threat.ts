import { Chess } from 'chess.js';
import type { MistakeMotif, MotifType } from '../mistakes/motif';
import { playMove } from '../mistakes/tactics';

/** Ошибки, за которые соперник наказывает конкретным ходом: его и надо увидеть заранее. */
const PUNISHED: ReadonlySet<MotifType> = new Set([
  'hanging',
  'fork',
  'pin',
  'allowed-mate',
  'bad-trade',
]);

/** Угроза после ошибки: позиция после хода из партии и ответ соперника, который наказывает. */
export interface Threat {
  /** Позиция после хода игрока; ходит соперник. */
  fen: string;
  /** Ход игрока из партии (UCI) — для стрелки. */
  playedUci: string;
  /** Наказание соперника. */
  uci: string;
  san: string;
}

/**
 * Для режима «Проверка перед ходом»: что мог сделать соперник после ошибки. null — ошибка не
 * из тех, что наказываются одним ходом (упустил свой шанс, непонятный тип), или ход не сходится.
 */
export function threatOf(fenBefore: string, playedSan: string, motif: MistakeMotif): Threat | null {
  if (!PUNISHED.has(motif.type) || !motif.move) return null;
  const chess = new Chess(fenBefore);
  const played = playMove(chess, playedSan);
  if (!played) return null;
  const fen = chess.fen();
  const reply = playMove(chess, motif.move);
  if (!reply) return null;
  return { fen, playedUci: played.lan, uci: reply.lan, san: reply.san };
}
