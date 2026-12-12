import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import { C, clamp, fontFamily } from "../theme";

// «И даёт их решать, пока не перестанешь.» Настоящая позиция из «Фигур без защиты»:
// в партии 4 дек. сыграно 25. ♗b4, лучший ход — b4.
const BOARD = 920;
const CELL = BOARD / 8;
const ANSWER = 32;

export const Train: React.FC = () => {
  const frame = useCurrentFrame();
  const ease = Easing.bezier(0.16, 1, 0.3, 1);
  const solved = interpolate(frame, [ANSWER, ANSWER + 6], [0, 1], clamp);

  return (
    <AbsoluteFill style={{ backgroundColor: C.bg, fontFamily, color: C.text }}>
      <div
        style={{
          position: "absolute",
          top: 140,
          width: "100%",
          textAlign: "center",
          fontSize: 44,
          fontWeight: 600,
          color: C.muted,
        }}
      >
        Тренировка · <span style={{ color: C.text }}>фигуры без защиты</span>
      </div>
      <div style={{ position: "absolute", top: 212, width: "100%", display: "flex", justifyContent: "center", gap: 14 }}>
        {Array.from({ length: 10 }, (_, i) => (
          <div
            key={i}
            style={{
              width: 62,
              height: 12,
              borderRadius: 6,
              backgroundColor: i === 0 && solved > 0.5 ? C.felt : C.line,
            }}
          />
        ))}
      </div>
      <div
        style={{
          position: "absolute",
          left: (1080 - BOARD) / 2,
          top: 260,
          width: BOARD,
          height: BOARD,
          borderRadius: 18,
          overflow: "hidden",
          boxShadow: "0 30px 80px rgba(0,0,0,0.6)",
          scale: String(interpolate(frame, [0, 7], [0.88, 1], { ...clamp, easing: ease })),
          opacity: interpolate(frame, [0, 5], [0, 1], clamp),
        }}
      >
        <Img src={staticFile("shots/train-board.png")} style={{ position: "absolute", width: BOARD, height: BOARD }} />
        <Img
          src={staticFile("shots/train-answer-board.png")}
          style={{ position: "absolute", width: BOARD, height: BOARD, opacity: solved }}
        />
        <div
          style={{
            position: "absolute",
            left: CELL,
            top: CELL * 4,
            width: CELL,
            height: CELL,
            border: `8px solid ${C.felt}`,
            borderRadius: 10,
            opacity: solved,
            scale: String(interpolate(frame, [ANSWER, ANSWER + 8], [1.6, 1], { ...clamp, easing: ease })),
          }}
        />
      </div>
      <div
        style={{
          position: "absolute",
          top: 1220,
          left: 90,
          right: 90,
          height: 140,
          borderRadius: 26,
          border: `2px solid ${solved > 0.5 ? C.felt : C.line}`,
          backgroundColor: C.sheet,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 22,
          fontSize: 56,
          fontWeight: 800,
        }}
      >
        {solved > 0.5 ? (
          <span style={{ scale: String(interpolate(frame, [ANSWER + 3, ANSWER + 10], [0.7, 1], { ...clamp, easing: ease })) }}>
            <span style={{ color: C.felt }}>✓</span> Лучший ход — <span style={{ color: C.felt }}>b4</span>
          </span>
        ) : (
          <span>Найдите ход лучше</span>
        )}
      </div>
    </AbsoluteFill>
  );
};
