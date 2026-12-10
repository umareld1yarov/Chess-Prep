import type { Color, Game, PlayerAccount } from '../game';
import { findMistakes, type Mistake } from '../mistakes/find-mistakes';
import { classifyOpening } from '../opening-book/classify';
import { UNKNOWN_OPENING } from '../openings';
import { outcomeFor, playerColor, type Outcome } from '../player';
import { replayGame } from '../replay';

/** Где в репертуаре партия: белыми или чёрными против первого хода соперника. */
export type OpeningSlot = 'white' | 'e4' | 'd4' | 'other';

/** Партия игрока для разбора его дебютов. */
export interface OpeningGame {
  game: Game;
  color: Color;
  outcome: Outcome;
  slot: OpeningSlot;
  /** Семейство дебюта по базе ("Italian Game"). */
  family: string;
  /** Ошибки и зевки игрока в дебюте; null — партия не разобрана движком. */
  errors: Mistake[] | null;
  /** Все неудачные ходы игрока, и неточности; null — не разобрана. */
  mistakes: readonly Mistake[] | null;
}

export const POINTS: Record<Outcome, number> = { win: 1, draw: 0.5, loss: 0 };

export function slotOf(game: Game, color: Color): OpeningSlot {
  if (color === 'white') return 'white';
  const first = game.moves[0];
  return first === 'e4' ? 'e4' : first === 'd4' ? 'd4' : 'other';
}

/** Партии игрока с цветом, итогом, местом в репертуаре, дебютом и ошибками в дебюте. */
export function openingGames(
  games: readonly Game[],
  accounts: readonly PlayerAccount[],
): OpeningGame[] {
  const result: OpeningGame[] = [];
  for (const game of games) {
    const color = playerColor(game, accounts);
    if (!color || game.moves.length === 0) continue;
    const found = findMistakes(game, color);
    result.push({
      game,
      color,
      outcome: outcomeFor(game, color),
      slot: slotOf(game, color),
      family: classifyOpening(game.moves, () => replayGame(game))?.family ?? UNKNOWN_OPENING,
      errors: found
        ? found.mistakes.filter((m) => m.phase === 'opening' && m.kind !== 'inaccuracy')
        : null,
      mistakes: found ? found.mistakes : null,
    });
  }
  return result;
}
