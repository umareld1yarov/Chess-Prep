import { Chess } from "chess.js";
import { Easing, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { defaultPieces } from "react-chessboard";

// Доска как в приложении (те же клетки и фигуры react-chessboard), ходы едут по времени озвучки.
const LIGHT = "#ebdcc4";
const DARK = "#b38d66";
const FILES = "abcdefgh";
const ease = Easing.bezier(0.33, 0, 0.2, 1);
const MOVE_TIME = 0.28;

export type TimedMove = { san: string; at: number };
export type Arrow = { from: string; to: string; color: string; at: number };
export type Ring = { sq: string; color: string; at: number };

type Piece = { id: number; code: string; sq: string; born: number; died: number; path: { at: number; from: string; to: string }[] };

function track(startMoves: string[], moves: TimedMove[], fen?: string) {
  const chess = fen ? new Chess(fen) : new Chess();
  for (const m of startMoves) chess.move(m);
  const pieces: Piece[] = [];
  chess.board().forEach((row) =>
    row.forEach((p) => {
      if (p) pieces.push({ id: pieces.length, code: `${p.color}${p.type.toUpperCase()}`, sq: p.square, born: -1, died: Infinity, path: [] });
    }),
  );
  const at = (sq: string) => pieces.find((p) => p.sq === sq && p.died === Infinity);
  for (const m of moves) {
    const mv = chess.move(m.san);
    const victimSq = mv.flags.includes("e") ? `${mv.to[0]}${mv.from[1]}` : mv.to;
    const victim = mv.captured ? at(victimSq) : undefined;
    if (victim) victim.died = m.at + MOVE_TIME * 0.7;
    const mover = at(mv.from)!;
    mover.path.push({ at: m.at, from: mv.from, to: mv.to });
    mover.sq = mv.to;
    if (mv.flags.includes("k") || mv.flags.includes("q")) {
      const rank = mv.from[1];
      const [rf, rt] = mv.flags.includes("k") ? [`h${rank}`, `f${rank}`] : [`a${rank}`, `d${rank}`];
      const rook = at(rf)!;
      rook.path.push({ at: m.at, from: rf, to: rt });
      rook.sq = rt;
    }
  }
  return pieces;
}

export function fenAfter(moves: string[]) {
  const c = new Chess();
  for (const m of moves) c.move(m);
  return c.fen();
}

export const Board: React.FC<{
  size: number;
  start?: string[];
  moves?: TimedMove[];
  arrows?: Arrow[];
  rings?: Ring[];
  orientation?: "white" | "black";
  fen?: string;
  squares?: { sq: string; color: string }[];
}> = ({ size, start = [], moves = [], arrows = [], rings = [], orientation = "white", fen, squares = [] }) => {
  const t = useCurrentFrame() / useVideoConfig().fps;
  const cell = size / 8;
  const xy = (sq: string) => {
    const f = FILES.indexOf(sq[0]);
    const r = Number(sq[1]) - 1;
    return orientation === "white" ? { x: f * cell, y: (7 - r) * cell } : { x: (7 - f) * cell, y: r * cell };
  };
  const pieces = track(start, moves, fen);

  return (
    <div style={{ position: "relative", width: size, height: size, borderRadius: 14, overflow: "hidden", boxShadow: "0 50px 100px rgba(0,0,0,0.7)" }}>
      {Array.from({ length: 64 }, (_, i) => (
        <div
          key={i}
          style={{ position: "absolute", left: (i % 8) * cell, top: Math.floor(i / 8) * cell, width: cell, height: cell, backgroundColor: ((i % 8) + Math.floor(i / 8)) % 2 ? DARK : LIGHT }}
        />
      ))}
      {squares.map((q, i) => {
        const { x, y } = xy(q.sq);
        return <div key={`q${i}`} style={{ position: "absolute", left: x, top: y, width: cell, height: cell, background: q.color }} />;
      })}
      {rings.map((r, i) => {
        const p = interpolate(t, [r.at, r.at + 0.2], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: ease });
        const { x, y } = xy(r.sq);
        return (
          <div
            key={i}
            style={{ position: "absolute", left: x, top: y, width: cell, height: cell, borderRadius: cell, border: `${cell * 0.09}px solid ${r.color}`, opacity: p, scale: String(2.2 - 1.2 * p), boxShadow: `0 0 ${cell * 0.4}px ${r.color}` }}
          />
        );
      })}
      {pieces.map((p) => {
        if (t < p.born || t > p.died + 0.15) return null;
        let pos = xy(p.sq);
        // Положение на момент t: последний начатый ход — в пути, иначе на поле.
        const done = p.path.filter((s) => s.at <= t);
        const future = p.path.filter((s) => s.at > t);
        if (done.length) {
          const s = done[done.length - 1];
          const k = interpolate(t, [s.at, s.at + MOVE_TIME], [0, 1], { extrapolateRight: "clamp", easing: ease });
          const a = xy(s.from);
          const b = xy(s.to);
          pos = { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k };
        } else if (future.length) pos = xy(future[0].from);
        const moving = done.length > 0 && t < done[done.length - 1].at + MOVE_TIME;
        const fade = t > p.died ? 1 - (t - p.died) / 0.15 : 1;
        const render = defaultPieces[p.code as keyof typeof defaultPieces];
        return (
          <div key={p.id} style={{ position: "absolute", left: pos.x, top: pos.y, width: cell, height: cell, opacity: fade, scale: moving ? "1.12" : "1", zIndex: moving ? 2 : 1 }}>
            {render?.()}
          </div>
        );
      })}
      <svg viewBox="0 0 8 8" style={{ position: "absolute", inset: 0, width: size, height: size, zIndex: 3 }}>
        {arrows.map((a, i) => {
          const p = interpolate(t, [a.at, a.at + 0.25], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: ease });
          if (p <= 0) return null;
          const A = xy(a.from);
          const B = xy(a.to);
          const x1 = A.x / cell + 0.5;
          const y1 = A.y / cell + 0.5;
          const x2 = x1 + (B.x / cell + 0.5 - x1) * p;
          const y2 = y1 + (B.y / cell + 0.5 - y1) * p;
          const ang = Math.atan2(y2 - y1, x2 - x1);
          const hx = x2 - Math.cos(ang) * 0.32;
          const hy = y2 - Math.sin(ang) * 0.32;
          const n = { x: -Math.sin(ang) * 0.3, y: Math.cos(ang) * 0.3 };
          return (
            <g key={i} opacity={0.9}>
              <line x1={x1} y1={y1} x2={hx} y2={hy} stroke={a.color} strokeWidth={0.2} strokeLinecap="round" />
              <polygon points={`${x2},${y2} ${hx + n.x},${hy + n.y} ${hx - n.x},${hy - n.y}`} fill={a.color} />
            </g>
          );
        })}
      </svg>
    </div>
  );
};
