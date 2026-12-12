import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import { C, clamp, fontFamily } from "../theme";

// «А вот так.» Настоящая последняя партия: 7… g6 — зевок, слон c5 без защиты, ♕xc5.
// Доска чёрными снизу: клетка (столбец, ряд от верха) — c5 = (5, 4), h5 = (0, 4).
const BOARD = 920;
const CELL = BOARD / 8;
const center = (col: number, row: number) => [(col + 0.5) * CELL, (row + 0.5) * CELL];

export const Blunder: React.FC = () => {
  const frame = useCurrentFrame();
  const ease = Easing.bezier(0.16, 1, 0.3, 1);
  const [cx, cy] = center(5, 4);
  const [qx, qy] = center(0, 4);
  const arrow = interpolate(frame, [22, 29], [0, 1], { ...clamp, easing: ease });

  return (
    <AbsoluteFill style={{ backgroundColor: C.bg, fontFamily }}>
      <div
        style={{
          position: "absolute",
          top: 150,
          width: "100%",
          textAlign: "center",
          fontSize: 44,
          fontWeight: 600,
          color: C.muted,
          opacity: interpolate(frame, [2, 6], [0, 1], clamp),
        }}
      >
        Ваша последняя партия · рапид
      </div>
      <div
        style={{
          position: "absolute",
          left: (1080 - BOARD) / 2,
          top: 240,
          width: BOARD,
          height: BOARD,
          borderRadius: 18,
          overflow: "hidden",
          boxShadow: "0 30px 80px rgba(0,0,0,0.6)",
          scale: String(interpolate(frame, [0, 8], [1.35, 1], { ...clamp, easing: ease })),
          rotate: interpolate(frame, [0, 8], ["-4deg", "0deg"], { ...clamp, easing: ease }),
        }}
      >
        <Img src={staticFile("shots/last-game-board.png")} style={{ width: BOARD, height: BOARD }} />
        <svg width={BOARD} height={BOARD} style={{ position: "absolute", inset: 0 }}>
          <circle
            cx={cx}
            cy={cy}
            r={CELL * 0.52}
            fill="none"
            stroke={C.loss}
            strokeWidth={10}
            opacity={interpolate(frame, [15, 18], [0, 1], clamp)}
            style={{ scale: String(interpolate(frame, [15, 21], [1.8, 1], { ...clamp, easing: ease })), transformOrigin: `${cx}px ${cy}px` }}
          />
          <line
            x1={qx}
            y1={qy}
            x2={qx + (cx - qx - CELL * 0.45) * arrow}
            y2={cy}
            stroke={C.amber}
            strokeWidth={22}
            strokeLinecap="round"
            opacity={arrow > 0 ? 0.92 : 0}
          />
          {arrow > 0.95 ? (
            <polygon
              points={`${cx - CELL * 0.18},${cy} ${cx - CELL * 0.5},${cy - 30} ${cx - CELL * 0.5},${cy + 30}`}
              fill={C.amber}
              opacity={0.92}
            />
          ) : null}
        </svg>
      </div>
      <div
        style={{
          position: "absolute",
          top: 1200,
          left: 80,
          right: 80,
          display: "flex",
          justifyContent: "center",
          gap: 20,
          fontSize: 46,
          fontWeight: 700,
          opacity: interpolate(frame, [13, 17], [0, 1], clamp),
          translate: interpolate(frame, [13, 19], ["0px 30px", "0px 0px"], { ...clamp, easing: ease }),
        }}
      >
        <Chip dot={C.loss} label="Вы" move="7… g6" />
        <Chip dot={C.amber} label="Соперник" move="8. ♕xc5" />
      </div>
    </AbsoluteFill>
  );
};

export const Chip: React.FC<{ dot: string; label: string; move: string }> = ({ dot, label, move }) => (
  <div
    style={{
      display: "flex",
      alignItems: "center",
      gap: 16,
      padding: "16px 28px",
      borderRadius: 999,
      border: `2px solid ${C.line}`,
      backgroundColor: C.sheet,
      color: C.text,
    }}
  >
    <span style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: dot }} />
    <span style={{ color: C.muted, fontWeight: 600 }}>{label}</span>
    <span>{move}</span>
  </div>
);
