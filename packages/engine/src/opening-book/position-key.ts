/** Ключ позиции: расстановка, очередь хода, рокировки, взятие на проходе (без счётчиков ходов). */
export function positionKey(fen: string): string {
  return fen.split(' ').slice(0, 4).join(' ');
}
