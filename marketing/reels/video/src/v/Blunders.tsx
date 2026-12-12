import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { C, clamp, fontFamily } from "../theme";
import { appear, ease, slam, slide } from "./motion";

// «В среднем два зевка за партию.» Настоящее (рапид, 65 партий): за партию зевков 2,3,
// ошибок 1,2, неточностей 2,7.
const SLAM = 14;
const BARS = [
  { label: "зевки", value: 2.3, color: C.loss },
  { label: "ошибки", value: 1.2, color: C.amber },
  { label: "неточности", value: 2.7, color: C.line },
];

export const Blunders: React.FC = () => {
  const frame = useCurrentFrame();

  return (
    <AbsoluteFill style={{ backgroundColor: C.bg, fontFamily, color: C.text }}>
      <div
        style={{
          position: "absolute",
          top: 240,
          left: 90,
          fontSize: 48,
          fontWeight: 600,
          color: C.muted,
          opacity: appear(frame, 0),
        }}
      >
        В среднем за партию
      </div>
      <div style={{ position: "absolute", top: 330, left: 90, display: "flex", alignItems: "baseline", gap: 30 }}>
        <span
          style={{
            fontSize: 300,
            fontWeight: 800,
            color: C.loss,
            lineHeight: 1,
            letterSpacing: -8,
            scale: String(slam(frame, SLAM, 2.4)),
            opacity: appear(frame, SLAM, 2),
            transformOrigin: "left bottom",
          }}
        >
          2,3
        </span>
        <span style={{ fontSize: 70, fontWeight: 800, opacity: appear(frame, SLAM + 6), translate: slide(frame, SLAM + 6, "40px 0px") }}>
          зевка
        </span>
      </div>
      {BARS.map((b, i) => {
        const at = 24 + i * 5;
        const grow = interpolate(frame, [at, at + 12], [0, 1], { ...clamp, easing: ease });
        return (
          <div key={b.label} style={{ position: "absolute", top: 760 + i * 130, left: 90, right: 90, opacity: appear(frame, at, 3) }}>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 42, fontWeight: 700, marginBottom: 14 }}>
              <span style={{ color: i === 0 ? C.text : C.muted }}>{b.label}</span>
              <span style={{ color: i === 0 ? C.loss : C.muted }}>{b.value.toString().replace(".", ",")}</span>
            </div>
            <div style={{ height: 26, borderRadius: 13, backgroundColor: C.sheet }}>
              <div style={{ height: 26, borderRadius: 13, width: `${(b.value / 3) * 100 * grow}%`, backgroundColor: b.color }} />
            </div>
          </div>
        );
      })}
      <div style={{ position: "absolute", top: 1170, left: 90, fontSize: 36, color: C.muted, opacity: appear(frame, 40) }}>
        рапид · 65 партий
      </div>
    </AbsoluteFill>
  );
};
