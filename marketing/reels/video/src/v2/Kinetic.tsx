import { Easing, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { C, fontFamily } from "../theme";
import type { W } from "./time";

// Кинетическая фраза: буквы каждого слова собираются ровно в момент, когда слово сказано.
// Это и есть «субтитр» сцены — тот же текст отдельной строкой внизу не дублируется.
const ease = Easing.bezier(0.16, 1, 0.3, 1);

export const KWord: React.FC<{
  w: W;
  size: number;
  color?: string;
  weight?: number;
  lead?: number; // секунд до слова: буквы начинают собираться чуть раньше звука
  style?: React.CSSProperties;
}> = ({ w, size, color = C.text, weight = 800, lead = 0.06, style }) => {
  const t = useCurrentFrame() / useVideoConfig().fps;
  const letters = [...w.text];
  return (
    <span style={{ display: "inline-flex", fontFamily, fontWeight: weight, fontSize: size, color, lineHeight: 1, ...style }}>
      {letters.map((ch, i) => {
        const s = w.start - lead + i * 0.016;
        const p = interpolate(t, [s, s + 0.24], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: ease });
        return (
          <span
            key={i}
            style={{
              display: "inline-block",
              whiteSpace: "pre",
              opacity: p,
              translate: `0px ${(1 - p) * size * 0.55}px`,
              rotate: `${(1 - p) * -10}deg`,
              filter: p < 1 ? `blur(${(1 - p) * 8}px)` : undefined,
            }}
          >
            {ch}
          </span>
        );
      })}
    </span>
  );
};

export const KLine: React.FC<{
  words: W[];
  size: number;
  gap?: number;
  color?: (w: W, i: number) => string;
  sizeOf?: (w: W, i: number) => number;
  style?: React.CSSProperties;
}> = ({ words, size, gap = 0.28, color, sizeOf, style }) => (
  <div style={{ display: "flex", flexWrap: "nowrap", alignItems: "baseline", columnGap: size * gap, rowGap: size * 0.1, ...style }}>
    {words.map((w, i) => (
      <KWord key={i} w={w} size={sizeOf?.(w, i) ?? size} color={color?.(w, i)} />
    ))}
  </div>
);
