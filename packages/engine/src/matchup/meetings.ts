import { UNKNOWN_OPENING, type OpeningStat } from '../openings';
import type { OutcomeStats } from '../stats';
import { adjustedScore } from '../weaknesses';

/**
 * favorable — тут вы играете лучше своего обычного уровня, а соперник хуже: ведите партию сюда;
 * risky — наоборот; even — без явного перевеса; unclear — мало партий у кого-то из двоих.
 */
export type MeetingVerdict = 'favorable' | 'even' | 'risky' | 'unclear';

/** Дебют, который есть в репертуаре обоих (вы — одним цветом, соперник — другим). */
export interface Meeting {
  name: string;
  me: OutcomeStats;
  opponent: OutcomeStats;
  /** Доля дебюта в репертуаре каждого с учётом свежести, 0..1. */
  myShare: number;
  opponentShare: number;
  /**
   * Насколько вы в этом дебюте выше своего среднего минус насколько соперник выше своего.
   * Сравниваем относительно своего уровня: соперники у вас двоих разные, сырые проценты несравнимы.
   */
  edge: number;
  verdict: MeetingVerdict;
}

export const MEETING_MIN_GAMES = 5;
export const MEETING_MIN_EDGE = 0.1;

const relative = (stats: OutcomeStats, baseline: number) =>
  adjustedScore(stats, baseline) - baseline;

export function findMeetings(
  myOpenings: readonly OpeningStat[],
  myBaseline: number,
  opponentOpenings: readonly OpeningStat[],
  opponentBaseline: number,
): Meeting[] {
  const meetings: Meeting[] = [];
  for (const mine of myOpenings) {
    if (mine.name === UNKNOWN_OPENING) continue;
    const theirs = opponentOpenings.find((o) => o.name === mine.name);
    if (!theirs) continue;

    const edge = relative(mine.stats, myBaseline) - relative(theirs.stats, opponentBaseline);
    const enough = Math.min(mine.stats.games, theirs.stats.games) >= MEETING_MIN_GAMES;
    const verdict: MeetingVerdict = !enough
      ? 'unclear'
      : edge >= MEETING_MIN_EDGE
        ? 'favorable'
        : edge <= -MEETING_MIN_EDGE
          ? 'risky'
          : 'even';
    meetings.push({
      name: mine.name,
      me: mine.stats,
      opponent: theirs.stats,
      myShare: mine.share,
      opponentShare: theirs.share,
      edge,
      verdict,
    });
  }
  // Сначала дебюты, которые вероятнее всего случатся в партии.
  return meetings.sort((a, b) => b.myShare * b.opponentShare - a.myShare * a.opponentShare);
}
