import { Audio } from "@remotion/media";
import { CameraMotionBlur } from "@remotion/motion-blur";
import { AbsoluteFill, interpolate, Sequence, staticFile } from "remotion";
import { C, fontFamily } from "../theme";
import { type Key, speedOf, track } from "../v2/camera";
import { KLine } from "../v2/Kinetic";
import { Obj, Stage } from "../v2/World";
import { Logo, Panel } from "../kit/Panel";
import { clamp, easeOut, useSpring, useT } from "../kit/motion";
import { ph, wAt } from "./time";

// Ролик К «Прогресс» (vizavi_motion). Язык — объёмная инфографика: столбцы стоят на полу,
// камера облетает их; зевки проседают 10,4 → 6,7 (−36%), фигуры без защиты 3,7 → 1,8,
// рейтинг — почти ровная линия 1295 → 1304, затем настоящая таблица «Прогресс» с «лучше ✓».
// Данные: рапид, последние 7 дней против 4 недель до (12 дек.).
const S1 = -1800;
const S2 = -3600;
const S3 = -5400;
const S4 = -7200;
const P36 = wAt(0, 1);
const TEN = wAt(2, 1);
const SIX = wAt(2, 6);
const HALF = wAt(3, 3);
const RATING = wAt(4, 1);
const SEE = wAt(5, 6);
const PREP = wAt(6, 0);
const UNIT = 78; // пикселей на 1 зевок / 100 ходов

const K: Key[] = [
  [0, -200, 60, 420, 0, -24, 0],
  [0.6, -100, 40, 230, 0, -14, 0],
  [3.7, 50, 20, 150, 0, 10, 0],
  [6.6, 100, 0, 180, 0, 16, 0],
  [7.05, -60, 60, S1 + 230, 0, -16, 0],
  [9.35, 60, 60, S1 + 130, 0, 12, 0],
  [9.75, 0, 0, S2 + 280, 0, -6, 0],
  [11.1, 0, 0, S2 + 90, 0, 4, 0],
  [11.5, 0, 0, S3 + 280, 0, -5, 0],
  [14.4, 0, 0, S3 + 70, 0, 3, 0],
  [14.8, 0, 0, S4 + 300, 0, 0, 0],
  [19.2, 0, 0, S4 + 170, 0, 0, 0],
];
const cam = track(K);
const camSpeed = speedOf(cam);

/** Столбец с объёмом: лицевая грань, верх и бок. Растёт снизу вверх. */
const Bar: React.FC<{ h: number; color: string; w?: number }> = ({ h, color, w = 250 }) => {
  const d = 46;
  return (
    <div style={{ position: "relative", width: w + d, height: h + d }}>
      <div style={{ position: "absolute", left: 0, bottom: 0, width: w, height: h, background: `linear-gradient(180deg, ${color}, ${color}cc)`, borderRadius: 6 }} />
      <div style={{ position: "absolute", left: 0, bottom: h, width: w, height: d, background: `${color}`, filter: "brightness(1.35)", transform: `skewX(-45deg)`, transformOrigin: "bottom left", borderRadius: 4 }} />
      <div style={{ position: "absolute", left: w, bottom: 0, width: d, height: h, background: color, filter: "brightness(0.6)", transform: "skewY(-45deg)", transformOrigin: "bottom left" }} />
    </div>
  );
};

const Pair: React.FC<{ z: number; before: number; after: number; grow: number; drop: number; labels: [string, string]; fmt: (v: number) => string }> = ({ z, before, after, grow, drop, labels, fmt }) => {
  const t = useT();
  const g = interpolate(t, [grow, grow + 0.35], [0, 1], { ...clamp, easing: easeOut });
  const dr = interpolate(t, [drop, drop + 0.45], [0, 1], { ...clamp, easing: easeOut });
  const now = before - (before - after) * dr;
  const col = (v: number, color: string, label: string, show: number, strong: boolean) => (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 18, opacity: show }}>
      <span style={{ fontFamily, fontWeight: 800, fontSize: strong ? 130 : 96, color: strong ? color : C.muted, fontVariantNumeric: "tabular-nums" }}>{fmt(v)}</span>
      <Bar h={Math.max(4, v * UNIT * g)} color={color} />
      <span style={{ fontFamily, fontWeight: 700, fontSize: 40, color: C.muted, marginTop: 8 }}>{label}</span>
    </div>
  );
  return (
    <>
      <Obj z={z} y={560} rx={78} dof={0} fog={false}>
        <div style={{ width: 1300, height: 900, background: "radial-gradient(ellipse at 50% 50%, rgba(79,174,132,0.14), transparent 65%)", backgroundImage: `radial-gradient(ellipse at 50% 50%, rgba(79,174,132,0.16), transparent 65%), repeating-linear-gradient(90deg, rgba(255,255,255,0.05) 0 2px, transparent 2px 120px), repeating-linear-gradient(0deg, rgba(255,255,255,0.05) 0 2px, transparent 2px 120px)` }} />
      </Obj>
      <Obj z={z} y={170} dof={0.2} fog={false}>
        <div style={{ display: "flex", alignItems: "flex-end", gap: 110 }}>
          {col(before, "#5b5a57", labels[0], g, false)}
          {col(now, dr > 0 ? C.felt : C.loss, labels[1], g, true)}
        </div>
      </Obj>
    </>
  );
};

const Blunders: React.FC = () => {
  const t = useT();
  const slam = useSpring(P36, { damping: 8, stiffness: 230 });
  return (
    <>
      <Pair z={0} before={10.4} after={6.7} grow={0.05} drop={P36} labels={["4 недели до", "эта неделя"]} fmt={(v) => v.toFixed(1).replace(".", ",")} />
      <Obj z={120} x={170} y={-480} dof={0} fog={false} style={{ opacity: t >= P36 ? 1 : 0 }}>
        <div style={{ fontFamily, fontWeight: 800, fontSize: 210, color: C.felt, lineHeight: 1, scale: String(1 + (1 - slam) * 0.6), rotate: "-4deg", textShadow: "0 20px 60px rgba(0,0,0,0.7)" }}>−36%</div>
      </Obj>
    </>
  );
};

const Hanging: React.FC = () => {
  const t = useT();
  const half = useSpring(HALF, { damping: 9, stiffness: 220 });
  return (
    <>
      <Pair z={S1} before={3.7} after={1.8} grow={6.95} drop={HALF - 0.1} labels={["4 недели до", "эта неделя"]} fmt={(v) => v.toFixed(1).replace(".", ",")} />
      <Obj z={S1 + 120} x={220} y={-250} dof={0} fog={false} style={{ opacity: t >= HALF ? 1 : 0 }}>
        <div style={{ fontFamily, fontWeight: 800, fontSize: 190, color: C.felt, lineHeight: 1, scale: String(1 + (1 - half) * 0.6) }}>÷2</div>
      </Obj>
    </>
  );
};

const Rating: React.FC = () => {
  const t = useT();
  const p = interpolate(t, [RATING - 0.1, RATING + 0.9], [0, 1], { ...clamp, easing: easeOut });
  const W = 980;
  const y = (r: number) => 300 - (r - 1200) * 2;
  return (
    <Obj z={S2} y={60} dof={0} fog={false}>
      <div style={{ position: "relative", width: W, height: 420 }}>
        <svg width={W} height={420} style={{ position: "absolute", inset: 0 }}>
          {[1200, 1300, 1400].map((r) => (
            <g key={r}>
              <line x1={0} x2={W} y1={y(r)} y2={y(r)} stroke={C.line} strokeWidth={2} />
              <text x={0} y={y(r) - 10} fill={C.muted} fontFamily="Inter" fontSize={34}>{r}</text>
            </g>
          ))}
          <line x1={90} y1={y(1295)} x2={90 + (W - 180) * p} y2={y(1295 + 9 * p)} stroke={C.amber} strokeWidth={10} strokeLinecap="round" />
          <circle cx={90} cy={y(1295)} r={14} fill={C.amber} />
          {p > 0.98 && <circle cx={W - 90} cy={y(1304)} r={14} fill={C.amber} />}
        </svg>
        <span style={{ position: "absolute", left: 40, top: y(1295) + 26, fontFamily, fontWeight: 800, fontSize: 76, color: C.muted }}>1295</span>
        <span style={{ position: "absolute", right: 30, top: y(1304) + 26, fontFamily, fontWeight: 800, fontSize: 76, color: C.text, opacity: p }}>1304</span>
        <span style={{ position: "absolute", left: 0, right: 0, top: 420, textAlign: "center", fontFamily, fontWeight: 700, fontSize: 56, color: C.amber, opacity: interpolate(t, [wAt(4, 3), wAt(4, 3) + 0.2], [0, 1], clamp) }}>рейтинг · без изменений</span>
      </div>
    </Obj>
  );
};

const Table: React.FC = () => {
  const t = useT();
  const rows = [361, 875, 1232];
  return (
    <Obj z={S3} y={180} dof={0.2} fog={false}>
      <Panel src="shots/k-rapid.png" w={980} h={968}>
        {rows.map((y, i) => {
          const on = interpolate(t, [SEE - 0.2 + i * 0.25, SEE + i * 0.25], [0, 1], clamp);
          const top = (y / 1458) * 980;
          return <div key={i} style={{ position: "absolute", left: 10, right: 10, top: top - 52, height: 104, borderRadius: 18, border: `5px solid ${C.felt}`, boxShadow: `0 0 40px ${C.felt}88`, opacity: on, scale: String(1.08 - 0.08 * on) }} />;
        })}
      </Panel>
    </Obj>
  );
};

const Final: React.FC = () => {
  const t = useT();
  const cta = useSpring(17.0);
  return (
    <>
      <Obj z={S4} y={140} dof={0} fog={false}>
        <div style={{ display: "flex", alignItems: "center", gap: 26, opacity: interpolate(t, [16.7, 17.0], [0, 1], clamp) }}>
          <Logo size={50} />
          <span style={{ fontFamily, fontSize: 80, fontWeight: 800, color: C.text }}>Chess Prep</span>
        </div>
      </Obj>
      <Obj z={S4} y={370} dof={0} fog={false}>
        <div style={{ padding: "28px 60px", borderRadius: 999, background: C.felt, color: "#0e1a14", fontFamily, fontSize: 58, fontWeight: 800, opacity: t >= 17.0 ? 1 : 0, scale: String(0.6 + 0.4 * cta) }}>Ссылка в профиле</div>
      </Obj>
    </>
  );
};

const World: React.FC = () => (
  <Stage camera={cam}>
    <Blunders />
    <Hanging />
    <Rating />
    <Table />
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
    <Line top={170} from={0} to={2.62}>
      <KLine words={ph(0)} size={104} color={(_, i) => (i === 1 ? C.felt : C.text)} />
    </Line>
    <Line top={170} from={2.7} to={3.85}>
      <KLine words={ph(1)} size={110} />
    </Line>
    <Line top={170} from={3.94} to={6.8}>
      <KLine words={ph(2).slice(0, 5)} size={80} color={(_, i) => (i === 1 ? C.muted : C.text)} />
    </Line>
    <Line top={280} from={5.7} to={6.8}>
      <KLine words={ph(2).slice(5)} size={110} color={(_, i) => (i === 1 ? C.felt : C.text)} />
    </Line>
    <Line top={170} from={6.93} to={9.5}>
      <KLine words={ph(3).slice(0, 3)} size={92} />
    </Line>
    <Line top={280} from={6.93} to={9.5}>
      <KLine words={ph(3).slice(3)} size={110} color={(_, i) => (i === 0 ? C.felt : C.text)} />
    </Line>
    <Line top={330} from={9.59} to={11.25}>
      <KLine words={ph(4)} size={96} color={(_, i) => (i === 3 ? C.amber : C.text)} />
    </Line>
    <Line top={170} from={11.31} to={14.5}>
      <KLine words={ph(5).slice(0, 4)} size={82} color={(_, i) => (i === 3 ? C.felt : C.text)} />
    </Line>
    <Line top={280} from={13.0} to={14.5}>
      <KLine words={ph(5).slice(4)} size={78} />
    </Line>
    <Line top={560} from={PREP} to={99}>
      <KLine words={ph(6).slice(0, 3)} size={80} color={(_, i) => (i < 2 ? C.felt : C.text)} />
    </Line>
    <Line top={680} from={PREP} to={99}>
      <KLine words={ph(6).slice(3)} size={84} color={(_, i) => (i === 0 ? C.felt : C.text)} />
    </Line>
  </>
);

type Hit = [number, string, number];
const HITS: Hit[] = [
  [0.05, "whoosh", 0.7],
  [0.3, "tick", 0.4],
  [P36, "hit", 1],
  [P36 + 0.05, "whip", 0.5],
  [TEN, "tick", 0.5],
  [SIX, "ding", 0.4],
  [6.75, "whoosh", 0.8],
  [7.0, "tick", 0.4],
  [HALF - 0.1, "hit", 0.8],
  [9.5, "whoosh", 0.7],
  [RATING, "switch", 0.5],
  [11.3, "whoosh", 0.7],
  ...[0, 1, 2].map((i): Hit => [SEE - 0.2 + i * 0.25, "mouse-click", 0.5]),
  [14.6, "whoosh", 0.7],
  [17.0, "ding", 0.45],
];

export const ReelK: React.FC = () => (
  <AbsoluteFill style={{ background: C.bg }}>
    <Blurred />
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, transparent 50%, rgba(0,0,0,0.6) 100%)" }} />
    <Texts />
    <Audio src={staticFile("voice-k.mp3")} />
    {HITS.map(([sec, file, volume], i) => (
      <Sequence key={i} from={Math.round(sec * 30)} layout="none">
        <Audio src={staticFile(`sfx/${file}.wav`)} volume={volume * 0.8} />
      </Sequence>
    ))}
  </AbsoluteFill>
);
