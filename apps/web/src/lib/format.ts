import type { Color, TimeClass } from '@chess-prep/engine';

/** Русское склонение: plural(5, ['партия', 'партии', 'партий']) → 'партий'. */
export function plural(n: number, [one, few, many]: [string, string, string]): string {
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return one;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return few;
  return many;
}

export const gamesLabel = (n: number) => `${n} ${plural(n, ['партия', 'партии', 'партий'])}`;

export const percent = (x: number) => `${Math.round(x * 100)}%`;

export const TIME_CLASS_LABEL: Record<TimeClass, string> = {
  bullet: 'Пуля',
  blitz: 'Блиц',
  rapid: 'Рапид',
  classical: 'Классика',
  correspondence: 'Заочные',
};

export const COLOR_LABEL: Record<Color, string> = { white: 'Белыми', black: 'Чёрными' };

export function formatDate(ms: number): string {
  return new Intl.DateTimeFormat('ru-RU', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(ms);
}

/** Ход с номером: ply 1 → "1. e4", ply 2 → "1… c5". */
export function moveLabel(ply: number, san: string): string {
  const number = Math.ceil(ply / 2);
  return ply % 2 === 1 ? `${number}. ${san}` : `${number}… ${san}`;
}
