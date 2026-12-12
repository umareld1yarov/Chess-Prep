import { interpolate } from "remotion";
import { useT } from "./motion";

// Курсор поверх кадра (экранные координаты 1080×1920). Путь — ключи [время, x, y];
// клики — моменты нажатия: курсор сжимается, от кончика расходится кольцо.
export type CursorKey = [t: number, x: number, y: number];

export const Cursor: React.FC<{ path: CursorKey[]; clicks?: number[]; from: number; to: number }> = ({ path, clicks = [], from, to }) => {
  const t = useT();
  if (t < from || t > to) return null;
  const ts = path.map((k) => k[0]);
  const opt = { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: (x: number) => x * x * (3 - 2 * x) } as const;
  const x = interpolate(t, ts, path.map((k) => k[1]), opt);
  const y = interpolate(t, ts, path.map((k) => k[2]), opt);
  const fade = interpolate(t, [from, from + 0.15, to - 0.15, to], [0, 1, 1, 0]);
  const press = clicks.reduce((m, c) => Math.max(m, t >= c && t < c + 0.18 ? 1 - Math.abs(t - c - 0.06) / 0.12 : 0), 0);
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, pointerEvents: "none", opacity: fade }}>
      {clicks.map((c, i) => {
        const p = interpolate(t, [c, c + 0.45], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
        if (t < c || p >= 1) return null;
        return <div key={i} style={{ position: "absolute", left: x - 60 * p - 10, top: y - 60 * p - 10, width: 20 + 120 * p, height: 20 + 120 * p, borderRadius: "50%", border: `4px solid rgba(255,255,255,${0.8 * (1 - p)})` }} />;
      })}
      <svg width={64} height={64} viewBox="0 0 24 24" style={{ position: "absolute", left: x - 6, top: y - 3, scale: String(1 - press * 0.15), transformOrigin: "6px 3px", filter: "drop-shadow(0 6px 10px rgba(0,0,0,0.6))" }}>
        <path d="M5 2 L5 20 L9.5 15.5 L12.5 22 L15.5 20.7 L12.6 14.3 L19 14.3 Z" fill="#fff" stroke="#111" strokeWidth={1.3} strokeLinejoin="round" />
      </svg>
    </div>
  );
};
