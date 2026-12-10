import {
  playerColor,
  TIME_CLASSES,
  type Color,
  type Game,
  type PlayerAccount,
  type TimeClass,
} from '@chess-prep/engine';
import type { QueryParams, ReportQuery } from './load-report';

/** «Прогон дебюта» или «Партия целиком». */
export type DrillMode = 'drill' | 'game';

/** Меньше партий в контроле и цвете — прогонять нечего. */
export const DRILL_MIN_GAMES = 3;

/** Прогон в одном контроле, когда вы играете цветом `myColor` (соперник — другим). */
export interface DrillSection {
  timeClass: TimeClass;
  myColor: Color;
  /** Партии соперника другим цветом в этом контроле. */
  games: number;
}

const COLORS: readonly Color[] = ['white', 'black'];
const opposite = (c: Color): Color => (c === 'white' ? 'black' : 'white');

/** Где у соперника хватает партий для прогона: контроль × ваш цвет. */
export function drillSections(
  games: readonly Game[],
  opponent: readonly PlayerAccount[],
): DrillSection[] {
  const counts = new Map<string, number>();
  for (const game of games) {
    const color = playerColor(game, opponent);
    if (!color) continue;
    const key = `${game.timeClass}:${opposite(color)}`;
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return TIME_CLASSES.flatMap((timeClass) =>
    COLORS.map((myColor) => ({
      timeClass,
      myColor,
      games: counts.get(`${timeClass}:${myColor}`) ?? 0,
    })),
  ).filter((s) => s.games >= DRILL_MIN_GAMES);
}

/** Выбранный в адресе прогон, а если его нет — тот, где у соперника больше всего партий. */
export function pickSection(
  sections: readonly DrillSection[],
  wanted: { timeClass?: TimeClass; myColor?: Color },
): DrillSection | undefined {
  const exact = sections.find(
    (s) => s.timeClass === wanted.timeClass && s.myColor === wanted.myColor,
  );
  if (exact) return exact;
  const pool = sections.filter((s) => !wanted.timeClass || s.timeClass === wanted.timeClass);
  return [...(pool.length > 0 ? pool : sections)].sort((a, b) => b.games - a.games)[0];
}

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

/** ?tc=rapid&color=white&mode=game: контроль, ваш цвет и режим; неизвестное пропускается. */
export function parseDrillParams(params: QueryParams): {
  timeClass?: TimeClass;
  myColor?: Color;
  mode: DrillMode;
} {
  const tc = first(params.tc);
  const color = first(params.color);
  const timeClass = TIME_CLASSES.find((t) => t === tc);
  const myColor = COLORS.find((c) => c === color);
  const mode: DrillMode = first(params.mode) === 'game' ? 'game' : 'drill';
  return { ...(timeClass && { timeClass }), ...(myColor && { myColor }), mode };
}

/**
 * Ники «соперника»; self — это вы сами: «Сыграть против себя» (тексты про вас).
 * me_… — ваши ники гостем из «Я против соперника»: чтобы ссылка назад их не потеряла.
 */
export type DrillQuery = ReportQuery & { self?: '1'; me_lichess?: string; me_chesscom?: string };

/** Ники соперника плюс ваши (с приставкой me_) — для ссылок прогона. */
export function withMe(opponent: ReportQuery, me?: ReportQuery): DrillQuery {
  return {
    ...opponent,
    ...(me?.lichess && { me_lichess: me.lichess }),
    ...(me?.chesscom && { me_chesscom: me.chesscom }),
  };
}

/** Адрес прогона дебюта против соперника `query`. */
export function drillHref(
  query: DrillQuery,
  section?: { timeClass: TimeClass; myColor: Color },
  mode: DrillMode = 'drill',
): string {
  const params = new URLSearchParams({
    ...query,
    ...(section && { tc: section.timeClass, color: section.myColor }),
    ...(mode === 'game' && { mode }),
  });
  return `/vs/drill?${params.toString()}`;
}

/** Если рейтинг соперника в контроле неизвестен. */
export const DEFAULT_RATING = 1500;

/** Рейтинг соперника в контроле — из его последней партии в нём (партии — новые первыми). */
export function opponentRating(
  games: readonly Game[],
  opponent: readonly PlayerAccount[],
  timeClass: TimeClass,
): number | undefined {
  for (const game of games) {
    if (game.timeClass !== timeClass) continue;
    const color = playerColor(game, opponent);
    const rating = color && game[color].rating;
    if (rating) return rating;
  }
  return undefined;
}
