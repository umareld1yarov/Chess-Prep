import { interpolate, spring, useCurrentFrame } from "remotion";
import { C, fontFamily } from "../theme";
import { STATION } from "./camera";
import { KLine, KWord } from "./Kinetic";
import { FPS2, atWord, phrase } from "./time";
import { Obj } from "./World";

// Станция 1. «Рейтинг 1300 — и ни с места?» Рейтинг 1312 — тяжёлый объёмный объект.
// Падает на слове «1300», на «ни с места» — удар: вжимается, дрожит, по полу расходится волна.
const Z = STATION[0];
export const DROP = atWord(0, 1) - 0.08;
export const THUD = atWord(1, 2);

const Extruded: React.FC<{ text: string; size: number }> = ({ text, size }) => (
  <div style={{ position: "relative", transformStyle: "preserve-3d", fontFamily, fontWeight: 800, fontSize: size, letterSpacing: -size * 0.03, lineHeight: 1 }}>
    {Array.from({ length: 12 }, (_, i) => (
      <div key={i} style={{ position: i ? "absolute" : "relative", inset: 0, transform: `translateZ(${-i * 3}px)`, color: i ? `rgb(${60 - i * 3},${61 - i * 3},${66 - i * 3})` : C.text }}>
        {text}
      </div>
    )).reverse()}
  </div>
);

export const S1Rating: React.FC = () => {
  const frame = useCurrentFrame();
  const t = frame / FPS2;
  const fall = spring({ frame: frame - DROP * FPS2, fps: FPS2, config: { damping: 9, stiffness: 140, mass: 1.2 } });
  const thud = t >= THUD ? Math.exp(-(t - THUD) * 7) : 0;
  const shake = thud * Math.sin((t - THUD) * 70) * 22;
  const ring = interpolate(t, [THUD, THUD + 0.6], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  return (
    <>
      <Obj z={Z} y={-360} fog={false}>
        <KWord w={phrase(0)[0]} size={86} color={C.muted} weight={700} />
      </Obj>
      <Obj z={Z} y={interpolate(fall, [0, 1], [-1100, -90]) + thud * 26} x={shake} style={{ transformStyle: "preserve-3d" }} fog={false}>
        <div style={{ opacity: t >= DROP ? 1 : 0, rotate: `${(1 - fall) * -6}deg`, transformStyle: "preserve-3d" }}>
          <Extruded text="1312" size={400} />
        </div>
      </Obj>
      <Obj z={Z} y={120} fog={false}>
        <div
          style={{
            width: 820 * Math.min(1, fall * 1.2),
            height: 12,
            borderRadius: 6,
            backgroundColor: t >= THUD ? C.loss : C.line,
            boxShadow: t >= THUD ? `0 0 ${40 * thud}px ${C.loss}` : undefined,
          }}
        />
      </Obj>
      <Obj z={Z} y={260} fog={false}>
        <KLine words={phrase(1)} size={96} color={(w, i) => (i >= 2 ? C.loss : C.text)} />
      </Obj>
      <Obj z={Z} y={380} fog={false}>
        <div style={{ fontFamily, fontSize: 40, fontWeight: 600, color: C.muted, opacity: interpolate(t, [THUD + 0.2, THUD + 0.4], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) }}>
          рапид · лучший был 1391
        </div>
      </Obj>
      <Obj z={Z + 40} y={700} rx={90} fog={false} dof={0}>
        <div
          style={{
            width: 900 + ring * 1400,
            height: 900 + ring * 1400,
            borderRadius: "50%",
            border: `${8 * (1 - ring)}px solid ${C.loss}`,
            opacity: (1 - ring) * (t >= THUD ? 1 : 0),
          }}
        />
      </Obj>
    </>
  );
};
