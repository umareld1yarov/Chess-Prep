import type { Game, PlayerAccount } from '../game';
import { gameGifts, missesGifts } from '../gifts/gifts';
import { playerColor } from '../player';
import { MAX_EXAMPLES, type GameRef } from '../stats';

/** Задача недели: наказывать ошибки соперника — если их часто упускаете. */
export interface GiftTask {
  kind: 'gift';
  /** Серьёзных ошибок соперников и сколько из них вы наказали следующим ходом. */
  total: number;
  punished: number;
  games: number;
  /** Свежие партии, где подарок упущен. */
  examples: GameRef[];
}

/** null — данных мало или подарки вы обычно наказываете (missesGifts). */
export function giftTask(
  games: readonly Game[],
  accounts: readonly PlayerAccount[],
): GiftTask | null {
  const task: GiftTask = { kind: 'gift', total: 0, punished: 0, games: 0, examples: [] };
  const missed: GameRef[] = [];
  for (const game of games) {
    const color = playerColor(game, accounts);
    const gifts = color && gameGifts(game, color);
    if (!gifts) continue;
    task.games += 1;
    task.total += gifts.total;
    task.punished += gifts.punished;
    if (gifts.punished < gifts.total) {
      missed.push({ id: game.id, url: game.url, playedAt: game.playedAt });
    }
  }
  if (!missesGifts(task)) return null;
  task.examples = missed.sort((a, b) => b.playedAt - a.playedAt).slice(0, MAX_EXAMPLES);
  return task;
}
