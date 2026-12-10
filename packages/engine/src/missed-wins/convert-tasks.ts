import type { Color, MoveEval, TimeClass } from '../game';
import { isWinning, type MissedWinsReport } from './missed-wins';

/** Сколько позиций доигрывать за раз: одна партия — 3–10 минут. */
export const CONVERT_SIZE = 5;

/** «Доведи до победы»: позиция из упущенной победы, где перевес ещё был, — доиграть против бота. */
export interface ConvertTask {
  gameId: string;
  url: string;
  playedAt: number;
  timeClass: TimeClass;
  color: Color;
  /** Полуход, перед которым позиция: ходы партии `moves.slice(0, ply)`, ходит игрок. */
  ply: number;
  moveNumber: number;
  /** Оценка позиции — выигрыш для игрока. */
  eval: MoveEval;
  /** Что сыграл в партии и чем всё кончилось. */
  playedSan: string;
  result: 'draw' | 'loss';
}

/**
 * Позиции для доигрывания: из упущенных побед — момент перед ходом, с которого перевес
 * ушёл, если позиция в этот момент ещё выиграна. Свежие партии первыми.
 */
export function convertTasks(report: MissedWinsReport, max = CONVERT_SIZE): ConvertTask[] {
  const tasks: ConvertTask[] = [];
  for (const m of report.missed) {
    const t = m.turning;
    if (!t || !isWinning(t.evalBefore, m.color)) continue;
    tasks.push({
      gameId: m.gameId,
      url: m.url,
      playedAt: m.playedAt,
      timeClass: m.timeClass,
      color: m.color,
      ply: t.ply,
      moveNumber: t.moveNumber,
      eval: t.evalBefore,
      playedSan: t.san,
      result: m.result,
    });
    if (tasks.length >= max) break;
  }
  return tasks;
}
