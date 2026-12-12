import { Audio } from "@remotion/media";
import { CameraMotionBlur } from "@remotion/motion-blur";
import { AbsoluteFill, interpolate, Sequence, staticFile } from "remotion";
import { C, fontFamily } from "../theme";
import { type Key, speedOf, track } from "../v2/camera";
import { KLine } from "../v2/Kinetic";
import { Obj, Stage } from "../v2/World";
import { Logo, Panel } from "../kit/Panel";
import { clamp, useSpring, useT } from "../kit/motion";
import { ph, wAt } from "./time";

// Ролик Х «Тильт на весах» (vizavi_motion). Язык — латунные весы: на чаши с грохотом падают
// гири с настоящими цифрами. «После поражения 64%» против «после победы 62%» — весы почти
// ровно: тильта нет (настоящая карточка). Потом на одну чашу — пёрышко «тильт», на другую —
// красная гиря «24 упущены» — весы рушатся. Финал — настоящий список упущенных побед.
const BRASS = "#c9a25a";
const PIVOT_Y = -330;
const L = 400;
const STRING = 360;
const Z_P = -2000;
const TO_P = 16.45;
const CARD = wAt(4, 0);
const HEAVY = wAt(6, 4);

/** Пружинный въезд сверху без хуков (для гирь, что зависают над чашей). */
const springIn = (dt: number) => (dt <= 0 ? 0 : 1 - Math.exp(-6 * dt) * Math.cos(5 * dt));

/** Затухающий шаг с перелётом: весы качаются и успокаиваются. */
const settle = (t: number) => (t <= 0 ? 0 : 1 - Math.exp(-4.2 * t) * Math.cos(8 * t));
const STEPS: [number, number][] = [
  [0.3, -15],
  [1.95, 15],
  [wAt(2, 2), -12],
  [wAt(3, 2), 11],
  [10.4, 1],
  [12.7, -3],
  [HEAVY, 22],
];
const angleAt = (t: number) => STEPS.reduce((a, [at, d]) => a + d * settle(t - at), 0);

const K: Key[] = [
  [0, 0, -160, 520, 0, 0, 0],
  [0.4, 0, -60, 150, 0, 0, 0],
  [1.8, -20, -60, 140, 0, -3, 0],
  [4.6, -40, -40, 175, 0, 3, 0],
  [8.6, 40, -40, 160, 0, -3, 0],
  [10.4, 0, -20, 190, 0, 0, 0],
  [14.9, 0, -40, 140, 0, 0, 0],
  [TO_P - 0.1, 30, -20, 110, 0, 3, 0],
  [TO_P + 0.45, 0, 0, Z_P + 260, 0, 0, 0],
  [21.3, 0, 0, Z_P + 200, 0, 0, 0],
  [23.4, 0, 0, Z_P + 175, 0, 0, 0],
];
const cam = track(K);
const camSpeed = speedOf(cam);

type Weight = { side: -1 | 1; hover?: number; count?: number; at: number; out: number; label: string; sub: string; color: string; ink: string; w: number; h: number; feather?: boolean };
const WEIGHTS: Weight[] = [
  { side: -1, at: 0.12, out: 1.85, label: "0–1", sub: "поражение", color: C.loss, ink: "#fff", w: 230, h: 200 },
  { side: -1, hover: wAt(2, 0), count: 64, at: wAt(2, 2) - 0.2, out: 10.4, label: "64%", sub: "после поражения", color: "#3b3f46", ink: C.text, w: 270, h: 210 },
  { side: 1, hover: wAt(3, 0), count: 62, at: wAt(3, 2) - 0.2, out: 10.4, label: "62%", sub: "после победы", color: "#3b3f46", ink: C.text, w: 270, h: 200 },
  { side: -1, at: 12.55, out: TO_P + 0.3, label: "тильт", sub: "", color: "transparent", ink: C.muted, w: 240, h: 90, feather: true },
  { side: 1, at: HEAVY - 0.22, out: TO_P + 0.3, label: "24", sub: "упущены", color: C.loss, ink: "#fff", w: 320, h: 300 },
];

const Scale: React.FC = () => {
  const t = useT();
  const shake = t > HEAVY && t < HEAVY + 0.45 ? Math.sin(t * 80) * 18 * (1 - (t - HEAVY) / 0.45) : 0;
  const a = (angleAt(t) * Math.PI) / 180;
  const end = (side: -1 | 1) => ({ x: side * L * Math.cos(a), y: PIVOT_Y + side * L * Math.sin(a) });
  const fade = interpolate(t, [TO_P - 0.05, TO_P + 0.15], [1, 0], clamp);
  return (
    <>
      <Obj z={-40} y={180} x={shake} dof={0} fog={false} style={{ opacity: fade }}>
        <div style={{ position: "relative", width: 60, height: 1020 }}>
          <div style={{ position: "absolute", left: 18, top: 0, width: 24, height: 980, borderRadius: 12, background: `linear-gradient(90deg, #8a6a33, ${BRASS}, #7a5c2b)` }} />
          <div style={{ position: "absolute", left: -150, top: 960, width: 360, height: 60, borderRadius: 30, background: `linear-gradient(180deg, ${BRASS}, #6b5026)` }} />
        </div>
      </Obj>
      <Obj z={0} y={PIVOT_Y} x={shake} rz={angleAt(t)} dof={0} fog={false} style={{ opacity: fade }}>
        <div style={{ position: "relative", width: 2 * L + 40, height: 26, borderRadius: 13, background: `linear-gradient(180deg, #e8c983, ${BRASS} 50%, #7a5c2b)`, boxShadow: "0 20px 40px rgba(0,0,0,0.6)" }}>
          <div style={{ position: "absolute", left: L + 20 - 34, top: -21, width: 68, height: 68, borderRadius: 34, background: `radial-gradient(circle at 35% 35%, #f3dca0, ${BRASS} 60%, #6b5026)` }} />
        </div>
      </Obj>
      {([-1, 1] as const).map((side) => {
        const e = end(side);
        return (
          <Obj key={side} z={10} x={e.x + shake} y={e.y + STRING / 2} dof={0} fog={false} style={{ opacity: fade }}>
            <div style={{ position: "relative", width: 380, height: STRING + 40 }}>
              <svg width={380} height={STRING} style={{ position: "absolute", left: 0, top: 0 }}>
                <line x1={190} y1={0} x2={20} y2={STRING} stroke={BRASS} strokeWidth={4} />
                <line x1={190} y1={0} x2={360} y2={STRING} stroke={BRASS} strokeWidth={4} />
              </svg>
              <div style={{ position: "absolute", left: 0, top: STRING - 10, width: 380, height: 46, borderRadius: "0 0 190px 190px / 0 0 46px 46px", background: `linear-gradient(180deg, #f0d18d, ${BRASS} 40%, #6b5026)`, boxShadow: "0 30px 60px rgba(0,0,0,0.6)" }} />
            </div>
          </Obj>
        );
      })}
      {WEIGHTS.map((w) => {
        if (t < (w.hover ?? w.at) - 0.05 || t > w.out + 0.25) return null;
        const e = end(w.side);
        const fall = w.feather
          ? interpolate(t, [w.at, w.at + 1.1], [-520, 0], { ...clamp, easing: (x) => 1 - (1 - x) * (1 - x) })
          : t < w.at && w.hover !== undefined
            ? -520 + Math.sin((t - w.hover) * 4) * 14 - 200 * (1 - springIn(t - w.hover))
            : interpolate(t, [w.at, w.at + 0.22], [w.hover !== undefined ? -520 : -700, 0], { ...clamp, easing: (x) => x * x });
        const label = w.count !== undefined && t < w.at + 0.2 ? `${Math.round(interpolate(t, [w.hover ?? 0, w.at + 0.15], [0, w.count], clamp))}%` : w.label;
        const sway = w.feather ? Math.sin((t - w.at) * 5) * 40 * (1 - Math.min(1, (t - w.at) / 1.1)) : 0;
        const o = interpolate(t, [w.out, w.out + 0.25], [1, 0], clamp);
        const lift = interpolate(t, [w.out, w.out + 0.25], [0, -160], clamp);
        return (
          <Obj key={w.label} z={20} x={e.x + shake + sway} y={e.y + STRING - 10 - w.h / 2 + fall + lift} dof={0} fog={false} style={{ opacity: o }}>
            <div style={{ width: w.w, height: w.h, borderRadius: w.feather ? 0 : 26, background: w.color, border: w.feather ? "none" : "3px solid rgba(255,255,255,0.15)", boxShadow: w.feather ? "none" : "0 30px 60px rgba(0,0,0,0.65), inset 0 8px 0 rgba(255,255,255,0.12)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 4 }}>
              <span style={{ fontFamily, fontWeight: 900, fontSize: w.feather ? 80 : w.h > 250 ? 150 : 96, lineHeight: 1, color: w.ink, fontStyle: w.feather ? "italic" : undefined }}>{label}</span>
              {w.sub && <span style={{ fontFamily, fontWeight: 700, fontSize: 32, color: w.ink, opacity: 0.85 }}>{w.sub}</span>}
            </div>
          </Obj>
        );
      })}
    </>
  );
};

/** Настоящая карточка «После поражения» въезжает снизу на «тильта нет». */
const TiltCard: React.FC = () => {
  const t = useT();
  const s = useSpring(CARD - 0.05, { damping: 12, stiffness: 200 });
  const o = interpolate(t, [10.2, 10.45], [1, 0], clamp);
  if (t < CARD - 0.1 || t > 10.5) return null;
  return (
    <Obj z={170} y={1100 - 900 * s} rx={-8 + 8 * s} dof={0} fog={false} style={{ opacity: o }}>
      <Panel src="shots/v-tilt.png" w={860} h={700} top={460} style={{ border: `3px solid ${C.felt}` }}>
        <div style={{ position: "absolute", left: 22, width: 816, top: 505, height: 100, borderRadius: 16, border: `5px solid ${C.felt}`, opacity: interpolate(t, [wAt(4, 1), wAt(4, 1) + 0.2], [0, 1], clamp), boxShadow: `0 0 40px ${C.felt}` }} />
      </Panel>
    </Obj>
  );
};

const Wins: React.FC = () => {
  const t = useT();
  const top = interpolate(t, [18.0, 21.2], [460, 2900], { ...clamp, easing: (x) => x * x * (3 - 2 * x) });
  const fade = interpolate(t, [21.3, 21.6], [1, 0.3], clamp);
  const hl = interpolate(t, [TO_P + 0.5, TO_P + 0.7], [0, 1], clamp) * interpolate(t, [18.0, 18.3], [1, 0], clamp);
  return (
    <Obj z={Z_P} y={160} dof={0.2} fog={false} style={{ opacity: fade }}>
      <Panel src="shots/v-wins.png" w={860} h={1500} top={top} style={{ border: `3px solid ${C.loss}` }}>
        <div style={{ position: "absolute", left: 436, width: 404, top: 530 - top - 8, height: 150, borderRadius: 18, border: `6px solid ${C.loss}`, opacity: hl, boxShadow: `0 0 50px ${C.loss}` }} />
      </Panel>
    </Obj>
  );
};

const Final: React.FC = () => {
  const t = useT();
  const cta = useSpring(21.75);
  return (
    <>
      <Obj z={Z_P + 100} y={60} dof={0} fog={false}>
        <div style={{ display: "flex", alignItems: "center", gap: 26, opacity: interpolate(t, [21.45, 21.75], [0, 1], clamp) }}>
          <Logo size={54} />
          <span style={{ fontFamily, fontSize: 92, fontWeight: 800, color: C.text, textShadow: "0 8px 30px rgba(0,0,0,0.9)" }}>Chess Prep</span>
        </div>
      </Obj>
      <Obj z={Z_P + 100} y={290} dof={0} fog={false}>
        <div style={{ padding: "28px 60px", borderRadius: 999, background: C.felt, color: "#0e1a14", fontFamily, fontSize: 58, fontWeight: 800, opacity: t >= 21.75 ? 1 : 0, scale: String(0.6 + 0.4 * cta) }}>Ссылка в профиле</div>
      </Obj>
    </>
  );
};

const World: React.FC = () => (
  <Stage camera={cam}>
    <Scale />
    <TiltCard />
    <Wins />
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
    <Line top={140} from={0} to={1.75}>
      <KLine words={ph(0)} size={84} color={(_, i) => (i === 2 ? C.loss : C.text)} />
    </Line>
    <Line top={140} from={1.84} to={3.25}>
      <KLine words={ph(1)} size={84} color={(_, i) => (i === 2 ? BRASS : C.text)} />
    </Line>
    <Line top={140} from={10.22} to={12.3}>
      <KLine words={ph(5)} size={66} />
    </Line>
    <Line top={140} from={12.36} to={TO_P}>
      <KLine words={ph(6).slice(0, 4)} size={60} color={(_, i) => (i === 1 ? C.felt : C.text)} />
    </Line>
    <Line top={120} from={16.64} to={18.72}>
      <KLine words={ph(7).slice(0, 5)} size={52} color={(_, i) => (i < 2 ? C.felt : C.text)} />
    </Line>
    <Line top={120} from={19.04} to={21.45}>
      <KLine words={ph(7).slice(5)} size={52} color={(_, i) => (i === 3 ? C.amber : C.text)} />
    </Line>
  </>
);

type Hit = [number, string, number];
const HITS: Hit[] = [
  [0.02, "whoosh", 0.6],
  [0.32, "hit", 1.0],
  [1.9, "whip", 0.5],
  [wAt(2, 2), "hit", 0.8],
  [wAt(3, 2), "hit", 0.8],
  [CARD, "switch", 0.6],
  [wAt(4, 1), "ding", 0.5],
  [10.3, "whoosh", 0.6],
  [12.55, "whoosh", 0.3],
  [HEAVY, "hit", 1.1],
  [HEAVY + 0.05, "hit", 0.7],
  [TO_P, "whoosh", 0.8],
  [TO_P + 0.5, "mouse-click", 0.5],
  [21.75, "ding", 0.45],
];

export const ReelKh: React.FC = () => (
  <AbsoluteFill style={{ background: C.bg }}>
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 40%, rgba(201,162,90,0.12), transparent 60%)" }} />
    <Blurred />
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, transparent 50%, rgba(0,0,0,0.6) 100%)" }} />
    <Texts />
    <Audio src={staticFile("voice-v.mp3")} />
    {HITS.map(([sec, file, volume], i) => (
      <Sequence key={i} from={Math.round(sec * 30)} layout="none">
        <Audio src={staticFile(`sfx/${file}.wav`)} volume={volume * 0.8} />
      </Sequence>
    ))}
  </AbsoluteFill>
);
