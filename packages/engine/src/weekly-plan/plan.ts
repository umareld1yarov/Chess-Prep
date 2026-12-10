import type { Color, TimeClass } from '../game';
import type { MistakeReport, MistakeSection } from '../mistakes/report';
import type { GamePhase } from '../mistakes/phase';
import type { RepertoireReport } from '../repertoire';
import { MAX_EXAMPLES, type GameRef } from '../stats';
import type { TiltReport } from '../tilt';
import type { TimeReport } from '../time/time-trouble';
import type { GiftTask } from './gift-task';
import { motifTask, type MotifTask } from './motif-task';
import { timeTask, type TimeTask } from './time-task';

/** Не больше задач в неделю: 3–4 — столько реально сделать. */
export const MAX_PLAN_TASKS = 4;
/** Зевков в среднем за партию, с которых это отдельная задача недели. */
export const BLUNDERS_TASK_MIN = 0.5;
const MAX_OPENING_TASKS = 1;

/** Задача недели: что улучшаем, на каких данных это видно и примеры партий. */
export type PlanTask =
  | {
      kind: 'phase';
      timeClass: TimeClass;
      phase: GamePhase;
      /** Ошибок и зевков в этой фазе и ходов в ней. */
      errors: number;
      moves: number;
      /** Во сколько раз чаще, чем в среднем по всем фазам. */
      ratio: number;
      games: number;
      examples: GameRef[];
    }
  | {
      kind: 'blunders';
      timeClass: TimeClass;
      perGame: number;
      games: number;
      examples: GameRef[];
    }
  | {
      kind: 'opening';
      timeClass: TimeClass;
      color: Color;
      name: string | null;
      /** Линия, после которой результат проседает (пусто — дебют целиком). */
      moves: string[];
      byPlayer: boolean;
      games: number;
      /** Очки игрока в линии и обычные очки этим цветом в этом контроле, 0..1. */
      score: number;
      baseline: number;
      examples: GameRef[];
    }
  | {
      kind: 'tilt';
      afterLoss: number;
      baseline: number;
      games: number;
      examples: GameRef[];
    }
  | TimeTask
  | MotifTask
  | GiftTask
  /** Повторение своих позиций — каждый день, в любой неделе. */
  | { kind: 'daily' };

export interface WeeklyPlan {
  tasks: PlanTask[];
  /** Разобрано движком партий: без них нет задач по ошибкам. */
  analyzedGames: number;
}

const refsOf = (s: MistakeSection, phase?: GamePhase): GameRef[] => {
  const seen = new Set<string>();
  return s.worst
    .filter((m) => phase === undefined || m.phase === phase)
    .filter((m) => !seen.has(m.gameId) && seen.add(m.gameId))
    .map((m) => ({ id: m.gameId, url: m.url, playedAt: m.playedAt }))
    .slice(0, MAX_EXAMPLES);
};

/**
 * Ошибки в основном контроле: слабая фаза и главная привычка («оставляете фигуры без защиты»).
 * Нет ни того ни другого — зевки, если их много.
 */
function mistakeTasks(report: MistakeReport): PlanTask[] {
  const main = report.sections.find((s) => !s.insufficientData);
  if (!main) return [];
  const phase = phaseTask(main);
  // Общая задача «меньше зевков» — только если нет ни фазы, ни конкретной привычки.
  const habit = motifTask(main) ?? (phase ? null : blundersTask(main));
  return [phase, habit].filter((t): t is PlanTask => t !== null);
}

function phaseTask(main: MistakeSection): PlanTask | null {
  const weak = main.phases.find((p) => p.phase === main.weakPhase);
  if (weak) {
    const moves = main.phases.reduce((n, p) => n + p.moves, 0);
    const errors = main.phases.reduce((n, p) => n + p.errors, 0);
    return {
      kind: 'phase',
      timeClass: main.timeClass,
      phase: weak.phase,
      errors: weak.errors,
      moves: weak.moves,
      ratio: errors > 0 ? weak.rate / (errors / moves) : 1,
      games: main.analyzedGames,
      examples: refsOf(main, weak.phase),
    };
  }
  return null;
}

function blundersTask(main: MistakeSection): PlanTask | null {
  if (main.perGame.blunder < BLUNDERS_TASK_MIN) return null;
  return {
    kind: 'blunders',
    timeClass: main.timeClass,
    perGame: main.perGame.blunder,
    games: main.analyzedGames,
    examples: refsOf(main),
  };
}

/** Дебюты: самые заметные провалы — сильный отрыв от обычного и побольше партий. */
function openingTasks(report: RepertoireReport): PlanTask[] {
  const candidates = report.sections.flatMap((s) =>
    s.weaknesses.map((w) => ({
      task: {
        kind: 'opening' as const,
        timeClass: s.timeClass,
        color: s.color,
        name: w.name,
        moves: w.moves,
        byPlayer: w.byPlayer,
        games: w.stats.games,
        score: w.stats.score,
        baseline: w.baseline,
        examples: w.stats.examples,
      },
      priority: (w.baseline - w.adjustedScore) * Math.sqrt(w.stats.games),
    })),
  );
  candidates.sort((a, b) => b.priority - a.priority);
  return candidates.slice(0, MAX_OPENING_TASKS).map((c) => c.task);
}

/**
 * План на неделю из готовых отчётов «Моей игры»: 3–4 задачи по самым заметным слабостям
 * (фаза и привычка в ошибках → время → подарки соперника → дебют → тильт) и ежедневное повторение своих позиций. У каждой задачи — данные
 * и партии-доказательства; где данных мало, задачи нет.
 */
export function buildWeeklyPlan(
  mistakes: MistakeReport,
  repertoire: RepertoireReport,
  tilt: TiltReport,
  time: TimeReport = { totalGames: 0, gamesWithClocks: 0, sections: [] },
  /** Подарки соперника (giftTask) — после часов, раньше дебюта. */
  gift: GiftTask | null = null,
): WeeklyPlan {
  const tasks: PlanTask[] = [];
  tasks.push(...mistakeTasks(mistakes));
  // На уровне 1000–1800 цейтнот стоит очков чаще, чем дебютная теория, — поэтому раньше дебюта.
  const clock = timeTask(time);
  if (clock) tasks.push(clock);
  // Упущенная ошибка соперника — очки, которые он уже отдал: важнее дебютной линии.
  if (gift) tasks.push(gift);
  tasks.push(...openingTasks(repertoire));
  if (tilt.tilts) {
    tasks.push({
      kind: 'tilt',
      afterLoss: tilt.afterLoss.score,
      baseline: tilt.baseline,
      games: tilt.afterLoss.games,
      examples: tilt.afterLoss.examples,
    });
  }
  tasks.splice(MAX_PLAN_TASKS - 1);
  if (mistakes.analyzedGames > 0) tasks.push({ kind: 'daily' });
  return { tasks, analyzedGames: mistakes.analyzedGames };
}
