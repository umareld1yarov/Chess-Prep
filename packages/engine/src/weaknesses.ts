import type { MoveNode } from './move-tree';
import { classifyOpening } from './opening-book/classify';
import { UNKNOWN_OPENING, type OpeningStat } from './openings';
import type { OutcomeStats } from './stats';

export interface OpeningWeakness {
  /** line — линия, куда соперника приводит ваш ход; opening — дебют целиком. */
  kind: 'line' | 'opening';
  /** Ходы линии от начальной позиции (для opening — пусто). */
  moves: string[];
  /** Дебют или вариант, к которому относится слабость. */
  name: string | null;
  stats: OutcomeStats;
  /** Очки соперника с поправкой на маленькую выборку, 0..1. */
  adjustedScore: number;
  /** Средний результат соперника в этой секции, 0..1. */
  baseline: number;
}

/** Меньше партий в линии — о слабости не говорим. */
export const WEAKNESS_MIN_GAMES = 5;
/** Сколько «средних» партий добавляем к выборке, чтобы случайность не выглядела слабостью. */
export const WEAKNESS_PRIOR_GAMES = 5;
/** Насколько скорректированный результат должен быть ниже среднего. */
export const WEAKNESS_MIN_GAP = 0.1;
export const MAX_WEAKNESSES = 5;

/** Результат, «подтянутый» к среднему тем сильнее, чем меньше партий. */
export function adjustedScore(stats: OutcomeStats, baseline: number): number {
  const points = stats.wins + stats.draws / 2;
  return (points + WEAKNESS_PRIOR_GAMES * baseline) / (stats.games + WEAKNESS_PRIOR_GAMES);
}

/** Узлы дерева, где ход выбирает соперник игрока (то есть вы), с путём от начала. */
function opponentChoices(
  nodes: readonly MoveNode[],
  path: string[] = [],
): { node: MoveNode; moves: string[] }[] {
  return nodes.flatMap((node) => {
    const moves = [...path, node.san];
    const own = node.byPlayer ? [] : [{ node, moves }];
    return [...own, ...opponentChoices(node.children, moves)];
  });
}

const isPrefix = (a: string[], b: string[]) => a.every((san, i) => b[i] === san);

/**
 * Ищет линии и дебюты, где соперник набирает заметно меньше обычного.
 * Из вложенных линий одной ветки остаётся только самая показательная.
 */
export function findWeaknesses(
  tree: readonly MoveNode[],
  openings: readonly OpeningStat[],
  baseline: number,
): OpeningWeakness[] {
  const make = (
    kind: OpeningWeakness['kind'],
    moves: string[],
    name: string | null,
    stats: OutcomeStats,
  ) => ({
    kind,
    moves,
    name,
    stats,
    adjustedScore: adjustedScore(stats, baseline),
    baseline,
  });

  const candidates: OpeningWeakness[] = [
    ...opponentChoices(tree).map(({ node, moves }) =>
      make('line', moves, classifyOpening(moves)?.name ?? null, node.stats),
    ),
    ...openings
      .filter((o) => o.name !== UNKNOWN_OPENING)
      .map((o) => make('opening', [], o.name, o.stats)),
  ].filter(
    (w) => w.stats.games >= WEAKNESS_MIN_GAMES && baseline - w.adjustedScore >= WEAKNESS_MIN_GAP,
  );

  candidates.sort((a, b) => a.adjustedScore - b.adjustedScore || b.stats.games - a.stats.games);

  const selected: OpeningWeakness[] = [];
  for (const candidate of candidates) {
    const overlaps = selected.some(
      (s) =>
        s.kind === 'line' &&
        candidate.kind === 'line' &&
        (isPrefix(s.moves, candidate.moves) || isPrefix(candidate.moves, s.moves)),
    );
    if (!overlaps) selected.push(candidate);
    if (selected.length === MAX_WEAKNESSES) break;
  }
  return selected;
}
