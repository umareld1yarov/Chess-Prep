import type { Color, Game, GamePlayer, PlayerAccount } from '../game';
import type { Mistake } from '../mistakes/find-mistakes';
import { positionKey } from '../opening-book/position-key';
import type { Outcome } from '../player';
import { replayGame } from '../replay';
import { openingGames, POINTS, type OpeningGame } from './games';
import { typicalLine, type LinePly } from './typical-line';
import { markWeakMoves } from './weak-moves';

/** Позиция, в которой игрок ошибался не один раз (тем же ходом или разными). */
export interface RepeatedMistake {
  /** Самая свежая из повторов — её и показываем на доске. */
  latest: Mistake;
  times: number;
  /** Сыгранные в ней неудачные ходы, без повторов, частые первыми. */
  moves: string[];
  /** В скольких партиях дебюта была эта позиция (с его ходом). */
  reached: number;
}

export interface DebutGame {
  id: string;
  url: string;
  playedAt: number;
  timeClass: Game['timeClass'];
  outcome: Outcome;
  opponent: GamePlayer;
}

export interface MyOpeningDetail {
  family: string;
  color: Color;
  games: number;
  points: number;
  /** Все партии этим цветом — обычный результат для сравнения. */
  baseline: { games: number; points: number };
  /** Разобранных движком партий и ошибок с зевками в дебюте в них. */
  analyzed: number;
  line: LinePly[];
  /** Ошибки и зевки в дебюте, свежие первыми. */
  mistakes: Mistake[];
  /** Позиции, где ошибались от 2 раз; частые первыми. */
  repeated: RepeatedMistake[];
  /** Партии в дебюте, свежие первыми. */
  recent: DebutGame[];
}

/** Позиции, где ходил игрок, в первых полуходах партии — дошёл ли он до позиции ошибки. */
const REACH_PLY = 30;

function myPositions(g: OpeningGame): Set<string> {
  const keys = new Set<string>();
  const moves = replayGame(g.game).slice(0, REACH_PLY);
  moves.forEach((m, ply) => {
    if ((ply % 2 === 0) === (g.color === 'white')) keys.add(positionKey(m.before));
  });
  return keys;
}

function repeatedMistakes(list: readonly OpeningGame[], mistakes: readonly Mistake[]) {
  const groups = new Map<string, Mistake[]>();
  for (const m of mistakes) {
    const key = positionKey(m.fenBefore);
    groups.set(key, [...(groups.get(key) ?? []), m]);
  }
  const repeats = [...groups.values()].filter((g): g is [Mistake, ...Mistake[]] => g.length >= 2);
  if (repeats.length === 0) return [];
  const reached = list.map(myPositions);
  return repeats
    .map((group): RepeatedMistake => {
      const key = positionKey(group[0].fenBefore);
      const count = new Map<string, number>();
      for (const m of group) count.set(m.san, (count.get(m.san) ?? 0) + 1);
      return {
        latest: group[0],
        times: group.length,
        moves: [...count.entries()].sort((a, b) => b[1] - a[1]).map(([san]) => san),
        reached: Math.max(group.length, reached.filter((s) => s.has(key)).length),
      };
    })
    .sort((a, b) => b.times - a.times || b.latest.playedAt - a.latest.playedAt);
}

/**
 * Дебют игрока по его партиям: обычная линия, ошибки в дебюте, повторы одной и той же
 * ошибки в той же позиции и свежие партии.
 */
export function myOpeningDetail(
  games: readonly Game[],
  accounts: readonly PlayerAccount[],
  family: string,
  color: Color,
): MyOpeningDetail {
  const all = openingGames(games, accounts).filter((g) => g.color === color);
  const list = all
    .filter((g) => g.family === family)
    .sort((a, b) => b.game.playedAt - a.game.playedAt);
  const mistakes = list.flatMap((g) => g.errors ?? []);
  return {
    family,
    color,
    games: list.length,
    points: list.reduce((sum, g) => sum + POINTS[g.outcome], 0),
    baseline: {
      games: all.length,
      points: all.reduce((sum, g) => sum + POINTS[g.outcome], 0),
    },
    analyzed: list.filter((g) => g.errors).length,
    line: markWeakMoves(
      typicalLine(
        list.map((g) => g.game.moves),
        color,
      ),
      list,
    ),
    mistakes,
    repeated: repeatedMistakes(list, mistakes),
    recent: list.map(({ game, outcome }) => ({
      id: game.id,
      url: game.url,
      playedAt: game.playedAt,
      timeClass: game.timeClass,
      outcome,
      opponent: color === 'white' ? game.black : game.white,
    })),
  };
}
