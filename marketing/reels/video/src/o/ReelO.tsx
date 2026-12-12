import { Audio } from "@remotion/media";
import { CameraMotionBlur } from "@remotion/motion-blur";
import { AbsoluteFill, interpolate, Sequence, staticFile } from "remotion";
import { C, fontFamily } from "../theme";
import { type Key, speedOf, track } from "../v2/camera";
import { KLine } from "../v2/Kinetic";
import { Obj, Stage } from "../v2/World";
import { Board } from "../g/Board";
import { Logo, Panel } from "../kit/Panel";
import { clamp, easeOut, useSpring, useT } from "../kit/motion";
import { FEN_O, ph, wAt } from "./time";

// Ролик О «Проверка перед ходом» (vizavi_motion). Язык — «bullet time»: доска лежит
// под наклоном и медленно облетается; на шахе ферзём время почти встаёт, цвет уходит,
// красные лучи вилки тянутся к королю и ладье. Потом — чек-лист пилота из трёх
// вопросов, и настоящий экран тренировки с той же позицией.
const KING = wAt(1, 3);
const CHECK = wAt(2, 3);
const FORK = wAt(3, 0);
const CARDS = wAt(4, 0);
const Q = [wAt(5, 0), wAt(6, 0), wAt(7, 0)];
const DONE = [wAt(5, 2) + 0.3, wAt(6, 3) + 0.3, wAt(7, 2) + 0.4];
const Z2 = -2000;
const OUT = 15.2;

const K: Key[] = [
  [0, 0, 0, 540, 0, 0, 0],
  [0.5, 0, 0, 260, 0, 0, 0],
  [3.4, 0, 20, 230, 0, 0, 0],
  [CHECK, 0, 0, 220, 0, 0, 0],
  [7.95, 0, -30, 140, 0, 0, 0],
  [8.6, 0, 0, 430, 0, 0, 0],
  [14.9, 0, 0, 380, 0, 0, 0],
  [15.35, 0, 0, Z2 + 300, 0, 0, 0],
  [20.0, 0, 0, Z2 + 185, 0, 0, 0],
];
const cam = track(K);
const camSpeed = speedOf(cam);

const Scene: React.FC = () => {
  const t = useT();
  const orbit =
    t < CHECK
      ? interpolate(t, [0, 0.6, CHECK], [-40, -14, -6], { ...clamp, easing: easeOut })
      : interpolate(t, [CHECK, 8.0], [-6, 16], clamp);
  const tilt = interpolate(t, [0, 0.6, CHECK, 8.0, 8.6], [62, 46, 42, 30, 52], clamp);
  const gray = interpolate(t, [CHECK, CHECK + 0.25, 7.9, 8.4], [0, 0.85, 0.85, 0.3], clamp);
  const dim = interpolate(t, [8.2, 8.7], [1, 0.4], clamp);
  const evalIn = useSpring(0.2, { damping: 10, stiffness: 220 });
  const stamp = useSpring(FORK, { damping: 9, stiffness: 260 });
  const flash = interpolate(t, [CHECK, CHECK + 0.35], [1, 0], clamp) * (t >= CHECK ? 1 : 0);
  return (
    <>
      <Obj z={0} y={40} rx={tilt} rz={orbit} dof={0} fog={false} style={{ opacity: dim }}>
        <div style={{ position: "relative" }}>
          <div style={{ filter: `grayscale(${gray})` }}>
            <Board
              size={940}
              fen={FEN_O}
              orientation="black"
              moves={[
                { san: "Kg8", at: KING },
                { san: "Qb3+", at: CHECK },
              ]}
              arrows={[
                { from: "f8", to: "g8", color: C.amber, at: KING },
                { from: "b3", to: "g8", color: C.loss, at: wAt(3, 1) },
                { from: "b3", to: "a2", color: C.loss, at: wAt(3, 3) },
              ]}
              rings={[
                { sq: "g8", color: C.loss, at: wAt(3, 1) },
                { sq: "a2", color: C.loss, at: wAt(3, 3) },
              ]}
            />
          </div>
          <div style={{ position: "absolute", inset: 0, borderRadius: 14, background: `rgba(229,83,75,${0.3 * flash})` }} />
        </div>
      </Obj>
      <Obj z={140} y={-500} dof={0} fog={false} style={{ opacity: t < CHECK - 0.1 ? 1 : 0 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 18, padding: "18px 40px", borderRadius: 999, background: C.felt, color: "#0e1a14", fontFamily, fontWeight: 800, fontSize: 64, scale: String(0.3 + 0.7 * evalIn) }}>
          у вас <span style={{ fontSize: 84 }}>+5,4</span>
        </div>
      </Obj>
      <Obj z={180} x={60} y={-470} rz={-7} dof={0} fog={false} style={{ opacity: t >= FORK && t < 8.2 ? 1 : 0 }}>
        <div style={{ padding: "18px 56px", borderRadius: 26, background: C.loss, color: "#fff", fontFamily, fontWeight: 900, fontSize: 120, letterSpacing: 4, scale: String(2 - stamp), boxShadow: "0 30px 80px rgba(0,0,0,0.7)" }}>ВИЛКА</div>
      </Obj>
    </>
  );
};

const Card: React.FC<{ i: number; label: string }> = ({ i, label }) => {
  const t = useT();
  const s = useSpring(Q[i], { damping: 12, stiffness: 180 });
  const done = useSpring(DONE[i], { damping: 9, stiffness: 260 });
  const ok = t >= DONE[i];
  return (
    <Obj z={170} y={-200 + i * 250} dof={0} fog={false} style={{ opacity: t >= Q[i] - 0.05 && t < OUT ? 1 : 0 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 36, width: 960, padding: "30px 44px", borderRadius: 34, background: C.sheet, border: `3px solid ${ok ? C.amber : C.line}`, boxShadow: "0 40px 90px rgba(0,0,0,0.7)", translate: `${(1 - s) * 700}px 0`, rotate: `${(1 - s) * 8}deg` }}>
        <div style={{ width: 110, height: 110, borderRadius: 24, border: `5px solid ${C.amber}`, background: ok ? C.amber : "transparent", display: "flex", alignItems: "center", justifyContent: "center", fontFamily, fontWeight: 900, fontSize: 84, color: "#141414" }}>
          <span style={{ scale: String(done) }}>{ok ? "✓" : ""}</span>
        </div>
        <span style={{ fontFamily, fontWeight: 800, fontSize: 100, color: C.text }}>{label}</span>
      </div>
    </Obj>
  );
};

const Final: React.FC = () => {
  const t = useT();
  const cta = useSpring(18.5);
  const memo = interpolate(t, [wAt(8, 3), wAt(8, 3) + 0.3], [0, 1], clamp);
  const fade = interpolate(t, [18.1, 18.4], [1, 0.25], clamp);
  return (
    <>
      <Obj z={Z2} y={150} ry={-5} dof={0.2} fog={false} style={{ opacity: fade }}>
        <Panel src="shots/o-fork.png" w={860} h={1440} top={838}>
          <div style={{ position: "absolute", left: 40, width: 770, top: 1140, height: 270, borderRadius: 24, border: `5px solid ${C.amber}`, opacity: memo, scale: String(1.08 - 0.08 * memo) }} />
        </Panel>
      </Obj>
      <Obj z={Z2 + 80} y={200} dof={0} fog={false}>
        <div style={{ display: "flex", alignItems: "center", gap: 26, opacity: interpolate(t, [18.15, 18.4], [0, 1], clamp) }}>
          <Logo size={54} />
          <span style={{ fontFamily, fontSize: 92, fontWeight: 800, color: C.text, textShadow: "0 8px 30px rgba(0,0,0,0.9)" }}>Chess Prep</span>
        </div>
      </Obj>
      <Obj z={Z2 + 80} y={480} dof={0} fog={false}>
        <div style={{ padding: "28px 60px", borderRadius: 999, background: C.felt, color: "#0e1a14", fontFamily, fontSize: 58, fontWeight: 800, opacity: t >= 18.5 ? 1 : 0, scale: String(0.6 + 0.4 * cta) }}>Ссылка в профиле</div>
      </Obj>
    </>
  );
};

const World: React.FC = () => (
  <Stage camera={cam}>
    <Scene />
    <Card i={0} label="Шах?" />
    <Card i={1} label="Взятие?" />
    <Card i={2} label="Угроза?" />
    <Final />
  </Stage>
);

const Blurred: React.FC = () => {
  const t = useT();
  if (camSpeed(t) < 1500) return <World />;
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

const Texts: React.FC = () => (
  <>
    <Line top={130} from={0} to={3.45}>
      <KLine words={ph(0)} size={96} color={(_, i) => (i === 1 ? C.felt : C.text)} />
    </Line>
    <Line top={250} from={1.37} to={3.45}>
      <KLine words={ph(1)} size={64} color={(_, i) => (i === 2 ? C.amber : C.text)} />
    </Line>
    <Line top={130} from={3.58} to={8.2}>
      <KLine words={ph(2)} size={80} color={(_, i) => (i === 3 ? C.loss : C.text)} />
    </Line>
    <Line top={240} from={6.8} to={8.2}>
      <KLine words={ph(3).slice(1)} size={80} color={() => C.loss} />
    </Line>
    <Line top={150} from={CARDS} to={OUT}>
      <KLine words={ph(4).slice(0, 3)} size={76} />
    </Line>
    <Line top={250} from={9.6} to={OUT}>
      <KLine words={ph(4).slice(3)} size={76} color={(_, i) => (i === 0 ? C.amber : C.text)} />
    </Line>
    <Line top={130} from={15.6} to={18.2}>
      <KLine words={ph(8).slice(2, 5)} size={70} />
    </Line>
    <Line top={225} from={16.7} to={18.2}>
      <KLine words={ph(8).slice(5)} size={70} color={(_, i) => (i === 2 ? C.felt : C.text)} />
    </Line>
  </>
);

type Hit = [number, string, number];
const HITS: Hit[] = [
  [0.02, "whoosh", 0.8],
  [0.25, "hit", 0.6],
  [KING, "tick", 0.6],
  [CHECK, "hit", 1.0],
  [CHECK + 0.02, "whip", 0.5],
  [FORK, "hit", 0.8],
  [wAt(3, 1), "switch", 0.5],
  [wAt(3, 3), "switch", 0.5],
  [8.3, "whoosh", 0.7],
  [Q[0], "whip", 0.4],
  [Q[1], "whip", 0.4],
  [Q[2], "whip", 0.4],
  [DONE[0], "mouse-click", 0.6],
  [DONE[1], "mouse-click", 0.6],
  [DONE[2], "mouse-click", 0.6],
  [OUT, "whoosh", 0.8],
  [18.5, "ding", 0.45],
];

export const ReelO: React.FC = () => (
  <AbsoluteFill style={{ background: C.bg }}>
    <Blurred />
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, transparent 50%, rgba(0,0,0,0.6) 100%)" }} />
    <Texts />
    <Audio src={staticFile("voice-o.mp3")} />
    {HITS.map(([sec, file, volume], i) => (
      <Sequence key={i} from={Math.round(sec * 30)} layout="none">
        <Audio src={staticFile(`sfx/${file}.wav`)} volume={volume * 0.8} />
      </Sequence>
    ))}
  </AbsoluteFill>
);
