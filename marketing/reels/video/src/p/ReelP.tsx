import { Audio } from "@remotion/media";
import { CameraMotionBlur } from "@remotion/motion-blur";
import { Fragment } from "react";
import { AbsoluteFill, interpolate, Sequence, staticFile } from "remotion";
import { C, fontFamily } from "../theme";
import { type Key, speedOf, track } from "../v2/camera";
import { KLine } from "../v2/Kinetic";
import { Obj, Stage } from "../v2/World";
import { Board } from "../g/Board";
import { Logo, Panel } from "../kit/Panel";
import { clamp, easeOut, useSpring, useT } from "../kit/motion";
import { FEN_P, MISSED, ph, wAt } from "./time";

// Ролик П «Блестящие ходы» (vizavi_motion). Язык — музей: твоя жертва 18…♗xe3!! висит
// в золочёной раме под прожектором, «!!» с макроплана садится на табличку. Потом камера
// едет вдоль тёмной стены с 8 упущенными жертвами — каждая вспыхивает, пока мимо неё
// проезжаешь; отъезд — вся стена и «8», пролёт сквозь раму в тренировку «Жертвы».
const BANG = wAt(1, 0);
const SAC = wAt(2, 1);
const BRIL = wAt(3, 3);
const WALL_Z = -1400;
const X0 = 1100;
const GAP = 640;
const WALL_IN = wAt(5, 0) - 0.1;
const WALL_END = 12.95;
const EIGHT = wAt(6, 0);
const ZP = -3000;
const XC = X0 + 3.5 * GAP;
const DIVE = 14.65;

const K: Key[] = [
  [0, 0, -120, 380, 0, 0, 0],
  [1.9, 0, 30, 330, 0, 0, 0],
  [6.7, 0, 60, 270, 0, 0, 0],
  [9.75, 380, 0, 560, 0, -10, 0],
  [WALL_IN, X0, 0, WALL_Z + 560, 0, 0, 0],
  [WALL_END, X0 + 7 * GAP, 0, WALL_Z + 560, 0, 0, 0],
  [EIGHT + 0.25, XC, 0, WALL_Z + 1450, 0, 0, 0],
  [DIVE, XC, 0, WALL_Z + 1380, 0, 0, 0],
  [15.25, XC, 0, ZP + 330, 0, 0, 0],
  [18.4, XC, 0, ZP + 270, 0, 0, 0],
];
const cam = track(K);
const camSpeed = (t: number) => Math.max(speedOf(cam)(t), Math.abs(cam(t + 1 / 120).x - cam(t - 1 / 120).x) * 60);

const Frame: React.FC<{ lit: number; children: React.ReactNode }> = ({ lit, children }) => (
  <div style={{ padding: 22, background: "#7a5a2e", border: "8px solid #caa364", borderRadius: 6, boxShadow: "0 50px 100px rgba(0,0,0,0.8), inset 0 0 0 6px #5b4120", filter: `brightness(${0.35 + 0.65 * lit}) saturate(${0.3 + 0.7 * lit})` }}>{children}</div>
);

const Spot: React.FC<{ w: number; h: number; lit: number }> = ({ w, h, lit }) => (
  <div style={{ width: w, height: h, borderRadius: "50%", background: `radial-gradient(ellipse at 50% 40%, rgba(255,226,170,${0.22 * lit}) 0%, rgba(255,226,170,${0.07 * lit}) 45%, transparent 70%)` }} />
);

const Plaque: React.FC<{ children: React.ReactNode; lit?: number }> = ({ children, lit = 1 }) => (
  <div style={{ padding: "14px 30px", borderRadius: 8, background: "#e9e3d6", color: "#1d1b17", fontFamily, fontWeight: 700, fontSize: 48, whiteSpace: "nowrap", boxShadow: "0 20px 40px rgba(0,0,0,0.6)", opacity: 0.3 + 0.7 * lit }}>{children}</div>
);

const Hero: React.FC = () => {
  const t = useT();
  const land = interpolate(t, [1.55, BANG + 0.15], [0, 1], { ...clamp, easing: easeOut });
  const badge = useSpring(BRIL, { damping: 9, stiffness: 240 });
  const glint = interpolate(t, [BRIL + 0.1, BRIL + 0.7], [-1, 1.4], clamp);
  return (
    <>
      <Obj z={-30} y={-60} dof={0} fog={false}>
        <Spot w={1500} h={1900} lit={1} />
      </Obj>
      <Obj z={0} y={-80} dof={0} fog={false}>
        <div style={{ position: "relative", overflow: "hidden" }}>
          <Frame lit={1}>
            <Board size={720} fen={FEN_P} orientation="black" moves={[{ san: "Bxe3", at: SAC }]} arrows={[{ from: "b6", to: "e3", color: C.amber, at: SAC }]} rings={[{ sq: "e3", color: C.amber, at: SAC + 0.1 }]} />
          </Frame>
          <div style={{ position: "absolute", top: -200, bottom: -200, width: 120, left: `${glint * 100}%`, background: "rgba(255,255,255,0.22)", rotate: "20deg", filter: "blur(18px)" }} />
        </div>
      </Obj>
      <Obj z={10} y={540} dof={0} fog={false} style={{ opacity: t >= BANG - 0.05 ? 1 : 0 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 22 }}>
          <Plaque>
            18… ♗xe3<span style={{ color: "#b8860b" }}>!!</span> · вы чёрными · 4 дек.
          </Plaque>
        </div>
      </Obj>
      <Obj z={60} x={300} y={445} rz={-6} dof={0} fog={false} style={{ opacity: t >= BRIL ? 1 : 0 }}>
        <div style={{ padding: "12px 34px", borderRadius: 999, background: C.felt, color: "#0e1a14", fontFamily, fontWeight: 800, fontSize: 52, scale: String(2 - badge), boxShadow: "0 20px 50px rgba(0,0,0,0.6)" }}>Блестяще</div>
      </Obj>
      <Obj z={260 - 250 * land} x={-150 * land} y={-140 + 680 * land} dof={0} fog={false} style={{ opacity: t < BANG + 0.12 ? 1 : 0 }}>
        <div style={{ fontFamily, fontWeight: 900, fontSize: 620, lineHeight: 1, color: "#d9a93c", letterSpacing: -30, scale: String(1 - 0.9 * land), textShadow: "0 30px 80px rgba(0,0,0,0.7)" }}>!!</div>
      </Obj>
    </>
  );
};

const Catalog: React.FC = () => {
  const t = useT();
  return (
    <Obj z={-260} x={820} y={-40} ry={-24} dof={0.2} fog={false} style={{ opacity: interpolate(t, [6.8, 7.3], [0, 1], clamp) }}>
      <Panel src="shots/p-card.png" w={760} h={1000} />
    </Obj>
  );
};

const Wall: React.FC = () => {
  const t = useT();
  const camX = cam(t).x;
  const pulled = interpolate(t, [WALL_END, EIGHT], [0, 1], clamp);
  return (
    <>
      {MISSED.map((m, i) => {
        const x = X0 + i * GAP;
        const near = interpolate(Math.abs(camX - x), [0, 420], [1, 0], clamp);
        const lit = t < WALL_IN ? 0 : Math.max(near, pulled * 0.75);
        return (
          <Fragment key={i}>
            <Obj z={WALL_Z - 30} x={x} y={-40} dof={0} fog={false}>
              <Spot w={760} h={1100} lit={lit} />
            </Obj>
            <Obj z={WALL_Z} x={x} y={-60} dof={0} fog={false}>
              <Frame lit={lit}>
                <Board size={480} fen={m.fen} orientation={m.orientation} arrows={[{ from: m.from, to: m.to, color: C.amber, at: lit > 0.5 ? 0 : 99 }]} />
              </Frame>
            </Obj>
            <Obj z={WALL_Z + 5} x={x} y={300} dof={0} fog={false}>
              <Plaque lit={lit}>
                <span style={{ fontSize: 34 }}>
                  {m.label} — отдать {m.piece}
                </span>
              </Plaque>
            </Obj>
          </Fragment>
        );
      })}
      <Obj z={WALL_Z + 700} x={XC} y={-60} dof={0} fog={false} style={{ opacity: t >= EIGHT && t < DIVE + 0.2 ? 1 : 0 }}>
        <div style={{ fontFamily, fontWeight: 900, fontSize: 760, lineHeight: 1, color: C.amber, scale: String(0.6 + 0.4 * useSpring(EIGHT, { damping: 10, stiffness: 200 })), textShadow: "0 40px 120px rgba(0,0,0,0.9)" }}>8</div>
      </Obj>
    </>
  );
};

const Final: React.FC = () => {
  const t = useT();
  const cta = useSpring(16.9);
  const fade = interpolate(t, [16.5, 16.8], [1, 0.3], clamp);
  return (
    <>
      <Obj z={ZP} x={XC} y={330} dof={0.2} fog={false} style={{ opacity: fade }}>
        <Panel src="shots/p-train.png" w={860} h={1300} top={300} style={{ border: `3px solid ${C.amber}` }} />
      </Obj>
      <Obj z={ZP + 80} x={XC} y={230} dof={0} fog={false}>
        <div style={{ display: "flex", alignItems: "center", gap: 26, opacity: interpolate(t, [16.5, 16.8], [0, 1], clamp) }}>
          <Logo size={54} />
          <span style={{ fontFamily, fontSize: 92, fontWeight: 800, color: C.text, textShadow: "0 8px 30px rgba(0,0,0,0.9)" }}>Chess Prep</span>
        </div>
      </Obj>
      <Obj z={ZP + 80} x={XC} y={500} dof={0} fog={false}>
        <div style={{ padding: "28px 60px", borderRadius: 999, background: C.felt, color: "#0e1a14", fontFamily, fontSize: 58, fontWeight: 800, opacity: t >= 16.9 ? 1 : 0, scale: String(0.6 + 0.4 * cta) }}>Ссылка в профиле</div>
      </Obj>
    </>
  );
};

const World: React.FC = () => (
  <Stage camera={cam}>
    <Hero />
    <Catalog />
    <Wall />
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
    <Line top={120} from={0} to={1.85}>
      <KLine words={ph(0)} size={68} />
    </Line>
    <Line top={120} from={2.0} to={6.75}>
      <KLine words={ph(1)} size={84} color={(_, i) => (i === 1 ? C.amber : C.text)} />
    </Line>
    <Line top={220} from={3.36} to={6.75}>
      <KLine words={ph(2)} size={64} />
    </Line>
    <Line top={300} from={4.42} to={6.75}>
      <KLine words={ph(3)} size={64} color={(_, i) => (i === 3 ? C.felt : C.text)} />
    </Line>
    <Line top={130} from={6.99} to={9.9}>
      <KLine words={ph(4).slice(0, 4)} size={74} color={(_, i) => (i < 2 ? C.felt : C.text)} />
    </Line>
    <Line top={225} from={8.6} to={9.9}>
      <KLine words={ph(4).slice(4)} size={74} />
    </Line>
    <Line top={130} from={10.08} to={13.2}>
      <KLine words={ph(5).slice(0, 4)} size={70} />
    </Line>
    <Line top={215} from={11.34} to={13.2}>
      <KLine words={ph(5).slice(4)} size={70} color={(_, i) => (i === 4 ? C.amber : C.text)} />
    </Line>
    <Line top={130} from={14.73} to={16.6}>
      <KLine words={ph(7).slice(0, 2)} size={84} color={(_, i) => (i === 1 ? C.amber : C.text)} />
    </Line>
    <Line top={235} from={15.6} to={16.6}>
      <KLine words={ph(7).slice(2)} size={74} />
    </Line>
  </>
);

type Hit = [number, string, number];
const HITS: Hit[] = [
  [0.02, "hit", 0.8],
  [BANG, "tick", 0.6],
  [SAC, "hit", 0.7],
  [BRIL, "ding", 0.6],
  [6.9, "whoosh", 0.6],
  [WALL_IN, "whoosh", 0.8],
  ...MISSED.map((_, i): Hit => [WALL_IN + 0.25 + i * ((WALL_END - WALL_IN) / 7), "switch", 0.35]),
  [EIGHT, "hit", 0.8],
  [DIVE, "whoosh", 0.9],
  [16.9, "ding", 0.45],
];

export const ReelP: React.FC = () => (
  <AbsoluteFill style={{ background: "#121110" }}>
    <Blurred />
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, transparent 50%, rgba(0,0,0,0.65) 100%)" }} />
    <Texts />
    <Audio src={staticFile("voice-p.mp3")} />
    {HITS.map(([sec, file, volume], i) => (
      <Sequence key={i} from={Math.round(sec * 30)} layout="none">
        <Audio src={staticFile(`sfx/${file}.wav`)} volume={volume * 0.8} />
      </Sequence>
    ))}
  </AbsoluteFill>
);
