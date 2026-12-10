import type { Game, Platform, PlayerAccount, TimeClass } from '../game';
import { findMistakes, type Mistake } from '../mistakes/find-mistakes';
import { withoutRepeats } from '../mistakes/repeat';
import { outcomeFor, playerColor } from '../player';
import { PROGRESS_WINDOW_DAYS } from '../progress/progress';
import { addDays, type Attempt } from '../training/streak';

const DAY_MS = 24 * 60 * 60 * 1000;

/** Самая дорогая своя ошибка недели — с партией, чтобы открыть и переиграть. */
export interface WeekMistake {
  gameId: string;
  platform: Platform;
  url: string;
  playedAt: number;
  timeClass: TimeClass;
  opponent: string;
  mistake: Mistake;
}

/** Итоги недели по партиям: сколько сыграно, с каким счётом и что было дороже всего. */
export interface WeekGames {
  from: number;
  to: number;
  games: number;
  wins: number;
  draws: number;
  losses: number;
  /** Сколько из них разобрано движком. */
  analyzed: number;
  /** Своих ходов, ошибок и зевков в разобранных партиях недели. */
  moves: number;
  mistakes: number;
  blunders: number;
  /** Самые дорогие свои ошибки и зевки недели, по убыванию потери (до 3). */
  costliest: WeekMistake[];
  /** Контроль, в котором больше всего партий за неделю; null — партий нет. */
  mainTimeClass: TimeClass | null;
}

export const WEEK_COSTLIEST = 3;

/** Свои партии последних 7 дней: счёт, ошибки и самые дорогие из них. */
export function weekGames(
  games: readonly Game[],
  accounts: readonly PlayerAccount[],
  now: number,
): WeekGames {
  const from = now - PROGRESS_WINDOW_DAYS * DAY_MS;
  const result: WeekGames = {
    from,
    to: now,
    games: 0,
    wins: 0,
    draws: 0,
    losses: 0,
    analyzed: 0,
    moves: 0,
    mistakes: 0,
    blunders: 0,
    costliest: [],
    mainTimeClass: null,
  };
  const byClass = new Map<TimeClass, number>();
  const costly: WeekMistake[] = [];
  for (const game of games) {
    if (game.playedAt < from || game.playedAt > now) continue;
    const color = playerColor(game, accounts);
    if (!color) continue;
    result.games += 1;
    const outcome = outcomeFor(game, color);
    result[outcome === 'win' ? 'wins' : outcome === 'draw' ? 'draws' : 'losses'] += 1;
    byClass.set(game.timeClass, (byClass.get(game.timeClass) ?? 0) + 1);
    const found = findMistakes(game, color);
    if (!found) continue;
    result.analyzed += 1;
    result.moves += Object.values(found.movesByPhase).reduce((s, n) => s + n, 0);
    const opponent = game[color === 'white' ? 'black' : 'white'].username;
    for (const mistake of found.mistakes) {
      if (mistake.kind === 'inaccuracy') continue;
      result[mistake.kind === 'blunder' ? 'blunders' : 'mistakes'] += 1;
      // Движок на другой глубине советует тот же ход — шум оценки: в «самых дорогих» не показываем.
      if (mistake.bestSan === mistake.san) continue;
      costly.push({
        gameId: game.id,
        platform: game.platform,
        url: game.url,
        playedAt: game.playedAt,
        timeClass: game.timeClass,
        opponent,
        mistake,
      });
    }
  }
  // Тот же упущенный ход два хода подряд — одна ошибка недели, а не две из трёх.
  result.costliest = withoutRepeats(
    costly.sort((a, b) => b.mistake.loss - a.mistake.loss),
    (c) => c.mistake,
  ).slice(0, WEEK_COSTLIEST);
  let best = 0;
  for (const [timeClass, n] of byClass) {
    if (n > best) [best, result.mainTimeClass] = [n, timeClass];
  }
  return result;
}

/** Тренировка за неделю: дни с занятиями, попытки и решённые. */
export interface WeekTraining {
  /** Дни недели по порядку (YYYY-MM-DD) и занимался ли в каждый. */
  days: { day: string; trained: boolean }[];
  attempts: number;
  solved: number;
}

/** Последние 7 дней по местной дате `today` (YYYY-MM-DD) из истории попыток. */
export function weekTraining(attempts: readonly Attempt[], today: string): WeekTraining {
  const first = addDays(today, -(PROGRESS_WINDOW_DAYS - 1));
  const recent = attempts.filter((a) => a.day >= first && a.day <= today);
  const trained = new Set(recent.map((a) => a.day));
  return {
    days: Array.from({ length: PROGRESS_WINDOW_DAYS }, (_, i) => {
      const day = addDays(first, i);
      return { day, trained: trained.has(day) };
    }),
    attempts: recent.length,
    solved: recent.filter((a) => a.correct).length,
  };
}
