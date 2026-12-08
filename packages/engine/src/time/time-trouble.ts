import type { Color, Game, PlayerAccount, TimeClass } from '../game';
import { findMistakes } from '../mistakes/find-mistakes';
import type { MistakeKind } from '../mistakes/judgement';
import { outcomeFor, playerColor } from '../player';
import { clockMoves, hadTimeTrouble, parseTimeControl } from './clock-moves';

/** Меньше партий с часами в контроле — выводов не делаем. */
export const TIME_MIN_GAMES = 10;
/** Дебют для подсчёта времени — первые 10 ходов игрока. */
export const OPENING_MOVES = 10;
const ERRORS_MIN_TROUBLE_MOVES = 30;
const ERRORS_MIN_TROUBLE_ERRORS = 5;
const ERRORS_RATIO = 1.5;
const FLAG_MIN_GAMES = 3;
const FLAG_SHARE_OF_LOSSES = 0.2;
const SLOW_OPENING_MIN_SHARE = 0.25;
const SLOW_OPENING_RATIO = 1.5;
const MAX_EXAMPLES = 6;

export type TimeProblem = 'flagging' | 'trouble-errors' | 'slow-opening';

/** Партия-доказательство: проигрыш по времени или ошибка в цейтноте. */
export interface TimeExample {
  gameId: string;
  url: string;
  playedAt: number;
  kind: 'flag' | Exclude<MistakeKind, 'inaccuracy'>;
  color: Color;
  ply?: number;
  moveNumber?: number;
  san?: string;
  /** Сколько было на часах перед ошибкой, секунды. */
  clock?: number;
}

/** Ошибки и зевки в спокойной игре и в цейтноте — только по разобранным движком партиям. */
export interface TroubleErrors {
  calmMoves: number;
  calmErrors: number;
  troubleMoves: number;
  troubleErrors: number;
}

export interface TimeSection {
  timeClass: TimeClass;
  /** Партий с часами в этом контроле. */
  games: number;
  insufficientData: boolean;
  /** В скольких партиях игрок попадал в цейтнот. */
  troubleGames: number;
  losses: number;
  lostOnTime: number;
  /** Доля стартового времени, потраченная на первые 10 ходов: игрок и его соперники. */
  opening: { you: number; opponents: number } | null;
  /** null — мало ходов в цейтноте в разобранных партиях. */
  errors: TroubleErrors | null;
  examples: TimeExample[];
  problems: TimeProblem[];
}

export interface TimeReport {
  totalGames: number;
  gamesWithClocks: number;
  sections: TimeSection[];
}

interface Bucket {
  games: number;
  troubleGames: number;
  losses: number;
  lostOnTime: number;
  openingYou: number[];
  openingOpp: number[];
  errors: TroubleErrors;
  examples: TimeExample[];
}

const emptyBucket = (): Bucket => ({
  games: 0,
  troubleGames: 0,
  losses: 0,
  lostOnTime: 0,
  openingYou: [],
  openingOpp: [],
  errors: { calmMoves: 0, calmErrors: 0, troubleMoves: 0, troubleErrors: 0 },
  examples: [],
});

const average = (xs: number[]) => xs.reduce((s, x) => s + x, 0) / xs.length;

/** Доля стартового времени на первые ходы; null — партия короче. */
function openingShare(game: Game, color: Color): number | null {
  const moves = clockMoves(game, color);
  const tc = parseTimeControl(game.timeControl);
  if (!moves || !tc || moves.length < OPENING_MOVES) return null;
  const spent = moves.slice(0, OPENING_MOVES).reduce((s, m) => s + m.spent, 0);
  return spent / tc.base;
}

function addGame(b: Bucket, game: Game, color: Color): void {
  const moves = clockMoves(game, color);
  if (!moves) return;
  b.games += 1;
  const flagged = game.lostOnTime === color;
  if (hadTimeTrouble(game, color)) b.troubleGames += 1;
  if (outcomeFor(game, color) === 'loss') b.losses += 1;
  const ref = { gameId: game.id, url: game.url, playedAt: game.playedAt, color };
  if (flagged) {
    b.lostOnTime += 1;
    b.examples.push({ ...ref, kind: 'flag' });
  }
  const you = openingShare(game, color);
  const opp = openingShare(game, color === 'white' ? 'black' : 'white');
  if (you !== null) b.openingYou.push(you);
  if (opp !== null) b.openingOpp.push(opp);

  const found = findMistakes(game, color);
  if (!found) return;
  const errors = new Map(
    found.mistakes.filter((m) => m.kind !== 'inaccuracy').map((m) => [m.ply, m]),
  );
  const evaluated = game.evals?.length ?? 0;
  for (const move of moves) {
    if (move.ply >= evaluated) break;
    const mistake = errors.get(move.ply);
    if (move.inTrouble) {
      b.errors.troubleMoves += 1;
      if (!mistake) continue;
      b.errors.troubleErrors += 1;
      if (mistake.kind === 'inaccuracy') continue;
      b.examples.push({
        ...ref,
        kind: mistake.kind,
        ply: mistake.ply,
        moveNumber: mistake.moveNumber,
        san: mistake.san,
        clock: move.before,
      });
    } else {
      b.errors.calmMoves += 1;
      if (mistake) b.errors.calmErrors += 1;
    }
  }
}

function problems(s: Omit<TimeSection, 'problems'>): TimeProblem[] {
  if (s.insufficientData) return [];
  const list: TimeProblem[] = [];
  if (s.lostOnTime >= FLAG_MIN_GAMES && s.lostOnTime >= s.losses * FLAG_SHARE_OF_LOSSES) {
    list.push('flagging');
  }
  const e = s.errors;
  if (
    e &&
    e.troubleErrors >= ERRORS_MIN_TROUBLE_ERRORS &&
    e.troubleErrors / e.troubleMoves >= ERRORS_RATIO * (e.calmErrors / Math.max(1, e.calmMoves))
  ) {
    list.push('trouble-errors');
  }
  const o = s.opening;
  if (o && o.you >= SLOW_OPENING_MIN_SHARE && o.you >= o.opponents * SLOW_OPENING_RATIO) {
    list.push('slow-opening');
  }
  return list;
}

function buildSection(timeClass: TimeClass, b: Bucket): TimeSection {
  const section = {
    timeClass,
    games: b.games,
    insufficientData: b.games < TIME_MIN_GAMES,
    troubleGames: b.troubleGames,
    losses: b.losses,
    lostOnTime: b.lostOnTime,
    opening:
      b.openingYou.length > 0 && b.openingOpp.length > 0
        ? { you: average(b.openingYou), opponents: average(b.openingOpp) }
        : null,
    errors: b.errors.troubleMoves >= ERRORS_MIN_TROUBLE_MOVES ? b.errors : null,
    examples: [...b.examples].sort((x, y) => y.playedAt - x.playedAt).slice(0, MAX_EXAMPLES),
  };
  return { ...section, problems: problems(section) };
}

/** Игра со временем: цейтноты, проигрыши по времени, ошибки в цейтноте, время на дебют. */
export function analyzeTime(
  games: readonly Game[],
  accounts: readonly PlayerAccount[],
): TimeReport {
  const buckets = new Map<TimeClass, Bucket>();
  let totalGames = 0;
  let gamesWithClocks = 0;
  for (const game of games) {
    const color = playerColor(game, accounts);
    if (!color || game.timeClass === 'correspondence') continue;
    totalGames += 1;
    const bucket = buckets.get(game.timeClass) ?? emptyBucket();
    const before = bucket.games;
    addGame(bucket, game, color);
    if (bucket.games === before) continue;
    gamesWithClocks += 1;
    buckets.set(game.timeClass, bucket);
  }
  const sections = [...buckets.entries()]
    .map(([timeClass, b]) => buildSection(timeClass, b))
    .sort((a, b) => b.games - a.games);
  return { totalGames, gamesWithClocks, sections };
}
