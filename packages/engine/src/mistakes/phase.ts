export type GamePhase = 'opening' | 'middlegame' | 'endgame';

export const GAME_PHASES: readonly GamePhase[] = ['opening', 'middlegame', 'endgame'];

/** Первые 10 ходов каждой стороны — дебют (если размены не привели сразу к эндшпилю). */
const OPENING_PLIES = 20;
/** Не больше 6 фигур (ферзи, ладьи, слоны, кони) на доске — эндшпиль. */
const ENDGAME_PIECES = 6;

/** Фаза партии для позиции `fen`, в которой делается ход номер `ply` (с нуля). */
export function phaseOf(fen: string, ply: number): GamePhase {
  const board = fen.split(' ')[0] ?? '';
  const pieces = board.replace(/[^qrbnQRBN]/g, '').length;
  if (pieces <= ENDGAME_PIECES) return 'endgame';
  return ply < OPENING_PLIES ? 'opening' : 'middlegame';
}
