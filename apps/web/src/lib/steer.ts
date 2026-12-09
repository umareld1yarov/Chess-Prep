import type { Color, OpeningWeakness, RepertoireReport, TimeClass } from '@chess-prep/engine';

const MAX_ROWS = 4;

export interface Spot {
  color: Color;
  timeClass: TimeClass;
  w: OpeningWeakness;
}

/** Слабые линии из всех секций с достаточными данными: сильнее провал — выше. */
export function spots(report: RepertoireReport): Spot[] {
  return report.sections
    .filter((s) => !s.insufficientData)
    .flatMap((s) => s.weaknesses.map((w) => ({ color: s.color, timeClass: s.timeClass, w })))
    .sort((a, b) => b.w.baseline - b.w.adjustedScore - (a.w.baseline - a.w.adjustedScore))
    .slice(0, MAX_ROWS);
}
