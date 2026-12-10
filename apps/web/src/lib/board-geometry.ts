import type { Color } from '@chess-prep/engine';

/** Стрелка на доске: откуда, куда и цвет. */
export interface BoardArrow {
  startSquare: string;
  endSquare: string;
  color: string;
}

export const FILES = 'abcdefgh';

/** Фигуры из FEN: ряды сверху вниз (8 → 1), в ряду a → h; пусто — ''. */
export function placement(fen: string): string[][] {
  return (fen.split(' ')[0] ?? '')
    .split('/')
    .map((row) =>
      [...row].flatMap((ch) => (/\d/.test(ch) ? Array<string>(Number(ch)).fill('') : [ch])),
    );
}

/** Центр клетки в единицах доски (клетка = 1) с учётом разворота. */
export function center(square: string, orientation: Color): { x: number; y: number } {
  const file = FILES.indexOf(square.charAt(0));
  const rank = Number(square.charAt(1)) - 1;
  return orientation === 'white'
    ? { x: file + 0.5, y: 7 - rank + 0.5 }
    : { x: 7 - file + 0.5, y: rank + 0.5 };
}

/** Путь стрелки как у react-chessboard: конец не доходит до центра, ход коня — буквой Г. */
export function arrowPath(a: BoardArrow, orientation: Color, shorten: number): string {
  const from = center(a.startSquare, orientation);
  const to = center(a.endSquare, orientation);
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const r = Math.hypot(dx, dy);
  if (r === 0) return '';
  if (Math.abs(r - Math.hypot(1, 2)) < 1e-9) {
    const corner = Math.abs(dx) < Math.abs(dy) ? { x: from.x, y: to.y } : { x: to.x, y: from.y };
    const end = {
      x: corner.x + (to.x - corner.x) * (1 - shorten),
      y: corner.y + (to.y - corner.y) * (1 - shorten),
    };
    return `M${from.x},${from.y} L${corner.x},${corner.y} L${end.x},${end.y}`;
  }
  const k = (r - shorten) / r;
  return `M${from.x},${from.y} L${from.x + dx * k},${from.y + dy * k}`;
}
