import {
  findMistakes,
  punishChecks,
  type Color,
  type Game,
  type GameWinner,
  type Mistake,
  type MoveEval,
  type PunishCheck,
} from '@chess-prep/engine';
import type { GamePly, GameResult } from './game';

/** Итог разбора партии с ботом движком. */
export interface BotGameReview {
  /** Ваши ошибки и зевки (неточности не показываем). */
  myMistakes: Mistake[];
  /** Ответы на его ошибки: наказали или упустили. */
  punish: PunishCheck[];
}

const opposite = (c: Color): Color => (c === 'white' ? 'black' : 'white');

/** Партия с ботом в общем формате партии — чтобы разобрать её тем же движком. */
export function botGameRecord(
  history: readonly GamePly[],
  myColor: Color,
  result: GameResult,
  evals: MoveEval[],
  now: number,
  startMoves: readonly string[] = [],
): Game {
  const winner: GameWinner =
    result.winner === 'draw' ? 'draw' : result.winner === 'me' ? myColor : opposite(myColor);
  const moves = [...startMoves, ...history.map((p) => p.san)];
  return {
    id: `bot-${now}-${moves.length}`,
    platform: 'lichess',
    url: '',
    playedAt: now,
    timeClass: 'rapid',
    timeControl: '-',
    rated: false,
    white: { username: myColor === 'white' ? 'me' : 'bot' },
    black: { username: myColor === 'black' ? 'me' : 'bot' },
    winner,
    moves,
    evals,
  };
}

/**
 * Ваши ошибки и ответы на его ошибки по оценкам партии. `startMoves` — ходы до начала игры
 * с ботом: оценки `evals` идут с начала партии, но ошибки считаются только с бота.
 */
export function reviewFromEvals(
  history: readonly GamePly[],
  myColor: Color,
  result: GameResult,
  evals: MoveEval[],
  now: number,
  startMoves: readonly string[] = [],
): BotGameReview {
  const game = botGameRecord(history, myColor, result, evals, now, startMoves);
  const first = startMoves.length;
  const myMistakes = (findMistakes(game, myColor)?.mistakes ?? []).filter(
    (m) => m.kind !== 'inaccuracy' && m.ply >= first,
  );
  const errorPlies = history.flatMap((p, i) =>
    p.intent === 'mistake' || p.intent === 'blunder' ? [first + i] : [],
  );
  return { myMistakes, punish: punishChecks(game, myColor, errorPlies) };
}
