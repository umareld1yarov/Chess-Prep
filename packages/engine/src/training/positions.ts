import type { Color, Game, PlayerAccount, TimeClass } from '../game';
import { findMistakes } from '../mistakes/find-mistakes';
import type { MistakeKind } from '../mistakes/judgement';
import type { GamePhase } from '../mistakes/phase';
import { playerColor } from '../player';

/** Позиция для тренировки: момент из партии игрока, где он ошибся. */
export interface TrainingPosition {
  /** Стабильный id: «платформа:партия:полуход» — по нему хранится прогресс повторения. */
  id: string;
  /** Позиция перед ошибкой; ходит игрок. */
  fen: string;
  color: Color;
  moveNumber: number;
  /** Что сыграл в партии. */
  playedSan: string;
  /** Что предлагал движок. */
  bestSan: string;
  bestUci: string;
  kind: Exclude<MistakeKind, 'inaccuracy'>;
  phase: GamePhase;
  /** Потеря шансов, 0..2: чем больше, тем важнее позиция. */
  loss: number;
  url: string;
  playedAt: number;
  timeClass: TimeClass;
}

/** Первые четыре поля FEN: одна и та же позиция из разных партий — одно упражнение. */
const positionKey = (fen: string) => fen.split(' ').slice(0, 4).join(' ');

/**
 * Ошибки и зевки игрока, для которых движок знает лучший ход, — свежие первыми.
 * Неточности не берём: в них часто несколько равноценных ходов.
 */
export function trainingPositions(
  games: readonly Game[],
  accounts: readonly PlayerAccount[],
): TrainingPosition[] {
  const seen = new Set<string>();
  const result: TrainingPosition[] = [];
  const sorted = [...games].sort((a, b) => b.playedAt - a.playedAt);
  for (const game of sorted) {
    const color = playerColor(game, accounts);
    if (!color) continue;
    for (const m of findMistakes(game, color)?.mistakes ?? []) {
      const bestUci = m.evalAfter.best;
      if (m.kind === 'inaccuracy' || !m.bestSan || !bestUci) continue;
      const key = positionKey(m.fenBefore);
      if (seen.has(key)) continue;
      seen.add(key);
      result.push({
        id: `${game.platform}:${game.id}:${m.ply}`,
        fen: m.fenBefore,
        color,
        moveNumber: m.moveNumber,
        playedSan: m.san,
        bestSan: m.bestSan,
        bestUci,
        kind: m.kind,
        phase: m.phase,
        loss: m.loss,
        url: m.url,
        playedAt: m.playedAt,
        timeClass: m.timeClass,
      });
    }
  }
  return result;
}
