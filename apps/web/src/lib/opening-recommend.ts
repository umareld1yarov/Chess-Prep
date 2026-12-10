import type { RepertoireReport } from '@chess-prep/engine';
import { GUIDES, type OpeningGuide } from '../content/openings';
import { guideStats, type GuideStats } from './opening-guide-stats';
import { OPENING_MIN_GAMES } from './openings-merge';

/** Отставание от обычного результата, с которого дебют стоит разобрать первым. */
const BEHIND = 0.05;

/** Пометка на карточке: сколько своих партий и (от 5 партий) с каким результатом. */
export interface GuideMark {
  games: number;
  /** Очки, 0..1; null — партий мало или это вариант (счёт семейства был бы не про него). */
  score: number | null;
}

export interface OpeningAdvice {
  guide: OpeningGuide;
  stats: GuideStats;
  /** Отстаёте в нём от своего обычного результата этим цветом. */
  behind: boolean;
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

/**
 * С чего начать: дебют раздела, который вы играете (от 5 партий, не вариант), где сильнее
 * всего отстаёте от обычного результата этим цветом; не отстаёте нигде — самый частый.
 * null — ни один дебют раздела вы толком не играли.
 */
export function openingAdvice(report: RepertoireReport): OpeningAdvice | null {
  const played = GUIDES.filter((g) => !g.variation)
    .map((guide) => ({ guide, stats: guideStats(report, guide) }))
    .filter(({ stats }) => stats.games >= OPENING_MIN_GAMES);
  if (played.length === 0) return null;
  const gap = (s: GuideStats) => s.score - (s.baseline ?? s.score);
  const worst = [...played].sort((a, b) => gap(a.stats) - gap(b.stats))[0];
  if (worst && gap(worst.stats) <= -BEHIND) return { ...worst, behind: true };
  const most = [...played].sort((a, b) => b.stats.games - a.stats.games)[0];
  return most ? { ...most, behind: false } : null;
}
