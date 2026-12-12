import { interpolate, spring, useCurrentFrame } from "remotion";
import { C, fontFamily } from "../theme";
import { STATION } from "./camera";
import { KLine } from "./Kinetic";
import { FPS2, atWord, phrase } from "./time";
import { FLOOR_Y, Obj } from "./World";

// «Вот почему:» — слова висят в коридоре, камера пролетает сквозь них.
// Станция 2: «в среднем 2,3 зевка за партию.» (рапид, 65 партий: 2,3 зевка за партию).
// 2,3 прилетает из глубины и бьёт на своём слове; на пол сыплются красные фишки-зевки.
const Z = STATION[1];
export const SLAM = atWord(3, 2);
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const rand = (i: number) => {
  const x = Math.sin(i * 91.7 + 17.3) * 43758.5453;
  return x - Math.floor(x);
};

export const S2Blunders: React.FC = () => {
  const frame = useCurrentFrame();
  const t = frame / FPS2;
  const hit = spring({ frame: frame - (SLAM - 0.12) * FPS2, fps: FPS2, config: { damping: 10, stiffness: 160, mass: 1.1 } });
  const sq = t >= SLAM ? Math.exp(-(t - SLAM) * 9) : 0;

  return (
    <>
      <Obj z={-1530} x={0} y={-60} fog={false} dof={0.6}>
        <KLine words={phrase(2)} size={150} />
      </Obj>

      <Obj z={Z} y={-430} fog={false}>
        <KLine words={phrase(3).slice(0, 2)} size={70} color={() => C.muted} />
      </Obj>
      <Obj z={Z + (1 - hit) * 900} y={-140} fog={false} dof={0.4}>
        <div
          style={{
            fontFamily,
            fontWeight: 800,
            fontSize: 460,
            letterSpacing: -16,
            lineHeight: 1,
            color: C.loss,
            opacity: t >= SLAM - 0.12 ? 1 : 0,
            scale: `${1 + sq * 0.12} ${1 - sq * 0.1}`,
            textShadow: `0 0 ${60 * sq}px rgba(229,83,75,0.7)`,
          }}
        >
          2,3
        </div>
      </Obj>
      <Obj z={Z} y={190} fog={false}>
        <KLine words={phrase(3).slice(3)} size={92} />
      </Obj>
      <Obj z={Z} y={310} fog={false}>
        <div style={{ fontFamily, fontSize: 40, fontWeight: 600, color: C.muted, opacity: interpolate(t, [SLAM + 0.5, SLAM + 0.7], [0, 1], clamp) }}>
          за партию в рапиде · 65 партий
        </div>
      </Obj>

      {Array.from({ length: 14 }, (_, i) => {
        const t0 = SLAM + 0.06 + i * 0.045;
        const p = spring({ frame: frame - t0 * FPS2, fps: FPS2, config: { damping: 8, stiffness: 200 } });
        const side = i % 2 ? 1 : -1;
        return (
          <Obj key={i} z={Z + 300 - rand(i) * 1100} x={side * (260 + rand(i + 4) * 700)} y={interpolate(p, [0, 1], [-900, FLOOR_Y - 6])} rx={-90} fog={false}>
            <div style={{ width: 90, height: 90, borderRadius: 45, backgroundColor: C.loss, opacity: t >= t0 ? 0.9 : 0, boxShadow: "0 0 30px rgba(229,83,75,0.5)" }} />
          </Obj>
        );
      })}
    </>
  );
};

