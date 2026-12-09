'use client';

import { useEffect, useState } from 'react';
import { parseTimeControl, type Color, type TimeControl } from '@chess-prep/engine';
import { flagged, newClock, pressClock, type ClockState } from '@/lib/bot/clock';

const TICK_MS = 100;

/** Часы партии с ботом: выбранный контроль, остатки, ход и упавший флаг. */
export interface GameClock {
  /** Выбранный контроль ("180+2") или null — без часов. */
  value: string | null;
  tc: TimeControl | null;
  state: ClockState | null;
  now: number;
  flag: Color | null;
  /** Ход сделан; `start` — запустить часы, если ещё не идут (первый ход игрока). */
  press: (start: boolean) => void;
  choose: (value: string | null) => void;
  reset: () => void;
}

/**
 * Часы с выбором контроля. `initial` — остатки на старте в секундах (переигрывание
 * с середины партии: как было в партии), иначе у обоих стартовое время.
 */
export function useGameClock(
  initialValue: string | null,
  startTurn: Color,
  active: boolean,
  initial?: Record<Color, number>,
): GameClock {
  const build = (v: string | null) => {
    const tc = v ? parseTimeControl(v) : null;
    if (!tc) return null;
    const start = v === initialValue && initial ? initial : { white: tc.base, black: tc.base };
    return newClock(start, startTurn);
  };
  const [value, setValue] = useState(initialValue);
  const [state, setState] = useState<ClockState | null>(() => build(initialValue));
  const [now, setNow] = useState(0);
  const tc = value ? parseTimeControl(value) : null;
  const running = state?.since != null;

  useEffect(() => {
    if (!running || !active) return;
    const id = setInterval(() => setNow(performance.now()), TICK_MS);
    return () => clearInterval(id);
  }, [running, active]);

  return {
    value,
    tc,
    state,
    now,
    flag: state ? flagged(state, now) : null,
    press: (start) => {
      const at = performance.now();
      setNow(at);
      setState((s) => s && pressClock(s, at, tc?.increment ?? 0, start));
    },
    choose: (v) => {
      setValue(v);
      setState(build(v));
    },
    reset: () => setState(build(value)),
  };
}
