import type { Color, Game, PlayerAccount } from '../game';
import { gameMemo } from '../game-memo';
import { findMistakes } from '../mistakes/find-mistakes';
import { punishChecks } from '../opponent-bot/punish';
import { playerColor } from '../player';

/** Подарки соперника: его ошибки и зевки, и сколько из них вы наказали следующим ходом. */
export interface Gifts {
  total: number;
  punished: number;
}

const opposite = (c: Color): Color => (c === 'white' ? 'black' : 'white');

/** Проверка ответов переигрывает партию — запоминаем между запросами, как разбор ошибок. */
const memo = gameMemo<Gifts | null>();

/**
 * Подарки в одной партии: серьёзные ошибки соперника (без шума «лучший = сыгранный»)
 * с вашим ответом — наказали, если ответ не потерял подаренное. null — партия не разобрана.
 */
export function gameGifts(game: Game, color: Color): Gifts | null {
  return memo(game, color, () => computeGifts(game, color));
}

function computeGifts(game: Game, color: Color): Gifts | null {
  const theirs = findMistakes(game, opposite(color));
  if (!theirs) return null;
  const plies = theirs.mistakes
    .filter((m) => m.kind !== 'inaccuracy' && m.bestSan !== m.san)
    .map((m) => m.ply);
  const checks = punishChecks(game, color, plies);
  return { total: checks.length, punished: checks.filter((c) => c.punished).length };
}

/** Подарки за все разобранные партии игрока с момента `since` (мс; по умолчанию — все). */
export function giftStats(
  games: readonly Game[],
  accounts: readonly PlayerAccount[],
  since = 0,
): Gifts & { games: number } {
  const sum = { total: 0, punished: 0, games: 0 };
  for (const game of games) {
    if (game.playedAt < since) continue;
    const color = playerColor(game, accounts);
    const gifts = color && gameGifts(game, color);
    if (!gifts) continue;
    sum.games += 1;
    sum.total += gifts.total;
    sum.punished += gifts.punished;
  }
  return sum;
}
