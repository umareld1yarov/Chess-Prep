import { Chess } from 'chess.js';
import { parseTimeControl, type Color, type TimeClass } from '@chess-prep/engine';

/** Часы партии: остаток каждого в мс, чей ход и с какого момента идут его часы. */
export interface ClockState {
  left: Record<Color, number>;
  turn: Color;
  /** Когда пошли часы того, чей ход (performance.now); null — часы ещё не идут. */
  since: number | null;
}

const OTHER = { white: 'black', black: 'white' } as const satisfies Record<Color, Color>;

/** Часы до начала: у обоих `seconds`, ходят белые (или `turn`). */
export function newClock(seconds: Record<Color, number>, turn: Color = 'white'): ClockState {
  return { left: { white: seconds.white * 1000, black: seconds.black * 1000 }, turn, since: null };
}

/**
 * Ход сделан: у сходившего вычитается потраченное и прибавляется добавление, пошли часы
 * другого. Пока часы не идут, ход их только запускает, если `start`, — так первый ход
 * игрока бесплатный: часы пойдут после него.
 */
export function pressClock(
  state: ClockState,
  now: number,
  incrementSeconds: number,
  start: boolean,
): ClockState {
  const turn = OTHER[state.turn];
  if (state.since === null) return { ...state, turn, since: start ? now : null };
  const spent = now - state.since;
  const left = {
    ...state.left,
    [state.turn]: state.left[state.turn] - spent + incrementSeconds * 1000,
  };
  return { left, turn, since: now };
}

/** Сколько осталось у `color` в момент `now`, мс (не меньше нуля). */
export function remaining(state: ClockState, color: Color, now: number): number {
  const running = state.since !== null && state.turn === color;
  return Math.max(0, state.left[color] - (running ? Math.max(0, now - (state.since ?? now)) : 0));
}

/** У кого упал флаг; null — ни у кого. */
export const flagged = (state: ClockState, now: number): Color | null =>
  state.since !== null && remaining(state, state.turn, now) <= 0 ? state.turn : null;

/**
 * Может ли `color` хоть как-то поставить мат: король с одной лёгкой фигурой — нет.
 * Флаг упал, а у соперника нечем матовать — ничья.
 */
export function canMate(fen: string, color: Color): boolean {
  const side = color === 'white' ? 'w' : 'b';
  const pieces = new Chess(fen)
    .board()
    .flat()
    .filter((sq) => sq && sq.color === side && sq.type !== 'k');
  if (pieces.some((p) => p && (p.type === 'p' || p.type === 'r' || p.type === 'q'))) return true;
  return pieces.length >= 2;
}

/** Контроль партии с ботом: строка как на площадке ("180+2") или null — без часов. */
export interface TimeControlOption {
  value: string | null;
  label: string;
}

const BY_CLASS: Record<TimeClass, string[]> = {
  bullet: ['60+0', '120+1'],
  blitz: ['180+0', '180+2', '300+0', '300+3'],
  rapid: ['600+0', '600+5', '900+10', '1800+0'],
  classical: ['1800+0', '1800+20', '3600+30'],
  correspondence: [],
};

/** "180+2" → «3+2», "30+0" → «½+0». */
export function timeControlLabel(tc: string): string {
  const parsed = parseTimeControl(tc);
  if (!parsed) return tc;
  const minutes = parsed.base / 60;
  const base = Number.isInteger(minutes)
    ? String(minutes)
    : minutes === 0.5
      ? '½'
      : minutes.toFixed(1);
  return `${base}+${parsed.increment}`;
}

/** Короткая партия на 3 минуты — для рапида и классики, где своих коротких нет. */
const QUICK = '180+0';

/**
 * Контроли на выбор: ваш обычный (первым и по умолчанию), типичные для класса, «быстрая»
 * 3+0 (если в классе нет коротких) и «Без часов».
 */
export function timeControlOptions(
  timeClass: TimeClass,
  usual: string | null,
  /** Чей это обычный контроль — подпись у первого варианта. */
  whose = 'как вы играете',
): { options: TimeControlOption[]; initial: string | null } {
  // Chess.com пишет "600" без добавления: приводим к "600+0", чтобы не было двух одинаковых.
  const parsed = usual ? parseTimeControl(usual) : null;
  const valid = parsed ? `${parsed.base}+${parsed.increment}` : null;
  const list = [...(valid ? [valid] : []), ...BY_CLASS[timeClass].filter((tc) => tc !== valid)];
  const short = list.some((tc) => (parseTimeControl(tc)?.base ?? Infinity) <= 180);
  if (list.length > 0 && !short) list.push(QUICK);
  const options = list.map((tc) => ({
    value: tc,
    label:
      tc === valid
        ? `${timeControlLabel(tc)} · ${whose}`
        : tc === QUICK && !short
          ? `${timeControlLabel(tc)} · быстрая`
          : timeControlLabel(tc),
  }));
  return {
    options: [...options, { value: null, label: 'Без часов' }],
    initial: valid ?? list[0] ?? null,
  };
}
