import { describe, expect, it } from 'vitest';
import { fetchPlayerGames } from './fetch-player-games';
import { json, mockFetch } from './testing';

describe('fetchPlayerGames', () => {
  it('возвращает партии доступных аккаунтов и ошибки остальных', async () => {
    const fetchFn = mockFetch({
      'https://api.chess.com/pub/player/hero/games/archives': json({ archives: [] }),
    });
    const result = await fetchPlayerGames(
      [
        { platform: 'chesscom', username: 'hero' },
        { platform: 'lichess', username: 'ghost' },
      ],
      { max: 10, fetchFn },
    );
    expect(result.games).toEqual([]);
    expect(result.errors).toEqual([
      {
        account: { platform: 'lichess', username: 'ghost' },
        message: 'Игрок «ghost» не найден на Lichess',
      },
    ]);
  });
});
