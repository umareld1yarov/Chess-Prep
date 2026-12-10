import type { MistakeKind } from '../mistakes/judgement';

/** Ход обычной линии: сколько партий его сыграли и чей он. */
export interface LinePly {
  san: string;
  /** Партий, дошедших до этого хода по линии. */
  games: number;
  /** Ход самого игрока (иначе — соперника). */
  mine: boolean;
  /** Свой ход, который движок в разобранных партиях часто считает неудачным. */
  weak?: WeakMove;
}

export interface WeakMove {
  /** В скольких разобранных партиях по линии ход заметно уступал лучшему. */
  times: number;
  /** Разобранных партий, дошедших до этого хода по линии. */
  analyzed: number;
  /** Средняя потеря шансов этим ходом в них, 0..2. */
  meanLoss: number;
  /** Самый частый лучший ход движка вместо него. */
  best: string | null;
  /** Худшая оценка хода в этих партиях; null — каждый раз слабее лучшего, но меньше неточности. */
  worst: MistakeKind | null;
}

/** Дальше дебют уже не дебют. */
export const LINE_MAX_PLY = 16;
/** Линия идёт, пока её держат хотя бы столько партий. */
const LINE_MIN_GAMES = 2;

/**
 * Обычная линия игрока в дебюте: на каждом полуходе — самый частый ход среди партий, всё
 * ещё идущих по линии; кончается, где партии расходятся (меньше 2 на следующем ходу).
 */
export function typicalLine(
  lines: readonly (readonly string[])[],
  myColor: 'white' | 'black',
): LinePly[] {
  const line: LinePly[] = [];
  let current = lines;
  for (let ply = 0; ply < LINE_MAX_PLY; ply++) {
    const counts = new Map<string, number>();
    for (const moves of current) {
      const san = moves[ply];
      if (san) counts.set(san, (counts.get(san) ?? 0) + 1);
    }
    const best = [...counts.entries()].sort((a, b) => b[1] - a[1])[0];
    if (!best || best[1] < LINE_MIN_GAMES) break;
    const [san, games] = best;
    line.push({ san, games, mine: (ply % 2 === 0) === (myColor === 'white') });
    current = current.filter((moves) => moves[ply] === san);
  }
  return line;
}
