import type { Color } from './game';
import { addGame, emptyStats, type OutcomeStats } from './stats';
import type { ScoredGame } from './scored-game';

/** Узел дерева ходов (как «Opening explorer», но только по партиям одного игрока). */
export interface MoveNode {
  san: string;
  /** Номер полухода: 1 — первый ход белых. */
  ply: number;
  /** Ход сделал сам игрок (а не его соперник). */
  byPlayer: boolean;
  stats: OutcomeStats;
  children: MoveNode[];
}

export interface MoveTreeOptions {
  /** Глубина дерева в полуходах. */
  maxPly: number;
  /** Узлы с меньшим числом партий отбрасываются. */
  minGames: number;
}

export const DEFAULT_TREE_OPTIONS: MoveTreeOptions = { maxPly: 12, minGames: 2 };

function isPlayerPly(ply: number, color: Color): boolean {
  return color === 'white' ? ply % 2 === 1 : ply % 2 === 0;
}

/** Строит дерево ходов по партиям, сыгранным игроком одним цветом. Возвращает детей корня. */
export function buildMoveTree(
  games: readonly ScoredGame[],
  color: Color,
  options: MoveTreeOptions = DEFAULT_TREE_OPTIONS,
): MoveNode[] {
  const root: MoveNode[] = [];
  for (const { game, outcome, weight } of games) {
    let level = root;
    for (const [i, san] of game.moves.slice(0, options.maxPly).entries()) {
      let node = level.find((n) => n.san === san);
      if (!node) {
        const ply = i + 1;
        node = { san, ply, byPlayer: isPlayerPly(ply, color), stats: emptyStats(), children: [] };
        level.push(node);
      }
      addGame(node.stats, game, outcome, weight);
      level = node.children;
    }
  }
  return pruneAndSort(root, options.minGames);
}

function pruneAndSort(nodes: MoveNode[], minGames: number): MoveNode[] {
  return nodes
    .filter((n) => n.stats.games >= minGames)
    .map((n) => ({ ...n, children: pruneAndSort(n.children, minGames) }))
    .sort((a, b) => b.stats.weight - a.stats.weight || b.stats.games - a.stats.games);
}
