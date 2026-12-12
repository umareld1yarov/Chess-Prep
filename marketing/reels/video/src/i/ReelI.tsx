import { Audio } from "@remotion/media";
import { CameraMotionBlur } from "@remotion/motion-blur";
import { AbsoluteFill, Img, interpolate, Sequence, staticFile } from "remotion";
import { C, fontFamily } from "../theme";
import { type Key, speedOf, track } from "../v2/camera";
import { KLine } from "../v2/Kinetic";
import { Obj, Stage } from "../v2/World";
import { Board } from "../g/Board";
import { Logo, Panel } from "../kit/Panel";
import { clamp, easeOut, useSpring, useT } from "../kit/motion";
import { ph, wAt } from "./time";

// Ролик И «Глазами соперника» (vizavi_motion). Язык — сканер: настоящая страница
// «Как вас будут готовить соперники» лежит под камерой, по ней идёт красная развёртка,
// в кадре — рамка видоискателя; факты выдёргиваются по одному под прицел, как досье.
const S1 = -1800;
const S2 = -3600;
const F0 = wAt(2, 0);
const D4 = wAt(2, 1);
const P20 = wAt(2, 4);
const F1 = wAt(3, 0);
const N42 = wAt(3, 3);
const F2 = wAt(4, 0);
const HALF = wAt(4, 1);
const PREP = wAt(5, 0);
const FIRST = wAt(6, 0);

const K: Key[] = [
  [0, 0, -120, 950, 12, -6, -3],
  [0.45, 0, 40, 200, 8, -3, 0],
  [3.75, 30, 140, 40, 4, 4, 0],
  [4.2, 0, 0, S1 + 200, 0, -4, 0],
  [12.45, 0, 0, S1 + 90, 0, 3, 0],
  [12.85, 0, 0, S2 + 320, 0, -3, 0],
  [19.6, 0, 0, S2 + 160, 0, 0, 0],
];
const cam = track(K);
const camSpeed = speedOf(cam);

const Scan: React.FC = () => {
  const t = useT();
  const y = (t * 0.55) % 1;
  return (
    <Obj z={0} y={150} rx={34} dof={0.25} fog={false}>
      <Panel src="shots/i-scout.png" w={860} h={1350} top={190}>
        <div style={{ position: "absolute", left: 0, right: 0, top: `${y * 100}%`, height: 160, translate: "0 -100%", background: "linear-gradient(180deg, transparent, rgba(229,83,75,0.28))", borderBottom: `4px solid ${C.loss}`, boxShadow: `0 0 40px ${C.loss}` }} />
      </Panel>
    </Obj>
  );
};

const Fact: React.FC<{ i: number; at: number; next: number; h: number; children?: React.ReactNode }> = ({ i, at, next, h, children }) => {
  const t = useT();
  const inn = interpolate(t, [at - 0.15, at + 0.35], [0, 1], { ...clamp, easing: easeOut });
  const back = interpolate(t, [next - 0.15, next + 0.3], [0, 1], { ...clamp, easing: easeOut });
  if (inn <= 0) return null;
  return (
    <Obj z={S1 - back * 700} x={(1 - inn) * 900 - back * 160} y={-40 - back * 260} ry={(1 - inn) * -40} rz={(1 - inn) * 8} dof={0.4} fog={false} style={{ opacity: 1 - back * 0.75 }}>
      <div style={{ position: "relative", width: 920, height: h, borderRadius: 32, overflow: "hidden", border: `3px solid ${C.loss}`, boxShadow: "0 60px 120px rgba(0,0,0,0.8)" }}>
        <Img src={staticFile(`shots/i-fact-${i}.png`)} style={{ width: 920, display: "block" }} />
      </div>
      {children}
    </Obj>
  );
};

// Прицел: рамка сходится на цифре.
const Target: React.FC<{ at: number; x: number; y: number; w: number; h: number }> = ({ at, x, y, w, h }) => {
  const p = useSpring(at, { damping: 12, stiffness: 200 });
  const g = 1 + (1 - p) * 0.8;
  const c = 34;
  const corner = (l: boolean, tp: boolean) => (
    <div style={{ position: "absolute", [l ? "left" : "right"]: 0, [tp ? "top" : "bottom"]: 0, width: c, height: c, borderStyle: "solid", borderColor: C.loss, borderWidth: `${tp ? 6 : 0}px ${l ? 0 : 6}px ${tp ? 0 : 6}px ${l ? 6 : 0}px` }} />
  );
  return (
    <div style={{ position: "absolute", left: x - (w * g - w) / 2, top: y - (h * g - h) / 2, width: w * g, height: h * g, opacity: p }}>
      {corner(true, true)}
      {corner(false, true)}
      {corner(true, false)}
      {corner(false, false)}
    </div>
  );
};

const Facts: React.FC = () => {
  const t = useT();
  const a = interpolate(t, [P20 - 0.1, P20 + 0.4], [0, 1], { ...clamp, easing: easeOut });
  const n42 = useSpring(N42, { damping: 8, stiffness: 220 });
  const half = interpolate(t, [HALF, HALF + 0.8], [0, 171 / 367], { ...clamp, easing: easeOut });
  const bar = (v: number, c: string, label: string) => (
    <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
      <span style={{ width: 170, fontFamily, fontSize: 34, color: C.muted }}>{label}</span>
      <div style={{ width: 420 * v, height: 44, borderRadius: 10, background: c }} />
      <span style={{ fontFamily, fontWeight: 800, fontSize: 54, color: c }}>{Math.round(v * 100)}%</span>
    </div>
  );
  return (
    <>
      <Fact i={0} at={F0} next={F1} h={518}>
        <Target at={P20 - 0.05} x={285} y={140} w={130} h={80} />
        <div style={{ position: "absolute", left: 0, top: 560, display: "flex", gap: 40, alignItems: "center", opacity: interpolate(t, [D4 - 0.2, D4], [0, 1], clamp) }}>
          <Board size={300} orientation="black" moves={[{ san: "d4", at: D4 }]} arrows={[{ from: "d2", to: "d4", color: C.loss, at: D4 - 0.1 }]} />
          <div style={{ display: "flex", flexDirection: "column", gap: 26 }}>
            {bar(0.2 * a, C.loss, "против d4")}
            {bar(0.59 * a, C.felt, "обычно")}
          </div>
        </div>
      </Fact>
      <Fact i={1} at={F1} next={F2} h={455}>
        <Target at={N42 - 0.05} x={40} y={176} w={280} h={78} />
        <div style={{ position: "absolute", left: 0, right: 0, top: 500, display: "flex", justifyContent: "center", alignItems: "baseline", gap: 26, opacity: t >= N42 - 0.05 ? 1 : 0, scale: String(1 + (1 - n42) * 0.5) }}>
          <span style={{ fontFamily, fontWeight: 800, fontSize: 280, color: C.loss, lineHeight: 1 }}>42</span>
          <span style={{ fontFamily, fontWeight: 700, fontSize: 60, color: C.muted }}>раза за 62 партии</span>
        </div>
      </Fact>
      <Fact i={2} at={F2} next={99} h={575}>
        <Target at={HALF + 0.6} x={40} y={250} w={540} h={78} />
        <div style={{ position: "absolute", left: 0, top: 620, width: 920 }}>
          <div style={{ display: "flex", height: 64, borderRadius: 16, overflow: "hidden", background: C.felt }}>
            <div style={{ width: `${half * 100}%`, background: C.loss }} />
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", marginTop: 18, fontFamily, fontWeight: 800, fontSize: 54 }}>
            <span style={{ color: C.loss }}>{Math.round(half * 367)} упущено</span>
            <span style={{ color: C.muted }}>из 367</span>
          </div>
        </div>
      </Fact>
    </>
  );
};

const Final: React.FC = () => {
  const t = useT();
  const ring = interpolate(t, [wAt(5, 5) - 0.1, wAt(5, 5) + 0.4], [0, 1], { ...clamp, easing: easeOut });
  const cta = useSpring(FIRST + 1.2);
  return (
    <>
      <Obj z={S2} y={-60} dof={0.3} fog={false} style={{ opacity: interpolate(t, [FIRST - 0.2, FIRST + 0.2], [1, 0.25], clamp) }}>
        <Panel src="shots/i-scout.png" w={860} h={780} top={190}>
          <div style={{ position: "absolute", left: 38, top: 330, width: 640 * ring, height: 130, borderRadius: 14, border: `5px solid ${C.felt}`, boxShadow: `0 0 40px ${C.felt}88`, opacity: ring }} />
        </Panel>
      </Obj>
      <Obj z={S2 + 80} y={330} dof={0} fog={false}>
        <div style={{ display: "flex", alignItems: "center", gap: 26, opacity: interpolate(t, [FIRST + 0.8, FIRST + 1.1], [0, 1], clamp) }}>
          <Logo size={50} />
          <span style={{ fontFamily, fontSize: 80, fontWeight: 800, color: C.text }}>Chess Prep</span>
        </div>
      </Obj>
      <Obj z={S2 + 80} y={560} dof={0} fog={false}>
        <div style={{ padding: "28px 60px", borderRadius: 999, background: C.felt, color: "#0e1a14", fontFamily, fontSize: 58, fontWeight: 800, opacity: t >= FIRST + 1.2 ? 1 : 0, scale: String(0.6 + 0.4 * cta) }}>Ссылка в профиле</div>
      </Obj>
    </>
  );
};

const World: React.FC = () => (
  <Stage camera={cam}>
    <Scan />
    <Facts />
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

// Экранный текст и рамка видоискателя.
const Line: React.FC<{ top: number; from: number; to: number; children: React.ReactNode }> = ({ top, from, to, children }) => {
  const t = useT();
  const o = interpolate(t, [to - 0.12, to], [1, 0], clamp);
  if (t < from - 0.3 || t > to) return null;
  return <div style={{ position: "absolute", left: 0, right: 0, top, display: "flex", justifyContent: "center", opacity: o, textShadow: "0 8px 30px rgba(0,0,0,0.9)" }}>{children}</div>;
};

const Hud: React.FC = () => {
  const t = useT();
  const on = t < PREP - 0.2;
  const m = 46;
  const c = 90;
  const corner = (l: boolean, tp: boolean) => (
    <div style={{ position: "absolute", [l ? "left" : "right"]: m, [tp ? "top" : "bottom"]: m, width: c, height: c, borderStyle: "solid", borderColor: "rgba(242,241,238,0.75)", borderWidth: `${tp ? 5 : 0}px ${l ? 0 : 5}px ${tp ? 0 : 5}px ${l ? 5 : 0}px` }} />
  );
  return (
    <>
      {on && (
        <>
          {corner(true, true)}
          {corner(false, true)}
          {corner(true, false)}
          {corner(false, false)}
          <div style={{ position: "absolute", left: m + 30, top: m + 110, display: "flex", alignItems: "center", gap: 14, fontFamily, fontWeight: 800, fontSize: 32, letterSpacing: 4, color: C.text }}>
            <span style={{ width: 20, height: 20, borderRadius: 10, background: C.loss, opacity: Math.floor(t * 2.5) % 2 ? 0.3 : 1 }} />
            ГЛАЗАМИ СОПЕРНИКА
          </div>
        </>
      )}
      <Line top={250} from={0} to={2.45}>
        <KLine words={ph(0).slice(0, 3)} size={84} />
      </Line>
      <Line top={370} from={0} to={2.45}>
        <KLine words={ph(0).slice(3)} size={120} color={(_, i) => (i === 0 ? C.loss : C.text)} />
      </Line>
      <Line top={300} from={2.5} to={3.95}>
        <KLine words={ph(1)} size={92} color={(_, i) => (i === 3 ? C.loss : C.text)} />
      </Line>
      <Line top={200} from={F0} to={F1 - 0.1}>
        <KLine words={ph(2).slice(0, 2)} size={92} color={(_, i) => (i === 1 ? C.loss : C.text)} />
      </Line>
      <Line top={310} from={F0} to={F1 - 0.1}>
        <KLine words={ph(2).slice(2)} size={92} color={(_, i) => (i === 2 ? C.loss : C.text)} />
      </Line>
      <Line top={200} from={F1} to={F2 - 0.1}>
        <KLine words={ph(3).slice(0, 3)} size={82} />
      </Line>
      <Line top={310} from={F1} to={F2 - 0.1}>
        <KLine words={ph(3).slice(3)} size={92} color={(_, i) => (i === 0 ? C.loss : C.text)} />
      </Line>
      <Line top={200} from={F2} to={PREP - 0.15}>
        <KLine words={ph(4).slice(0, 2)} size={92} />
      </Line>
      <Line top={310} from={F2} to={PREP - 0.15}>
        <KLine words={ph(4).slice(2)} size={70} color={(_, i) => (i === 3 ? C.loss : C.text)} />
      </Line>
      <Line top={150} from={PREP} to={FIRST - 0.1}>
        <KLine words={ph(5).slice(0, 3)} size={76} color={(_, i) => (i < 2 ? C.felt : C.text)} />
      </Line>
      <Line top={260} from={PREP} to={FIRST - 0.1}>
        <KLine words={ph(5).slice(3)} size={66} color={(_, i) => (i === 2 ? C.felt : C.text)} />
      </Line>
      <Line top={560} from={FIRST} to={99}>
        <KLine words={ph(6).slice(0, 2)} size={130} />
      </Line>
      <Line top={730} from={FIRST} to={99}>
        <KLine words={ph(6).slice(2)} size={170} color={() => C.felt} />
      </Line>
    </>
  );
};

type Hit = [number, string, number];
const HITS: Hit[] = [
  [0.0, "whoosh", 0.8],
  [0.45, "hit", 0.8],
  [wAt(0, 4), "switch", 0.5],
  [3.85, "whoosh", 0.8],
  [F0, "whip", 0.5],
  [D4, "mouse-click", 0.6],
  [P20, "hit", 0.7],
  [F1, "whip", 0.5],
  [N42, "hit", 0.8],
  [F2, "whip", 0.5],
  [HALF + 0.6, "hit", 0.5],
  [12.55, "whoosh", 0.8],
  [wAt(5, 5), "ding", 0.35],
  [FIRST, "hit", 0.8],
  [FIRST + 1.2, "ding", 0.45],
];

export const ReelI: React.FC = () => (
  <AbsoluteFill style={{ background: C.bg }}>
    <Blurred />
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, transparent 50%, rgba(0,0,0,0.65) 100%)" }} />
    <Hud />
    <Audio src={staticFile("voice-i.mp3")} />
    {HITS.map(([sec, file, volume], i) => (
      <Sequence key={i} from={Math.round(sec * 30)} layout="none">
        <Audio src={staticFile(`sfx/${file}.wav`)} volume={volume * 0.8} />
      </Sequence>
    ))}
  </AbsoluteFill>
);
