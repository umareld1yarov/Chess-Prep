import { Chess, type PieceSymbol } from 'chess.js';
import type { TrainingPosition } from '@chess-prep/engine';
import { plural } from './format';

/** Кто ходит — именительный падеж: «Ходит конь». */
const PIECE_NAME: Record<PieceSymbol, string> = {
  p: 'пешка',
  n: 'конь',
  b: 'слон',
  r: 'ладья',
  q: 'ферзь',
  k: 'король',
};

export interface PuzzleHint {
  /** Первая ступень: на что смотреть, без самого хода. */
  idea: string;
  /** Вторая ступень: поле фигуры, которой надо ходить, и фраза. */
  from: string;
  piece: string;
}

type HintInput = Pick<TrainingPosition, 'fen' | 'bestUci' | 'motif' | 'idea'>;

/**
 * Подсказка к позиции в две ступени — по фактам о лучшем ходе (chess.js), а не догадкам:
 * мат, вилка, шах, взятие, угроза соперника; затем — какой фигурой ходить.
 * null — ход движка невозможен в позиции (тогда подсказывать нечего).
 */
export function puzzleHint(p: HintInput): PuzzleHint | null {
  const from = p.bestUci.slice(0, 2);
  let move;
  try {
    move = new Chess(p.fen).move({
      from,
      to: p.bestUci.slice(2, 4),
      ...(p.bestUci[4] && { promotion: p.bestUci[4] }),
    });
  } catch {
    return null;
  }
  return { idea: ideaOf(p, move.san, Boolean(move.captured)), from, piece: PIECE_NAME[move.piece] };
}

function ideaOf(p: HintInput, san: string, capture: boolean): string {
  if (san.endsWith('#')) return 'Здесь есть мат в один ход.';
  const mateIn = p.motif.type === 'missed-mate' ? p.motif.mateIn : undefined;
  if (mateIn) return `Здесь есть мат в ${mateIn} ${plural(mateIn, ['ход', 'хода', 'ходов'])}.`;
  if (p.motif.type === 'missed-fork') return 'Ищите вилку: один ход — две цели.';
  if (capture) return 'Посмотрите на взятия: что-то можно забрать.';
  if (san.includes('+')) return 'Посмотрите на шахи.';
  if (p.idea || p.motif.ignored) return 'У соперника есть угроза — ваш ход должен её остановить.';
  return 'Перед ходом проверьте: что под ударом у вас и у соперника?';
}
