import { describe, expect, it } from 'vitest';
import { mapChessComProfile } from './chesscom';
import { fetchPlayerProfile } from './fetch-profile';
import { mapLichessUser } from './lichess';

const LICHESS_USER = {
  username: 'Hero',
  title: 'FM',
  createdAt: 1290415680000,
  url: 'https://lichess.org/@/Hero',
  profile: { flag: 'KG' },
  perfs: {
    bullet: { games: 0, rating: 1500, rd: 500, prog: 0, prov: true },
    blitz: { games: 120, rating: 1759, rd: 45, prog: -4 },
    rapid: { games: 9, rating: 1838, rd: 168, prog: 36, prov: true },
    chess960: { games: 3, rating: 1551, rd: 273, prog: 61 },
    puzzle: { games: 60, rating: 1894, rd: 74, prog: 0 },
    storm: { runs: 4, score: 33 },
  },
};

const CHESSCOM_PLAYER = {
  avatar: 'https://images.chesscomfiles.com/a.jpg',
  url: 'https://www.chess.com/member/HeroCom',
  username: 'herocom',
  country: 'https://api.chess.com/pub/country/KG',
  joined: 1788113819,
};

const CHESSCOM_STATS = {
  chess_rapid: {
    last: { rating: 1289, date: 1, rd: 30 },
    best: { rating: 1391, date: 1, game: 'x' },
    record: { win: 232, loss: 199, draw: 8 },
  },
  chess_blitz: { last: { rating: 998, date: 1, rd: 44 }, record: { win: 1, loss: 2, draw: 0 } },
  fide: 0,
  tactics: { highest: { rating: 1646, date: 1 }, lowest: { rating: 400, date: 1 } },
  puzzle_rush: {},
};

describe('профиль Lichess', () => {
  it('рейтинги по контролям без пустых и вариантов, задачи, страна', () => {
    expect(mapLichessUser(LICHESS_USER)).toEqual({
      platform: 'lichess',
      username: 'Hero',
      url: 'https://lichess.org/@/Hero',
      title: 'FM',
      country: 'KG',
      joinedAt: 1290415680000,
      ratings: [
        { timeClass: 'blitz', rating: 1759, games: 120, progress: -4 },
        { timeClass: 'rapid', rating: 1838, games: 9, progress: 36, provisional: true },
      ],
      puzzles: 1894,
    });
  });
});

describe('профиль Chess.com', () => {
  it('рейтинги, лучший рейтинг, счёт, тактика, страна из ссылки', () => {
    expect(mapChessComProfile(CHESSCOM_PLAYER, CHESSCOM_STATS)).toEqual({
      platform: 'chesscom',
      username: 'HeroCom',
      url: 'https://www.chess.com/member/HeroCom',
      avatar: 'https://images.chesscomfiles.com/a.jpg',
      country: 'KG',
      joinedAt: 1788113819000,
      ratings: [
        { timeClass: 'blitz', rating: 998, games: 3, record: { win: 1, loss: 2, draw: 0 } },
        {
          timeClass: 'rapid',
          rating: 1289,
          games: 439,
          best: 1391,
          record: { win: 232, loss: 199, draw: 8 },
        },
      ],
      puzzles: 1646,
    });
  });

  it('запрашивает профиль и статистику по очереди', async () => {
    const urls: string[] = [];
    const fetchFn = (async (url: string) => {
      urls.push(url);
      const body = url.endsWith('/stats') ? CHESSCOM_STATS : CHESSCOM_PLAYER;
      return new Response(JSON.stringify(body), { status: 200 });
    }) as typeof fetch;
    const profile = await fetchPlayerProfile(
      { platform: 'chesscom', username: 'HeroCom' },
      { fetchFn },
    );
    expect(urls).toEqual([
      'https://api.chess.com/pub/player/herocom',
      'https://api.chess.com/pub/player/herocom/stats',
    ]);
    expect(profile.ratings).toHaveLength(2);
  });
});
