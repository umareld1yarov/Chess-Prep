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

// Ролик Э «Спешка» (vizavi_motion). Язык — шахматные часы: хук — блиц-перестук кнопок и тающие
// секунды, «Проигрываешь, потому что спешишь?». Над циферблатами растут столбики ошибок на 100 ходов:
// быстрые (< 6 с) — 7,1, обдуманные — 13,4. Поворот: быстрый столбик зеленеет — «спешка не твоя
// проблема». Дальше настоящая карточка «Спешка», долгое раздумье, экран тренировки, финал.
const Z_P = -1600; // карточка «Спешка»
const Z_T = -3200; // долгое раздумье
const Z_R = -4800; // тренировка
const Z_F = -6400; // финал
const TO_P = 13.95;
const TO_T = 16.25;
const TO_R = 19.75;
const TO_F = 22.45;
const FAST = 7.1;
const SLOW = 13.4;
const PX = 57; // пикселей на 1 ошибку в столбике

const K: Key[] = [
  [0, 0, 420, 1700, 0, 0, 0],
  [0.35, 0, 420, 140, 0, 0, 0],
  [1.9, 0, 410, 170, 0, 0, 2],
  [2.4, 0, 330, 120, 0, -8, 0],
  [5.3, 0, 260, 90, 0, 6, 0],
  [5.9, -170, 60, 40, 0, 3, 0],
  [9.4, -170, 40, 60, 0, -2, 0],
  [9.85, 170, -120, 50, 0, -3, 0],
  [11.75, 170, -140, 70, 0, 2, 0],
  [12.35, 0, -60, 90, 0, 0, -2],
  [TO_P - 0.1, 0, -60, 120, 0, 0, 0],
  [TO_P + 0.45, 0, -40, Z_P + 110, 0, -2, 0],
  [TO_T - 0.1, 0, -40, Z_P + 80, 0, 2, 0],
  [TO_T + 0.45, 0, 0, Z_T + 160, 0, 0, 2],
  [TO_R - 0.1, 0, 0, Z_T + 90, 0, 0, -1],
  [TO_R + 0.45, -10, 0, Z_R + 170, 0, 3, 0],
  [TO_F - 0.1, 10, 0, Z_R + 130, 0, -2, 0],
  [TO_F + 0.45, 0, 0, Z_F + 170, 0, 0, 0],
  [25.8, 0, 0, Z_F + 130, 0, 0, 0],
];
const cam = track(K);
const camSpeed = speedOf(cam);

const fmt = (v: number) => v.toFixed(1).replace(".", ",");
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

/** Блиц-перестук в хуке: 9 нажатий по 0,18 с. */
const TAPS = Array.from({ length: 9 }, (_, i) => 0.35 + i * 0.17);
const tapIndex = (t: number) => TAPS.filter((s) => s <= t).length;

const Display: React.FC<{ text: string; color: string; glow: number; label?: string; labelColor?: string }> = ({ text, color, glow, label, labelColor = C.muted }) => (
  <div style={{ width: 360, display: "flex", flexDirection: "column", alignItems: "center", gap: 14 }}>
    <div style={{ width: 340, height: 190, borderRadius: 26, background: "#0b0f0d", border: "6px solid #2b2016", boxShadow: `inset 0 0 40px rgba(0,0,0,0.9), 0 0 ${60 * glow}px ${color}`, display: "flex", alignItems: "center", justifyContent: "center", fontFamily, fontWeight: 900, fontSize: 118, color, fontVariantNumeric: "tabular-nums", letterSpacing: -2 }}>
      {text}
    </div>
    {label ? <div style={{ fontFamily, fontSize: 40, fontWeight: 800, color: labelColor }}>{label}</div> : null}
  </div>
);

const Bar: React.FC<{ value: number; at: number; color: string; title: string }> = ({ value, at, color, title }) => {
  const t = useT();
  const grow = useSpring(at, { damping: 13, stiffness: 120 });
  const shown = interpolate(t, [at - 0.05, at + 0.6], [0, value], clamp);
  const h = Math.max(0, value * PX * grow);
  if (t < at - 0.6) return null;
  return (
    <div style={{ position: "absolute", bottom: 0, left: "50%", transform: "translateX(-50%)", display: "flex", flexDirection: "column", alignItems: "center", opacity: interpolate(t, [at - 0.6, at - 0.3], [0, 1], clamp) }}>
      <div style={{ fontFamily, fontSize: 40, fontWeight: 700, color: C.muted, marginBottom: 2 }}>{title}</div>
      <div style={{ fontFamily, fontSize: 150, fontWeight: 900, color, lineHeight: 1, fontVariantNumeric: "tabular-nums", textShadow: "0 10px 40px rgba(0,0,0,0.9)" }}>{t >= at - 0.05 ? fmt(shown) : "…"}</div>
      <div style={{ fontFamily, fontSize: 34, fontWeight: 600, color: C.muted, marginBottom: 18 }}>ошибок на 100 ходов</div>
      <div style={{ width: 220, height: h, borderRadius: "22px 22px 0 0", background: `linear-gradient(to top, ${color}88, ${color})`, boxShadow: `0 0 60px ${color}66` }} />
    </div>
  );
};

/** Шахматные часы со столбиками над циферблатами. Блок 960 × 1400, часы — нижние 520 px. */
const ClockRig: React.FC = () => {
  const t = useT();
  const n = tapIndex(t);
  const hook = t < 2.1;
  const leftDown = hook ? n % 2 === 1 : false;
  const shake = hook && n > 0 ? Math.sin(t * 90) * 6 * Math.max(0, 1 - (t - TAPS[Math.max(0, n - 1)]) * 8) : 0;
  const left = hook ? Math.max(1, 9 - t * 4) : 0;
  const twist = interpolate(t, [wAt(6, 0), wAt(6, 0) + 0.4], [0, 1], clamp);
  const fastColor = twist > 0.5 ? C.felt : C.amber;
  const fade = interpolate(t, [TO_P - 0.05, TO_P + 0.3], [1, 0], clamp);
  if (fade <= 0) return null;
  const leftText = hook ? mmss(left) : "< 6 с";
  const rightText = hook ? "4:12" : "≥ 6 с";
  const leftColor = hook ? (left < 4 ? C.loss : C.amber) : fastColor;
  const glowL = hook ? (Math.floor(t * 6) % 2 === 0 ? 1 : 0.4) : t > wAt(2, 0) && t < 9.6 ? 0.8 : 0.2;
  const glowR = !hook && t > 9.6 && t < 11.9 ? 0.8 : 0.15;
  return (
    <Obj z={0} dof={0} fog={false} style={{ opacity: fade }}>
      <div style={{ position: "relative", width: 960, height: 1400 }}>
        <div style={{ position: "absolute", left: 250, bottom: 520, width: 0, height: 0 }}>
          <Bar value={FAST} at={wAt(3, 0)} color={fastColor} title="быстрые ходы" />
        </div>
        <div style={{ position: "absolute", left: 710, bottom: 520, width: 0, height: 0 }}>
          <Bar value={SLOW} at={wAt(5, 0)} color={C.loss} title="обдуманные" />
        </div>
        <div style={{ position: "absolute", left: 0, bottom: 0, width: 960, height: 520, transform: `translateX(${shake}px)` }}>
          {/* кнопки */}
          <div style={{ position: "absolute", left: 170, top: leftDown ? 26 : 0, width: 160, height: 70, borderRadius: "20px 20px 6px 6px", background: "#3a2b1d", border: "4px solid #5a4430" }} />
          <div style={{ position: "absolute", left: 630, top: hook && !leftDown && n > 0 ? 26 : 0, width: 160, height: 70, borderRadius: "20px 20px 6px 6px", background: "#3a2b1d", border: "4px solid #5a4430" }} />
          {/* корпус */}
          <div style={{ position: "absolute", left: 0, top: 70, width: 960, height: 450, borderRadius: 48, background: "linear-gradient(180deg, #8a6440 0%, #6a4a2e 55%, #4c331f 100%)", boxShadow: "0 70px 120px rgba(0,0,0,0.8), inset 0 6px 0 rgba(255,255,255,0.18)", display: "flex", justifyContent: "space-around", alignItems: "flex-start", paddingTop: 60 }}>
            <Display text={leftText} color={leftColor} glow={glowL} label={hook ? undefined : "быстро"} labelColor="#e9dcc0" />
            <Display text={rightText} color={hook ? "#e9dcc0" : C.loss} glow={glowR} label={hook ? undefined : "думал"} labelColor="#e9dcc0" />
          </div>
        </div>
      </div>
    </Obj>
  );
};

const Highlight: React.FC<{ top: number; h: number; at: number; color?: string; left?: number; right?: number }> = ({ top, h, at, color = C.amber, left = 40, right = 40 }) => {
  const t = useT();
  const o = interpolate(t, [at, at + 0.2], [0, 1], clamp);
  return <div style={{ position: "absolute", left, right, top, height: h, borderRadius: 18, border: `5px solid ${color}`, opacity: o, boxShadow: `0 0 40px ${color}` }} />;
};

/** Настоящая карточка «Спешка» из «Итогов недели» (1472 × 1176 → 980 px). */
const RushCard: React.FC = () => {
  const t = useT();
  const on = interpolate(t, [TO_P, TO_P + 0.3], [0, 1], clamp);
  const off = interpolate(t, [TO_T, TO_T + 0.3], [1, 0], clamp);
  if (on <= 0 || off <= 0) return null;
  return (
    <Obj z={Z_P} y={-60} dof={0} fog={false} style={{ opacity: on * off }}>
      <Panel src="shots/z4-rush.png" w={980} h={783}>
        <Highlight top={160} h={84} at={TO_P + 0.35} color={C.felt} left={40} right={180} />
        <Highlight top={528} h={124} at={wAt(7, 0)} color={C.amber} />
      </Panel>
    </Obj>
  );
};

/** Долгое раздумье: часы над ходом тикают, на «долго» — штамп «ошибка». */
const Think: React.FC = () => {
  const t = useT();
  const on = interpolate(t, [TO_T, TO_T + 0.3], [0, 1], clamp);
  const off = interpolate(t, [TO_R, TO_R + 0.3], [1, 0], clamp);
  const secs = interpolate(t, [TO_T, 19.4], [14, 71], clamp);
  const stamp = useSpring(wAt(8, 6), { damping: 9, stiffness: 260 });
  if (on <= 0 || off <= 0) return null;
  return (
    <Obj z={Z_T} y={-40} dof={0} fog={false} style={{ opacity: on * off }}>
      <div style={{ position: "relative", display: "flex", flexDirection: "column", alignItems: "center", gap: 24 }}>
        <div style={{ fontFamily, fontSize: 44, fontWeight: 700, color: C.muted }}>думаете над ходом</div>
        <div style={{ padding: "20px 60px", borderRadius: 40, background: "#0b0f0d", border: "8px solid #4c331f", fontFamily, fontWeight: 900, fontSize: 260, color: "#e9dcc0", fontVariantNumeric: "tabular-nums", boxShadow: `0 0 ${40 + 30 * Math.sin(t * 6)}px rgba(220,60,50,0.35)` }}>{mmss(secs)}</div>
        {t >= wAt(8, 6) ? (
          <div style={{ position: "absolute", top: 120, right: -80, rotate: "-12deg", scale: String(2 - stamp), opacity: Math.min(1, stamp * 1.4), padding: "14px 40px", border: `8px solid ${C.loss}`, borderRadius: 20, color: C.loss, fontFamily, fontSize: 92, fontWeight: 900, background: "rgba(14,18,22,0.85)" }}>ОШИБКА</div>
        ) : null}
      </div>
    </Obj>
  );
};

/** Экран тренировки (train-task, 1472 px → 900). */
const Train: React.FC = () => {
  const t = useT();
  const on = interpolate(t, [TO_R, TO_R + 0.3], [0, 1], clamp);
  const off = interpolate(t, [TO_F, TO_F + 0.3], [1, 0], clamp);
  if (on <= 0 || off <= 0) return null;
  return (
    <Obj z={Z_R} y={-50} dof={0} fog={false} style={{ opacity: on * off }}>
      <Panel src="shots/train-task.png" w={900} h={1130} top={30} style={{ border: `3px solid ${C.felt}` }}>
        <Highlight top={220} h={700} at={wAt(9, 6)} color={C.felt} left={90} right={30} />
      </Panel>
    </Obj>
  );
};

const Final: React.FC = () => {
  const t = useT();
  const cta = useSpring(24.4);
  return (
    <>
      <Obj z={Z_F} y={-260} dof={0} fog={false}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", textShadow: "0 8px 30px rgba(0,0,0,0.9)" }}>
          <KLine words={ph(10).slice(0, 1)} size={150} color={() => C.amber} />
          <KLine words={ph(10).slice(1)} size={120} />
        </div>
      </Obj>
      <Obj z={Z_F} y={120} dof={0} fog={false}>
        <div style={{ display: "flex", alignItems: "center", gap: 26, opacity: interpolate(t, [23.9, 24.2], [0, 1], clamp) }}>
          <Logo size={54} />
          <span style={{ fontFamily, fontSize: 92, fontWeight: 800, color: C.text }}>Chess Prep</span>
        </div>
      </Obj>
      <Obj z={Z_F} y={330} dof={0} fog={false}>
        <div style={{ padding: "28px 60px", borderRadius: 999, background: C.felt, color: "#0e1a14", fontFamily, fontSize: 58, fontWeight: 800, opacity: t >= 24.4 ? 1 : 0, scale: String(0.6 + 0.4 * cta) }}>Ссылка в профиле</div>
      </Obj>
    </>
  );
};

const World: React.FC = () => (
  <Stage camera={cam}>
    <ClockRig />
    <RushCard />
    <Think />
    <Train />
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
    <Line top={200} from={0} to={2.1}>
      <KLine words={ph(0).slice(0, 1)} size={104} />
    </Line>
    <Line top={330} from={wAt(0, 1)} to={2.1}>
      <KLine words={ph(0).slice(1)} size={86} color={(_, i) => (i === 2 ? C.amber : C.text)} />
    </Line>
    <Line top={170} from={wAt(1, 0)} to={5.5}>
      <KLine words={ph(1).slice(0, 3)} size={84} color={(_, i) => (i < 2 ? C.felt : C.text)} />
    </Line>
    <Line top={275} from={wAt(1, 3)} to={5.5}>
      <KLine words={ph(1).slice(3, 6)} size={76} />
    </Line>
    <Line top={370} from={wAt(1, 6)} to={5.5}>
      <KLine words={ph(1).slice(6)} size={76} color={(_, i) => (i !== 1 ? C.amber : C.text)} />
    </Line>
    <Line top={1560} from={wAt(2, 0)} to={9.5}>
      <KLine words={ph(2).slice(0, 2)} size={90} />
    </Line>
    <Line top={1670} from={wAt(2, 2)} to={9.5}>
      <KLine words={ph(2).slice(2)} size={90} color={() => C.amber} />
    </Line>
    <Line top={1560} from={wAt(4, 0)} to={11.85}>
      <KLine words={ph(4)} size={90} />
    </Line>
    <Line top={1670} from={wAt(5, 0)} to={11.85}>
      <KLine words={ph(5)} size={110} color={() => C.loss} />
    </Line>
    <Line top={1560} from={wAt(6, 0)} to={TO_P}>
      <KLine words={ph(6).slice(0, 1)} size={110} color={() => C.felt} />
    </Line>
    <Line top={1690} from={wAt(6, 1)} to={TO_P}>
      <KLine words={ph(6).slice(1)} size={90} />
    </Line>
    <Line top={1480} from={wAt(7, 0)} to={TO_T}>
      <KLine words={ph(7).slice(0, 3)} size={84} />
    </Line>
    <Line top={1580} from={wAt(7, 3)} to={TO_T}>
      <KLine words={ph(7).slice(3)} size={100} color={() => C.amber} />
    </Line>
    <Line top={300} from={wAt(8, 0)} to={TO_R}>
      <KLine words={ph(8).slice(0, 3)} size={88} color={(_, i) => (i === 2 ? C.loss : C.text)} />
    </Line>
    <Line top={410} from={wAt(8, 3)} to={TO_R}>
      <KLine words={ph(8).slice(3, 4)} size={88} />
    </Line>
    <Line top={1430} from={wAt(8, 4)} to={TO_R}>
      <KLine words={ph(8).slice(4)} size={88} color={(_, i) => (i === 2 ? C.loss : C.text)} />
    </Line>
    <Line top={130} from={wAt(9, 0)} to={TO_F}>
      <KLine words={ph(9).slice(0, 4)} size={84} color={(_, i) => (i === 1 || i === 2 ? C.felt : C.text)} />
    </Line>
    <Line top={1620} from={wAt(9, 4)} to={TO_F}>
      <KLine words={ph(9).slice(4, 6)} size={84} />
    </Line>
    <Line top={1720} from={wAt(9, 6)} to={TO_F}>
      <KLine words={ph(9).slice(6)} size={104} color={() => C.felt} />
    </Line>
  </>
);

/** Красная вспышка по краям на каждый удар по часам в хуке. */
const TapFlash: React.FC = () => {
  const t = useT();
  const n = tapIndex(t);
  if (n === 0 || t > 2.1) return null;
  const since = t - TAPS[n - 1];
  const o = Math.max(0, 1 - since * 6);
  return <AbsoluteFill style={{ boxShadow: `inset 0 0 240px rgba(220,60,50,${0.65 * o})` }} />;
};

type Hit = [number, string, number];
const HITS: Hit[] = [
  [0.0, "whoosh", 0.7],
  [0.35, "hit", 1],
  ...TAPS.slice(1).map((s): Hit => [s, "tick", 0.5]),
  [wAt(1, 0), "switch", 0.6],
  [5.6, "whoosh", 0.5],
  [wAt(3, 0), "hit", 0.8],
  [9.62, "whip", 0.7],
  [wAt(5, 0), "hit", 0.9],
  [wAt(6, 0), "ding", 0.55],
  [TO_P, "whoosh", 0.8],
  [wAt(7, 0), "switch", 0.5],
  [TO_T, "whoosh", 0.8],
  [wAt(8, 6), "hit", 0.8],
  [TO_R, "whoosh", 0.8],
  [wAt(9, 6), "ding", 0.45],
  [TO_F, "whoosh", 0.8],
  [24.4, "ding", 0.45],
];

export const ReelZ4: React.FC = () => (
  <AbsoluteFill style={{ background: C.bg }}>
    <Blurred />
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, transparent 50%, rgba(0,0,0,0.6) 100%)" }} />
    <TapFlash />
    <Texts />
    <Audio src={staticFile("voice-z4.mp3")} />
    {HITS.map(([sec, file, volume], i) => (
      <Sequence key={i} from={Math.round(sec * 30)} layout="none">
        <Audio src={staticFile(`sfx/${file}.wav`)} volume={volume * 0.8} />
      </Sequence>
    ))}
  </AbsoluteFill>
);
