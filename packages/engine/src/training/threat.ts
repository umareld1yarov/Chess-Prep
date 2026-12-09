import { Chess, type Move } from 'chess.js';
import { existingThreat } from '../mistakes/ignored-threat';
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
  // Угроза, бывшая до хода, — это режим «Что хочет соперник?», а не проверка своего хода.
  if (!PUNISHED.has(motif.type) || !motif.move || motif.ignored) return null;
  const chess = new Chess(fenBefore);
  const played = playMove(chess, playedSan);
  if (!played) return null;
  const fen = chess.fen();
  const reply = playMove(chess, motif.move);
  if (!reply) return null;
  return { fen, playedUci: played.lan, uci: reply.lan, san: reply.san };
}

/** Угроза соперника, которую игрок не заметил: она была на доске ещё до его хода. */
export interface OpponentIdea extends Threat {
  /** Последний ход соперника (SAN); `playedUci` — он же для стрелки. */
  lastSan: string;
}

/**
 * Для режима «Что хочет соперник?»: позиция перед ошибкой, но ходит соперник — его угроза
 * и последний ход (стрелкой). null — угрозу создал сам ход игрока или первого хода нет.
 */
export function ideaOf(
  moves: readonly string[],
  ply: number,
  fenBefore: string,
  playedSan: string,
  motif: MistakeMotif,
  /** Уже переигранная партия: последний ход соперника берётся из неё. */
  replayed?: readonly Move[],
): OpponentIdea | null {
  if (!motif.ignored || ply === 0) return null;
  const threat = existingThreat(fenBefore, playedSan, motif);
  if (!threat) return null;
  const last = replayed ? replayed[ply - 1] : lastMove(moves, ply);
  if (!last) return null;
  return { ...threat, playedUci: last.lan, lastSan: last.san };
}

function lastMove(moves: readonly string[], ply: number): Move | null {
  const chess = new Chess();
  for (const move of moves.slice(0, ply - 1)) if (!playMove(chess, move)) return null;
  return playMove(chess, moves[ply - 1] ?? '');
}
