import { describe, expect, it } from 'vitest';
import { makeGame } from '../testing';
import { punishChecks } from './punish';

describe('punishChecks', () => {
  // 1.e4 e5 2.Nf3 Qh4?? (ферзь под боем коня) 3.Nxh4 — наказали; 3.d3 — упустили.
  const moves = ['e4', 'e5', 'Nf3', 'Qh4'];

  it('ответ удержал подарок — наказали', () => {
    const game = makeGame({
      moves: [...moves, 'Nxh4'],
      evals: [{ cp: 30 }, { cp: 30 }, { cp: 30 }, { cp: 900 }, { cp: 880 }],
    });
    expect(punishChecks(game, 'white', [3])).toEqual([
      { ply: 3, replySan: 'Nxh4', punished: true },
    ]);
  });

  it('упустили — и чем надо было', () => {
    const game = makeGame({
      moves: [...moves, 'd3'],
      evals: [{ cp: 30 }, { cp: 30 }, { cp: 30 }, { cp: 900 }, { cp: 20, best: 'f3h4' }],
    });
    expect(punishChecks(game, 'white', [3])).toEqual([
      { ply: 3, replySan: 'd3', punished: false, bestSan: 'Nxh4' },
    ]);
  });

  it('ошибка последним ходом — без ответа', () => {
    const game = makeGame({ moves, evals: [{ cp: 30 }, { cp: 30 }, { cp: 30 }, { cp: 900 }] });
    expect(punishChecks(game, 'white', [3])).toEqual([]);
  });

  it('нет оценки после ответа — разбор оборван, не судим; мат без оценки — наказали', () => {
    const cut = makeGame({
      moves: [...moves, 'd3'],
      evals: [{ cp: 30 }, { cp: 30 }, { cp: 30 }, { cp: 900 }],
    });
    expect(punishChecks(cut, 'white', [3])).toEqual([]);
    // 1.f3 e5 2.g4?? Qh4# — мат: оценки после нет.
    const mate = makeGame({
      moves: ['f3', 'e5', 'g4', 'Qh4#'],
      evals: [{ cp: -50 }, { cp: -40 }, { mate: -1 }],
    });
    expect(punishChecks(mate, 'black', [2])).toEqual([
      { ply: 2, replySan: 'Qh4#', punished: true },
    ]);
  });

  it('невозможный ход в записи — дальше не проверяем, без падения', () => {
    const game = makeGame({
      moves: [...moves, 'Ke5'],
      evals: [{ cp: 30 }, { cp: 30 }, { cp: 30 }, { cp: 900 }, { cp: 880 }],
    });
    expect(punishChecks(game, 'white', [3])).toEqual([]);
  });
});
