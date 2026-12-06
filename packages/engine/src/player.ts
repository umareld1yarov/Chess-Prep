import type { Color, Game, PlayerAccount } from './game';

export type Outcome = 'win' | 'draw' | 'loss';

/** Каким цветом в партии играл один из аккаунтов игрока; null — игрок в партии не участвовал. */
export function playerColor(game: Game, accounts: readonly PlayerAccount[]): Color | null {
  const matches = (username: string) =>
    accounts.some(
      (a) => a.platform === game.platform && a.username.toLowerCase() === username.toLowerCase(),
    );
  if (matches(game.white.username)) return 'white';
  if (matches(game.black.username)) return 'black';
  return null;
}

/** Результат партии с точки зрения игрока, игравшего цветом `color`. */
export function outcomeFor(game: Game, color: Color): Outcome {
  if (game.winner === 'draw') return 'draw';
  return game.winner === color ? 'win' : 'loss';
}
