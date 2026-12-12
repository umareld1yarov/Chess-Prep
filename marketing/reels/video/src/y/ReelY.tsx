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

// Ролик Ш «Честные цифры» (vizavi_motion). Язык — стрелочные приборы: стрелка «фигуры без
// защиты» падает 3,7 → 1,8 (серая тень — как было), штамп «В ПАРТИЯХ РЕЖЕ»; штамп «РАБОТАЕТ»
// перечёркивается — тему ещё не тренировали. Второй прибор «вилки и связки» дрожит в серой
// зоне «пока не ясно». Финал — настоящая карточка «Тренировка работает?».
const R = 430;
const MAX = 5;
const Z_B = -1700;
const Z_P = -3400;
const TO_B = 15.85;
const TO_P = 22.75;

const K: Key[] = [
  [0, 0, 120, 560, 0, 0, 0],
  [0.4, 0, 40, 130, 0, 0, 0],
  [4.2, 0, 20, 140, 0, 0, 0],
  [6.4, -40, 40, 90, 0, -4, 0],
  [9.0, 40, 40, 80, 0, 4, 0],
  [11.2, 0, 60, 170, 0, 0, 0],
  [TO_B - 0.1, 0, 60, 160, 0, 0, 0],
  [TO_B + 0.45, 0, 40, Z_B + 160, 0, 0, 0],
  [19.0, 30, 40, Z_B + 90, 0, 3, 0],
  [TO_P - 0.1, 0, 40, Z_B + 110, 0, 0, 0],
  [TO_P + 0.45, 0, 0, Z_P + 230, 0, 0, 0],
  [27.6, 0, 0, Z_P + 180, 0, 0, 0],
];
const cam = track(K);
const camSpeed = speedOf(cam);

const ang = (v: number) => -90 + (Math.max(0, Math.min(MAX, v)) / MAX) * 180;
const fmt = (v: number) => v.toFixed(1).replace(".", ",");

const Needle: React.FC<{ v: number; color: string; w?: number; glow?: boolean }> = ({ v, color, w = 14, glow }) => (
  <div style={{ position: "absolute", left: R + 40 - w / 2, top: 40 + 20, width: w, height: R - 20, transformOrigin: `50% ${R - 20}px`, transform: `rotate(${ang(v)}deg)`, borderRadius: w, background: color, boxShadow: glow ? `0 0 30px ${color}` : "none" }} />
);

const Dial: React.FC<{ title: string; value: number; ghost?: number; color: string; fog?: [number, number]; readout: string; badge?: React.ReactNode }> = ({ title, value, ghost, color, fog, readout, badge }) => {
  const ticks = Array.from({ length: MAX * 2 + 1 }, (_, i) => i / 2);
  return (
    <div style={{ position: "relative", width: 2 * R + 80, height: R + 330, borderRadius: 44, background: "linear-gradient(180deg, #1e2126, #121418)", border: `3px solid ${C.line}`, boxShadow: "0 60px 140px rgba(0,0,0,0.8), inset 0 2px 0 rgba(255,255,255,0.05)", fontFamily }}>
      <div style={{ position: "absolute", left: 0, right: 0, top: R + 70, textAlign: "center", fontWeight: 900, fontSize: 92, color: C.text }}>{readout}</div>
      <div style={{ position: "absolute", left: 0, right: 0, top: R + 175, textAlign: "center", fontWeight: 800, fontSize: 50, color: C.text }}>{title}</div>
      <div style={{ position: "absolute", left: 0, right: 0, top: R + 240, textAlign: "center", fontWeight: 600, fontSize: 34, color: C.muted }}>ошибок на 100 ходов · рапид</div>
      <svg width={2 * R + 80} height={R + 60} style={{ position: "absolute", left: 0, top: 0 }}>
        <path d={`M ${40} ${R + 40} A ${R} ${R} 0 0 1 ${2 * R + 40} ${R + 40}`} fill="none" stroke="#2b2f36" strokeWidth={26} />
        {fog && (() => {
          const a0 = (Math.PI * (1 - fog[0] / MAX));
          const a1 = (Math.PI * (1 - fog[1] / MAX));
          const p = (a: number) => `${R + 40 + R * Math.cos(a)} ${R + 40 - R * Math.sin(a)}`;
          return <path d={`M ${p(a0)} A ${R} ${R} 0 0 1 ${p(a1)}`} fill="none" stroke="#6b7380" strokeWidth={26} opacity={0.8} />;
        })()}
        {ticks.map((v) => {
          const a = Math.PI * (1 - v / MAX);
          const r0 = v % 1 === 0 ? R - 48 : R - 30;
          return <line key={v} x1={R + 40 + (R - 14) * Math.cos(a)} y1={R + 40 - (R - 14) * Math.sin(a)} x2={R + 40 + r0 * Math.cos(a)} y2={R + 40 - r0 * Math.sin(a)} stroke="#8a919b" strokeWidth={v % 1 === 0 ? 6 : 3} />;
        })}
        {ticks.filter((v) => v % 1 === 0).map((v) => {
          const a = Math.PI * (1 - v / MAX);
          return <text key={`t${v}`} x={R + 40 + (R - 90) * Math.cos(a)} y={R + 40 - (R - 90) * Math.sin(a) + 14} textAnchor="middle" fontFamily={fontFamily} fontWeight={800} fontSize={40} fill="#a7adb6">{v}</text>;
        })}
      </svg>
      {ghost !== undefined && <Needle v={ghost} color="rgba(160,166,176,0.45)" w={12} />}
      <Needle v={value} color={color} glow />
      <div style={{ position: "absolute", left: R + 40 - 30, top: R + 40 - 30, width: 60, height: 60, borderRadius: 30, background: "radial-gradient(circle at 35% 35%, #fafafa, #8a919b)" }} />
      {badge}
    </div>
  );
};

const Stamp: React.FC<{ at: number; text: string; color: string; rot: number; strike?: number }> = ({ at, text, color, rot, strike }) => {
  const t = useT();
  const s = useSpring(at, { damping: 9, stiffness: 260 });
  const sw = strike !== undefined ? interpolate(t, [strike, strike + 0.3], [0, 1], clamp) : 0;
  if (t < at - 0.02) return null;
  return (
    <div style={{ position: "relative", padding: "12px 34px", borderRadius: 16, border: `7px solid ${color}`, color, fontFamily, fontWeight: 900, fontSize: 66, letterSpacing: 3, transform: `rotate(${rot}deg)`, scale: String(1.9 - 0.9 * s), background: "rgba(14,14,16,0.88)", opacity: Math.min(1, s * 2) }}>
      {text}
      {sw > 0 && <div style={{ position: "absolute", left: -10, top: "50%", width: `calc(${sw * 100}% + 20px)`, height: 12, marginTop: -6, borderRadius: 6, background: C.loss, boxShadow: `0 0 20px ${C.loss}` }} />}
    </div>
  );
};

const GaugeA: React.FC = () => {
  const t = useT();
  const search = t < 1.5 ? 2.5 + Math.sin(t * 13) * 2.2 : interpolate(t, [1.5, 2.2], [2.5 + Math.sin(1.5 * 13) * 2.2, 0], clamp);
  const up = interpolate(t, [wAt(2, 3), wAt(2, 4) + 0.15], [0, 3.7], { ...clamp, easing: (v) => 1 - (1 - v) ** 3 });
  const down = interpolate(t, [wAt(2, 8) - 0.5, wAt(2, 8) + 0.1], [3.7, 1.8], { ...clamp, easing: (v) => v * v * (3 - 2 * v) });
  const v = t < wAt(2, 3) ? search : t < wAt(2, 8) - 0.5 ? up : down;
  const ghost = t > wAt(2, 8) - 0.5 ? 3.7 : undefined;
  const color = t > wAt(2, 8) ? C.felt : t > wAt(2, 3) ? C.loss : C.amber;
  const readout = t < wAt(2, 3) ? (t < 2.2 ? "?" : "4 нед. → 7 дн.") : t < wAt(2, 8) - 0.5 ? fmt(v) : `3,7 → ${fmt(v)}`;
  return (
    <>
      <Obj z={0} y={-80} dof={0} fog={false} style={{ opacity: t < TO_B + 0.3 ? 1 : 0 }}>
        <Dial title={t < wAt(2, 0) ? "Тренировка работает?" : "Фигуры без защиты"} value={v} ghost={ghost} color={color} readout={readout} />
      </Obj>
      <Obj z={120} y={-600} x={170} dof={0} fog={false} style={{ opacity: t < TO_B + 0.3 ? 1 : 0 }}>
        <Stamp at={wAt(3, 0)} text="В ПАРТИЯХ РЕЖЕ" color={C.felt} rot={-6} />
      </Obj>
      <Obj z={140} y={600} x={-60} dof={0} fog={false} style={{ opacity: t < TO_B + 0.3 ? 1 : 0 }}>
        <Stamp at={wAt(4, 6)} text="ТРЕНИРОВКА РАБОТАЕТ" color={C.muted} rot={4} strike={wAt(4, 13)} />
      </Obj>
    </>
  );
};

const GaugeB: React.FC = () => {
  const t = useT();
  const rise = interpolate(t, [wAt(7, 0), wAt(7, 1) + 0.15], [0.7, 1.3], { ...clamp, easing: (v) => 1 - (1 - v) ** 3 });
  const v0 = interpolate(t, [TO_B + 0.2, wAt(6, 0) + 0.2], [0, 0.7], clamp);
  const base = t < wAt(7, 0) ? v0 : rise;
  const jitter = t > wAt(8, 0) ? Math.sin(t * 31) * 0.12 + Math.sin(t * 17) * 0.08 : 0;
  const badge = useSpring(wAt(8, 2), { damping: 10, stiffness: 240 });
  return (
    <Obj z={Z_B} y={-80} dof={0} fog={false} style={{ opacity: t < TO_P + 0.3 ? 1 : 0 }}>
      <Dial
        title="Вилки и связки"
        value={base + jitter}
        ghost={t > wAt(7, 0) ? 0.7 : undefined}
        color={t > wAt(8, 0) ? "#a7adb6" : C.amber}
        fog={t > wAt(8, 0) ? [0.3, 1.9] : undefined}
        readout={t < wAt(7, 0) ? fmt(base) : `0,7 → ${fmt(rise)}`}
        badge={
          t > wAt(8, 2) - 0.02 ? (
            <div style={{ position: "absolute", right: 40, top: 30, padding: "12px 28px", borderRadius: 999, background: "#2b2f36", color: "#c9ced6", fontWeight: 800, fontSize: 42, scale: String(0.4 + 0.6 * badge) }}>Пока не ясно</div>
          ) : undefined
        }
      />
    </Obj>
  );
};

const Card: React.FC = () => {
  const t = useT();
  const fade = interpolate(t, [26.0, 26.3], [1, 0.3], clamp);
  return (
    <Obj z={Z_P} y={150} dof={0.2} fog={false} style={{ opacity: fade }}>
      <Panel src="shots/y-effect.png" w={860} h={1200} top={470} style={{ border: `3px solid ${C.felt}` }} />
    </Obj>
  );
};

const Final: React.FC = () => {
  const t = useT();
  const cta = useSpring(26.15);
  return (
    <>
      <Obj z={Z_P + 100} y={60} dof={0} fog={false}>
        <div style={{ display: "flex", alignItems: "center", gap: 26, opacity: interpolate(t, [25.9, 26.15], [0, 1], clamp) }}>
          <Logo size={54} />
          <span style={{ fontFamily, fontSize: 92, fontWeight: 800, color: C.text, textShadow: "0 8px 30px rgba(0,0,0,0.9)" }}>Chess Prep</span>
        </div>
      </Obj>
      <Obj z={Z_P + 100} y={290} dof={0} fog={false}>
        <div style={{ padding: "28px 60px", borderRadius: 999, background: C.felt, color: "#0e1a14", fontFamily, fontSize: 58, fontWeight: 800, opacity: t >= 26.15 ? 1 : 0, scale: String(0.6 + 0.4 * cta) }}>Ссылка в профиле</div>
      </Obj>
    </>
  );
};

const World: React.FC = () => (
  <Stage camera={cam}>
    <GaugeA />
    <GaugeB />
    <Card />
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
    <Line top={130} from={1.47} to={4.2}>
      <KLine words={ph(1).slice(0, 4)} size={64} color={(_, i) => (i < 2 ? C.felt : C.text)} />
    </Line>
    <Line top={215} from={2.88} to={4.2}>
      <KLine words={ph(1).slice(4)} size={64} />
    </Line>
    <Line top={110} from={11.22} to={TO_B}>
      <KLine words={ph(4).slice(0, 7)} size={54} />
    </Line>
    <Line top={185} from={13.42} to={TO_B}>
      <KLine words={ph(4).slice(7)} size={54} color={(_, i) => (i === 2 || i === 3 ? C.felt : i === 5 ? C.loss : C.text)} />
    </Line>
    <Line top={130} from={21.06} to={TO_P}>
      <KLine words={ph(8).slice(3)} size={56} color={(_, i) => (i === 2 ? C.amber : C.text)} />
    </Line>
    <Line top={130} from={23.08} to={25.95}>
      <KLine words={ph(9)} size={92} color={(_, i) => (i === 0 ? C.felt : C.text)} />
    </Line>
    <Line top={250} from={24.35} to={25.95}>
      <KLine words={ph(10)} size={60} color={(_, i) => (i === 1 ? C.muted : C.text)} />
    </Line>
  </>
);

type Hit = [number, string, number];
const HITS: Hit[] = [
  [0.02, "whoosh", 0.6],
  ...[0, 1, 2, 3].map((i): Hit => [0.15 + i * 0.3, "tick", 0.45]),
  [wAt(2, 4), "tick", 0.7],
  [wAt(2, 8), "ding", 0.5],
  [wAt(3, 0), "hit", 0.8],
  [wAt(4, 6), "hit", 0.6],
  [wAt(4, 13), "whip", 0.6],
  [TO_B, "whoosh", 0.8],
  [wAt(7, 1), "tick", 0.6],
  [wAt(8, 2), "switch", 0.6],
  [TO_P, "whoosh", 0.8],
  [26.15, "ding", 0.45],
];

export const ReelY: React.FC = () => (
  <AbsoluteFill style={{ background: C.bg }}>
    <Blurred />
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, transparent 50%, rgba(0,0,0,0.6) 100%)" }} />
    <Texts />
    <Audio src={staticFile("voice-y.mp3")} />
    {HITS.map(([sec, file, volume], i) => (
      <Sequence key={i} from={Math.round(sec * 30)} layout="none">
        <Audio src={staticFile(`sfx/${file}.wav`)} volume={volume * 0.8} />
      </Sequence>
    ))}
  </AbsoluteFill>
);
