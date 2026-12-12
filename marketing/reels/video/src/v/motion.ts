import { Easing, interpolate, spring } from "remotion";
import { FPS, clamp } from "../theme";

export const ease = Easing.bezier(0.16, 1, 0.3, 1);

/** Удар: масштаб from → 1 с пружиной, начиная с кадра at. */
export const slam = (frame: number, at: number, from = 2.2) =>
  interpolate(spring({ frame: frame - at, fps: FPS, config: { damping: 11, stiffness: 180 } }), [0, 1], [from, 1]);

/** Появление 0 → 1 за n кадров. */
export const appear = (frame: number, at: number, n = 5) => interpolate(frame, [at, at + n], [0, 1], clamp);

/** Затухающая тряска по x после кадра at. */
export const shake = (frame: number, at: number, px = 26) => {
  const t = frame - at;
  if (t < 0 || t > 14) return 0;
  return Math.sin(t * 2.4) * px * (1 - t / 14);
};

/** Сдвиг при въезде: from px → 0. */
export const slide = (frame: number, at: number, from: string, n = 8) =>
  interpolate(frame, [at, at + n], [from, "0px 0px"], { ...clamp, easing: ease });
