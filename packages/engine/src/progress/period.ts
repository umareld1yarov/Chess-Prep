import type { Color, Game, Platform } from '../game';
import { findMistakes } from '../mistakes/find-mistakes';
import { MOTIF_GROUPS, motifGroup, type MotifGroup } from '../mistakes/motif-group';
import { GAME_PHASES, type GamePhase } from '../mistakes/phase';
import { outcomeFor } from '../player';
import { hadTimeTrouble } from '../time/clock-moves';

/** Накопленная статистика за период: результаты по всем партиям, ошибки — по разобранным. */
export interface PeriodTotals {
  from: number | null;
  to: number | null;
  games: number;
  points: number;
  analyzedGames: number;
  /** Своих ходов в разобранных партиях: ошибки считаем на 100 ходов. */
  moves: number;
  blunders: number;
  /** Ошибок и зевков (неточности не считаем). */
  errors: number;
  phaseErrors: Record<GamePhase, number>;
  phaseMoves: Record<GamePhase, number>;
  /** Ошибок и зевков по темам: фигуры без защиты, вилки и связки, мат. */
  motifErrors: Record<MotifGroup, number>;
  /** Партий с часами и сколько из них с цейтнотом. */
  clockGames: number;
  troubleGames: number;
  /** Рейтинг игрока в последней партии периода — по каждой площадке и сколько там партий. */
  rating: Partial<Record<Platform, { at: number; value: number; games: number }>>;
}

const byPhase = () => ({ opening: 0, middlegame: 0, endgame: 0 });

export function emptyPeriod(): PeriodTotals {
  return {
    from: null,
    to: null,
    games: 0,
    points: 0,
    analyzedGames: 0,
    moves: 0,
    blunders: 0,
    errors: 0,
    phaseErrors: byPhase(),
    phaseMoves: byPhase(),
    motifErrors: Object.fromEntries(MOTIF_GROUPS.map((g) => [g, 0])) as Record<MotifGroup, number>,
    clockGames: 0,
    troubleGames: 0,
    rating: {},
  };
}

/** Добавляет партию игрока цветом `color` в период (мутирует `p`). */
export function addToPeriod(p: PeriodTotals, game: Game, color: Color): void {
  p.from = p.from === null ? game.playedAt : Math.min(p.from, game.playedAt);
  p.to = p.to === null ? game.playedAt : Math.max(p.to, game.playedAt);
  p.games += 1;
  const outcome = outcomeFor(game, color);
  p.points += outcome === 'win' ? 1 : outcome === 'draw' ? 0.5 : 0;
  const value = game[color].rating;
  if (value !== undefined) {
    const prev = p.rating[game.platform];
    p.rating[game.platform] = {
      at: Math.max(prev?.at ?? -Infinity, game.playedAt),
      value: prev && prev.at > game.playedAt ? prev.value : value,
      games: (prev?.games ?? 0) + 1,
    };
  }
  const trouble = hadTimeTrouble(game, color);
  if (trouble !== null) {
    p.clockGames += 1;
    if (trouble) p.troubleGames += 1;
  }

  const found = findMistakes(game, color);
  if (!found) return;
  p.analyzedGames += 1;
  for (const m of found.mistakes) {
    if (m.kind === 'inaccuracy') continue;
    p.errors += 1;
    if (m.kind === 'blunder') p.blunders += 1;
    p.phaseErrors[m.phase] += 1;
    const group = motifGroup(m.motif.type);
    if (group) p.motifErrors[group] += 1;
  }
  for (const phase of GAME_PHASES) {
    p.phaseMoves[phase] += found.movesByPhase[phase];
    p.moves += found.movesByPhase[phase];
  }
}
