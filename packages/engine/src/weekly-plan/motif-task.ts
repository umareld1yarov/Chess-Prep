import type { TimeClass } from '../game';
import { motifGroup, type MotifGroup } from '../mistakes/motif-group';
import { mainMotif } from '../mistakes/motif-stats';
import type { MistakeSection } from '../mistakes/report';
import { MAX_EXAMPLES, type GameRef } from '../stats';

/** Задача недели по главной привычке: «оставляете фигуры без защиты» и т. п. */
export interface MotifTask {
  kind: 'motif';
  timeClass: TimeClass;
  group: MotifGroup;
  /** Ошибок и зевков этой темы и всего ошибок и зевков. */
  count: number;
  errors: number;
  /** Из ошибок темы — угроза соперника была на доске ещё до хода. */
  ignored: number;
  games: number;
  examples: GameRef[];
}

/** Тема главной привычки в контроле `s`; null — привычки нет или для неё нет тренировки. */
export function motifTask(s: MistakeSection): MotifTask | null {
  const main = mainMotif(s.motifs);
  const group = main && motifGroup(main.type);
  if (!main || !group) return null;
  const inGroup = s.motifs.filter((m) => motifGroup(m.type) === group);
  const seen = new Set<string>();
  const examples = inGroup
    .flatMap((m) => m.examples)
    .filter((m) => !seen.has(m.gameId) && seen.add(m.gameId))
    .slice(0, MAX_EXAMPLES)
    .map((m) => ({ id: m.gameId, url: m.url, playedAt: m.playedAt }));
  return {
    kind: 'motif',
    timeClass: s.timeClass,
    group,
    count: inGroup.reduce((n, m) => n + m.count, 0),
    errors: Math.round(main.count / main.share),
    ignored: inGroup.reduce((n, m) => n + m.ignored, 0),
    games: s.analyzedGames,
    examples,
  };
}
