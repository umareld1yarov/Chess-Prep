import type { Color, Game, PlayerAccount, TimeClass } from '../game';
import { findMistakes } from '../mistakes/find-mistakes';
import { playerColor } from '../player';
import { rateZ, Z_SIGNIFICANT } from '../progress/stats';
import { clockMoves, parseTimeControl, type TimeControl } from './clock-moves';

/**
 * «Быстрый» ход — сделан быстрее 1% стартового времени (от 2 до 10 секунд):
 * 3+0 — 2 с, 10+0 — 6 с, 30+0 — 10 с.
 */
export const fastSeconds = (tc: TimeControl) => Math.max(2, Math.min(10, tc.base / 100));

/** Дебют не считаем: там быстро ходят по памяти, и это правильно. */
const SKIP_PLIES = 20;
const MIN_FAST_ERRORS = 5;
const MIN_RATIO = 1.5;

/** Ошибки на быстрых ходах против ходов, над которыми думали, — в спокойной игре. */
export interface FastErrors {
  timeClass: TimeClass;
  /** Порог «быстрого» хода в самом частом контроле класса, секунды. */
  threshold: number;
  fastMoves: number;
  fastErrors: number;
  slowMoves: number;
  slowErrors: number;
  /** На быстрых ходах ошибок заметно больше (не случайно и хотя бы в полтора раза). */
  significant: boolean;
}

interface Bucket {
  fastMoves: number;
  fastErrors: number;
  slowMoves: number;
  slowErrors: number;
  thresholds: Map<number, number>;
}

/**
 * По контролям: как часто игрок ошибается (ошибки и зевки), когда ходит быстро при
 * достаточном времени, и когда думает. Цейтнот и первые 10 ходов не считаем.
 * Только разобранные партии с часами.
 */
export function analyzeFastErrors(
  games: readonly Game[],
  accounts: readonly PlayerAccount[],
): FastErrors[] {
  const buckets = new Map<TimeClass, Bucket>();
  for (const game of games) {
    const color = playerColor(game, accounts);
    const tc = parseTimeControl(game.timeControl);
    const moves = color && clockMoves(game, color);
    const found = color && findMistakes(game, color);
    if (!color || !tc || !moves || !found) continue;
    const threshold = fastSeconds(tc);
    const errorPlies = new Set(
      found.mistakes.filter((m) => m.kind !== 'inaccuracy').map((m) => m.ply),
    );
    const b = buckets.get(game.timeClass) ?? {
      fastMoves: 0,
      fastErrors: 0,
      slowMoves: 0,
      slowErrors: 0,
      thresholds: new Map<number, number>(),
    };
    b.thresholds.set(threshold, (b.thresholds.get(threshold) ?? 0) + 1);
    for (const m of moves) {
      if (m.ply < SKIP_PLIES || m.inTrouble || m.ply >= game.moves.length) continue;
      const error = errorPlies.has(m.ply) ? 1 : 0;
      if (m.spent < threshold) {
        b.fastMoves += 1;
        b.fastErrors += error;
      } else {
        b.slowMoves += 1;
        b.slowErrors += error;
      }
    }
    buckets.set(game.timeClass, b);
  }
  return [...buckets].map(([timeClass, b]) => {
    const fastRate = b.fastMoves > 0 ? b.fastErrors / b.fastMoves : 0;
    const slowRate = b.slowMoves > 0 ? b.slowErrors / b.slowMoves : 0;
    const z = rateZ(b.slowErrors, b.slowMoves, b.fastErrors, b.fastMoves);
    const threshold = [...b.thresholds].sort((x, y) => y[1] - x[1])[0]?.[0] ?? 0;
    return {
      timeClass,
      threshold,
      fastMoves: b.fastMoves,
      fastErrors: b.fastErrors,
      slowMoves: b.slowMoves,
      slowErrors: b.slowErrors,
      significant:
        b.fastErrors >= MIN_FAST_ERRORS &&
        z >= Z_SIGNIFICANT &&
        (slowRate === 0 || fastRate / slowRate >= MIN_RATIO),
    };
  });
}

/** Сколько игрок думал над ходом `ply`, сколько было на часах и поспешил ли; null — часов нет. */
export function moveClock(
  game: Game,
  color: Color,
  ply: number,
): { spent: number; left: number; fast: boolean } | null {
  const tc = parseTimeControl(game.timeControl);
  const move = clockMoves(game, color)?.find((m) => m.ply === ply);
  if (!tc || !move) return null;
  // В цейтноте быстро — вынужденно, а не от спешки.
  return {
    spent: move.spent,
    left: move.before,
    fast: move.spent < fastSeconds(tc) && !move.inTrouble,
  };
}
