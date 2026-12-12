import { Audio } from "@remotion/media";
import { CameraMotionBlur } from "@remotion/motion-blur";
import { AbsoluteFill, interpolate, Sequence, staticFile } from "remotion";
import { C, fontFamily } from "../theme";
import { type Key, speedOf, track } from "../v2/camera";
import { KLine } from "../v2/Kinetic";
import { Obj, Stage } from "../v2/World";
import { Board } from "../g/Board";
import { Logo, Panel } from "../kit/Panel";
import { clamp, useSpring, useT } from "../kit/motion";
import { FEN_S, FEN_S_W, ph, wAt } from "./time";

// Ролик Т «Что хочет соперник?» (vizavi_motion). Язык — пересесть за его сторону доски:
// доска облетается на 180°, мир краснеет, ход за него — ладья на g3, красный луч связки
// через ферзя к королю. Потом облёт обратно: «в партии ты этого не заметил» — 29…♖e2,
// ♖g3; зелёная стрелка — 29…♖e4. Финал — настоящий экран тренировки с этой позицией.
const ASK = wAt(1, 0);
const TURN = wAt(2, 0);
const ROOK = wAt(3, 2);
const PIN = wAt(4, 3);
const BACK = wAt(5, 0) - 0.1;
const OUT = 13.3;
const Z2 = -2000;
const turnA = (t: number) => interpolate(t, [TURN, TURN + 1.3], [0, 180], { ...clamp, easing: (x) => x * x * (3 - 2 * x) });
const turnB = (t: number) => interpolate(t, [BACK, BACK + 0.8], [180, 360], { ...clamp, easing: (x) => x * x * (3 - 2 * x) });

const K: Key[] = [
  [0, 0, -40, 560, 0, 0, 0],
  [0.45, 0, 20, 220, 0, 0, 0],
  [TURN, 0, 40, 210, 0, 0, 0],
  [TURN + 1.4, 0, 40, 200, 0, 0, 0],
  [9.0, 0, 10, 170, 0, 0, 0],
  [BACK + 0.8, 0, 30, 220, 0, 0, 0],
  [12.9, 0, 10, 190, 0, 0, 0],
  [OUT + 0.45, 0, 0, Z2 + 320, 0, 0, 0],
  [18.8, 0, 0, Z2 + 215, 0, 0, 0],
];
const cam = track(K);
const camSpeed = speedOf(cam);

const Table: React.FC = () => {
  const t = useT();
  const phaseB = t >= BACK;
  const angle = phaseB ? turnB(t) : turnA(t);
  // Ориентацию меняем на ребре поворота, чтобы фигуры не стояли вверх ногами.
  const his = angle > 90 && angle < 270;
  const rz = his ? angle - 180 : angle >= 270 ? angle - 360 : angle;
  const red = phaseB ? interpolate(t, [BACK, BACK + 0.5], [1, 0], clamp) : interpolate(t, [TURN + 0.4, TURN + 1.0], [0, 1], clamp);
  const ask = useSpring(ASK, { damping: 8, stiffness: 240 });
  const board = phaseB ? (
    <Board
      size={860}
      fen={FEN_S}
      orientation={his ? "white" : "black"}
      moves={[
        { san: "Re2", at: wAt(5, 3) },
        { san: "Rg3", at: wAt(5, 5) },
      ]}
      arrows={[
        { from: "g3", to: "g8", color: C.loss, at: wAt(5, 5) + 0.3 },
        { from: "e8", to: "e4", color: C.felt, at: 11.55 },
      ]}
      rings={[
        { sq: "g6", color: C.loss, at: wAt(5, 5) + 0.3 },
        { sq: "e2", color: C.loss, at: wAt(5, 3) },
      ]}
    />
  ) : (
    <Board
      size={860}
      fen={FEN_S_W}
      orientation={his ? "white" : "black"}
      moves={[{ san: "Rg3", at: ROOK }]}
      arrows={[{ from: "g3", to: "g8", color: C.loss, at: PIN }]}
      rings={[
        { sq: "c3", color: C.amber, at: 0.2 },
        { sq: "g6", color: C.loss, at: PIN },
        { sq: "g8", color: C.loss, at: wAt(4, 5) },
      ]}
    />
  );
  return (
    <>
      <Obj z={0} y={80} rx={38} rz={rz} dof={0} fog={false} style={{ transformOrigin: "0 0" }}>
        <div style={{ position: "relative" }}>
          {board}
          <div style={{ position: "absolute", inset: 0, borderRadius: 14, background: `rgba(229,83,75,${0.16 * red})`, pointerEvents: "none" }} />
        </div>
      </Obj>
      <Obj z={150} x={250} y={-470} rz={8} dof={0} fog={false} style={{ opacity: t >= ASK && t < TURN + 0.2 ? 1 : 0 }}>
        <div style={{ fontFamily, fontWeight: 900, fontSize: 380, lineHeight: 1, color: C.amber, scale: String(0.3 + 0.7 * ask), textShadow: "0 30px 80px rgba(0,0,0,0.8)" }}>?</div>
      </Obj>
      <Obj z={160} y={-470} dof={0} fog={false} style={{ opacity: t >= 0.25 && t < ASK ? 1 : 0 }}>
        <div style={{ padding: "12px 34px", borderRadius: 999, background: C.sheet, border: `3px solid ${C.amber}`, fontFamily, fontWeight: 800, fontSize: 54, color: C.text }}>29. ♕c3</div>
      </Obj>
      <Obj z={160} x={180} y={-480} rz={-4} dof={0} fog={false} style={{ opacity: t >= 11.55 && t < OUT ? 1 : 0 }}>
        <div style={{ padding: "12px 34px", borderRadius: 999, background: C.felt, color: "#0e1a14", fontFamily, fontWeight: 800, fontSize: 52, scale: String(0.5 + 0.5 * useSpring(11.55)) }}>лучше 29…♖e4</div>
      </Obj>
    </>
  );
};

const Final: React.FC = () => {
  const t = useT();
  const cta = useSpring(17.2);
  const fade = interpolate(t, [16.8, 17.1], [1, 0.3], clamp);
  return (
    <>
      <Obj z={Z2} y={200} dof={0.2} fog={false} style={{ opacity: fade }}>
        <Panel src="shots/s-idea.png" w={860} h={1460} top={672} style={{ border: `3px solid ${C.loss}` }} />
      </Obj>
      <Obj z={Z2 + 80} y={200} dof={0} fog={false}>
        <div style={{ display: "flex", alignItems: "center", gap: 26, opacity: interpolate(t, [16.85, 17.15], [0, 1], clamp) }}>
          <Logo size={54} />
          <span style={{ fontFamily, fontSize: 92, fontWeight: 800, color: C.text, textShadow: "0 8px 30px rgba(0,0,0,0.9)" }}>Chess Prep</span>
        </div>
      </Obj>
      <Obj z={Z2 + 80} y={470} dof={0} fog={false}>
        <div style={{ padding: "28px 60px", borderRadius: 999, background: C.felt, color: "#0e1a14", fontFamily, fontSize: 58, fontWeight: 800, opacity: t >= 17.2 ? 1 : 0, scale: String(0.6 + 0.4 * cta) }}>Ссылка в профиле</div>
      </Obj>
    </>
  );
};

const World: React.FC = () => (
  <Stage camera={cam}>
    <Table />
    <Final />
  </Stage>
);

const Blurred: React.FC = () => {
  const t = useT();
  const spin = Math.abs(turnA(t + 1 / 60) - turnA(t - 1 / 60)) + Math.abs(turnB(t + 1 / 60) - turnB(t - 1 / 60));
  if (camSpeed(t) < 1500 && spin < 6) return <World />;
  return (
    <CameraMotionBlur samples={3} shutterAngle={200}>
      <World />
    </CameraMotionBlur>
  );
};

const Line: React.FC<{ top: number; from: number; to: number; children: React.ReactNode }> = ({ top, from, to, children }) => {
  const t = useT();
  const o = interpolate(t, [to - 0.12, to], [1, 0], clamp);
  if (t < from - 0.3 || t > to) return null;
  return <div style={{ position: "absolute", left: 0, right: 0, top, display: "flex", justifyContent: "center", opacity: o, textShadow: "0 8px 30px rgba(0,0,0,0.9)" }}>{children}</div>;
};

const Hud: React.FC = () => {
  const t = useT();
  const on = interpolate(t, [TURN + 0.9, TURN + 1.2, BACK, BACK + 0.2], [0, 1, 1, 0], clamp);
  return (
    <AbsoluteFill style={{ opacity: on, pointerEvents: "none" }}>
      <AbsoluteFill style={{ boxShadow: "inset 0 0 220px rgba(229,83,75,0.45)" }} />
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 150, display: "flex", justifyContent: "center" }}>
        <div style={{ padding: "12px 30px", borderRadius: 12, background: "rgba(229,83,75,0.9)", color: "#fff", fontFamily, fontWeight: 800, fontSize: 40, letterSpacing: 4 }}>● ГЛАЗАМИ СОПЕРНИКА</div>
      </div>
    </AbsoluteFill>
  );
};

const Texts: React.FC = () => (
  <>
    <Line top={120} from={0} to={3.3}>
      <KLine words={ph(0)} size={76} color={(_, i) => (i === 2 ? C.amber : C.text)} />
    </Line>
    <Line top={220} from={ASK} to={3.3}>
      <KLine words={ph(1)} size={76} />
    </Line>
    <Line top={120} from={3.44} to={5.6}>
      <KLine words={ph(2)} size={58} color={(_, i) => (i === 4 ? C.loss : C.text)} />
    </Line>
    <Line top={120} from={5.75} to={9.2}>
      <KLine words={ph(3)} size={76} />
    </Line>
    <Line top={220} from={7.09} to={9.2}>
      <KLine words={ph(4)} size={64} color={(_, i) => (i === 3 ? C.loss : C.text)} />
    </Line>
    <Line top={120} from={9.36} to={11.3}>
      <KLine words={ph(5)} size={60} color={(_, i) => (i === 5 ? C.loss : C.text)} />
    </Line>
    <Line top={120} from={11.52} to={OUT + 0.1}>
      <KLine words={ph(6)} size={62} color={(_, i) => (i < 2 ? C.felt : C.text)} />
    </Line>
    <Line top={120} from={13.45} to={16.85}>
      <KLine words={ph(7)} size={84} color={(_, i) => (i === 1 ? C.amber : C.text)} />
    </Line>
    <Line top={235} from={15.11} to={16.85}>
      <KLine words={ph(8)} size={60} />
    </Line>
  </>
);

type Hit = [number, string, number];
const HITS: Hit[] = [
  [0.02, "whoosh", 0.7],
  [0.25, "tick", 0.6],
  [ASK, "hit", 0.7],
  [TURN, "whoosh", 0.9],
  [TURN + 1.0, "switch", 0.5],
  [ROOK, "tick", 0.7],
  [PIN, "hit", 0.9],
  [BACK, "whoosh", 0.8],
  [wAt(5, 3), "tick", 0.6],
  [wAt(5, 5), "hit", 0.6],
  [11.55, "ding", 0.4],
  [OUT, "whoosh", 0.8],
  [17.2, "ding", 0.45],
];

export const ReelS: React.FC = () => (
  <AbsoluteFill style={{ background: C.bg }}>
    <Blurred />
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, transparent 50%, rgba(0,0,0,0.6) 100%)" }} />
    <Hud />
    <Texts />
    <Audio src={staticFile("voice-s.mp3")} />
    {HITS.map(([sec, file, volume], i) => (
      <Sequence key={i} from={Math.round(sec * 30)} layout="none">
        <Audio src={staticFile(`sfx/${file}.wav`)} volume={volume * 0.8} />
      </Sequence>
    ))}
  </AbsoluteFill>
);
