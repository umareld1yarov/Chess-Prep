import type { Color, MoveEval, TimeClass } from '@chess-prep/engine';

/** Русское склонение: plural(5, ['партия', 'партии', 'партий']) → 'партий'. */
export function plural(n: number, [one, few, many]: [string, string, string]): string {
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return one;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return few;
  return many;
}

export const gamesLabel = (n: number) => `${n} ${plural(n, ['партия', 'партии', 'партий'])}`;

/** «позиция / позиции / позиций» — слово к числу. */
export const positionsWord = (n: number) => plural(n, ['позиция', 'позиции', 'позиций']);

/** Родительный падеж: «из 1 позиции», «из 4 позиций». */
export const ofPositionsLabel = (n: number) =>
  `${n} ${plural(n, ['позиции', 'позиций', 'позиций'])}`;

/** Родительный падеж: «на основе 1 партии», «на основе 51 партии», «на основе 5 партий». */
export const ofGamesLabel = (n: number) => `${n} ${plural(n, ['партии', 'партий', 'партий'])}`;

/** «из 1 разобранной партии», «из 5 разобранных партий». */
export const ofAnalyzedLabel = (n: number) =>
  `${n} ${plural(n, ['разобранной партии', 'разобранных партий', 'разобранных партий'])}`;

/** Предложный падеж: «в 1 партии», «в 5 партиях». */
export const inGamesLabel = (n: number) => `${n} ${plural(n, ['партии', 'партиях', 'партиях'])}`;

export const percent = (x: number) => `${Math.round(x * 100)}%`;

export const TIME_CLASS_LABEL: Record<TimeClass, string> = {
  bullet: 'Пуля',
  blitz: 'Блиц',
  rapid: 'Рапид',
  classical: 'Классика',
  correspondence: 'Заочные',
};

export const COLOR_LABEL: Record<Color, string> = { white: 'Белыми', black: 'Чёрными' };

/** «4 дек.»; год — только если не текущий («4 дек. 2025 г.»): меньше текста в списках. */
export function formatDate(ms: number, now: number = Date.now()): string {
  const sameYear = new Date(ms).getFullYear() === new Date(now).getFullYear();
  return new Intl.DateTimeFormat('ru-RU', {
    day: 'numeric',
    month: 'short',
    ...(sameYear ? {} : { year: 'numeric' }),
  }).format(ms);
}

/** Ход с номером: ply 1 → "1. e4", ply 2 → "1… c5". */
export function moveLabel(ply: number, san: string): string {
  const number = Math.ceil(ply / 2);
  return ply % 2 === 1 ? `${number}. ${san}` : `${number}… ${san}`;
}

/** Линия ходов: ["e4", "c5", "Nf3"] → "1. e4 c5 2. Nf3". */
export function formatLine(moves: readonly string[]): string {
  return moves.map((san, i) => (i % 2 === 0 ? `${i / 2 + 1}. ${san}` : san)).join(' ');
}

/** Перевес с точки зрения игрока: «+4,2» или «мат в 3». */
export function advantage(e: MoveEval, color: Color): string {
  if (e.mate !== undefined) return `мат в ${Math.abs(e.mate)}`;
  const pawns = ((e.cp ?? 0) * (color === 'white' ? 1 : -1)) / 100;
  return `+${pawns.toFixed(1).replace('.', ',')}`;
}
