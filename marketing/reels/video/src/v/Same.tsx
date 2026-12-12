import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { C, clamp, fontFamily } from "../theme";
import { appear, ease, slam } from "./motion";

// «И чаще всего — один и тот же.» Три настоящих зевка раздаются веером,
// на «один и тот же» — штамп «Фигура без защиты» (32 из 231 ошибок и зевков в рапиде).
export const STAMP = 42;
const CARDS = [
  { move: "25. ♗b4", what: "Слон под боем", date: "4 дек.", rot: -9, x: -110 },
  { move: "17. ♘e5", what: "Конь под боем", date: "9 дек.", rot: 2, x: 0 },
  { move: "36… ♖e2", what: "Слон d5 без защиты", date: "26 нояб.", rot: 10, x: 110 },
];

export const Same: React.FC = () => {
  const frame = useCurrentFrame();

  return (
    <AbsoluteFill style={{ backgroundColor: C.bg, fontFamily, color: C.text, alignItems: "center" }}>
      {CARDS.map((c, i) => {
        const at = 3 + i * 6;
        const deal = interpolate(frame, [at, at + 10], [0, 1], { ...clamp, easing: ease });
        return (
          <div
            key={c.move}
            style={{
              position: "absolute",
              top: 420 + i * 40,
              left: 240,
              width: 600,
              padding: "40px 44px",
              borderRadius: 32,
              backgroundColor: C.sheet,
              border: `2px solid ${C.line}`,
              boxShadow: "0 24px 60px rgba(0,0,0,0.55)",
              opacity: deal,
              translate: `${c.x * deal}px ${(1 - deal) * 900}px`,
              rotate: `${c.rot * deal + (1 - deal) * 30}deg`,
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
              <span style={{ fontSize: 64, fontWeight: 800 }}>{c.move}</span>
              <span style={{ fontSize: 36, color: C.muted, fontWeight: 600 }}>{c.date}</span>
            </div>
            <div style={{ fontSize: 46, fontWeight: 700, color: C.loss, marginTop: 10 }}>зевок</div>
            <div style={{ fontSize: 40, color: C.muted, marginTop: 6 }}>{c.what}</div>
          </div>
        );
      })}
      <div
        style={{
          position: "absolute",
          top: 640,
          padding: "26px 46px",
          border: `10px solid ${C.loss}`,
          borderRadius: 24,
          backgroundColor: "rgba(18,19,22,0.88)",
          color: C.loss,
          fontSize: 82,
          fontWeight: 800,
          textTransform: "uppercase",
          letterSpacing: 2,
          textAlign: "center",
          lineHeight: 1.05,
          rotate: "-7deg",
          scale: String(slam(frame, STAMP, 2.6)),
          opacity: appear(frame, STAMP, 2),
        }}
      >
        Фигура
        <br />
        без защиты
      </div>
      <div
        style={{
          position: "absolute",
          top: 1010,
          fontSize: 54,
          fontWeight: 800,
          opacity: appear(frame, STAMP + 10),
          scale: String(slam(frame, STAMP + 10, 1.6)),
        }}
      >
        <span style={{ color: C.loss }}>32 раза</span> <span style={{ color: C.muted }}>из 231 ошибки</span>
      </div>
    </AbsoluteFill>
  );
};
