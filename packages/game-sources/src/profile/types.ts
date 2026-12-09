import type { Platform, TimeClass } from '@chess-prep/engine';

/** Рейтинг в одном контроле времени. */
export interface RatingStat {
  timeClass: TimeClass;
  rating: number;
  /** Сыграно партий в этом контроле. */
  games: number;
  /** Лучший рейтинг (Chess.com). */
  best?: number;
  /** Изменение за последние партии (Lichess). */
  progress?: number;
  /** Рейтинг ещё не устоялся: мало партий (Lichess). */
  provisional?: boolean;
  /** Победы, поражения, ничьи (Chess.com). */
  record?: { win: number; loss: number; draw: number };
}

/** Профиль игрока на площадке: рейтинги и основное о нём. */
export interface PlayerProfile {
  platform: Platform;
  /** Ник, как его пишет площадка. */
  username: string;
  url: string;
  avatar?: string;
  /** Звание: GM, IM, FM… */
  title?: string;
  /** Код страны (KG, RU…), если игрок его указал. */
  country?: string;
  /** Когда зарегистрирован, мс с эпохи Unix. */
  joinedAt?: number;
  /** Рейтинги по контролям, от быстрых к медленным. */
  ratings: RatingStat[];
  /** Рейтинг в задачах (Lichess) или лучший в тактике (Chess.com). */
  puzzles?: number;
}

export const TIME_CLASS_ORDER: readonly TimeClass[] = [
  'bullet',
  'blitz',
  'rapid',
  'classical',
  'correspondence',
];

export const byTimeClass = (a: RatingStat, b: RatingStat) =>
  TIME_CLASS_ORDER.indexOf(a.timeClass) - TIME_CLASS_ORDER.indexOf(b.timeClass);
