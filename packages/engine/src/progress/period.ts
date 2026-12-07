import type { Color, Game } from '../game';
import { findMistakes } from '../mistakes/find-mistakes';
import { GAME_PHASES, type GamePhase } from '../mistakes/phase';
import { outcomeFor } from '../player';

/** Накопленная статистика за период: результаты по всем партиям, ошибки — по разобранным. */
export interface PeriodTotals {
  from: number | null;
  to: number | null;
  games: number;
  points: number;
  analyzedGames: number;
  blunders: number;
  /** Ошибок и зевков (неточности не считаем). */
  errors: number;
  phaseErrors: Record<GamePhase, number>;
  phaseMoves: Record<GamePhase, number>;
}

const byPhase = () => ({ opening: 0, middlegame: 0, endgame: 0 });

export function emptyPeriod(): PeriodTotals {
  return {
    from: null,
    to: null,
    games: 0,
    points: 0,
    analyzedGames: 0,
    blunders: 0,
    errors: 0,
    phaseErrors: byPhase(),
    phaseMoves: byPhase(),
  };
}

/** Добавляет партию игрока цветом `color` в период (мутирует `p`). */
export function addToPeriod(p: PeriodTotals, game: Game, color: Color): void {
  p.from = p.from === null ? game.playedAt : Math.min(p.from, game.playedAt);
  p.to = p.to === null ? game.playedAt : Math.max(p.to, game.playedAt);
  p.games += 1;
  const outcome = outcomeFor(game, color);
  p.points += outcome === 'win' ? 1 : outcome === 'draw' ? 0.5 : 0;

  const found = findMistakes(game, color);
  if (!found) return;
  p.analyzedGames += 1;
  for (const m of found.mistakes) {
    if (m.kind === 'inaccuracy') continue;
    p.errors += 1;
    if (m.kind === 'blunder') p.blunders += 1;
    p.phaseErrors[m.phase] += 1;
  }
  for (const phase of GAME_PHASES) p.phaseMoves[phase] += found.movesByPhase[phase];
}
