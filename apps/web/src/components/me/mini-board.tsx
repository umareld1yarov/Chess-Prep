import type { Color } from '@chess-prep/engine';

/** Залитые значки для обеих сторон: цвет фигуры задаёт CSS. */
const GLYPH: Record<string, string> = { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' };

/** Ряды доски из FEN: 8 строк по 8 клеток, пусто — ''. */
function squares(fen: string): string[][] {
  const placement = fen.split(' ')[0] ?? '';
  return placement
    .split('/')
    .map((row) =>
      [...row].flatMap((ch) => (/\d/.test(ch) ? Array<string>(Number(ch)).fill('') : [ch])),
    );
}

/** Миниатюра позиции без скриптов: значок для списка, а не доска для игры. */
export function MiniBoard({ fen, orientation }: { fen: string; orientation: Color }) {
  let rows = squares(fen);
  if (orientation === 'black') rows = rows.map((r) => [...r].reverse()).reverse();
  return (
    <div
      aria-hidden
      className="grid h-11 w-11 shrink-0 grid-cols-8 grid-rows-8 overflow-hidden rounded-md text-[6px] leading-none"
    >
      {rows.flatMap((row, r) =>
        row.map((piece, c) => (
          <span
            key={`${r}-${c}`}
            className={`flex items-center justify-center ${(r + c) % 2 === 0 ? 'bg-board-light' : 'bg-board-dark'} ${piece === piece.toUpperCase() ? 'text-white' : 'text-black'}`}
          >
            {GLYPH[piece.toLowerCase()] ?? ''}
          </span>
        )),
      )}
    </div>
  );
}
