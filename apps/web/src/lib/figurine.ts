/** Фигурки вместо латинских букв, как в русских шахматных книгах: Nf3 → ♘f3, e8=Q → e8=♕. */
const FIGURINE: Record<string, string> = { K: '♔', Q: '♕', R: '♖', B: '♗', N: '♘' };

export function figurine(san: string): string {
  return san.replace(/[KQRBN]/g, (p) => FIGURINE[p] ?? p);
}

/** Все ходы в тексте («… ходом Nxe5.») — фигурками. Ход — буква фигуры и поле. */
export function figurineText(text: string): string {
  return text.replace(/\b[KQRBN][a-h1-8]?x?[a-h][1-8](=[QRBN])?[+#]?/g, figurine);
}
