import { describe, expect, it } from 'vitest';
import type { MoveEval } from '../game';
import { HERO, makeGame } from '../testing';
import { convertTasks } from './convert-tasks';
import { analyzeMissedWins } from './missed-wins';

// 1. e4 e5 2. Nf3 Nc6 3. Bb5 — hero белыми; перед 3. Bb5 (полуход 4) было +3,8, после — −0,5.
const SLIPPED: MoveEval[] = [{ cp: 30 }, { cp: 350 }, { cp: 400 }, { cp: 380 }, { cp: -50 }];

describe('convertTasks', () => {
  it('упущенная победа — позиция перед ходом, с которого перевес ушёл', () => {
    const report = analyzeMissedWins([makeGame({ evals: SLIPPED, winner: 'draw' })], HERO);
    expect(convertTasks(report)).toMatchObject([
      {
        ply: 4,
        moveNumber: 3,
        color: 'white',
        playedSan: 'Bb5',
        result: 'draw',
        eval: { cp: 380 },
      },
    ]);
  });

  it('выигранные партии и позиции без перевеса перед ошибкой не берём', () => {
    const won = makeGame({ evals: SLIPPED, winner: 'white' });
    // Перевес ушёл раньше лучшего момента: перед ошибкой выигрыша уже не было.
    const flat = makeGame({
      evals: [{ cp: 30 }, { cp: 350 }, { cp: 100 }, { cp: 120 }, { cp: -50 }],
      winner: 'black',
    });
    const report = analyzeMissedWins([won, flat], HERO);
    expect(convertTasks(report).every((t) => t.eval.cp === undefined || t.eval.cp >= 300)).toBe(
      true,
    );
    expect(convertTasks(report).find((t) => t.gameId === won.id)).toBeUndefined();
  });

  it('не больше max, свежие первыми', () => {
    const games = [1, 2, 3].map((d) =>
      makeGame({ evals: SLIPPED, winner: 'black', playedAt: d * 1000 }),
    );
    const tasks = convertTasks(analyzeMissedWins(games, HERO), 2);
    expect(tasks.map((t) => t.playedAt)).toEqual([3000, 2000]);
  });
});
