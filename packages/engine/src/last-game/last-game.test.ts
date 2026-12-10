import { describe, expect, it } from 'vitest';
import type { MoveEval } from '../game';
import { HERO, makeGame } from '../testing';
import { gameCurve } from './curve';
import { keyMoments } from './key-moments';
import { lastGameReview } from './last-game';
import { recentGames } from './recent';

// hero белыми: 1. e4 e5?? 2. Nf3? (упустил подарок) Nc6 3. Bb5?? a6?? 4. Ba4 (наказал).
const MOVES = ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'a6', 'Ba4'];
const EVALS: MoveEval[] = [
  { cp: 30 },
  { cp: 300 },
  { cp: 20, best: 'f1c4' },
  { cp: 20 },
  { cp: -300, best: 'b5a4' },
  { cp: 300 },
  { cp: 300 },
];

describe('keyMoments', () => {
  it('свои ошибки, упущенный подарок и наказанная ошибка соперника — по ходу партии', () => {
    const game = makeGame({ moves: MOVES, evals: EVALS });
    const moments = keyMoments(game, 'white');
    expect(moments?.map((m) => [m.kind, m.ply])).toEqual([
      ['missed-punish', 2],
      ['my-error', 4],
      ['punished', 6],
    ]);
    expect(moments?.[0]?.opponentError?.san).toBe('e5');
    expect(moments?.[2]).toMatchObject({ replySan: 'Ba4', mistake: { san: 'a6' } });
  });

  it('тот же лучший ход, упущенный два хода подряд, — один момент', () => {
    // Мат Легаля: 5. Nxe5! был и после h3, и после a3 — один и тот же упущенный удар.
    const moves = ['e4', 'e5', 'Nf3', 'd6', 'Bc4', 'Bg4', 'Nc3', 'g6', 'h3', 'a6', 'a3'];
    const quiet: MoveEval[] = [30, 30, 30, 40, 40, 50, 50].map((cp) => ({ cp }));
    const evals = [
      ...quiet,
      { mate: 3 },
      { cp: 0, best: 'f3e5' },
      { mate: 3 },
      { cp: 0, best: 'f3e5' },
    ];
    const moments = keyMoments(makeGame({ moves, evals }), 'white');
    expect(moments?.map((m) => [m.ply, m.mistake.bestSan])).toEqual([[8, 'Nxe5']]);
  });

  it('один момент — самая дорогая своя ошибка', () => {
    const game = makeGame({ moves: MOVES, evals: EVALS });
    expect(keyMoments(game, 'white', 1)?.map((m) => m.ply)).toEqual([4]);
  });

  it('подарок упущен неточным ответом — тоже момент', () => {
    const evals = EVALS.map((e, i) => (i === 2 ? { cp: 220, best: 'f1c4' } : e));
    const moments = keyMoments(makeGame({ moves: MOVES, evals }), 'white');
    expect(moments?.[0]).toMatchObject({ kind: 'missed-punish', ply: 2 });
    expect(moments?.[0]?.mistake.kind).toBe('inaccuracy');
  });

  it('без оценок движка — null', () => {
    expect(keyMoments(makeGame(), 'white')).toBeNull();
  });
});

describe('lastGameReview', () => {
  it('берёт самую свежую партию игрока и считает ошибки сторон', () => {
    const old = makeGame({ playedAt: 1, moves: MOVES, evals: EVALS });
    const fresh = makeGame({
      playedAt: 2,
      moves: MOVES,
      evals: EVALS,
      winner: 'black',
      white: { username: 'villain', rating: 1500 },
      black: { username: 'hero', rating: 1400 },
    });
    const review = lastGameReview([old, fresh], HERO);
    expect(review).toMatchObject({
      gameId: fresh.id,
      color: 'black',
      outcome: 'win',
      opponent: { username: 'villain', rating: 1500 },
      analyzed: true,
      errors: { me: { blunders: 2 }, opponent: { blunders: 2 } },
    });
  });

  it('выигрыш на доске и поражение — упущенный выигрыш; неразобранная — без моментов', () => {
    const lost = makeGame({ moves: MOVES, evals: EVALS, winner: 'black' });
    expect(lastGameReview([lost], HERO)?.missedWin).toEqual({ peak: { cp: 300 }, moveNumber: 1 });
    const raw = lastGameReview([makeGame({ lostOnTime: 'white', winner: 'black' })], HERO);
    expect(raw).toMatchObject({ analyzed: false, moments: [], onTime: 'me' });
    expect(lastGameReview([], HERO)).toBeNull();
  });
});

describe('выбор партии', () => {
  const games = [
    makeGame({ id: 'a', playedAt: 1, winner: 'black' }),
    makeGame({ id: 'b', playedAt: 3, moves: MOVES, evals: EVALS }),
    makeGame({ id: 'c', playedAt: 2, white: { username: 'x' }, black: { username: 'hero' } }),
  ];

  it('выбранная партия вместо свежей; неизвестный id — самая свежая', () => {
    expect(lastGameReview(games, HERO, 'a')?.gameId).toBe('a');
    expect(lastGameReview(games, HERO, 'zzz')?.gameId).toBe('b');
  });

  it('свежие партии от новых к старым', () => {
    expect(recentGames(games, HERO).map((g) => [g.gameId, g.color, g.outcome, g.analyzed])).toEqual(
      [
        ['b', 'white', 'win', true],
        ['c', 'black', 'loss', false],
        ['a', 'white', 'loss', false],
      ],
    );
    expect(recentGames(games, HERO, 1)).toHaveLength(1);
  });
});

describe('gameCurve', () => {
  it('шансы с точки зрения игрока и ошибки обеих сторон по ходу партии', () => {
    const game = makeGame({ moves: MOVES, evals: EVALS });
    const white = gameCurve(game, 'white');
    expect(white?.points).toHaveLength(MOVES.length);
    expect(white?.points[1]).toBeGreaterThan(0.7); // после 1... e5?? у белых перевес
    expect(white?.points[4]).toBeLessThan(0.3); // после 3. Bb5?? — у чёрных
    expect(white?.marks.map((m) => [m.ply, m.side])).toEqual([
      [1, 'opponent'],
      [2, 'me'], // упустил подарок — тоже ошибка
      [4, 'me'],
      [5, 'opponent'],
    ]);
    // Чёрными — та же партия зеркально.
    const black = gameCurve(game, 'black');
    expect(black?.points[1]).toBeCloseTo(1 - (white?.points[1] ?? 0));
    expect(black?.marks[0]).toMatchObject({ ply: 1, side: 'me' });
    expect(gameCurve(makeGame(), 'white')).toBeNull();
    // Мат последним ходом: Lichess пишет пустую оценку (0,00), а линия — у победителя.
    const mated = makeGame({
      id: 'mate',
      moves: ['f3', 'e5', 'g4', 'Qh4#'],
      evals: [{ cp: -50 }, { cp: -40 }, { mate: -1 }, { cp: 0 }],
    });
    expect(gameCurve(mated, 'white')?.points[3]).toBe(0);
    expect(gameCurve(mated, 'black')?.points[3]).toBe(1);
    expect(lastGameReview([game], HERO)?.gifts).toEqual({ total: 2, punished: 1 });
  });
});
