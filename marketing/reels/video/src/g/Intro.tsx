import { interpolate, spring, useCurrentFrame } from "remotion";
import { defaultPieces } from "react-chessboard";
import { C, fontFamily } from "../theme";
import { KLine } from "../v2/Kinetic";
import { FPS2 } from "../v2/time";
import { Obj } from "../v2/World";
import { ST } from "./camera";
import { ph, wAt } from "./time";

// Станция 1 «Завтра играешь с другом?»: белый и чёрный короли с весом опускаются друг против друга.
// Станция 2 «Его слабости уже известны.»: в его короля стекаются карточки-партии, счётчик до 100.
export const KING_W = 0.2;
export const KING_B = wAt(0, 3) - 0.05;
export const KNOWN = wAt(1, 3);
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const rand = (i: number) => {
  const x = Math.sin(i * 57.3 + 9.1) * 43758.5453;
  return x - Math.floor(x);
};

export const King: React.FC<{ color: "w" | "b"; size: number; style?: React.CSSProperties }> = ({ color, size, style }) => (
  <div style={{ width: size, height: size, ...style }}>{defaultPieces[`${color}K`]?.()}</div>
);

const Drop: React.FC<{ at: number; x: number; color: "w" | "b" }> = ({ at, x, color }) => {
  const frame = useCurrentFrame();
  const t = frame / FPS2;
  const p = spring({ frame: frame - at * FPS2, fps: FPS2, config: { damping: 10, stiffness: 150, mass: 1.3 } });
  const squash = t >= at + 0.18 ? Math.exp(-(t - at - 0.18) * 10) : 0;
  return (
    <>
      <Obj z={ST[0]} x={x} y={690} rx={90} fog={false} dof={0}>
        <div style={{ width: 380, height: 380, borderRadius: "50%", background: "radial-gradient(circle, rgba(255,255,255,0.12), transparent 65%)", opacity: p }} />
      </Obj>
      <Obj z={ST[0]} x={x} y={interpolate(p, [0, 1], [-120, 420])} fog={false}>
        <King color={color} size={520} style={{ opacity: interpolate(t, [at, at + 0.08], [0, 1], clamp), scale: `${1 + squash * 0.08} ${1 - squash * 0.08}`, transformOrigin: "50% 100%" }} />
      </Obj>
    </>
  );
};

export const Intro: React.FC = () => {
  const frame = useCurrentFrame();
  const t = frame / FPS2;
  const count = Math.round(interpolate(t, [1.75, KNOWN], [0, 100], { ...clamp, easing: (x) => 1 - (1 - x) ** 2 }));
  const flash = t >= KNOWN ? Math.exp(-(t - KNOWN) * 6) : 0;
  const q = ph(0);
  const k = ph(1);

  return (
    <>
      <Obj z={ST[0]} y={-430} fog={false}>
        <KLine words={q.slice(0, 2)} size={120} />
      </Obj>
      <Obj z={ST[0]} y={-290} fog={false}>
        <KLine words={q.slice(2)} size={120} color={(_, i) => (i === 1 ? C.felt : C.text)} />
      </Obj>
      <Drop at={KING_W} x={-250} color="w" />
      <Drop at={KING_B} x={250} color="b" />

      <Obj z={ST[1]} y={-470} fog={false}>
        <KLine words={k.slice(0, 2)} size={104} />
      </Obj>
      <Obj z={ST[1]} y={-345} fog={false}>
        <KLine words={k.slice(2)} size={104} color={(_, i) => (i === 1 ? C.amber : C.text)} />
      </Obj>
      <Obj z={ST[1]} y={150} fog={false}>
        <King color="b" size={460} style={{ filter: `drop-shadow(0 0 ${20 + flash * 80}px rgba(232,195,122,${0.25 + flash * 0.6}))` }} />
      </Obj>
      {Array.from({ length: 36 }, (_, i) => {
        const t0 = 1.65 + i * 0.03;
        const p = interpolate(t, [t0, t0 + 0.45], [0, 1], { ...clamp, easing: (x) => x * x });
        if (p <= 0 || p >= 1) return null;
        const ang = rand(i) * Math.PI * 2;
        const r = 900 + rand(i + 3) * 500;
        return (
          <Obj key={i} z={ST[1] + (1 - p) * (300 + rand(i + 7) * 600)} x={Math.cos(ang) * r * (1 - p)} y={150 + Math.sin(ang) * r * (1 - p)} fog={false} dof={0.5}>
            <div
              style={{
                width: 110,
                height: 110,
                borderRadius: 10,
                background: "repeating-conic-gradient(#b38d66 0 25%, #ebdcc4 0 50%) 0 0 / 27.5px 27.5px",
                boxShadow: "0 10px 30px rgba(0,0,0,0.6)",
                rotate: `${(rand(i + 1) - 0.5) * 90 * (1 - p)}deg`,
                scale: String(1 - p * 0.7),
                opacity: 1 - p * 0.6,
              }}
            />
          </Obj>
        );
      })}
      <Obj z={ST[1]} y={480} fog={false}>
        <div style={{ fontFamily, fontWeight: 800, fontSize: 64, color: C.text, opacity: interpolate(t, [1.7, 1.85], [0, 1], clamp), scale: String(1 + flash * 0.15) }}>
          {count} <span style={{ color: C.muted, fontWeight: 600, fontSize: 48 }}>его партий</span>
        </div>
      </Obj>
    </>
  );
};
