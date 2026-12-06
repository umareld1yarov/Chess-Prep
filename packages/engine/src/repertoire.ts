import { TIME_CLASSES, type Color, type Game, type PlayerAccount, type TimeClass } from './game';
import {
  buildMoveTree,
  DEFAULT_TREE_OPTIONS,
  type MoveNode,
  type MoveTreeOptions,
} from './move-tree';
import { groupOpenings, type OpeningStat } from './openings';
import { scoreGames } from './scored-game';

/** Меньше партий — выводы помечаются как «недостаточно данных». */
export const MIN_SAMPLE = 10;

export interface RepertoireSection {
  color: Color;
  timeClass: TimeClass;
  games: number;
  /** Выборка слишком мала для уверенных выводов. */
  insufficientData: boolean;
  openings: OpeningStat[];
  tree: MoveNode[];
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
}

const COLORS: readonly Color[] = ['white', 'black'];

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
      sections.push({
        color,
        timeClass,
        games: subset.length,
        insufficientData: subset.length < MIN_SAMPLE,
        openings: groupOpenings(subset),
        tree: buildMoveTree(subset, color, treeOptions),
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
