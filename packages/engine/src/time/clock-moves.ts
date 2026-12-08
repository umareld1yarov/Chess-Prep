import type { Color, Game } from '../game';

/** Цейтнот: на часах меньше 10% стартового времени, но не меньше 10 секунд. */
export const TIME_TROUBLE_SHARE = 0.1;
export const TIME_TROUBLE_MIN_SECONDS = 10;

export interface TimeControl {
  base: number;
  increment: number;
}

/** "180+2" → 180 секунд + 2 за ход; null — контроль без часов (переписка) или непонятный. */
export function parseTimeControl(tc: string): TimeControl | null {
  const match = /^(\d+)(?:\+(\d+))?$/.exec(tc);
  if (!match) return null;
  const base = Number(match[1]);
  return base > 0 ? { base, increment: Number(match[2] ?? 0) } : null;
}

export function troubleThreshold(tc: TimeControl): number {
  return Math.max(tc.base * TIME_TROUBLE_SHARE, TIME_TROUBLE_MIN_SECONDS);
}

/** Ход игрока с точки зрения часов. */
export interface ClockMove {
  ply: number;
  /** Сколько было на часах, когда игрок начал думать, секунды. */
  before: number;
  /** Сколько потратил на ход, секунды. */
  spent: number;
  inTrouble: boolean;
}

/**
 * Ходы игрока цветом `color` со временем на часах; null — у партии нет часов.
 * Перед первым ходом на часах стартовое время; добавление начисляется после хода.
 */
export function clockMoves(game: Game, color: Color): ClockMove[] | null {
  const tc = parseTimeControl(game.timeControl);
  const clocks = game.clocks;
  if (!tc || !clocks || clocks.length === 0) return null;
  const threshold = troubleThreshold(tc);
  const moves: ClockMove[] = [];
  for (let ply = color === 'white' ? 0 : 1; ply < clocks.length; ply += 2) {
    const before = ply >= 2 ? (clocks[ply - 2] ?? tc.base) : tc.base;
    const after = clocks[ply] ?? before;
    moves.push({
      ply,
      before,
      spent: Math.max(0, before - after + (ply >= 2 ? tc.increment : 0)),
      inTrouble: before < threshold,
    });
  }
  return moves;
}

/** Попадал ли игрок в цейтнот (или проиграл по времени); null — у партии нет часов. */
export function hadTimeTrouble(game: Game, color: Color): boolean | null {
  const moves = clockMoves(game, color);
  if (!moves) return null;
  return game.lostOnTime === color || moves.some((m) => m.inTrouble);
}

/** Секунды → «0:08», «1:30». */
export function formatClock(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
