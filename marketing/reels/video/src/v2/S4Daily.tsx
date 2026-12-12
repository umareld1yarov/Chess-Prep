import { Img, interpolate, spring, staticFile, useCurrentFrame } from "remotion";
import { C, fontFamily } from "../theme";
import { STATION } from "./camera";
import { KWord } from "./Kinetic";
import { FPS2, atWord, phrase } from "./time";
import { Obj } from "./World";

// Станция 4. «Chess Prep находит его в твоих партиях, и даёт 12 позиций в день.»
// Настоящая доска последней партии лежит под углом; на «находит» — кольцо на слоне c5
// (оставлен без защиты). На «даёт» из доски вылетают 12 клеток и встают сеткой —
// позиции тренировки берутся из ваших же партий. Первая половина фразы — субтитрами,
// вторая («и даёт 12 позиций в день») — сама сцена.
const Z = STATION[3];
const BOARD = 860;
const CELL = BOARD / 8;
export const FIND = atWord(6, 2);
export const GIVE = atWord(6, 8);
export const TWELVE = atWord(6, 9);
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const SRC: [number, number][] = [
  [5, 4], [2, 6], [6, 1], [3, 3], [0, 5], [7, 6], [4, 2], [1, 1], [6, 5], [3, 7], [0, 2], [5, 0],
];

export const S4Daily: React.FC = () => {
  const frame = useCurrentFrame();
  const t = frame / FPS2;
  const ring = spring({ frame: frame - FIND * FPS2, fps: FPS2, config: { damping: 10, stiffness: 200 } });
  const sink = interpolate(t, [GIVE - 0.1, GIVE + 0.6], [0, 1], { ...clamp, easing: (x) => 1 - (1 - x) ** 3 });
  const words = phrase(6);

  return (
    <>
      <Obj z={Z - 60 - sink * 500} y={-330 + sink * 300} rx={28 + sink * 30} fog={false} dof={0.5}>
        <div style={{ position: "relative", width: BOARD, height: BOARD, borderRadius: 20, overflow: "hidden", boxShadow: "0 40px 90px rgba(0,0,0,0.7)", opacity: 1 - sink * 0.75 }}>
          <Img src={staticFile("shots/last-game-board.png")} style={{ width: BOARD, height: BOARD }} />
          <div
            style={{
              position: "absolute",
              left: CELL * 5,
              top: CELL * 4,
              width: CELL,
              height: CELL,
              borderRadius: CELL,
              border: `10px solid ${C.loss}`,
              scale: String(1 + (1 - ring) * 1.4),
              opacity: t >= FIND ? 1 : 0,
              boxShadow: `0 0 40px ${C.loss}`,
            }}
          />
        </div>
      </Obj>

      {SRC.map(([col, row], i) => {
        const t0 = GIVE + 0.05 + i * 0.045;
        const p = spring({ frame: frame - t0 * FPS2, fps: FPS2, config: { damping: 13, stiffness: 150 } });
        const gx = ((i % 4) - 1.5) * 170;
        const gy = Math.floor(i / 4) * 170 - 40;
        const sx = (col - 3.5) * CELL;
        const sy = -330 + (row - 3.5) * CELL * 0.9;
        const lit = t >= TWELVE + 0.15 + i * 0.05;
        return (
          <Obj key={i} z={Z - 60 + p * 260} x={interpolate(p, [0, 1], [sx, gx])} y={interpolate(p, [0, 1], [sy, gy])} fog={false} dof={0}>
            <div
              style={{
                width: 140,
                height: 140,
                borderRadius: 24,
                backgroundColor: lit ? C.felt : C.sheet,
                border: `3px solid ${lit ? C.felt : C.line}`,
                rotate: `${(1 - p) * (i % 2 ? 60 : -60)}deg`,
                opacity: t >= t0 ? 1 : 0,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontFamily,
                fontWeight: 800,
                fontSize: 54,
                color: lit ? "#0e1a14" : C.muted,
              }}
            >
              {i + 1}
            </div>
          </Obj>
        );
      })}

      <Obj z={Z + 200} y={-520} fog={false} dof={0}>
        <div style={{ display: "flex", alignItems: "baseline", gap: 26 }}>
          <KWord w={words[7]} size={66} color={C.muted} weight={700} />
          <KWord w={words[8]} size={66} color={C.muted} weight={700} />
        </div>
      </Obj>
      <Obj z={Z + 200} y={-360} fog={false} dof={0}>
        <div style={{ display: "flex", alignItems: "baseline", gap: 30 }}>
          <KWord w={words[9]} size={230} color={C.felt} />
          <KWord w={words[10]} size={96} />
        </div>
      </Obj>
      <Obj z={Z + 200} y={460} fog={false} dof={0}>
        <div style={{ display: "flex", alignItems: "baseline", gap: 24 }}>
          <KWord w={words[11]} size={84} />
          <KWord w={words[12]} size={84} />
          <span style={{ fontFamily, fontSize: 44, fontWeight: 600, color: C.muted, marginLeft: 16, opacity: interpolate(t, [TWELVE + 0.9, TWELVE + 1.1], [0, 1], clamp) }}>
            ~12 минут
          </span>
        </div>
      </Obj>
    </>
  );
};
