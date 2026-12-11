import type { MatchupSection, PlanItem } from '@chess-prep/engine';
import { figurine } from './figurine';
import { formatLine, percent } from './format';
import { openingNameRu } from './opening-names';

/** Пункт плана одной строкой: что делать и цифра рядом. */
export interface PrepLine {
  text: string;
  stat: string;
  tone: 'good' | 'bad';
}

/** Ожидаемая линия встречи короче: первые 8 полуходов — дальше уже не дебют на память. */
const LINE_PLIES = 8;
/** Пунктов на цвет: больше — снова отчёт, а не план. */
const MAX_LINES = 2;

export function expectedMoves(section: MatchupSection): string | null {
  const moves = section.line.moves.slice(0, LINE_PLIES).map((m) => m.san);
  return moves.length > 0 ? figurine(formatLine(moves)) : null;
}

function lineOf(item: PlanItem): PrepLine | null {
  switch (item.kind) {
    case 'steer': {
      const w = item.weakness;
      const where =
        w.kind === 'line' ? figurine(formatLine(w.moves)) : `«${openingNameRu(w.name ?? '')}»`;
      return {
        text: `Ведите в ${where}`,
        stat: `он ${percent(w.stats.score)}, обычно ${percent(w.baseline)}`,
        tone: 'good',
      };
    }
    case 'favorable':
    case 'risky': {
      const m = item.meeting;
      const name = openingNameRu(m.name);
      return {
        text: item.kind === 'favorable' ? `${name} — ваша зона` : `${name} — осторожно`,
        stat: `вы ${percent(m.me.score)} · он ${percent(m.opponent.score)}`,
        tone: item.kind === 'favorable' ? 'good' : 'bad',
      };
    }
    case 'prepare':
      // Ожидаемая линия уже показана отдельно.
      return null;
  }
}

/** До двух пунктов плана на цвет: куда вести и где осторожно. */
export function prepLines(section: MatchupSection): PrepLine[] {
  return section.plan.flatMap((item) => lineOf(item) ?? []).slice(0, MAX_LINES);
}
