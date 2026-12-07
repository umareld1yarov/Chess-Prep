import { TIME_CLASSES, type Color, type Game, type PlayerAccount, type TimeClass } from './game';
import {
  buildMoveTree,
  DEFAULT_TREE_OPTIONS,
  type MoveNode,
  type MoveTreeOptions,
} from './move-tree';
import { groupOpenings, type OpeningStat } from './openings';
import { scoreGames, type ScoredGame } from './scored-game';
import { findWeaknesses, type OpeningWeakness, type WeaknessChoices } from './weaknesses';

/** Меньше партий — выводы помечаются как «недостаточно данных». */
export const MIN_SAMPLE = 10;

export interface RepertoireSection {
  color: Color;
  timeClass: TimeClass;
  games: number;
  /** Выборка слишком мала для уверенных выводов. */
  insufficientData: boolean;
  /** Средний результат соперника в секции, 0..1. */
  score: number;
  openings: OpeningStat[];
  tree: MoveNode[];
  /** Пусто, если данных недостаточно. */
  weaknesses: OpeningWeakness[];
}

export interface RepertoireReport {
  accounts: PlayerAccount[];
  /** Партий игрока, попавших в анализ. */
  totalGames: number;
  /** Самая ранняя и самая поздняя партия выборки. */
  period: { from: number; to: number } | null;
  /** По одной секции на каждую пару «цвет × контроль времени», где есть партии. */
  sections: RepertoireSection[];
}

export interface RepertoireOptions {
  /** «Сейчас» для расчёта свежести; передаётся явно, чтобы функция оставалась чистой. */
  now: number;
  halfLifeDays?: number;
  tree?: Partial<MoveTreeOptions>;
  /** Чьи ходы искать как слабости: только соперника игрока или и его собственные. */
  weaknessChoices?: WeaknessChoices;
}

const COLORS: readonly Color[] = ['white', 'black'];

function averageScore(games: readonly ScoredGame[]): number {
  const points = games.reduce(
    (sum, g) => sum + (g.outcome === 'win' ? 1 : g.outcome === 'draw' ? 0.5 : 0),
    0,
  );
  return games.length ? points / games.length : 0;
}

/** Анализ дебютного репертуара игрока по цвету и контролю времени. */
export function analyzeRepertoire(
  games: readonly Game[],
  accounts: readonly PlayerAccount[],
  options: RepertoireOptions,
): RepertoireReport {
  const scored = scoreGames(games, accounts, options.now, options.halfLifeDays);
  const treeOptions = { ...DEFAULT_TREE_OPTIONS, ...options.tree };

  const sections: RepertoireSection[] = [];
  for (const timeClass of TIME_CLASSES) {
    for (const color of COLORS) {
      const subset = scored.filter((s) => s.color === color && s.game.timeClass === timeClass);
      if (subset.length === 0) continue;
      const insufficientData = subset.length < MIN_SAMPLE;
      const openings = groupOpenings(subset);
      const tree = buildMoveTree(subset, color, treeOptions);
      const score = averageScore(subset);
      sections.push({
        color,
        timeClass,
        games: subset.length,
        insufficientData,
        score,
        openings,
        tree,
        weaknesses: insufficientData
          ? []
          : findWeaknesses(tree, openings, score, options.weaknessChoices),
      });
    }
  }

  const times = scored.map((s) => s.game.playedAt);
  return {
    accounts: [...accounts],
    totalGames: scored.length,
    period: times.length ? { from: Math.min(...times), to: Math.max(...times) } : null,
    sections,
  };
}
