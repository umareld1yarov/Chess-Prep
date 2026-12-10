import { describe, expect, it } from 'vitest';
import type { Mistake } from './find-mistakes';
import type { MistakeKind } from './judgement';
import type { MotifType } from './motif';
import { mainMotif, motifStats } from './motif-stats';

let n = 0;
function mistake(
  type: MotifType,
  loss = 0.4,
  gameId?: string,
  kind: MistakeKind = 'blunder',
): Mistake {
  n += 1;
  return {
    gameId: gameId ?? `g${n}`,
    url: '',
    playedAt: 0,
    timeClass: 'rapid',
    ply: 10,
    moveNumber: 6,
    color: 'white',
    san: 'Nf3',
    kind,
    loss,
    phase: 'middlegame',
    fenBefore: '',
    evalBefore: { cp: 0 },
    evalAfter: { cp: -300 },
    motif: { type },
  };
}
const byLoss = (m: Mistake) => m.loss;

describe('motifStats', () => {
  it('без неточностей и «other», по убыванию, доля — от всех ошибок', () => {
    const stats = motifStats(
      [
        mistake('hanging'),
        mistake('hanging'),
        mistake('fork'),
        mistake('other'),
        mistake('hanging', 0.1, undefined, 'inaccuracy'),
      ],
      byLoss,
    );
    expect(stats.map((s) => [s.type, s.count])).toEqual([
      ['hanging', 2],
      ['fork', 1],
    ]);
    expect(stats[0]?.share).toBe(0.5);
  });

  it('примеры — самые дорогие, по одному на партию', () => {
    const stats = motifStats(
      [mistake('pin', 0.3, 'a'), mistake('pin', 0.9, 'a'), mistake('pin', 0.5, 'b')],
      byLoss,
    );
    expect(stats[0]?.examples.map((m) => [m.gameId, m.loss])).toEqual([
      ['a', 0.9],
      ['b', 0.5],
    ]);
  });

  it('пусто — пусто', () => {
    expect(motifStats([], byLoss)).toEqual([]);
  });
});

describe('mainMotif', () => {
  const many = (type: MotifType, count: number) =>
    Array.from({ length: count }, () => mistake(type));

  it('главная — от 4 случаев и 30% названных', () => {
    const stats = motifStats(
      [...many('hanging', 4), ...many('fork', 3), ...many('other', 20)],
      byLoss,
    );
    expect(mainMotif(stats)?.type).toBe('hanging');
  });

  it('3 случая — мало; 4 из 15 названных — меньше 30%', () => {
    expect(mainMotif(motifStats(many('hanging', 3), byLoss))).toBeNull();
    const spread = [
      ...many('hanging', 4),
      ...many('fork', 4),
      ...many('pin', 4),
      ...many('bad-trade', 3),
    ];
    expect(mainMotif(motifStats(spread, byLoss))).toBeNull();
  });
});
