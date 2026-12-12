import { interpolate, useCurrentFrame } from "remotion";
import { C, fontFamily } from "../theme";
import { KLine } from "../v2/Kinetic";
import { FPS2 } from "../v2/time";
import { Obj } from "../v2/World";
import { Board } from "./Board";
import { ST } from "./camera";
import { ph, wAt } from "./time";

// Станция 3 «Вот куда вести партию.»: доска играет 1.e4 e5 2.d4 — линия, где он набирает 20% (обычно 48%).
// Станция 4 «Вот где он зевает.»: его настоящая партия (5 дек., рапид) — 25.♕f6?? ♘xf6.
export const E4 = 3.7;
export const D4 = wAt(2, 2) + 0.12;
export const QF6 = wAt(3, 1);
export const NXF6 = wAt(3, 3) + 0.05;
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const GAME = "e4 d5 e5 Bf5 Nf3 e6 g3 h6 Bg2 Be4 O-O Nc6 d3 Bxf3 Qxf3 Nxe5 Qe2 Nf6 Qxe5 Bd6 Qe2 O-O c4 c6 cxd5 cxd5 Nc3 d4 Nb5 Bc5 g4 Rb8 g5 Nd5 gxh6 g6 a3 Bd6 Nxd6 Qxd6 Qe4 Nf6 Qf3 Kh7 Bf4 e5 Bg5 Nh5".split(" ");
const BOARD = 820;

const Chip: React.FC<{ at: number; children: React.ReactNode }> = ({ at, children }) => {
  const t = useCurrentFrame() / FPS2;
  const p = interpolate(t, [at, at + 0.2], [0, 1], clamp);
  return (
    <div style={{ fontFamily, fontSize: 50, fontWeight: 700, color: C.text, padding: "18px 34px", borderRadius: 999, backgroundColor: C.sheet, border: `2px solid ${C.line}`, opacity: p, translate: `0px ${(1 - p) * 30}px` }}>
      {children}
    </div>
  );
};

export const Boards: React.FC = () => {
  const a = ph(2);
  const b = ph(3);
  return (
    <>
      <Obj z={ST[2]} y={-590} fog={false}>
        <KLine words={a.slice(0, 2)} size={104} />
      </Obj>
      <Obj z={ST[2]} y={-465} fog={false}>
        <KLine words={a.slice(2)} size={104} color={(_, i) => (i === 0 ? C.felt : C.text)} />
      </Obj>
      <Obj z={ST[2]} y={20} rx={30} fog={false} dof={0.4}>
        <Board
          size={BOARD}
          moves={[
            { san: "e4", at: E4 },
            { san: "e5", at: E4 + 0.25 },
            { san: "d4", at: D4 + 0.18 },
          ]}
          arrows={[{ from: "d2", to: "d4", color: C.felt, at: D4 }]}
        />
      </Obj>
      <Obj z={ST[2]} y={470} fog={false}>
        <Chip at={D4 + 0.35}>
          здесь он набирает <span style={{ color: C.loss }}>20%</span> <span style={{ color: C.muted }}>· обычно 48%</span>
        </Chip>
      </Obj>

      <Obj z={ST[3]} y={-590} fog={false}>
        <KLine words={b.slice(0, 2)} size={104} />
      </Obj>
      <Obj z={ST[3]} y={-465} fog={false}>
        <KLine words={b.slice(2)} size={104} color={(_, i) => (i === 1 ? C.loss : C.text)} />
      </Obj>
      <Obj z={ST[3]} y={20} rx={30} fog={false} dof={0.4}>
        <Board
          size={BOARD}
          orientation="black"
          start={GAME}
          moves={[
            { san: "Qf6", at: QF6 },
            { san: "Nxf6", at: NXF6 },
          ]}
          arrows={[{ from: "h5", to: "f6", color: C.loss, at: NXF6 - 0.25 }]}
          rings={[{ sq: "f6", color: C.loss, at: QF6 + 0.3 }]}
        />
      </Obj>
      <Obj z={ST[3]} y={470} fog={false}>
        <Chip at={NXF6 + 0.15}>
          <span style={{ color: C.loss }}>фигура без защиты</span> <span style={{ color: C.muted }}>· 55 из 197 его ошибок</span>
        </Chip>
      </Obj>
    </>
  );
};
