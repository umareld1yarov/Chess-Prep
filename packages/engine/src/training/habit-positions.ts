import { Chess } from 'chess.js';
import type { OpeningHabit } from '../my-openings/habits';
import type { TrainingPosition } from './positions';

/** Ход в UCI из SAN в позиции; null — невозможен. */
function toUci(fen: string, san: string): string | null {
  try {
    return new Chess(fen).move(san).lan;
  } catch {
    return null;
  }
}

/**
 * Задачи «исправь привычку»: позиция перед своим привычным слабым ходом в дебюте.
 * Id — по позиции и ходу, а не по партии: привычка одна на все партии.
 */
export function habitPositions(habits: readonly OpeningHabit[]): TrainingPosition[] {
  return habits.map((h) => {
    const bestUci = h.best ? toUci(h.fen, h.best) : null;
    const key = h.fen.split(' ').slice(0, 4).join(' ');
    return {
      id: `habit:${h.color}:${key}:${h.san}`,
      fen: h.fen,
      color: h.color,
      moveNumber: Math.floor(h.ply / 2) + 1,
      playedSan: h.san,
      bestSan: bestUci && h.best ? h.best : '',
      bestUci: bestUci ?? '',
      line: bestUci && h.best ? [h.best] : [],
      kind: 'mistake',
      phase: 'opening',
      loss: h.meanLoss,
      url: h.latest.url,
      playedAt: h.latest.playedAt,
      timeClass: h.latest.timeClass,
      clock: null,
      timeTrouble: false,
      opening: h.family,
      motif: { type: 'other' },
      winning: false,
      sacrifice: false,
      habit: { family: h.family, times: h.times, analyzed: h.analyzed },
      ...(h.lastMove && { lastMove: h.lastMove }),
    };
  });
}
