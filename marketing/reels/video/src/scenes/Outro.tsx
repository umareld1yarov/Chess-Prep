import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import { C, FPS, clamp, fontFamily } from "../theme";
import { wordsOf } from "../words";

// «Chess Prep — шахматы без зевков.» Логотип как в меню: четыре клетки доски.
const START = 10.0;

export const Outro: React.FC = () => {
  const frame = useCurrentFrame();
  const ease = Easing.bezier(0.16, 1, 0.3, 1);
  const slogan = wordsOf([7]);
  const cells = [C.felt, "#e9dcc0", "#b58c62", C.amber];

  return (
    <AbsoluteFill style={{ backgroundColor: C.bg, fontFamily, color: C.text, alignItems: "center" }}>
      <div
        style={{
          position: "absolute",
          top: 520,
          display: "grid",
          gridTemplateColumns: "110px 110px",
          gap: 0,
          borderRadius: 34,
          overflow: "hidden",
          scale: String(interpolate(frame, [0, 14], [0.4, 1], { ...clamp, easing: Easing.spring({ damping: 12 }) })),
          rotate: interpolate(frame, [0, 14], ["-90deg", "0deg"], { ...clamp, easing: ease }),
        }}
      >
        {cells.map((c) => (
          <div key={c} style={{ width: 110, height: 110, backgroundColor: c }} />
        ))}
      </div>
      <div
        style={{
          position: "absolute",
          top: 820,
          fontSize: 150,
          fontWeight: 800,
          letterSpacing: -3,
          opacity: interpolate(frame, [4, 10], [0, 1], clamp),
          translate: interpolate(frame, [4, 14], ["0px 50px", "0px 0px"], { ...clamp, easing: ease }),
        }}
      >
        Chess Prep
      </div>
      <div style={{ position: "absolute", top: 1010, display: "flex", gap: 22, fontSize: 76, fontWeight: 700 }}>
        {slogan.map((w) => {
          const f = (w.start - START) * FPS - 2;
          return (
            <span
              key={w.text}
              style={{
                color: w.text.startsWith("зевков") ? C.felt : C.text,
                opacity: interpolate(frame, [f, f + 4], [0, 1], clamp),
                translate: interpolate(frame, [f, f + 8], ["0px 30px", "0px 0px"], { ...clamp, easing: ease }),
              }}
            >
              {w.text}
            </span>
          );
        })}
      </div>
      <div
        style={{
          position: "absolute",
          top: 1250,
          padding: "30px 64px",
          borderRadius: 999,
          backgroundColor: C.felt,
          color: "#0e1a14",
          fontSize: 54,
          fontWeight: 800,
          opacity: interpolate(frame, [75, 80], [0, 1], clamp),
          scale: String(interpolate(frame, [75, 83], [0.8, 1], { ...clamp, easing: Easing.spring({ damping: 10 }) })),
        }}
      >
        Ссылка в профиле
      </div>
    </AbsoluteFill>
  );
};
