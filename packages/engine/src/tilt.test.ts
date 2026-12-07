import { describe, expect, it } from 'vitest';
import type { Game } from './game';
import { HERO, makeGame, NOW } from './testing';
import { analyzeTilt, SESSION_GAP_MS, TILT_MIN_GAMES } from './tilt';

const MINUTE = 60 * 1000;

/** Партии подряд с интервалом в 10 минут; 'w' — hero выиграл, 'l' — проиграл, 'd' — ничья. */
function session(results: string, start = NOW, platform: Game['platform'] = 'lichess'): Game[] {
  const winner = { w: 'white', l: 'black', d: 'draw' } as const;
  return [...results].map((r, i) =>
    makeGame({
      platform,
      playedAt: start + i * 10 * MINUTE,
      winner: winner[r as keyof typeof winner],
    }),
  );
}

describe('analyzeTilt', () => {
  it('замечает провал после поражений', () => {
    // После каждой победы — победа, после каждого поражения — поражение.
    const games = [
      ...session('wwwwwwwwwwww'),
      ...session('llllllllllll', NOW + 10 * SESSION_GAP_MS),
    ];
    const tilt = analyzeTilt(games, HERO, NOW);
    expect(tilt.afterLoss).toMatchObject({ games: 11, losses: 11 });
    expect(tilt.afterWin).toMatchObject({ games: 11, wins: 11 });
    expect(tilt.insufficientData).toBe(false);
    expect(tilt.tilts).toBe(true);
  });

  it('не связывает партии из разных сессий', () => {
    const games = [
      ...session('l'),
      ...session('w', NOW + 2 * SESSION_GAP_MS),
      ...session('l', NOW + 4 * SESSION_GAP_MS),
    ];
    const tilt = analyzeTilt(games, HERO, NOW);
    expect(tilt.afterLoss.games).toBe(0);
    expect(tilt.afterWin.games).toBe(0);
  });

  it('не смешивает платформы и пропускает ничьи', () => {
    const games = [...session('ld'), ...session('w', NOW + 5 * MINUTE, 'chesscom')];
    const tilt = analyzeTilt(games, HERO, NOW);
    expect(tilt.afterLoss).toMatchObject({ games: 1, draws: 1 });
    expect(tilt.afterWin.games).toBe(0);
  });

  it('мало партий после поражения — недостаточно данных', () => {
    const tilt = analyzeTilt(session('l'.repeat(TILT_MIN_GAMES)), HERO, NOW);
    expect(tilt.afterLoss.games).toBe(TILT_MIN_GAMES - 1);
    expect(tilt).toMatchObject({ insufficientData: true, tilts: false });
  });

  it('ровная игра после поражений — не тильт', () => {
    const tilt = analyzeTilt(session('lwlwlwlwlwlwlwlwlwlwlwlw'), HERO, NOW);
    expect(tilt.afterLoss.games).toBeGreaterThanOrEqual(TILT_MIN_GAMES);
    expect(tilt.tilts).toBe(false);
  });
});
