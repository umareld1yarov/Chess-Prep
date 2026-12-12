import { spring, useCurrentFrame, useVideoConfig } from "remotion";

// Время в секундах и пружина по секундам — одинаково в 30 и 60 к/с.
export const useT = () => useCurrentFrame() / useVideoConfig().fps;

export function useSpring(at: number, config: { damping?: number; stiffness?: number; mass?: number } = {}) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return spring({ frame: frame - at * fps, fps, config: { damping: 12, stiffness: 160, ...config } });
}

export const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
export const easeOut = (x: number) => 1 - (1 - x) ** 3;
