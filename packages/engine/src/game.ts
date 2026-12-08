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
  /**
   * Оценки движка: `evals[i]` — позиция после хода `moves[i]`. Есть, если партию разобрал Lichess
   * или наш Stockfish; может быть короче `moves` (например, нет оценки после мата).
   */
  evals?: MoveEval[];
  /** Время на часах сыгравшего после хода `moves[i]`, секунды. Нет у партий по переписке. */
  clocks?: number[];
  /** Кто проиграл по времени (флаг упал). */
  lostOnTime?: Color;
}

/** Оценка позиции с точки зрения белых. */
export interface MoveEval {
  /** Сантипешки; нет, если найден форсированный мат. */
  cp?: number;
  /** Мат в N ходов: больше нуля — матуют белые, меньше — чёрные. */
  mate?: number;
  /** Лучший ход (UCI) в позиции ДО хода `moves[i]`, если движок его сообщил. */
  best?: string;
  /** Продолжение после лучшего хода в SAN, начиная с него самого (до 10 полуходов). */
  line?: string[];
}

/** Аккаунт игрока на конкретной платформе. Один человек может иметь несколько аккаунтов. */
export interface PlayerAccount {
  platform: Platform;
  username: string;
}
