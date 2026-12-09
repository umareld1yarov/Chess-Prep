import { readCachedGames } from '@chess-prep/db';
import {
  analyzeMistakes,
  opponentStyle,
  type BotStyle,
  type Color,
  type Game,
  type PlayerAccount,
} from '@chess-prep/engine';
import { DEFAULT_RATING } from './drill';
import { getAdminDb } from './supabase/server';

/** Сколько партий соперника из кеша смотрим, чтобы бот ошибался как он. */
const OPPONENT_GAMES = 100;

/**
 * Бот «как этот соперник»: рейтинг — из партии, ошибки — из его разобранных партий в кеше
 * (скачивать их ради одной партии не будем), а если их нет — типичные для рейтинга.
 */
export async function opponentLike(game: Game, opponent: Color): Promise<BotStyle> {
  const rating = game[opponent].rating ?? DEFAULT_RATING;
  const account: PlayerAccount = { platform: game.platform, username: game[opponent].username };
  const db = getAdminDb();
  let games: Game[] = [];
  if (db) {
    try {
      games = await readCachedGames(db, account, OPPONENT_GAMES);
    } catch (err) {
      console.error('Партии соперника из кеша:', err);
    }
  }
  const section = analyzeMistakes(games, [account], Date.now()).sections.find(
    (s) => s.timeClass === game.timeClass,
  );
  return opponentStyle(rating, section);
}
