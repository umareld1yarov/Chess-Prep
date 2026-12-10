import { Chess } from 'chess.js';
import type { Color, Game, PlayerAccount, TimeClass } from '../game';
import { positionKey } from '../opening-book/position-key';
import { playerColor } from '../player';
import { replayGame } from '../replay';
import { openingGames, type OpeningGame } from './games';
import { typicalLine } from './typical-line';
import { markWeakMoves } from './weak-moves';

/** Свой привычный ход в дебюте, который в разобранных партиях слабее лучшего. */
export interface OpeningHabit {
  family: string;
  color: Color;
  /** Полуход с нуля: ход `moves[ply]` — привычный слабый. */
  ply: number;
  /** Ходы до него — позиция задачи. */
  moves: string[];
  fen: string;
  san: string;
  /** Лучший ход по оценкам партий; null — движок его не сообщил (посчитает браузер). */
  best: string | null;
  times: number;
  analyzed: number;
  meanLoss: number;
  /** Последний ход соперника перед позицией (UCI); нет — позиция с первого хода. */
  lastMove?: string;
  /** Самая свежая партия, где он так сыграл. */
  latest: { url: string; playedAt: number; timeClass: TimeClass };
}

/** Позиция привычки — где её искать в партиях. */
export const habitKey = (h: Pick<OpeningHabit, 'fen' | 'san'>) => `${positionKey(h.fen)}|${h.san}`;

function habitOf(list: readonly OpeningGame[], family: string, color: Color): OpeningHabit[] {
  const line = markWeakMoves(
    typicalLine(
      list.map((g) => g.game.moves),
      color,
    ),
    list,
  );
  return line.flatMap((p, ply) => {
    if (!p.weak) return [];
    const moves = line.slice(0, ply).map((x) => x.san);
    const chess = new Chess();
    let last;
    for (const san of moves) last = chess.move(san);
    const playing = list.filter((g) => moves.every((m, i) => g.game.moves[i] === m));
    const latest = playing
      .filter((g) => g.game.moves[ply] === p.san)
      .sort((a, b) => b.game.playedAt - a.game.playedAt)[0]?.game;
    if (!latest) return [];
    const { times, analyzed, best, meanLoss } = p.weak;
    return [
      {
        family,
        color,
        ply,
        moves,
        fen: chess.fen(),
        san: p.san,
        best,
        times,
        analyzed,
        meanLoss,
        ...(last && { lastMove: last.lan }),
        latest: { url: latest.url, playedAt: latest.playedAt, timeClass: latest.timeClass },
      },
    ];
  });
}

/** Слабые привычные ходы во всех своих дебютах (одна позиция — один раз). */
export function openingHabits(
  games: readonly Game[],
  accounts: readonly PlayerAccount[],
): OpeningHabit[] {
  const groups = new Map<string, OpeningGame[]>();
  for (const g of openingGames(games, accounts)) {
    const key = `${g.color}|${g.family}`;
    groups.set(key, [...(groups.get(key) ?? []), g]);
  }
  const seen = new Set<string>();
  const result: OpeningHabit[] = [];
  for (const [key, list] of groups) {
    if (list.length < 2) continue;
    const [color, family] = key.split('|') as [Color, string];
    for (const h of habitOf(list, family, color)) {
      if (seen.has(habitKey(h))) continue;
      seen.add(habitKey(h));
      result.push(h);
    }
  }
  return result.sort((a, b) => b.times - a.times || b.meanLoss - a.meanLoss);
}

/** Повторил ли игрок привычку: в скольких партиях была позиция и сколько раз он сыграл тот же ход. */
export interface HabitCount {
  reached: number;
  repeated: number;
}

export interface HabitCheck {
  /** До окна проверки. */
  before: HabitCount;
  /** За последние `days` дней. */
  recent: HabitCount;
}

/** Окно проверки «перестал ли играть»: две недели. */
export const HABIT_CHECK_DAYS = 14;
const REACH_PLY = 30;

/** Стал ли игрок реже играть привычный ход: эта позиция в партиях до и за последние 2 недели. */
export function habitCheck(
  games: readonly Game[],
  accounts: readonly PlayerAccount[],
  habit: Pick<OpeningHabit, 'fen' | 'san' | 'color'>,
  now: number,
  days = HABIT_CHECK_DAYS,
): HabitCheck {
  const key = positionKey(habit.fen);
  const since = now - days * 24 * 60 * 60 * 1000;
  const check: HabitCheck = {
    before: { reached: 0, repeated: 0 },
    recent: { reached: 0, repeated: 0 },
  };
  for (const game of games) {
    if (playerColor(game, accounts) !== habit.color) continue;
    const moves = replayGame(game).slice(0, REACH_PLY);
    const at = moves.findIndex(
      (m, ply) => (ply % 2 === 0) === (habit.color === 'white') && positionKey(m.before) === key,
    );
    if (at < 0) continue;
    const bucket = game.playedAt >= since ? check.recent : check.before;
    bucket.reached += 1;
    if (moves[at]?.san === habit.san) bucket.repeated += 1;
  }
  return check;
}
