import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import { clamp } from "./theme";

// Сцена с «камерой»: резкий вход (наезд + сдвиг) и медленный наплыв до конца — без статичных кадров.
export const Shot: React.FC<{ children: React.ReactNode; durationInFrames: number; dir?: 1 | -1 }> = ({
  children,
  durationInFrames,
  dir = 1,
}) => {
  const frame = useCurrentFrame();
  const enter = interpolate(frame, [0, 6], [0, 1], { ...clamp, easing: Easing.bezier(0.16, 1, 0.3, 1) });
  const drift = interpolate(frame, [0, durationInFrames], [1, 1.06], clamp);

  return (
    <AbsoluteFill
      style={{
        scale: String(drift * (1.12 - 0.12 * enter)),
        translate: `${(1 - enter) * 140 * dir}px 0px`,
        filter: `blur(${(1 - enter) * 10}px)`,
      }}
    >
      {children}
    </AbsoluteFill>
  );
};
