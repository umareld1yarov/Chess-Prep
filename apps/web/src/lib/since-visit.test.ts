import type { VisitGame } from '@chess-prep/engine';
import { describe, expect, it } from 'vitest';
import { sinceVisitParts } from './since-visit';

const game = (playedAt: number, over: Partial<VisitGame> = {}): VisitGame => ({
  playedAt,
  outcome: 'win',
  moves: 40,
  blunders: 1,
  habits: [],
  ...over,
});

// До прошлого входа (t = 100): 10 партий по 40 ходов и 1 зевку — 2,5 на 100 ходов.
const base = Array.from({ length: 10 }, (_, i) => game(i));

describe('sinceVisitParts', () => {
  it('первый заход или нет новых партий — строки нет', () => {
    expect(sinceVisitParts(base, null)).toBeNull();
    expect(sinceVisitParts(base, 100)).toBeNull();
  });

  it('все свежие партии новые — «40+», счёт по последним 40', () => {
    const fresh = Array.from({ length: 40 }, (_, i) =>
      game(101 + i, { outcome: i < 10 ? 'loss' : 'win' }),
    );
    expect(sinceVisitParts(fresh, 100)?.[0]?.text).toBe('40+ новых партий, последние 40: +30 −10');
    expect(sinceVisitParts(fresh.slice(0, 5), 100)?.[0]?.text).toBe('5 новых партий: +0 −5');
  });

  it('новые партии со счётом; без зевков — хорошо', () => {
    const fresh = [
      game(101, { blunders: 0 }),
      game(102, { blunders: 0, outcome: 'loss' }),
      game(103, { blunders: 0 }),
    ];
    expect(sinceVisitParts([...fresh, ...base], 100)).toEqual([
      { text: '3 новые партии: +2 −1', tone: 'neutral' },
      { text: 'без зевков', tone: 'good' },
    ]);
  });

  it('зевков заметно больше обычного; разница в пределах случайности — молчим', () => {
    const many = [game(101, { blunders: 5 }), game(102, { blunders: 4, outcome: 'draw' })];
    expect(sinceVisitParts([...many, ...base], 100)).toEqual([
      { text: '2 новые партии: +1 =1 −0', tone: 'neutral' },
      { text: 'зевков больше: 9 (обычно ~2)', tone: 'bad' },
    ]);
    expect(sinceVisitParts([game(101, { blunders: 2 }), ...base], 100)).toHaveLength(1);
  });

  it('мало ходов для сравнения или партия не разобрана — без зевков в строке', () => {
    const parts = sinceVisitParts([game(101, { moves: null, blunders: 0 }), ...base], 100);
    expect(parts).toEqual([{ text: '1 новая партия: +1 −0', tone: 'neutral' }]);
  });

  it('привычки в дебюте: сначала повторённые', () => {
    const fresh = [
      game(101, { moves: null, habits: [{ label: '3… h6', repeated: false }] }),
      game(102, {
        moves: null,
        habits: [
          { label: '3… h6', repeated: false },
          { label: '5. Ng5', repeated: true },
        ],
      }),
    ];
    expect(sinceVisitParts([...fresh, ...base], 100)?.slice(1)).toEqual([
      { text: 'снова 5. Ng5', tone: 'bad', habit: true },
      { text: '3… h6 не повторили', tone: 'good' },
    ]);
  });
});
