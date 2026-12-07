import type { Color, TimeClass } from '../game';
import { DEFAULT_TREE_OPTIONS } from '../move-tree';
import type { RepertoireReport } from '../repertoire';
import { expectedLine, type ExpectedLine } from './expected-line';
import { findMeetings, type Meeting } from './meetings';
import { buildPlan, type PlanItem } from './plan';

/** Встреча в одном контроле времени, когда вы играете цветом `myColor`. */
export interface MatchupSection {
  timeClass: TimeClass;
  myColor: Color;
  myGames: number;
  opponentGames: number;
  /** У кого-то из двоих мало партий: выводы ненадёжны. */
  insufficientData: boolean;
  line: ExpectedLine;
  meetings: Meeting[];
  plan: PlanItem[];
}

const opposite = (c: Color): Color => (c === 'white' ? 'black' : 'white');

/**
 * Сводит два отчёта по репертуару: ваш (построенный с собственными слабостями или без — неважно)
 * и соперника (слабости — с его точки зрения, то есть куда вы можете его направить).
 * Секция появляется, только если в этом контроле у вас есть партии одним цветом, а у соперника — другим.
 */
export function analyzeMatchup(
  me: RepertoireReport,
  opponent: RepertoireReport,
  maxPly = DEFAULT_TREE_OPTIONS.maxPly,
): MatchupSection[] {
  const sections: MatchupSection[] = [];
  for (const mine of me.sections) {
    const theirs = opponent.sections.find(
      (s) => s.timeClass === mine.timeClass && s.color === opposite(mine.color),
    );
    if (!theirs) continue;

    const line = expectedLine(mine.tree, theirs.tree, mine.color, mine.games, theirs.games, maxPly);
    const meetings = findMeetings(mine.openings, mine.score, theirs.openings, theirs.score);
    sections.push({
      timeClass: mine.timeClass,
      myColor: mine.color,
      myGames: mine.games,
      opponentGames: theirs.games,
      insufficientData: mine.insufficientData || theirs.insufficientData,
      line,
      meetings,
      plan: buildPlan({
        myTree: mine.tree,
        myOpenings: mine.openings,
        opponentWeaknesses: theirs.weaknesses,
        meetings,
        line,
      }),
    });
  }
  return sections;
}
