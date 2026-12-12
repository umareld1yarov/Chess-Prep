import { interpolate, spring, useCurrentFrame } from "remotion";
import { C, fontFamily } from "../theme";
import { STATION } from "./camera";
import { FPS2, at, atWord } from "./time";
import { FLOOR_Y, Obj } from "./World";

// Станция 3. «И чаще всего — один и тот же.» (субтитрами). Три настоящих зевка прилетают
// из глубины и ложатся веером; на «один» сверху падает штамп «Фигура без защиты», карты
// вздрагивают от удара. Ниже — «32 раза из 231» (фигуры без защиты в рапиде).
const Z = STATION[2];
export const DEAL = at(4) + 0.05;
export const STAMP = atWord(5, 0);
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

const CARDS = [
  { move: "25. ♗b4", what: "Слон под боем — ♕xb4", date: "4 дек.", x: -150, y: -330, rot: -9, from: [-1400, -300] },
  { move: "17. ♘e5", what: "Конь под боем — ♗xe5", date: "9 дек.", x: 0, y: -260, rot: 2, from: [0, -1500] },
  { move: "36… ♖e2", what: "Слон d5 без защиты", date: "26 нояб.", x: 150, y: -190, rot: 10, from: [1400, -200] },
];

export const S3Same: React.FC = () => {
  const frame = useCurrentFrame();
  const t = frame / FPS2;
  const stamp = spring({ frame: frame - (STAMP - 0.1) * FPS2, fps: FPS2, config: { damping: 12, stiffness: 220, mass: 0.9 } });
  const jolt = t >= STAMP ? Math.exp(-(t - STAMP) * 10) : 0;
  const ring = interpolate(t, [STAMP, STAMP + 0.5], [0, 1], clamp);

  return (
    <>
      {CARDS.map((c, i) => {
        const t0 = DEAL + i * 0.11;
        const p = spring({ frame: frame - t0 * FPS2, fps: FPS2, config: { damping: 13, stiffness: 120 } });
        return (
          <Obj key={c.move} z={Z - i * 6 + (1 - p) * 700} x={interpolate(p, [0, 1], [c.from[0], c.x])} y={interpolate(p, [0, 1], [c.from[1], c.y]) + jolt * (12 + i * 6)} fog={false}>
            <div
              style={{
                width: 620,
                padding: "38px 44px",
                borderRadius: 32,
                backgroundColor: C.sheet,
                border: `2px solid ${C.line}`,
                boxShadow: "0 30px 70px rgba(0,0,0,0.6)",
                rotate: `${c.rot * p + (1 - p) * 40}deg`,
                opacity: t >= t0 ? 1 : 0,
                fontFamily,
                color: C.text,
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
                <span style={{ fontSize: 62, fontWeight: 800 }}>{c.move}</span>
                <span style={{ fontSize: 34, color: C.muted, fontWeight: 600 }}>{c.date}</span>
              </div>
              <div style={{ fontSize: 44, fontWeight: 700, color: C.loss, marginTop: 8 }}>зевок</div>
              <div style={{ fontSize: 36, color: C.muted, marginTop: 4 }}>{c.what}</div>
            </div>
          </Obj>
        );
      })}

      <Obj z={Z + 30 + (1 - stamp) * 900} y={-250} fog={false} dof={0.3}>
        <div
          style={{
            padding: "26px 46px",
            border: `12px solid ${C.loss}`,
            borderRadius: 26,
            backgroundColor: "rgba(18,19,22,0.9)",
            color: C.loss,
            fontFamily,
            fontSize: 92,
            fontWeight: 800,
            textTransform: "uppercase",
            textAlign: "center",
            lineHeight: 1.02,
            rotate: `${-7 + (1 - stamp) * -20}deg`,
            opacity: t >= STAMP - 0.1 ? 1 : 0,
          }}
        >
          Фигура
          <br />
          без защиты
        </div>
      </Obj>
      <Obj z={Z} y={FLOOR_Y} rx={-90} fog={false} dof={0}>
        <div style={{ width: 600 + ring * 1800, height: 600 + ring * 1800, borderRadius: "50%", border: `${10 * (1 - ring)}px solid ${C.loss}`, opacity: t >= STAMP ? 1 - ring : 0 }} />
      </Obj>
      <Obj z={Z} y={130} fog={false}>
        <div style={{ fontFamily, fontSize: 56, fontWeight: 800, opacity: interpolate(t, [STAMP + 0.25, STAMP + 0.45], [0, 1], clamp) }}>
          <span style={{ color: C.loss }}>32 раза</span> <span style={{ color: C.muted }}>из 231 ошибки</span>
        </div>
      </Obj>
    </>
  );
};
