import type { Color, Game, GamePlayer, MoveEval, Platform, TimeClass } from '../game';
import { findMistakes } from '../mistakes/find-mistakes';
import { classifyOpening } from '../opening-book/classify';
import { replayGame } from '../replay';
import { isWinning } from '../missed-wins/missed-wins';
import { winningChances } from '../mistakes/judgement';
import { outcomeFor, playerColor, type Outcome } from '../player';
import { moveClock } from '../time/fast-errors';
import { gameGifts, type Gifts } from '../gifts/gifts';
import { gameCurve, type GameCurve } from './curve';
import { keyMoments, type KeyMoment } from './key-moments';
import { gameMoveLists, type GameMoveLists } from './move-lists';
import { gameVerdict, type GameVerdict } from './verdict';

/** Сколько ошибок и зевков у стороны (неточности не считаем). */
export interface ErrorCount {
  mistakes: number;
  blunders: number;
}

/** Разбор самой свежей партии игрока: с чем идти в тренировку сегодня. */
export interface LastGameReview {
  gameId: string;
  platform: Platform;
  url: string;
  playedAt: number;
  timeClass: TimeClass;
  timeControl: string;
  opening?: string;
  color: Color;
  me: GamePlayer;
  opponent: GamePlayer;
  outcome: Outcome;
  /** Кто проиграл по времени: вы, соперник или никто. */
  onTime?: 'me' | 'opponent';
  /** Все ходы партии: переиграть можно с любого момента. */
  moves: string[];
  /** false — партию ещё не разобрал движок: моментов нет, их считает браузер. */
  analyzed: boolean;
  moments: KeyMoment[];
  errors: { me: ErrorCount; opponent: ErrorCount };
  /** График партии: шансы по ходам и ошибки сторон; нет — партия не разобрана. */
  curve?: GameCurve;
  /** Ошибки соперника и сколько из них вы наказали. */
  gifts?: Gifts;
  /** Был выигрыш на доске, а партия не выиграна: лучший момент. */
  missedWin?: { peak: MoveEval; moveNumber: number };
  /** Все ваши ошибки и все подарки соперника — за плашками над графиком. */
  lists?: GameMoveLists;
  /** Что решило партию — одной фразой; нет — партия не разобрана. */
  verdict?: GameVerdict;
}

const opposite = (c: Color): Color => (c === 'white' ? 'black' : 'white');
const sign = (c: Color) => (c === 'white' ? 1 : -1);

function countErrors(game: Game, color: Color): ErrorCount {
  // Шум «лучший ход = сыгранный» не считаем — как на графике и в ключевых моментах.
  const found = (findMistakes(game, color)?.mistakes ?? []).filter((m) => m.bestSan !== m.san);
  return {
    mistakes: found.filter((m) => m.kind === 'mistake').length,
    blunders: found.filter((m) => m.kind === 'blunder').length,
  };
}

/** Лучший момент партии для игрока, если там был выигрыш. */
function peakWin(evals: readonly MoveEval[], color: Color): LastGameReview['missedWin'] {
  let best: { ply: number; eval: MoveEval } | undefined;
  for (const [ply, e] of evals.entries()) {
    if (!isWinning(e, color)) continue;
    if (!best || winningChances(e) * sign(color) > winningChances(best.eval) * sign(color)) {
      best = { ply, eval: e };
    }
  }
  if (!best) return undefined;
  const peak = best.eval.mate !== undefined ? { mate: best.eval.mate } : { cp: best.eval.cp ?? 0 };
  return { peak, moveNumber: Math.floor(best.ply / 2) + 1 };
}

/** У своей ошибки — время на ход по часам партии. */
function withClock(m: KeyMoment, game: Game, color: Color): KeyMoment {
  if (m.kind === 'punished') return m;
  const clock = moveClock(game, color, m.mistake.ply);
  return clock ? { ...m, clock } : m;
}

/**
 * Самая свежая партия игрока (или выбранная `gameId`, если она есть среди партий)
 * с ключевыми моментами; null — партий нет.
 */
export function lastGameReview(
  games: readonly Game[],
  accounts: Parameters<typeof playerColor>[1],
  gameId?: string,
): LastGameReview | null {
  let game: Game | undefined;
  let color: Color | null = null;
  for (const g of games) {
    const c = playerColor(g, accounts);
    if (!c || g.moves.length === 0) continue;
    if (gameId !== undefined && g.id === gameId) {
      [game, color] = [g, c];
      break;
    }
    if (!game || g.playedAt > game.playedAt) {
      game = g;
      color = c;
    }
  }
  if (!game || !color) return null;
  const moments = keyMoments(game, color);
  const outcome = outcomeFor(game, color);
  // Название — по ходам из книги дебютов: у Chess.com в партии лежит ссылка, а не имя.
  const opening = classifyOpening(game.moves, () => replayGame(game))?.name;
  const curve = gameCurve(game, color);
  const gifts = gameGifts(game, color);
  const lists = gameMoveLists(game, color);
  const missedWin =
    moments && outcome !== 'win' && game.evals
      ? peakWin(game.evals.slice(0, game.moves.length), color)
      : undefined;
  const onTime = game.lostOnTime && (game.lostOnTime === color ? 'me' : 'opponent');
  const verdict = gameVerdict({
    color,
    outcome,
    curve,
    ...(onTime && { onTime }),
    ...(missedWin && { missedWin }),
  });
  return {
    gameId: game.id,
    platform: game.platform,
    url: game.url,
    playedAt: game.playedAt,
    timeClass: game.timeClass,
    timeControl: game.timeControl,
    ...(opening && { opening }),
    color,
    me: game[color],
    opponent: game[opposite(color)],
    outcome,
    ...(onTime && { onTime }),
    moves: game.moves,
    analyzed: moments !== null,
    moments: (moments ?? []).map((m) => withClock(m, game, color)),
    errors: { me: countErrors(game, color), opponent: countErrors(game, opposite(color)) },
    ...(missedWin && { missedWin }),
    ...(curve && { curve }),
    ...(gifts && { gifts }),
    ...(lists && {
      lists: { ...lists, mine: lists.mine.map((m) => withClock(m, game, color)) },
    }),
    ...(verdict && { verdict }),
  };
}
