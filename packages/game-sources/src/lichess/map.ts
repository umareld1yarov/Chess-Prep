import type { Game, GamePlayer, MoveEval, TimeClass } from '@chess-prep/engine';
import type { LichessGame } from './schema';

const SPEEDS: Record<string, TimeClass> = {
  ultraBullet: 'bullet',
  bullet: 'bullet',
  blitz: 'blitz',
  rapid: 'rapid',
  classical: 'classical',
  correspondence: 'correspondence',
};

/** Партии, которые не начались: в них нечего анализировать. */
const SKIPPED_STATUSES = new Set(['aborted', 'noStart', 'created', 'started']);

function mapPlayer(p: LichessGame['players']['white']): GamePlayer {
  const username = p.user?.name ?? (p.aiLevel ? `Stockfish (уровень ${p.aiLevel})` : 'Аноним');
  return p.rating === undefined ? { username } : { username, rating: p.rating };
}

function timeControl(g: LichessGame): string {
  if (g.clock) return `${g.clock.initial}+${g.clock.increment}`;
  return g.daysPerTurn ? `${g.daysPerTurn}d` : '-';
}

/** Lichess → единый Game. null — партия не подходит для анализа (вариант, не начата и т.п.). */
export function mapLichessGame(g: LichessGame): Game | null {
  const timeClass = SPEEDS[g.speed];
  if (g.variant !== 'standard' || !timeClass || SKIPPED_STATUSES.has(g.status)) return null;
  const moves = g.moves.split(' ').filter(Boolean);
  if (moves.length === 0) return null;
  return {
    id: g.id,
    platform: 'lichess',
    url: `https://lichess.org/${g.id}`,
    playedAt: g.createdAt,
    timeClass,
    timeControl: timeControl(g),
    rated: g.rated,
    white: mapPlayer(g.players.white),
    black: mapPlayer(g.players.black),
    winner: g.winner ?? 'draw',
    moves,
    ...(g.opening && { opening: { eco: g.opening.eco, name: g.opening.name } }),
    ...(g.analysis && g.analysis.length > 0 && { evals: g.analysis.map(mapEval) }),
    ...(g.clocks && g.clocks.length > 0 && { clocks: g.clocks.map((cs) => cs / 100) }),
    ...(g.status === 'outoftime' &&
      g.winner && { lostOnTime: g.winner === 'white' ? 'black' : 'white' }),
  };
}

function mapEval(a: NonNullable<LichessGame['analysis']>[number]): MoveEval {
  return {
    ...(a.mate !== undefined ? { mate: a.mate } : { cp: a.eval ?? 0 }),
    ...(a.best && { best: a.best }),
    // variation — продолжение в SAN, начиная с лучшего хода.
    ...(a.variation && { line: a.variation.split(' ').filter(Boolean).slice(0, 10) }),
  };
}
