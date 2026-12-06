/** Единая модель партии. Все адаптеры (Lichess, Chess.com) приводят данные к ней. */

export type Platform = 'lichess' | 'chesscom';
export type Color = 'white' | 'black';
export type TimeClass = 'bullet' | 'blitz' | 'rapid' | 'classical' | 'correspondence';
/** Кто победил; 'draw' — ничья. */
export type GameWinner = Color | 'draw';

export const TIME_CLASSES: readonly TimeClass[] = [
  'bullet',
  'blitz',
  'rapid',
  'classical',
  'correspondence',
];

export interface GamePlayer {
  username: string;
  rating?: number;
}

export interface GameOpening {
  eco?: string;
  name?: string;
}

export interface Game {
  /** Уникален в пределах платформы. */
  id: string;
  platform: Platform;
  url: string;
  /** Когда сыграна партия, мс с эпохи Unix (Lichess — начало, Chess.com — окончание). */
  playedAt: number;
  timeClass: TimeClass;
  /** Например "180+2" (секунды + добавление). */
  timeControl: string;
  rated: boolean;
  white: GamePlayer;
  black: GamePlayer;
  winner: GameWinner;
  /** Ходы в SAN с начальной позиции. */
  moves: string[];
  opening?: GameOpening;
}

/** Аккаунт игрока на конкретной платформе. Один человек может иметь несколько аккаунтов. */
export interface PlayerAccount {
  platform: Platform;
  username: string;
}
