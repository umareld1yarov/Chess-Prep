import { describe, expect, it } from 'vitest';
import type { Mistake } from '../mistakes/find-mistakes';
import type { MotifStat } from '../mistakes/motif-stats';
import type { MistakeSection } from '../mistakes/report';
import type { MotifType } from '../mistakes/motif';
import { motifTask } from './motif-task';

const example = (gameId: string) => ({ gameId, url: `u/${gameId}`, playedAt: 1 }) as Mistake;

const stat = (type: MotifType, count: number, share: number, games: string[]): MotifStat => ({
  type,
  count,
  ignored: 1,
  share,
  examples: games.map(example),
});

const section = (motifs: MotifStat[]) =>
  ({ timeClass: 'rapid', analyzedGames: 30, motifs }) as unknown as MistakeSection;

describe('motifTask', () => {
  it('тема главной привычки: все типы темы вместе, примеры — по одному на партию', () => {
    const task = motifTask(
      section([
        stat('hanging', 6, 0.3, ['a', 'b']),
        stat('fork', 3, 0.15, ['c']),
        stat('missed-capture', 2, 0.1, ['b', 'd']),
      ]),
    );
    expect(task).toMatchObject({
      kind: 'motif',
      group: 'hanging',
      count: 8,
      errors: 20,
      ignored: 2,
      games: 30,
    });
    expect(task?.examples.map((e) => e.id)).toEqual(['a', 'b', 'd']);
  });

  it('у главной привычки нет темы тренировки — задачи нет', () => {
    expect(motifTask(section([stat('bad-trade', 6, 0.5, ['a'])]))).toBeNull();
    expect(motifTask(section([stat('hanging', 2, 0.5, ['a'])]))).toBeNull();
  });
});
