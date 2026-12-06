import type { Game } from './game';

let counter = 0;

/** Фабрика партий для тестов. По умолчанию игрок "hero" играет белыми на Lichess. */
export function makeGame(overrides: Partial<Game> = {}): Game {
  counter += 1;
  const id = overrides.id ?? `g${counter}`;
  return {
    id,
    platform: 'lichess',
    url: `https://lichess.org/${id}`,
    playedAt: Date.UTC(2026, 0, 1),
    timeClass: 'blitz',
    timeControl: '180+2',
    rated: true,
    white: { username: 'hero', rating: 2000 },
    black: { username: 'villain', rating: 2000 },
    winner: 'white',
    moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5'],
    opening: { eco: 'C60', name: 'Ruy Lopez' },
    ...overrides,
  };
}

export const NOW = Date.UTC(2026, 0, 1);
export const HERO = [{ platform: 'lichess' as const, username: 'hero' }];
