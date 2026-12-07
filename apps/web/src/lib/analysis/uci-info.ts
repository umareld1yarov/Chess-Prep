import { Chess } from 'chess.js';

/** Одна линия движка: оценка для белых и ходы в SAN (проверены chess.js). */
export interface EngineLine {
  multipv: number;
  depth: number;
  cp?: number;
  mate?: number;
  /** Ходы линии в UCI — для стрелки. */
  uci: string[];
  /** Те же ходы в SAN; обрывается на первом невозможном ходе. */
  san: string[];
}

const MAX_SAN = 8;

/** Ходы UCI → SAN от позиции `fen`; движку не верим на слово — каждый ход через chess.js. */
export function uciToSanLine(fen: string, uci: readonly string[], max = MAX_SAN): string[] {
  const chess = new Chess(fen);
  const san: string[] = [];
  for (const move of uci.slice(0, max)) {
    try {
      san.push(
        chess.move({ from: move.slice(0, 2), to: move.slice(2, 4), promotion: move[4] }).san,
      );
    } catch {
      break;
    }
  }
  return san;
}

/**
 * Разбор строки `info ... score ... pv ...` для позиции `fen`.
 * Промежуточные оценки с bound и строки без линии пропускаются (null).
 */
export function parseInfo(line: string, fen: string): EngineLine | null {
  if (!line.startsWith('info ') || / (upper|lower)bound/.test(line)) return null;
  const score = / score (cp|mate) (-?\d+)/.exec(line);
  const pv = / pv (.+)$/.exec(line)?.[1]?.trim().split(/\s+/);
  if (!score || !pv || pv.length === 0) return null;
  const depth = Number(/ depth (\d+)/.exec(line)?.[1] ?? 0);
  const multipv = Number(/ multipv (\d+)/.exec(line)?.[1] ?? 1);
  // UCI даёт оценку для стороны, которая ходит; показываем всегда для белых.
  const sign = fen.split(' ')[1] === 'b' ? -1 : 1;
  const value = sign * Number(score[2]);
  return {
    multipv,
    depth,
    ...(score[1] === 'mate' ? { mate: value } : { cp: value }),
    uci: pv,
    san: uciToSanLine(fen, pv),
  };
}

/** Текст оценки: «+1.3», «−0.4», «#3», «#−2». */
export function formatScore(e: { cp?: number; mate?: number }): string {
  if (e.mate !== undefined) return e.mate >= 0 ? `#${e.mate}` : `#−${-e.mate}`;
  const pawns = (e.cp ?? 0) / 100;
  if (Math.abs(pawns) < 0.05) return '0.0';
  return pawns > 0 ? `+${pawns.toFixed(1)}` : `−${(-pawns).toFixed(1)}`;
}

/** Доля полосы оценки для белых, 0..1 (как шансы на победу у Lichess). */
export function whiteShare(e: { cp?: number; mate?: number }): number {
  if (e.mate !== undefined) return e.mate > 0 ? 1 : 0;
  const cp = Math.max(-1000, Math.min(1000, e.cp ?? 0));
  return 1 / (1 + Math.exp(-0.00368208 * cp));
}
