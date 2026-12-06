import { describe, expect, it } from 'vitest';
import { outcomeFor, playerColor } from './player';
import { makeGame } from './testing';

describe('playerColor', () => {
  it('находит цвет без учёта регистра ника', () => {
    const game = makeGame({ black: { username: 'Hero' }, white: { username: 'x' } });
    expect(playerColor(game, [{ platform: 'lichess', username: 'hERO' }])).toBe('black');
  });

  it('учитывает платформу аккаунта', () => {
    const game = makeGame();
    expect(playerColor(game, [{ platform: 'chesscom', username: 'hero' }])).toBeNull();
  });

  it('объединяет аккаунты разных платформ', () => {
    const accounts = [
      { platform: 'lichess' as const, username: 'hero' },
      { platform: 'chesscom' as const, username: 'hero_cc' },
    ];
    const game = makeGame({ platform: 'chesscom', black: { username: 'hero_cc' } });
    expect(playerColor(game, accounts)).toBe('black');
  });
});

describe('outcomeFor', () => {
  it('считает результат с точки зрения цвета', () => {
    const game = makeGame({ winner: 'black' });
    expect(outcomeFor(game, 'black')).toBe('win');
    expect(outcomeFor(game, 'white')).toBe('loss');
    expect(outcomeFor(makeGame({ winner: 'draw' }), 'white')).toBe('draw');
  });
});
