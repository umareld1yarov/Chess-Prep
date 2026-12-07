import type { Game, PlayerAccount } from './game';
import { scoreGames } from './scored-game';
import { addGame, emptyStats, type OutcomeStats } from './stats';
import { adjustedScore } from './weaknesses';

/** Партии, начатые не позже этого срока после предыдущей, считаются одной игровой сессией. */
export const SESSION_GAP_MS = 60 * 60 * 1000;
/** Меньше партий после поражения — о тильте не говорим. */
export const TILT_MIN_GAMES = 10;
/** Насколько результат после поражения (с поправкой на выборку) должен быть ниже среднего. */
export const TILT_MIN_GAP = 0.08;

export interface TiltReport {
  /** Средний результат игрока по всем партиям, 0..1. */
  baseline: number;
  /** Следующая партия в той же сессии после победы. */
  afterWin: OutcomeStats;
  /** Следующая партия в той же сессии после поражения. */
  afterLoss: OutcomeStats;
  /** Результат после поражения с поправкой на маленькую выборку, 0..1. */
  afterLossAdjusted: number;
  insufficientData: boolean;
  /** После поражения игрок заметно проседает. */
  tilts: boolean;
}

/**
 * Как игрок играет следующую партию после победы и после поражения.
 * Сессии считаются отдельно на каждой платформе: у Lichess и Chess.com разное время в партии.
 */
export function analyzeTilt(
  games: readonly Game[],
  accounts: readonly PlayerAccount[],
  now: number,
): TiltReport {
  const scored = scoreGames(games, accounts, now);
  const afterWin = emptyStats();
  const afterLoss = emptyStats();

  for (const platform of ['lichess', 'chesscom'] as const) {
    const sequence = scored
      .filter((s) => s.game.platform === platform)
      .sort((a, b) => a.game.playedAt - b.game.playedAt);
    for (const [i, next] of sequence.entries()) {
      const prev = sequence[i - 1];
      if (!prev || next.game.playedAt - prev.game.playedAt > SESSION_GAP_MS) continue;
      if (prev.outcome === 'draw') continue;
      const target = prev.outcome === 'win' ? afterWin : afterLoss;
      addGame(target, next.game, next.outcome, next.weight);
    }
  }

  const points = scored.reduce(
    (sum, s) => sum + (s.outcome === 'win' ? 1 : s.outcome === 'draw' ? 0.5 : 0),
    0,
  );
  const baseline = scored.length ? points / scored.length : 0;
  const afterLossAdjusted = adjustedScore(afterLoss, baseline);
  const insufficientData = afterLoss.games < TILT_MIN_GAMES;

  return {
    baseline,
    afterWin,
    afterLoss,
    afterLossAdjusted,
    insufficientData,
    tilts: !insufficientData && baseline - afterLossAdjusted >= TILT_MIN_GAP,
  };
}
