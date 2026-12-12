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

// Ролик Ц «Подсказка в две ступени» (vizavi_motion). Язык — лотерейный билет: настоящая задача
// из тренировки, подсказки закрыты серебряной фольгой. Монета стирает первую полосу — идея
// («что под ударом у вас и у соперника?»), потом вторую — «пешка с b3» и рамка на доске.
// Затем стрелки: ладья бьёт слона c5, пешка b4 защищает и гонит ферзя.
const PW = 900;
const PH = 1220;
const SQ = 91.9;
const sqX = (f: number) => 114 + (f + 0.5) * SQ;
const sqY = (r: number) => 49 + (8 - r + 0.5) * SQ;
const SCR_A = 5.55;
const SCR_B = 11.25;
const OBJ_Y = 40;

const K: Key[] = [
  [0, 0, 120, 900, 0, 0, 0],
  [0.5, 0, 60, 230, 0, 0, 0],
  [3.4, 0, 60, 200, 0, 0, 0],
  [SCR_A - 0.1, 0, 630, 60, 0, 0, 0],
  [8.3, 0, 640, 90, 0, 0, 0],
  [8.9, 0, 80, 230, 0, 0, 0],
  [12.35, 0, 90, 210, 0, 0, 0],
  [12.75, 0, -190, 70, 0, 0, 0],
  [16.6, 0, -170, 110, 0, 0, 0],
  [17.1, 0, 90, 250, 0, 0, 0],
  [23.2, 0, 90, 225, 0, 0, 0],
];
const cam = track(K);
const camSpeed = speedOf(cam);

/** Зигзаг стирания по прямоугольнику фольги и точка на нём по доле пути. */
const zigzag = (x: number, y: number, w: number, h: number, rows: number) => {
  const pts: [number, number][] = [];
  for (let i = 0; i <= rows; i++) pts.push([i % 2 === 0 ? x + 10 : x + w - 10, y + (h * i) / rows]);
  return pts;
};
const along = (pts: [number, number][], p: number): [number, number] => {
  const n = pts.length - 1;
  const k = Math.min(n - 1, Math.floor(p * n));
  const f = p * n - k;
  return [pts[k][0] + (pts[k + 1][0] - pts[k][0]) * f, pts[k][1] + (pts[k + 1][1] - pts[k][1]) * f];
};

const Foil: React.FC<{ id: string; x: number; y: number; w: number; h: number; at: number; dur: number; rows: number; label: string }> = ({ id, x, y, w, h, at, dur, rows, label }) => {
  const t = useT();
  const p = interpolate(t, [at, at + dur], [0, 1], clamp);
  const gone = interpolate(t, [at + dur, at + dur + 0.2], [1, 0], clamp);
  const pts = zigzag(x, y, w, h, rows);
  const d = pts.map(([a, b], i) => `${i ? "L" : "M"}${a},${b}`).join(" ");
  const [cx, cy] = along(pts, p);
  const coin = t > at - 0.35 && t < at + dur + 0.3;
  const drop = interpolate(t, [at - 0.35, at], [-160, 0], { ...clamp, easing: (v) => v * v });
  if (gone <= 0) return null;
  return (
    <>
      <svg width={PW} height={PH} style={{ position: "absolute", left: 0, top: 0, opacity: gone }}>
        <defs>
          <linearGradient id={`g${id}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#eef1f4" />
            <stop offset="0.45" stopColor="#a4abb4" />
            <stop offset="0.55" stopColor="#d5dae0" />
            <stop offset="1" stopColor="#8b929b" />
          </linearGradient>
          <mask id={`m${id}`}>
            <rect x={0} y={0} width={PW} height={PH} fill="#fff" />
            <path d={d} pathLength={1} stroke="#000" strokeWidth={Math.max(64, h / rows + 30)} strokeLinecap="round" strokeLinejoin="round" fill="none" strokeDasharray={`${p} 1`} />
          </mask>
        </defs>
        <g mask={`url(#m${id})`}>
          <rect x={x} y={y} width={w} height={h} rx={14} fill={`url(#g${id})`} />
          <text x={x + w / 2} y={y + h / 2 + 14} textAnchor="middle" fontFamily={fontFamily} fontWeight={900} fontSize={Math.min(40, h * 0.5)} letterSpacing={4} fill="#5b626b">{label}</text>
        </g>
      </svg>
      {coin && (
        <div style={{ position: "absolute", left: cx - 62, top: cy - 62 + drop, width: 124, height: 124, borderRadius: 62, background: "radial-gradient(circle at 35% 30%, #fff1b8, #e0b44f 45%, #9a7420)", boxShadow: "0 18px 40px rgba(0,0,0,0.6), inset 0 -6px 0 rgba(0,0,0,0.2)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 64, color: "#7a5a16", transform: `rotate(${(t - at) * 220}deg)` }}>♟</div>
      )}
    </>
  );
};

const Arrow: React.FC<{ from: [number, number]; to: [number, number]; color: string; at: number }> = ({ from, to, color, at }) => {
  const t = useT();
  const p = interpolate(t, [at, at + 0.25], [0, 1], { ...clamp, easing: (v) => 1 - (1 - v) ** 3 });
  if (p <= 0) return null;
  const [x1, y1] = from;
  const x2 = x1 + (to[0] - x1) * p;
  const y2 = y1 + (to[1] - y1) * p;
  const a = Math.atan2(y2 - y1, x2 - x1);
  const hx = x2 - Math.cos(a) * 26;
  const hy = y2 - Math.sin(a) * 26;
  const head = `${x2},${y2} ${hx + Math.cos(a + Math.PI / 2) * 26},${hy + Math.sin(a + Math.PI / 2) * 26} ${hx - Math.cos(a + Math.PI / 2) * 26},${hy - Math.sin(a + Math.PI / 2) * 26}`;
  return (
    <svg width={PW} height={PH} style={{ position: "absolute", left: 0, top: 0, filter: `drop-shadow(0 0 12px ${color})` }}>
      <line x1={x1} y1={y1} x2={hx} y2={hy} stroke={color} strokeWidth={20} strokeLinecap="round" opacity={0.9} />
      <polygon points={head} fill={color} opacity={0.95} />
    </svg>
  );
};

const Ticket: React.FC = () => {
  const t = useT();
  const flip = interpolate(t, [0, 0.55], [-160, 0], { ...clamp, easing: (v) => 1 - (1 - v) ** 3 });
  const bishop = wAt(6, 1);
  return (
    <Obj z={0} y={OBJ_Y} ry={flip} rx={interpolate(t, [0, 0.55], [25, 0], clamp)} dof={0} fog={false} style={{ scale: "1.18", opacity: interpolate(t, [21.3, 21.6], [1, 0.25], clamp) }}>
      <Panel src="shots/w-2.png" w={PW} h={PH} top={230} style={{ border: `4px solid ${C.amber}`, boxShadow: "0 60px 140px rgba(0,0,0,0.8), 0 0 80px rgba(224,180,79,0.18)" }}>
        <Arrow from={[sqX(2), sqY(8)]} to={[sqX(2), sqY(5) - 30]} color={C.loss} at={bishop} />
        <Arrow from={[sqX(1), sqY(3)]} to={[sqX(1), sqY(4)]} color={C.felt} at={wAt(6, 4)} />
        <Arrow from={[sqX(1), sqY(4) - 20]} to={[sqX(0) + 22, sqY(5) + 22]} color={C.amber} at={wAt(6, 8)} />
        <Foil id="a" x={54} y={1045} w={795} h={129} at={SCR_A} dur={0.75} rows={3} label="ПОДСКАЗКА 1" />
        <Foil id="b" x={404} y={1106} w={372} h={66} at={SCR_B} dur={0.35} rows={1} label="2" />
        <Foil id="c" x={204} y={508} w={96} h={96} at={SCR_B + 0.38} dur={0.3} rows={2} label="2" />
      </Panel>
    </Obj>
  );
};

/** Карточка «завтра — снова, без подсказки» и финал. */
const Tomorrow: React.FC = () => {
  const t = useT();
  const at = wAt(8, 1);
  const s = useSpring(at, { damping: 11, stiffness: 220 });
  const out = interpolate(t, [21.35, 21.6], [1, 0], clamp);
  if (t < at - 0.1) return null;
  return (
    <Obj z={200} y={360} rz={-3} dof={0} fog={false} style={{ opacity: out }}>
      <div style={{ padding: "26px 44px", borderRadius: 28, background: C.sheet, border: `4px solid ${C.felt}`, display: "flex", alignItems: "center", gap: 28, scale: String(0.5 + 0.5 * s), boxShadow: "0 40px 100px rgba(0,0,0,0.8)" }}>
        <div style={{ width: 110, borderRadius: 16, overflow: "hidden", border: `3px solid ${C.line}`, textAlign: "center", fontFamily }}>
          <div style={{ background: C.loss, color: "#fff", fontWeight: 800, fontSize: 26, padding: "4px 0" }}>ДЕК</div>
          <div style={{ background: "#f3f1ec", color: "#1b1b1b", fontWeight: 900, fontSize: 64, lineHeight: "84px" }}>13</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <span style={{ fontFamily, fontWeight: 800, fontSize: 50, color: C.text }}>Завтра — снова</span>
          <span style={{ fontFamily, fontWeight: 600, fontSize: 38, color: C.felt }}>без подсказки</span>
        </div>
      </div>
    </Obj>
  );
};

const Final: React.FC = () => {
  const t = useT();
  const cta = useSpring(21.65);
  return (
    <>
      <Obj z={160} y={-60} dof={0} fog={false}>
        <div style={{ display: "flex", alignItems: "center", gap: 26, opacity: interpolate(t, [21.4, 21.65], [0, 1], clamp) }}>
          <Logo size={54} />
          <span style={{ fontFamily, fontSize: 92, fontWeight: 800, color: C.text, textShadow: "0 8px 30px rgba(0,0,0,0.9)" }}>Chess Prep</span>
        </div>
      </Obj>
      <Obj z={160} y={170} dof={0} fog={false}>
        <div style={{ padding: "28px 60px", borderRadius: 999, background: C.felt, color: "#0e1a14", fontFamily, fontSize: 58, fontWeight: 800, opacity: t >= 21.65 ? 1 : 0, scale: String(0.6 + 0.4 * cta) }}>Ссылка в профиле</div>
      </Obj>
    </>
  );
};

const World: React.FC = () => (
  <Stage camera={cam}>
    <Ticket />
    <Tomorrow />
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
    <Line top={120} from={0} to={1.5}>
      <KLine words={ph(0)} size={84} color={(_, i) => (i === 2 ? C.amber : C.text)} />
    </Line>
    <Line top={120} from={1.62} to={3.35}>
      <KLine words={ph(1)} size={70} color={(_, i) => (i === 3 ? C.amber : C.text)} />
    </Line>
    <Line top={120} from={3.5} to={5.5}>
      <KLine words={ph(2)} size={76} color={(_, i) => (i === 2 ? C.amber : C.text)} />
    </Line>
    <Line top={120} from={8.53} to={11.2}>
      <KLine words={ph(4)} size={64} color={(_, i) => (i === 3 ? C.amber : C.text)} />
    </Line>
    <Line top={110} from={12.65} to={16.7}>
      <KLine words={ph(6).slice(0, 3)} size={62} color={(_, i) => (i === 0 ? C.loss : C.text)} />
    </Line>
    <Line top={195} from={14.0} to={16.7}>
      <KLine words={ph(6).slice(3)} size={50} color={(_, i) => (i === 1 ? C.felt : i === 5 ? C.amber : C.text)} />
    </Line>
    <Line top={120} from={16.84} to={18.3}>
      <KLine words={ph(7)} size={84} color={(_, i) => (i === 3 ? C.felt : C.text)} />
    </Line>
  </>
);

type Hit = [number, string, number];
const HITS: Hit[] = [
  [0.02, "whip", 0.7],
  [0.5, "hit", 0.6],
  [SCR_A - 0.35, "whoosh", 0.4],
  ...[0, 1, 2, 3].map((i): Hit => [SCR_A + i * 0.19, "switch", 0.35]),
  [SCR_A + 0.8, "ding", 0.4],
  [SCR_B - 0.35, "whoosh", 0.4],
  ...[0, 1, 2].map((i): Hit => [SCR_B + i * 0.22, "switch", 0.35]),
  [SCR_B + 0.7, "ding", 0.45],
  [wAt(6, 1), "hit", 0.6],
  [wAt(6, 4), "tick", 0.7],
  [wAt(6, 8), "hit", 0.6],
  [wAt(7, 3), "ding", 0.5],
  [wAt(8, 1), "mouse-click", 0.5],
  [21.65, "ding", 0.45],
];

export const ReelW: React.FC = () => (
  <AbsoluteFill style={{ background: C.bg }}>
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, rgba(224,180,79,0.10), transparent 60%)" }} />
    <Blurred />
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, transparent 50%, rgba(0,0,0,0.6) 100%)" }} />
    <Texts />
    <Audio src={staticFile("voice-w.mp3")} />
    {HITS.map(([sec, file, volume], i) => (
      <Sequence key={i} from={Math.round(sec * 30)} layout="none">
        <Audio src={staticFile(`sfx/${file}.wav`)} volume={volume * 0.8} />
      </Sequence>
    ))}
  </AbsoluteFill>
);
