import type { MoveNode } from '../move-tree';
import type { OpeningStat } from '../openings';
import type { OpeningWeakness } from '../weaknesses';
import type { ExpectedLine } from './expected-line';
import type { Meeting } from './meetings';

/** Пункт плана на партию. Текст собирает интерфейс, движок отдаёт факты. */
export type PlanItem =
  /** Слабость соперника; youPlayIt — вы уже доходили до этой позиции в своих партиях. */
  | { kind: 'steer'; weakness: OpeningWeakness; youPlayIt: boolean }
  /** Общий дебют, где перевес на вашей стороне. */
  | { kind: 'favorable'; meeting: Meeting }
  /** Общий дебют, где перевес у соперника. */
  | { kind: 'risky'; meeting: Meeting }
  /** Ожидаемая линия и место, где кончаются партии одного из вас: отсюда готовиться. */
  | { kind: 'prepare'; line: ExpectedLine };

const MAX_STEER = 2;
const MAX_PLAN = 5;

/** Доходили ли вы по этим ходам до конца линии (в своих повторяющихся партиях). */
function reachedLine(tree: readonly MoveNode[], moves: readonly string[]): boolean {
  let level = tree;
  for (const san of moves) {
    const node = level.find((n) => n.san === san);
    if (!node) return false;
    level = node.children;
  }
  return true;
}

export interface PlanInput {
  myTree: readonly MoveNode[];
  myOpenings: readonly OpeningStat[];
  opponentWeaknesses: readonly OpeningWeakness[];
  meetings: readonly Meeting[];
  line: ExpectedLine;
}

/** 3–5 конкретных пунктов: куда вести партию, чего опасаться, к чему готовиться. */
export function buildPlan(input: PlanInput): PlanItem[] {
  const youPlay = (w: OpeningWeakness) =>
    w.kind === 'line'
      ? reachedLine(input.myTree, w.moves)
      : input.myOpenings.some((o) => o.name === w.name);

  const lines = input.opponentWeaknesses.filter((w) => w.kind === 'line');
  const sameGames = (a: OpeningWeakness, b: OpeningWeakness) =>
    a.stats.games === b.stats.games &&
    a.stats.examples.every((g, i) => g.id === b.stats.examples[i]?.id);
  // Дебют целиком не повторяем, если линия опирается на те же партии (1.d4 e5 = Englund Gambit).
  const coveredByLine = (w: OpeningWeakness) =>
    w.kind === 'opening' && lines.some((line) => sameGames(line, w));

  const steer = input.opponentWeaknesses
    .filter((w) => !coveredByLine(w))
    .map((weakness) => ({ kind: 'steer' as const, weakness, youPlayIt: youPlay(weakness) }))
    // Сначала то, до чего вы и так доходите: это реальнее, чем учить новый дебют к партии.
    .sort((a, b) => Number(b.youPlayIt) - Number(a.youPlayIt))
    .slice(0, MAX_STEER);

  const byEdge = [...input.meetings].sort((a, b) => b.edge - a.edge);
  const favorable = byEdge.find((m) => m.verdict === 'favorable');
  const risky = byEdge.reverse().find((m) => m.verdict === 'risky');

  const plan: PlanItem[] = [
    ...steer,
    ...(favorable ? [{ kind: 'favorable' as const, meeting: favorable }] : []),
    ...(risky ? [{ kind: 'risky' as const, meeting: risky }] : []),
    ...(input.line.moves.length > 0 ? [{ kind: 'prepare' as const, line: input.line }] : []),
  ];
  return plan.slice(0, MAX_PLAN);
}
