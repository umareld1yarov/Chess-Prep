import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import { C, clamp, fontFamily } from "../theme";

// «…находит ошибки, которые ты повторяешь из партии в партию».
// Настоящие цифры рапида: 32 из 231 ошибок и зевков — фигуры без защиты, 65 партий.
const EXAMPLES = [
  { move: "25. ♗b4", what: "Слон под боем — ♕xb4", date: "4 дек." },
  { move: "17. ♘e5", what: "Конь под боем — ♗xe5", date: "9 дек." },
  { move: "36… ♖e2", what: "Слон d5 без защиты — ♗xd5", date: "26 нояб." },
];

export const Habit: React.FC = () => {
  const frame = useCurrentFrame();
  const ease = Easing.bezier(0.16, 1, 0.3, 1);
  const count = Math.round(interpolate(frame, [4, 20], [0, 32], { ...clamp, easing: Easing.out(Easing.cubic) }));

  return (
    <AbsoluteFill style={{ backgroundColor: C.bg, fontFamily, color: C.text }}>
      <div
        style={{
          position: "absolute",
          top: 170,
          left: 90,
          right: 90,
          opacity: interpolate(frame, [0, 6], [0, 1], clamp),
          translate: interpolate(frame, [0, 6], ["0px 40px", "0px 0px"], { ...clamp, easing: ease }),
        }}
      >
        <div style={{ fontSize: 48, fontWeight: 600, color: C.muted }}>Чаще всего вы</div>
        <div style={{ fontSize: 84, fontWeight: 800, lineHeight: 1.08, marginTop: 10 }}>
          оставляете фигуры <span style={{ color: C.loss }}>без защиты</span>
        </div>
      </div>
      <div
        style={{
          position: "absolute",
          top: 470,
          left: 90,
          display: "flex",
          alignItems: "baseline",
          gap: 26,
          opacity: interpolate(frame, [4, 7], [0, 1], clamp),
        }}
      >
        <span style={{ fontSize: 230, fontWeight: 800, color: C.loss, lineHeight: 1, fontVariantNumeric: "tabular-nums" }}>
          {count}
        </span>
        <span style={{ fontSize: 50, fontWeight: 600, color: C.muted, lineHeight: 1.2 }}>
          раза
          <br />
          за 65 партий
        </span>
      </div>
      {EXAMPLES.map((ex, i) => {
        const f = 58 + i * 9;
        return (
          <div
            key={ex.move}
            style={{
              position: "absolute",
              top: 790 + i * 190,
              left: 90,
              right: 90,
              height: 160,
              padding: "0 36px",
              borderRadius: 26,
              backgroundColor: C.sheet,
              border: `2px solid ${C.line}`,
              display: "flex",
              alignItems: "center",
              gap: 26,
              opacity: interpolate(frame, [f, f + 5], [0, 1], clamp),
              translate: interpolate(frame, [f, f + 7], ["120px 0px", "0px 0px"], { ...clamp, easing: ease }),
            }}
          >
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 52, fontWeight: 800 }}>
                {ex.move} <span style={{ color: C.loss, fontWeight: 700 }}>зевок</span>
              </div>
              <div style={{ fontSize: 36, color: C.muted, marginTop: 6 }}>{ex.what}</div>
            </div>
            <div style={{ fontSize: 38, fontWeight: 600, color: C.muted }}>{ex.date}</div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};
