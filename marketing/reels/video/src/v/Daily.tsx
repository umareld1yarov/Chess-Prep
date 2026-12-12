import { AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import { C, clamp, fontFamily } from "../theme";
import { appear, ease, slam, slide } from "./motion";

// «Chess Prep находит его в твоих партиях и даёт 12 позиций в день.»
// Сначала — настоящая последняя партия (слон c5 без защиты), затем «Тренировка на сегодня»: 12 позиций.
const BOARD = 820;
const CELL = BOARD / 8;
export const SWITCH = 60;
export const CELLS_AT = 72; // слово «двенадцать»
export const CELL_STEP = 3;

export const Daily: React.FC = () => {
  const frame = useCurrentFrame();
  const out = interpolate(frame, [SWITCH, SWITCH + 8], [0, 1], { ...clamp, easing: ease });
  const zoom = interpolate(frame, [0, SWITCH], [1, 1.12], clamp);

  return (
    <AbsoluteFill style={{ backgroundColor: C.bg, fontFamily, color: C.text, alignItems: "center" }}>
      <div
        style={{
          position: "absolute",
          top: 260,
          width: BOARD,
          height: BOARD,
          borderRadius: 18,
          overflow: "hidden",
          boxShadow: "0 30px 80px rgba(0,0,0,0.6)",
          scale: String(zoom * (1 - 0.3 * out)),
          translate: `0px ${-500 * out}px`,
          opacity: 1 - out,
        }}
      >
        <Img src={staticFile("shots/last-game-board.png")} style={{ width: BOARD, height: BOARD }} />
        <div
          style={{
            position: "absolute",
            left: CELL * 5,
            top: CELL * 4,
            width: CELL,
            height: CELL,
            borderRadius: CELL,
            border: `9px solid ${C.loss}`,
            scale: String(slam(frame, 10, 2)),
            opacity: appear(frame, 10, 3),
          }}
        />
      </div>
      <div
        style={{
          position: "absolute",
          top: 140,
          fontSize: 46,
          fontWeight: 700,
          opacity: appear(frame, 14) * (1 - out),
          translate: slide(frame, 14, "0px 30px"),
        }}
      >
        Нашли в вашей партии · <span style={{ color: C.loss }}>фигура без защиты</span>
      </div>

      <div
        style={{
          position: "absolute",
          top: 300,
          left: 90,
          right: 90,
          opacity: out,
          translate: `0px ${(1 - out) * 400}px`,
        }}
      >
        <div style={{ fontSize: 48, fontWeight: 600, color: C.muted }}>Тренировка на сегодня</div>
        <div style={{ display: "flex", alignItems: "baseline", gap: 24, marginTop: 8 }}>
          <span style={{ fontSize: 220, fontWeight: 800, color: C.felt, lineHeight: 1, scale: String(slam(frame, CELLS_AT, 1.8)), transformOrigin: "left bottom" }}>
            12
          </span>
          <span style={{ fontSize: 60, fontWeight: 800 }}>позиций</span>
        </div>
        <div style={{ fontSize: 40, color: C.muted, marginTop: 4 }}>из ваших же ошибок · ~12 минут</div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 22, marginTop: 70 }}>
          {Array.from({ length: 12 }, (_, i) => {
            const at = CELLS_AT + 4 + i * CELL_STEP;
            const on = appear(frame, at, 3);
            return (
              <div
                key={i}
                style={{
                  height: 150,
                  borderRadius: 26,
                  backgroundColor: on > 0.5 ? C.felt : C.sheet,
                  border: `2px solid ${on > 0.5 ? C.felt : C.line}`,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 70,
                  fontWeight: 800,
                  color: "#0e1a14",
                  scale: String(on > 0 ? slam(frame, at, 1.25) : 1),
                }}
              >
                {on > 0.5 ? "✓" : ""}
              </div>
            );
          })}
        </div>
      </div>
    </AbsoluteFill>
  );
};
