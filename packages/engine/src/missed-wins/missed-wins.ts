import { Chess } from 'chess.js';
import type { Color, Game, MoveEval, PlayerAccount, TimeClass } from '../game';
import { findMistakes, type Mistake } from '../mistakes/find-mistakes';
import { winningChances } from '../mistakes/judgement';
import { outcomeFor, playerColor } from '../player';
import { replayGame } from '../replay';

/** Выигранная позиция: +3 и больше (лишняя фигура) или мат в пользу игрока. */
export const WINNING_CP = 300;
/** Меньше партий с выигранной позицией — выводов не делаем. */
export const MISSED_WINS_MIN_GAMES = 3;

const sign = (c: Color) => (c === 'white' ? 1 : -1);

/** Позиция выиграна для `color`. */
export function isWinning(e: MoveEval, color: Color): boolean {
  if (e.mate !== undefined) return e.mate * sign(color) > 0;
  return (e.cp ?? 0) * sign(color) >= WINNING_CP;
}

/** Партия, где на доске был выигрыш, а итог — ничья или поражение. */
export interface MissedWin {
  gameId: string;
  url: string;
  playedAt: number;
  timeClass: TimeClass;
  color: Color;
  result: 'draw' | 'loss';
  /** Проиграл по времени (флаг упал). */
  lostOnTime: boolean;
  /** Лучшая оценка за партию для игрока (только cp или мат) и номер хода. */
  peak: MoveEval;
  peakMoveNumber: number;
  /** Позиция в этот момент (после хода с лучшей оценкой). */
  peakFen: string;
  /**
   * Где перевес ушёл: самая дорогая ошибка игрока в выигранной позиции после лучшего момента
   * (или просто после него). Раньше лучшего момента не ищем: перевес тогда вернулся, и «был мат
   * на 35-м ходу, перевес ушёл на 25-м» читается как противоречие.
   */
  turning: Mistake | null;
}

export interface MissedWinsReport {
  analyzedGames: number;
  /** Партий, где у игрока был выигрыш на доске. */
  winningGames: number;
  /** Из них выиграно. */
  converted: number;
  /** Не выиграно — свежие первыми. */
  missed: MissedWin[];
  /** Сколько очков потеряно: ничья — 0,5, поражение — 1. */
  pointsLost: number;
  insufficientData: boolean;
}

/** Позиция после полухода `ply` (ходы не сходятся с правилами — последняя возможная). */
function fenAfter(game: Game, ply: number): string {
  const replay = replayGame(game);
  return replay[Math.min(ply, replay.length - 1)]?.after ?? new Chess().fen();
}

const scoreOf = (e: MoveEval): MoveEval =>
  e.mate !== undefined ? { mate: e.mate } : { cp: e.cp ?? 0 };

/** Лучший момент партии для игрока; null — выигрыша на доске не было. */
function peakOf(evals: readonly MoveEval[], color: Color): { ply: number; eval: MoveEval } | null {
  let best: { ply: number; eval: MoveEval } | null = null;
  for (const [ply, e] of evals.entries()) {
    if (!isWinning(e, color)) continue;
    if (!best || winningChances(e) * sign(color) > winningChances(best.eval) * sign(color)) {
      best = { ply, eval: e };
    }
  }
  return best;
}

/** Самая дорогая ошибка в выигранной позиции после `fromPly`; нет таких — просто самая дорогая после. */
function turningOf(mistakes: readonly Mistake[], fromPly: number, color: Color): Mistake | null {
  const pick = (list: Mistake[]) =>
    list.reduce<Mistake | null>((top, m) => (!top || m.loss > top.loss ? m : top), null);
  const later = mistakes.filter((m) => m.ply > fromPly && m.kind !== 'inaccuracy');
  return pick(later.filter((m) => isWinning(m.evalBefore, color))) ?? pick(later);
}

/** Упущенные победы: был выигрыш на доске, а партия закончилась ничьей или поражением. */
export function analyzeMissedWins(
  games: readonly Game[],
  accounts: readonly PlayerAccount[],
): MissedWinsReport {
  const report: MissedWinsReport = {
    analyzedGames: 0,
    winningGames: 0,
    converted: 0,
    missed: [],
    pointsLost: 0,
    insufficientData: true,
  };
  const sorted = [...games].sort((a, b) => b.playedAt - a.playedAt);
  for (const game of sorted) {
    const color = playerColor(game, accounts);
    const found = color && findMistakes(game, color);
    if (!color || !found || !game.evals) continue;
    report.analyzedGames += 1;
    const evals = game.evals.slice(0, game.moves.length);
    const peak = peakOf(evals, color);
    if (!peak) continue;
    report.winningGames += 1;
    const result = outcomeFor(game, color);
    if (result === 'win') {
      report.converted += 1;
      continue;
    }
    report.pointsLost += result === 'draw' ? 0.5 : 1;
    report.missed.push({
      gameId: game.id,
      url: game.url,
      playedAt: game.playedAt,
      timeClass: game.timeClass,
      color,
      result,
      lostOnTime: game.lostOnTime === color,
      peak: scoreOf(peak.eval),
      peakMoveNumber: Math.floor(peak.ply / 2) + 1,
      peakFen: fenAfter(game, peak.ply),
      turning: turningOf(found.mistakes, peak.ply, color),
    });
  }
  report.insufficientData = report.winningGames < MISSED_WINS_MIN_GAMES;
  return report;
}
