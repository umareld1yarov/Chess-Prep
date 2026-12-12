import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { C, clamp, fontFamily } from "../theme";
import { appear, ease, shake, slam, slide } from "./motion";

// «Рейтинг 1300 — и ни с места? Вот почему:» Настоящее: рапид 1312, лучший 1391.
const STUCK = 49; // «— и ни с места?»

export const Rating: React.FC = () => {
  const frame = useCurrentFrame();
  const rating = 1312;
  const line = interpolate(frame, [STUCK, STUCK + 10], [0, 1], { ...clamp, easing: ease });

  return (
    <AbsoluteFill style={{ backgroundColor: C.bg, fontFamily, color: C.text, alignItems: "center" }}>
      <div
        style={{
          position: "absolute",
          top: 330,
          fontSize: 50,
          fontWeight: 600,
          color: C.muted,
          opacity: appear(frame, 0),
          translate: slide(frame, 0, "0px 30px"),
        }}
      >
        Ваш рейтинг · рапид
      </div>
      <div
        style={{
          position: "absolute",
          top: 560,
          display: "flex",
          alignItems: "center",
          gap: 30,
          opacity: interpolate(frame, [STUCK, STUCK + 6], [0, 1], clamp),
        }}
      >
        <div style={{ width: 300 * line, borderTop: `6px dashed ${C.muted}`, opacity: 0.6 }} />
        <div style={{ fontSize: 46, fontWeight: 700, color: C.muted }}>цель 1500</div>
      </div>
      <div
        style={{
          position: "absolute",
          top: 640,
          fontSize: 330,
          fontWeight: 800,
          letterSpacing: -10,
          fontVariantNumeric: "tabular-nums",
          scale: String(slam(frame, 0, 1.3)),
          translate: `${shake(frame, STUCK)}px 0px`,
        }}
      >
        {rating}
      </div>
      <div
        style={{
          position: "absolute",
          top: 1010,
          height: 10,
          borderRadius: 5,
          width: 760 * line,
          backgroundColor: C.loss,
        }}
      />
      <div
        style={{
          position: "absolute",
          top: 1060,
          display: "flex",
          gap: 20,
          fontSize: 44,
          fontWeight: 700,
          opacity: appear(frame, STUCK + 8),
          translate: slide(frame, STUCK + 8, "0px 30px"),
        }}
      >
        <span style={{ color: C.loss }}>ни с места</span>
        <span style={{ color: C.muted }}>· лучший был 1391</span>
      </div>
    </AbsoluteFill>
  );
};
