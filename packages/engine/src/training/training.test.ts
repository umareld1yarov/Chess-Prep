import { describe, expect, it } from 'vitest';
import type { MoveEval } from '../game';
import { makeGame, NOW } from '../testing';
import { lineFrom, trainingPositions } from './positions';
import { buildSession, reviewCard, type CardState } from './spaced-repetition';

// 1. e4 e5 2. Bc4 Nc6 3. Qh5 Nf6?? 4. Qxf7# — hero играет чёрными и зевает мат.
const EVALS: MoveEval[] = [
  { cp: 30 },
  { cp: 30 },
  { cp: 20 },
  { cp: 30 },
  { cp: 20 },
  { mate: 1, best: 'd8e7', line: ['Qe7', 'Qxe5', 'Nxe5', 'Zz9'] },
];
const mated = (id: string, playedAt = NOW) =>
  makeGame({
    id,
    playedAt,
    moves: ['e4', 'e5', 'Bc4', 'Nc6', 'Qh5', 'Nf6', 'Qxf7#'],
    evals: EVALS,
    white: { username: 'villain' },
    black: { username: 'hero' },
  });
const HERO = [{ platform: 'lichess' as const, username: 'hero' }];
const DAY = 24 * 60 * 60 * 1000;

describe('trainingPositions', () => {
  it('берёт ошибку с лучшим ходом и убирает повторы одной позиции', () => {
    const positions = trainingPositions([mated('a', NOW - DAY), mated('b')], HERO);
    expect(positions).toHaveLength(1);
    expect(positions[0]).toMatchObject({
      id: 'lichess:b:5',
      color: 'black',
      playedSan: 'Nf6',
      bestSan: 'Qe7',
      bestUci: 'd8e7',
      kind: 'blunder',
      // Невозможный ход в конце линии отрезан.
      // Невозможный ход в линии движка отрезается при показе (legalPrefix), не здесь.
      line: ['Qe7', 'Qxe5', 'Nxe5', 'Zz9'],
    });
  });

  it('у соперника в этой партии тренироваться нечему', () => {
    const villain = [{ platform: 'lichess' as const, username: 'villain' }];
    expect(trainingPositions([mated('a')], villain)).toEqual([]);
  });

  it('ход сразу после серьёзной ошибки соперника — упущенный подарок', () => {
    // 1. e4 e5?? 2. Nf3? (лучше Bc4) Nc6 3. Bb5?? — подарок только перед 2. Nf3.
    const game = makeGame({
      id: 'gift',
      moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'a6', 'Ba4'],
      evals: [
        { cp: 30 },
        { cp: 300 },
        { cp: 20, best: 'f1c4' },
        { cp: 20 },
        { cp: -300, best: 'b5a4' },
        { cp: 300 },
        { cp: 300 },
      ],
    });
    const byPly = new Map(trainingPositions([game], HERO).map((p) => [p.id.split(':')[2], p]));
    expect(byPly.get('2')?.gift).toEqual({ san: 'e5' });
    expect(byPly.get('4')?.gift).toBeUndefined();
    // Последний ход соперника — для подсветки: перед 2. Nf3 это 1... e5.
    expect(byPly.get('2')?.lastMove).toBe('e7e5');
  });
});

describe('lineFrom', () => {
  it('линия не с лучшего хода — показываем только лучший ход; длинная — обрезана', () => {
    expect(lineFrom('e4', ['d4', 'd5'])).toEqual(['e4']);
    expect(lineFrom('e4', undefined)).toEqual(['e4']);
    expect(lineFrom('e4', ['e4', 'e5', 'Nf3'])).toEqual(['e4', 'e5', 'Nf3']);
    expect(lineFrom('e4', ['e4', ...Array<string>(20).fill('x')])).toHaveLength(10);
  });
});

describe('reviewCard', () => {
  it('верные ответы растягивают интервал, ошибка возвращает позицию скоро', () => {
    const first = reviewCard(null, true, NOW);
    expect(first).toMatchObject({ reps: 1, intervalDays: 1, dueAt: NOW + DAY });
    const second = reviewCard(first, true, NOW);
    expect(second.intervalDays).toBe(3);
    const third = reviewCard(second, true, NOW);
    expect(third.intervalDays).toBe(8);
    const failed = reviewCard(third, false, NOW);
    expect(failed).toMatchObject({ reps: 0, intervalDays: 0, lapses: 1 });
    // Не решил — завтра (в этой же сессии позицию повторяет сама сессия, без записи).
    expect(failed.dueAt - NOW).toBe(DAY);
  });
});

describe('buildSession', () => {
  const positions = trainingPositions(
    ['a', 'b', 'c'].map((id, i) =>
      makeGame({
        ...mated(id),
        // Разные позиции: перед зевком чёрные сделали разный второй ход.
        moves: ['e4', 'e5', 'Bc4', ['Nc6', 'a6', 'h6'][i] ?? 'Nc6', 'Qh5', 'Nf6', 'Qxf7#'],
      }),
    ),
    HERO,
  );

  it('сначала повторение, потом новые; ещё не пора — не показываем', () => {
    const [p1, p2] = positions.map((p) => p.id);
    const cards = new Map<string, CardState>([
      [p1 ?? '', { reps: 1, intervalDays: 1, dueAt: NOW - 1, lapses: 0 }],
      [p2 ?? '', { reps: 3, intervalDays: 8, dueAt: NOW + DAY, lapses: 0 }],
    ]);
    const session = buildSession(positions, cards, NOW);
    expect(session.items.map((p) => p.id)).toEqual([p1, positions[2]?.id]);
    expect(session).toMatchObject({ due: 1, fresh: 1, total: 3, learned: 1, nextDueAt: NOW + DAY });
  });
});
