import type { Game, PlayerAccount, TimeClass } from '../game';
import { playerColor } from '../player';
import { recencyWeight } from '../recency';
import { findMistakes, type Mistake, type PhaseMoves } from './find-mistakes';
import type { MistakeKind } from './judgement';
import { motifStats, type MotifStat } from './motif-stats';
import { GAME_PHASES, type GamePhase } from './phase';

/** Меньше разобранных партий в контроле — выводов о фазах не делаем. */
export const MISTAKES_MIN_GAMES = 10;
const MAX_WORST = 6;
const MAX_PER_GAME = 2;
/** Фаза «слабая», если ошибок в ней в полтора раза чаще, чем в среднем… */
const WEAK_PHASE_RATIO = 1.5;
/** …и в ней достаточно ходов и ошибок, чтобы это не было случайностью. */
const WEAK_PHASE_MIN_MOVES = 50;
const WEAK_PHASE_MIN_ERRORS = 5;

export interface PhaseRate {
  phase: GamePhase;
  /** Ходов игрока в этой фазе. */
  moves: number;
  /** Ошибок и зевков (неточности не считаем). */
  errors: number;
  /** Ошибок на ход. */
  rate: number;
}

export interface MistakeSection {
  timeClass: TimeClass;
  analyzedGames: number;
  insufficientData: boolean;
  /** Сколько в среднем за партию. */
  perGame: Record<MistakeKind, number>;
  phases: PhaseRate[];
  /** Фаза, где ошибок заметно больше обычного; null — такой нет или мало данных. */
  weakPhase: GamePhase | null;
  /** Самые дорогие ошибки (свежие весят больше) — доказательства и позиции для тренировки. */
  worst: Mistake[];
  /** Ошибок и зевков всего и сколько из них — не заметил угрозу соперника, бывшую до хода. */
  errors: number;
  ignoredThreats: number;
  /** Что именно случалось (оставил фигуру, пропустил вилку…), по убыванию. */
  motifs: MotifStat[];
}

export interface MistakeReport {
  /** Партий игрока всего и сколько из них разобрано движком. */
  totalGames: number;
  analyzedGames: number;
  sections: MistakeSection[];
}

interface Bucket {
  games: number;
  mistakes: Mistake[];
  moves: PhaseMoves;
}

function weakPhase(phases: PhaseRate[], insufficient: boolean): GamePhase | null {
  if (insufficient) return null;
  const moves = phases.reduce((s, p) => s + p.moves, 0);
  const errors = phases.reduce((s, p) => s + p.errors, 0);
  if (moves === 0) return null;
  const overall = errors / moves;
  const candidates = phases.filter(
    (p) =>
      p.moves >= WEAK_PHASE_MIN_MOVES &&
      p.errors >= WEAK_PHASE_MIN_ERRORS &&
      p.rate >= overall * WEAK_PHASE_RATIO,
  );
  candidates.sort((a, b) => b.rate - a.rate);
  return candidates[0]?.phase ?? null;
}

function buildSection(timeClass: TimeClass, b: Bucket, now: number): MistakeSection {
  const count = (kind: MistakeKind) => b.mistakes.filter((m) => m.kind === kind).length;
  const phases = GAME_PHASES.map((phase) => {
    const errors = b.mistakes.filter((m) => m.phase === phase && m.kind !== 'inaccuracy').length;
    const moves = b.moves[phase];
    return { phase, moves, errors, rate: moves > 0 ? errors / moves : 0 };
  });
  const errors = b.mistakes.filter((m) => m.kind !== 'inaccuracy');
  const insufficientData = b.games < MISTAKES_MIN_GAMES;
  const severity = (m: Mistake) => m.loss * recencyWeight(m.playedAt, now);
  // Не больше двух примеров из одной партии: одна сумбурная партия не должна заслонять остальные.
  const perGameShown = new Map<string, number>();
  const worst = [...errors]
    .sort((x, y) => severity(y) - severity(x))
    .filter((m) => {
      const shown = perGameShown.get(m.gameId) ?? 0;
      perGameShown.set(m.gameId, shown + 1);
      return shown < MAX_PER_GAME;
    })
    .slice(0, MAX_WORST);
  return {
    timeClass,
    analyzedGames: b.games,
    insufficientData,
    perGame: {
      inaccuracy: count('inaccuracy') / b.games,
      mistake: count('mistake') / b.games,
      blunder: count('blunder') / b.games,
    },
    phases,
    weakPhase: weakPhase(phases, insufficientData),
    worst,
    errors: errors.length,
    ignoredThreats: errors.filter((m) => m.motif.ignored).length,
    motifs: motifStats(b.mistakes, severity),
  };
}

/** Типичные ошибки игрока по партиям, которые уже разобраны движком. Контроли — отдельно. */
export function analyzeMistakes(
  games: readonly Game[],
  accounts: readonly PlayerAccount[],
  now: number,
): MistakeReport {
  const buckets = new Map<TimeClass, Bucket>();
  let totalGames = 0;
  let analyzedGames = 0;
  for (const game of games) {
    const color = playerColor(game, accounts);
    if (!color) continue;
    totalGames += 1;
    const found = findMistakes(game, color);
    if (!found) continue;
    analyzedGames += 1;
    const bucket = buckets.get(game.timeClass) ?? {
      games: 0,
      mistakes: [],
      moves: { opening: 0, middlegame: 0, endgame: 0 },
    };
    bucket.games += 1;
    bucket.mistakes.push(...found.mistakes);
    for (const phase of GAME_PHASES) bucket.moves[phase] += found.movesByPhase[phase];
    buckets.set(game.timeClass, bucket);
  }
  const sections = [...buckets]
    .map(([timeClass, b]) => buildSection(timeClass, b, now))
    .sort((a, b) => b.analyzedGames - a.analyzedGames);
  return { totalGames, analyzedGames, sections };
}
