import type { RepertoireReport } from '@chess-prep/engine';
import { GUIDES } from '../content/openings';
import { guideStats } from './opening-guide-stats';
import { OPENING_MIN_GAMES } from './openings-merge';

/** Пометка на карточке: сколько своих партий и (от 5 партий) с каким результатом. */
export interface GuideMark {
  games: number;
  /** Очки, 0..1; null — партий мало или это вариант (счёт семейства был бы не про него). */
  score: number | null;
}

/** Пометки для карточек: у варианта (Эванс, дракон) — только партии именно в нём. */
export function guideMarks(report: RepertoireReport): Map<string, GuideMark> {
  const marks = new Map<string, GuideMark>();
  for (const g of GUIDES) {
    const s = guideStats(report, g);
    const games = g.variation ? (s.variationGames ?? 0) : s.games;
    if (games === 0) continue;
    const score = !g.variation && s.games >= OPENING_MIN_GAMES ? s.score : null;
    marks.set(g.slug, { games, score });
  }
  return marks;
}
