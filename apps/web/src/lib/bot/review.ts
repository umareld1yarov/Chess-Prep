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
): Game {
  const winner: GameWinner =
    result.winner === 'draw' ? 'draw' : result.winner === 'me' ? myColor : opposite(myColor);
  const moves = history.map((p) => p.san);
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

/** Ваши ошибки и ответы на его ошибки по оценкам партии. */
export function reviewFromEvals(
  history: readonly GamePly[],
  myColor: Color,
  result: GameResult,
  evals: MoveEval[],
  now: number,
): BotGameReview {
  const game = botGameRecord(history, myColor, result, evals, now);
  const myMistakes = (findMistakes(game, myColor)?.mistakes ?? []).filter(
    (m) => m.kind !== 'inaccuracy',
  );
  const errorPlies = history.flatMap((p, i) =>
    p.intent === 'mistake' || p.intent === 'blunder' ? [i] : [],
  );
  return { myMistakes, punish: punishChecks(game, myColor, errorPlies) };
}
