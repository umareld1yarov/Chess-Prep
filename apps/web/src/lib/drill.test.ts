import { describe, expect, it } from 'vitest';
import type { Game } from '@chess-prep/engine';
import {
  drillHref,
  drillSections,
  opponentRating,
  parseDrillParams,
  pickSection,
  withMe,
} from './drill';

const OPP = [{ platform: 'lichess' as const, username: 'villain' }];
let n = 0;
const game = (timeClass: Game['timeClass'], oppWhite: boolean): Game => ({
  id: `g${++n}`,
  platform: 'lichess',
  url: '',
  playedAt: 0,
  timeClass,
  timeControl: '600+0',
  rated: true,
  white: { username: oppWhite ? 'villain' : 'x' },
  black: { username: oppWhite ? 'x' : 'villain' },
  winner: 'draw',
  moves: ['e4'],
});

describe('drillSections', () => {
  const games = [
    ...Array.from({ length: 5 }, () => game('rapid', true)),
    ...Array.from({ length: 3 }, () => game('blitz', false)),
    game('bullet', true),
  ];
  const sections = drillSections(games, OPP);

  it('ваш цвет — противоположный цвету соперника, мало партий — пропуск', () => {
    expect(sections).toEqual([
      { timeClass: 'blitz', myColor: 'white', games: 3 },
      { timeClass: 'rapid', myColor: 'black', games: 5 },
    ]);
  });

  it('берёт выбранный, иначе самый частый', () => {
    expect(pickSection(sections, { timeClass: 'blitz', myColor: 'white' })?.games).toBe(3);
    expect(pickSection(sections, {})?.timeClass).toBe('rapid');
    expect(pickSection(sections, { timeClass: 'blitz', myColor: 'black' })?.myColor).toBe('white');
    expect(pickSection([], {})).toBeUndefined();
  });
});

describe('parseDrillParams и drillHref', () => {
  it('разбирает только известные значения', () => {
    expect(parseDrillParams({ tc: 'rapid', color: 'black' })).toEqual({
      timeClass: 'rapid',
      myColor: 'black',
      mode: 'drill',
    });
    expect(parseDrillParams({ mode: 'game' }).mode).toBe('game');
    expect(parseDrillParams({ tc: 'x', color: ['white'] })).toEqual({
      myColor: 'white',
      mode: 'drill',
    });
  });

  it('собирает адрес', () => {
    expect(drillHref({ lichess: 'villain' }, { timeClass: 'blitz', myColor: 'white' })).toBe(
      '/vs/drill?lichess=villain&tc=blitz&color=white',
    );
    expect(drillHref({ lichess: 'villain' }, undefined, 'game')).toBe(
      '/vs/drill?lichess=villain&mode=game',
    );
  });
});

describe('opponentRating', () => {
  it('последняя партия в этом контроле, любым цветом', () => {
    const a = { ...game('rapid', false), black: { username: 'villain', rating: 1410 } };
    const b = { ...game('rapid', true), white: { username: 'villain', rating: 1380 } };
    expect(opponentRating([game('blitz', true), a, b], OPP, 'rapid')).toBe(1410);
    expect(opponentRating([], OPP, 'rapid')).toBeUndefined();
  });
});

describe('withMe', () => {
  it('ваши ники гостем остаются в ссылке прогона с приставкой me_', () => {
    const query = withMe({ chesscom: 'villain' }, { chesscom: 'hero' });
    expect(drillHref(query)).toBe('/vs/drill?chesscom=villain&me_chesscom=hero');
    expect(withMe({ lichess: 'villain' })).toEqual({ lichess: 'villain' });
  });
});
