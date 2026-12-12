import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { C, clamp, fontFamily } from "../theme";
import { appear, ease, slam, slide } from "./motion";

// «Chess Prep. Цель — полторы тысячи.» Логотип, затем полоса цели 1312 → 1500.
export const GOAL_AT = 26; // «Цель —»
export const TARGET_AT = 42; // «полторы тысячи»
export const CTA_AT = 70;

export const Goal: React.FC = () => {
  const frame = useCurrentFrame();
  const fill = interpolate(frame, [GOAL_AT + 4, TARGET_AT + 6], [0, 1], { ...clamp, easing: ease });
  const cells = [C.felt, "#e9dcc0", "#b58c62", C.amber];

  return (
    <AbsoluteFill style={{ backgroundColor: C.bg, fontFamily, color: C.text, alignItems: "center" }}>
      <div
        style={{
          position: "absolute",
          top: 300,
          display: "flex",
          alignItems: "center",
          gap: 34,
          scale: String(slam(frame, 0, 1.5)),
        }}
      >
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "70px 70px",
            borderRadius: 24,
            overflow: "hidden",
            rotate: interpolate(frame, [0, 10], ["-90deg", "0deg"], { ...clamp, easing: ease }),
          }}
        >
          {cells.map((c) => (
            <div key={c} style={{ width: 70, height: 70, backgroundColor: c }} />
          ))}
        </div>
        <div style={{ fontSize: 110, fontWeight: 800, letterSpacing: -3 }}>Chess Prep</div>
      </div>

      <div style={{ position: "absolute", top: 640, left: 110, right: 110, opacity: appear(frame, GOAL_AT) }}>
        <div style={{ fontSize: 52, fontWeight: 700, color: C.muted, translate: slide(frame, GOAL_AT, "0px 30px") }}>Цель</div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginTop: 20 }}>
          <span style={{ fontSize: 70, fontWeight: 800, color: C.muted }}>1312</span>
          <span
            style={{
              fontSize: 200,
              fontWeight: 800,
              color: C.felt,
              letterSpacing: -6,
              scale: String(slam(frame, TARGET_AT, 2)),
              opacity: appear(frame, TARGET_AT, 2),
              transformOrigin: "right bottom",
            }}
          >
            1500
          </span>
        </div>
        <div style={{ height: 40, borderRadius: 20, backgroundColor: C.sheet, marginTop: 30, overflow: "hidden" }}>
          <div style={{ height: 40, width: `${fill * 100}%`, borderRadius: 20, backgroundColor: C.felt }} />
        </div>
      </div>

      <div
        style={{
          position: "absolute",
          top: 1160,
          padding: "30px 64px",
          borderRadius: 999,
          backgroundColor: C.felt,
          color: "#0e1a14",
          fontSize: 54,
          fontWeight: 800,
          opacity: appear(frame, CTA_AT),
          scale: String(slam(frame, CTA_AT, 0.7)),
        }}
      >
        Ссылка в профиле
      </div>
    </AbsoluteFill>
  );
};
