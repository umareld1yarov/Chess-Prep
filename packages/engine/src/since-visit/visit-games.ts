import type { Game, PlayerAccount } from '../game';
import { findMistakes } from '../mistakes/find-mistakes';
import type { OpeningHabit } from '../my-openings/habits';
import { positionKey } from '../opening-book/position-key';
import { outcomeFor, playerColor, type Outcome } from '../player';
import { replayGame } from '../replay';

/** Сколько свежих партий отдаём браузеру: с запасом на «давно не заходил» и на базу сравнения. */
export const VISIT_GAMES = 40;
/** Привычки в дебюте ищем в первых ходах партии. */
const REACH_PLY = 30;

/** Привычка в дебюте, до которой дошла партия: сыграл ли игрок тот же слабый ход. */
export interface VisitHabit {
  /** Ход с номером: «3… h6». */
  label: string;
  repeated: boolean;
}

/**
 * Свежая партия для строки «С прошлого входа»: итог, зевки и привычки в дебюте.
 * Что из этого новое, решает браузер — дату прошлого захода знает только он.
 */
export interface VisitGame {
  playedAt: number;
  outcome: Outcome;
  /** Своих ходов в разобранной партии; null — партия не разобрана. */
  moves: number | null;
  blunders: number;
  habits: VisitHabit[];
}

const moveLabel = (ply: number, san: string) =>
  ply % 2 === 0 ? `${ply / 2 + 1}. ${san}` : `${(ply + 1) / 2}… ${san}`;

/** Самые свежие свои партии (до `max`), от новых к старым. */
export function visitGames(
  games: readonly Game[],
  accounts: readonly PlayerAccount[],
  habits: readonly Pick<OpeningHabit, 'fen' | 'san' | 'color'>[],
  max = VISIT_GAMES,
): VisitGame[] {
  const mine = games
    .flatMap((game) => {
      const color = playerColor(game, accounts);
      return color && game.moves.length > 0 ? [{ game, color }] : [];
    })
    .sort((a, b) => b.game.playedAt - a.game.playedAt)
    .slice(0, max);
  const keys = habits.map((h) => ({ ...h, key: positionKey(h.fen) }));
  return mine.map(({ game, color }) => {
    const found = findMistakes(game, color);
    const mineHabits = keys.filter((h) => h.color === color);
    const visit: VisitGame = {
      playedAt: game.playedAt,
      outcome: outcomeFor(game, color),
      moves: found ? Object.values(found.movesByPhase).reduce((s, n) => s + n, 0) : null,
      blunders: found ? found.mistakes.filter((m) => m.kind === 'blunder').length : 0,
      habits: [],
    };
    if (mineHabits.length === 0) return visit;
    const moves = replayGame(game).slice(0, REACH_PLY);
    for (const h of mineHabits) {
      const ply = moves.findIndex(
        (m, i) => (i % 2 === 0) === (color === 'white') && positionKey(m.before) === h.key,
      );
      if (ply < 0) continue;
      visit.habits.push({ label: moveLabel(ply, h.san), repeated: moves[ply]?.san === h.san });
    }
    return visit;
  });
}
