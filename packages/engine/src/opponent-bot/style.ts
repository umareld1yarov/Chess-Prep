import type { MistakeSection } from '../mistakes/report';
import type { MotifType } from '../mistakes/motif';
import { MOTIF_MIN_COUNT } from '../mistakes/motif-stats';
import { GAME_PHASES, type GamePhase } from '../mistakes/phase';

/** Как часто бот ошибается в фазе: вероятность ошибки и зевка на один его ход. */
export interface PhaseErrors {
  mistake: number;
  blunder: number;
}

/** Характер бота-соперника. */
export interface BotStyle {
  rating: number;
  errors: Record<GamePhase, PhaseErrors>;
  /** Разброс среди нормальных ходов (в шансах): чем ниже рейтинг, тем чаще не самый точный ход. */
  spread: number;
  /** Ошибки взяты из его разобранных партий, а не прикинуты по рейтингу. */
  fromGames: boolean;
  /**
   * Какие ошибки он делает: доля каждого вида среди названных простыми словами.
   * Нет — вид ошибки не важен, бот берёт самую «дешёвую».
   */
  motifs?: Partial<Record<MotifType, number>>;
}

/** Опорные точки по рейтингу: ошибок и зевков на ход, разброс. Между ними — линейно. */
const BY_RATING: readonly [number, number, number, number][] = [
  [800, 0.05, 0.045, 0.1],
  [1200, 0.035, 0.025, 0.07],
  [1600, 0.025, 0.014, 0.045],
  [2000, 0.015, 0.007, 0.025],
  [2400, 0.008, 0.003, 0.012],
];

function interpolate(rating: number): [number, number, number] {
  let lo = BY_RATING[0] ?? [0, 0, 0, 0];
  for (const hi of BY_RATING) {
    if (rating <= hi[0]) {
      const t = hi[0] > lo[0] ? (rating - lo[0]) / (hi[0] - lo[0]) : 0;
      const mix = (k: 1 | 2 | 3) => lo[k] + (hi[k] - lo[k]) * Math.max(0, t);
      return [mix(1), mix(2), mix(3)];
    }
    lo = hi;
  }
  return [lo[1], lo[2], lo[3]];
}

/** Бот силы `rating` с типичной для этого рейтинга частотой ошибок во всех фазах. */
export function ratingStyle(rating: number): BotStyle {
  const [mistake, blunder, spread] = interpolate(rating);
  const errors = Object.fromEntries(GAME_PHASES.map((p) => [p, { mistake, blunder }])) as Record<
    GamePhase,
    PhaseErrors
  >;
  return { rating, errors, spread, fromGames: false };
}

/** Меньше ходов в фазе — частоту его ошибок в ней не берём, остаётся прикидка по рейтингу. */
const MIN_PHASE_MOVES = 60;

/**
 * Бот «как он»: разброс — по рейтингу, а частота ошибок и зевков по фазам — из его
 * разобранных партий в этом контроле (где их мало — по рейтингу).
 */
export function opponentStyle(rating: number, section?: MistakeSection): BotStyle {
  const base = ratingStyle(rating);
  if (!section || section.insufficientData) return base;
  const { mistake, blunder } = section.perGame;
  const blunderShare = mistake + blunder > 0 ? blunder / (mistake + blunder) : 0.4;
  let used = false;
  const errors = { ...base.errors };
  for (const phase of section.phases) {
    if (phase.moves < MIN_PHASE_MOVES) continue;
    errors[phase.phase] = {
      mistake: phase.rate * (1 - blunderShare),
      blunder: phase.rate * blunderShare,
    };
    used = true;
  }
  return { ...base, errors, fromGames: used, ...motifShares(section) };
}

/** Доли видов его ошибок, если названных достаточно для вывода. */
function motifShares(section: MistakeSection): Pick<BotStyle, 'motifs'> {
  const named = section.motifs.reduce((sum, m) => sum + m.count, 0);
  if (named < MOTIF_MIN_COUNT) return {};
  return { motifs: Object.fromEntries(section.motifs.map((m) => [m.type, m.count / named])) };
}

/** «Сложнее»: на 200 пунктов сильнее и без его привычных ошибок. */
export const HARDER_BY = 200;
export const harderStyle = (rating: number): BotStyle => ratingStyle(rating + HARDER_BY);
