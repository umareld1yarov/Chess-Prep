import { Chess, type Move, type PieceSymbol, type Square } from 'chess.js';
import type { Color, MoveEval } from '../game';
import {
  defended,
  forkTargets,
  PIECE_VALUE,
  pinOf,
  playMove,
  winsMaterial,
  type Target,
} from './tactics';

/**
 * Что именно случилось — простыми словами, как объяснил бы тренер.
 * Первые шесть — что упустил из виду ход (наказание соперника), последние — что упустил сам.
 */
export type MotifType =
  | 'allowed-mate'
  | 'bad-trade'
  | 'hanging'
  | 'fork'
  | 'pin'
  | 'missed-mate'
  | 'missed-capture'
  | 'missed-fork'
  | 'other';

export const MOTIF_TYPES: readonly MotifType[] = [
  'hanging',
  'fork',
  'pin',
  'allowed-mate',
  'bad-trade',
  'missed-capture',
  'missed-fork',
  'missed-mate',
  'other',
];

export interface MistakeMotif {
  type: MotifType;
  /** Ход, который показывает суть: ответ соперника или свой упущенный ход (SAN). */
  move?: string;
  /** Главная фигура: отданная, связанная, взятая или та, что делает вилку. */
  piece?: PieceSymbol;
  square?: Square;
  /** Отданная фигура — та, которой только что сходили (поставил под бой, а не оставил). */
  justMoved?: boolean;
  /** Отданную фигуру никто не защищал (иначе её просто взяли фигурой дешевле). */
  undefended?: boolean;
  /**
   * Угроза соперника была на доске ещё до хода: игрок не заметил, что хочет соперник,
   * а не создал слабость сам (`existingThreat`).
   */
  ignored?: boolean;
  /** Для мата: в сколько ходов. */
  mateIn?: number;
  /** Под вилкой; для связки — фигура за связанной; для размена — что взяли. */
  targets?: Target[];
}

/** Мат «в несколько ходов» дальше этого — уже не «не заметил мат», а сложный расчёт. */
const SHORT_MATE = 3;

export interface MotifInput {
  fenBefore: string;
  /** Сыгранный ход (SAN). */
  played: string;
  mover: Color;
  before: MoveEval;
  after: MoveEval;
  /** Лучший ход вместо ошибки (UCI). */
  best?: string;
  /** Лучший ответ соперника (UCI) или его фактический ход (SAN), если движок промолчал. */
  reply?: string;
}

const sign = (c: Color) => (c === 'white' ? 1 : -1);

function shortMateFor(e: MoveEval, color: Color): boolean {
  return e.mate !== undefined && e.mate * sign(color) > 0 && Math.abs(e.mate) <= SHORT_MATE;
}

/** Что пропустил сыгравший: наказание соперника после его хода. */
function punishment(input: MotifInput, played: Move, chess: Chess): MistakeMotif | null {
  const opponent: Color = input.mover === 'white' ? 'black' : 'white';
  const reply = input.reply ? playMove(chess, input.reply) : null;
  if (shortMateFor(input.after, opponent)) {
    const mateIn = Math.abs(input.after.mate ?? 0);
    return { type: 'allowed-mate', mateIn, ...(reply && { move: reply.san }) };
  }
  if (!reply) return null;

  if (
    played.captured &&
    reply.to === played.to &&
    PIECE_VALUE[played.piece] > PIECE_VALUE[played.captured]
  ) {
    return {
      type: 'bad-trade',
      move: reply.san,
      piece: played.piece,
      square: played.to,
      targets: [{ piece: played.captured, square: played.to }],
    };
  }
  const hanging = reply.captured && winsMaterial(chess, reply);
  const lost = hanging
    ? { type: 'hanging' as const, move: reply.san, piece: reply.captured, square: reply.to }
    : null;
  const motif = lost && {
    ...lost,
    justMoved: reply.to === played.to,
    undefended: !defended(chess, reply.to, played.color),
  };
  if (motif && motif.piece !== 'p') return motif;

  const fork = forkTargets(chess, reply.to);
  if (fork.length >= 2) {
    return { type: 'fork', move: reply.san, piece: reply.piece, square: reply.to, targets: fork };
  }
  if (motif) return motif;
  const pin = pinOf(chess, reply.to);
  if (pin) {
    return {
      type: 'pin',
      move: reply.san,
      piece: pin.pinned.piece,
      square: pin.pinned.square,
      targets: [pin.behind],
    };
  }
  return null;
}

/** Что упустил сам: лучший ход забирал фигуру или делал вилку. */
function missedChance(input: MotifInput): MistakeMotif | null {
  if (!input.best) return null;
  const chess = new Chess(input.fenBefore);
  const best = playMove(chess, input.best);
  if (!best) return null;
  if (best.captured && best.captured !== 'p' && winsMaterial(chess, best)) {
    return { type: 'missed-capture', move: best.san, piece: best.captured, square: best.to };
  }
  const fork = forkTargets(chess, best.to);
  if (fork.length >= 2) {
    return {
      type: 'missed-fork',
      move: best.san,
      piece: best.piece,
      square: best.to,
      targets: fork,
    };
  }
  return null;
}

/** Тип ошибки по позиции, ходу и ответу движка. Не уверены — 'other'. */
export function classifyMistake(input: MotifInput): MistakeMotif {
  if (shortMateFor(input.before, input.mover) && !shortMateFor(input.after, input.mover)) {
    const best = input.best ? playMove(new Chess(input.fenBefore), input.best) : null;
    const mateIn = Math.abs(input.before.mate ?? 0);
    return { type: 'missed-mate', mateIn, ...(best && { move: best.san }) };
  }
  const chess = new Chess(input.fenBefore);
  const played = playMove(chess, input.played);
  if (!played) return { type: 'other' };
  return punishment(input, played, chess) ?? missedChance(input) ?? { type: 'other' };
}
