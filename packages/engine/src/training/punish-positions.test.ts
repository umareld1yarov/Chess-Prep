import { describe, expect, it } from 'vitest';
import type { MoveEval } from '../game';
import { HERO, makeGame } from '../testing';
import { punishPositions } from './punish-positions';

// Соперник (hero) белыми: 3. Qxe5+?? — ферзь под конём. Первая партия — наказали 3... Nxe5,
// вторая — упустили 3... Be7, лучшим был Nxe5.
const MOVES = ['e4', 'e5', 'Qh5', 'Nc6', 'Qxe5+', 'Nxe5'];
const EVALS: MoveEval[] = [
  { cp: 30 },
  { cp: 30 },
  { cp: 0 },
  { cp: 50 },
  { cp: -900 },
  { cp: -900 },
];
const MISSED = ['e4', 'e5', 'Qh5', 'Nc6', 'Qxe5+', 'Be7'];
const MISSED_EVALS: MoveEval[] = [
  { cp: 30 },
  { cp: 30 },
  { cp: 0 },
  { cp: 50 },
  { cp: -900 },
  { cp: 100, best: 'c6e5', line: ['Nxe5', 'd4'] },
];

describe('punishPositions', () => {
  it('позиция после его зевка: ходите вы, ответ — как наказать', () => {
    const set = punishPositions([makeGame({ moves: MOVES, evals: EVALS })], HERO);
    expect(set.total).toBe(1);
    expect(set.positions[0]).toMatchObject({
      color: 'black',
      moveNumber: 3,
      bestSan: 'Nxe5',
      bestUci: 'c6e5',
      gift: { san: 'Qxe5+' },
      punish: { san: 'Qxe5+', punished: true },
      lastMove: 'h5e5',
    });
  });

  it('упустили — решение из оценки следующего хода', () => {
    const set = punishPositions([makeGame({ moves: MISSED, evals: MISSED_EVALS })], HERO);
    expect(set.positions[0]).toMatchObject({
      playedSan: 'Be7',
      bestSan: 'Nxe5',
      line: ['Nxe5', 'd4'],
      punish: { punished: false },
    });
  });

  it('одна позиция из разных партий — один раз; партии без оценок не дают позиций', () => {
    const games = [
      makeGame({ moves: MOVES, evals: EVALS, playedAt: 2 }),
      makeGame({ moves: MOVES, evals: EVALS, playedAt: 1 }),
      makeGame({ moves: MOVES }),
    ];
    expect(punishPositions(games, HERO).positions).toHaveLength(1);
  });

  it('он упустил свой перевес, но позиция равная — не задача «наказать»', () => {
    const evals: MoveEval[] = [
      { cp: 30 },
      { cp: 300 },
      { cp: 20 },
      { cp: 20 },
      { cp: 20 },
      { cp: 20 },
    ];
    expect(punishPositions([makeGame({ moves: MOVES, evals })], HERO).total).toBe(0);
  });
});
