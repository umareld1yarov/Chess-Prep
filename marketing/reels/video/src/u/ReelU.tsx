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
import { EVALS_U, FEN_U, ph, wAt } from "./time";

// Ролик Ф «Пульс партии» (vizavi_motion). Язык — больничный монитор: настоящая кривая оценок
// партии бежит зелёным следом, цифра справа — оценка, на 16-м ходу след обрывается вниз,
// монитор краснеет и пищит. Дальше — секундомер «2 с», доска с 16. ♕d2 ♗g5+ (вскрытый шах),
// настоящий экран «Последняя партия» и «Ошибки этой партии», финал — три слова в глубину.
const MON = "'Consolas', 'Courier New', monospace";
const PLUNGE = wAt(1, 1);
const CLOCK = wAt(2, 0) - 0.1;
const Z_B = -1700;
const Z_P = -3500;
const Z_T = -5300;
const Z_F = -7100;
const TO_B = 6.45;
const TO_P = 9.7;
const TO_T = 15.75;
const TO_F = 17.95;

const K: Key[] = [
  [0, 0, -40, 720, 0, 0, 0],
  [0.45, 0, 0, 215, 0, 0, 0],
  [2.4, -20, 0, 200, 0, -4, 0],
  [3.9, 30, 20, 210, 0, 3, 0],
  [TO_B - 0.05, 0, 0, 150, 0, 0, 0],
  [TO_B + 0.45, 0, 60, Z_B + 330, 0, 0, 0],
  [TO_P - 0.1, 0, 30, Z_B + 240, 0, 0, 0],
  [TO_P + 0.45, 0, 0, Z_P + 240, 0, 0, 0],
  [TO_T - 0.1, 0, 0, Z_P + 170, 0, 0, 0],
  [TO_T + 0.4, 0, 0, Z_T + 300, 0, 0, 0],
  [TO_F - 0.1, 0, 0, Z_T + 230, 0, 0, 0],
  [TO_F + 0.4, 0, 0, Z_F + 300, 0, 0, 0],
  [22.4, 0, 0, Z_F + 190, 0, 0, 0],
];
const cam = track(K);
const camSpeed = speedOf(cam);

/** Сколько полуходов кривой уже нарисовано. */
const progress = (t: number) =>
  interpolate(t, [0.1, 0.85, 1.75, 2.4, PLUNGE + 0.1, 3.9], [0, 11, 11, 29.4, 30, 39], clamp);

const W = 940;
const H = 640;
const xOf = (i: number) => 50 + (i / 39) * (W - 100);
const yOf = (cp: number) => H / 2 - (Math.max(-800, Math.min(800, cp)) / 800) * (H / 2 - 70);
const fmt = (cp: number) => `${cp >= 0 ? "+" : "−"}${(Math.abs(cp) / 100).toFixed(1).replace(".", ",")}`;

const Monitor: React.FC = () => {
  const t = useT();
  const p = progress(t);
  const n = Math.floor(p);
  const pts: string[] = [];
  for (let i = 0; i <= n; i++) pts.push(`${xOf(i)},${yOf(EVALS_U[i])}`);
  const f = p - n;
  const hx = n < 39 ? xOf(n) + (xOf(n + 1) - xOf(n)) * f : xOf(39);
  const hy = n < 39 ? yOf(EVALS_U[n]) + (yOf(EVALS_U[n + 1]) - yOf(EVALS_U[n])) * f : yOf(EVALS_U[39]);
  pts.push(`${hx},${hy}`);
  const cp = EVALS_U[Math.min(39, Math.round(p))];
  const alarm = t >= PLUNGE + 0.05;
  const blink = alarm && Math.floor(t * 4) % 2 === 0;
  const col = alarm ? "#ff5a4f" : "#46f29a";
  const move = Math.ceil((Math.round(p) + 1) / 2);
  const shake = alarm && t < PLUNGE + 0.5 ? Math.sin(t * 90) * 14 * (1 - (t - PLUNGE) / 0.5) : 0;
  const peak = useSpring(0.85, { damping: 8, stiffness: 260 });
  return (
    <Obj z={0} y={60} x={shake} dof={0} fog={false} style={{ opacity: t < TO_B + 0.3 ? 1 : 0 }}>
      <div style={{ position: "relative", width: W, height: H + 230, borderRadius: 40, background: "#06120d", border: `4px solid ${blink ? "#ff5a4f" : "#1d3b2c"}`, boxShadow: `0 60px 140px rgba(0,0,0,0.8), 0 0 ${alarm ? 120 : 60}px ${alarm ? "rgba(255,90,79,0.35)" : "rgba(70,242,154,0.15)"}`, overflow: "hidden" }}>
        <div style={{ position: "absolute", left: 40, top: 34, fontFamily: MON, fontSize: 34, letterSpacing: 4, color: "#4d8a6c" }}>ПУЛЬС ПАРТИИ · БЛИЦ 5 МИН</div>
        <div style={{ position: "absolute", right: 40, top: 26, fontFamily: MON, fontSize: 40, fontWeight: 900, color: col }}>ХОД {move}</div>
        <svg width={W} height={H} style={{ position: "absolute", left: 0, top: 90 }}>
          {Array.from({ length: 12 }, (_, i) => <line key={`v${i}`} x1={i * 80 + 30} x2={i * 80 + 30} y1={0} y2={H} stroke="#0f2a1e" strokeWidth={2} />)}
          {Array.from({ length: 8 }, (_, i) => <line key={`h${i}`} x1={0} x2={W} y1={i * 80 + 40} y2={i * 80 + 40} stroke="#0f2a1e" strokeWidth={2} />)}
          <line x1={0} x2={W} y1={H / 2} y2={H / 2} stroke="#24513b" strokeWidth={3} strokeDasharray="10 10" />
          <polyline points={pts.join(" ")} fill="none" stroke={col} strokeWidth={9} strokeLinejoin="round" style={{ filter: `drop-shadow(0 0 14px ${col})` }} />
          <circle cx={hx} cy={hy} r={16} fill="#fff" style={{ filter: `drop-shadow(0 0 20px ${col})` }} />
        </svg>
        <div style={{ position: "absolute", left: 0, right: 0, bottom: 20, display: "flex", justifyContent: "center", alignItems: "baseline", gap: 24 }}>
          <span style={{ fontFamily: MON, fontWeight: 900, fontSize: 170, lineHeight: 1, color: col, textShadow: `0 0 40px ${col}`, scale: String(t > 0.85 && t < 1.8 ? 0.95 + 0.15 * peak : 1) }}>{fmt(cp)}</span>
        </div>
      </div>
    </Obj>
  );
};

const Stopwatch: React.FC = () => {
  const t = useT();
  const s = useSpring(CLOCK, { damping: 10, stiffness: 240 });
  const sec = interpolate(t, [wAt(2, 4), wAt(2, 5)], [0, 2], clamp);
  if (t < CLOCK - 0.1) return null;
  return (
    <Obj z={170} y={-360} rz={-3} dof={0} fog={false} style={{ opacity: t < TO_B + 0.2 ? 1 : 0 }}>
      <div style={{ padding: "26px 46px", borderRadius: 30, background: C.sheet, border: `5px solid ${C.amber}`, scale: String(0.4 + 0.6 * s), display: "flex", alignItems: "center", gap: 34, boxShadow: "0 40px 100px rgba(0,0,0,0.8)" }}>
        <span style={{ fontFamily: MON, fontWeight: 900, fontSize: 130, color: C.amber }}>0:0{Math.floor(sec)}</span>
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <span style={{ fontFamily, fontWeight: 800, fontSize: 52, color: C.text }}>16. ♕d2</span>
          <span style={{ fontFamily, fontWeight: 600, fontSize: 34, color: C.muted }}>на часах 4:24</span>
        </div>
      </div>
    </Obj>
  );
};

const Position: React.FC = () => {
  const t = useT();
  const shah = wAt(3, 5);
  const stamp = useSpring(shah, { damping: 9, stiffness: 260 });
  return (
    <>
      <Obj z={Z_B} y={90} rx={30} dof={0} fog={false}>
        <Board
          size={860}
          fen={FEN_U}
          orientation="white"
          moves={[
            { san: "Qd2", at: wAt(3, 2) },
            { san: "Bg5+", at: shah },
          ]}
          arrows={[
            { from: "e8", to: "e1", color: C.loss, at: shah + 0.15 },
            { from: "g5", to: "d2", color: C.loss, at: shah + 0.35 },
          ]}
          rings={[
            { sq: "d2", color: C.amber, at: wAt(3, 2) },
            { sq: "e1", color: C.loss, at: shah + 0.15 },
          ]}
        />
      </Obj>
      <Obj z={Z_B + 160} y={-470} x={-140} rz={-6} dof={0} fog={false} style={{ opacity: t >= shah ? 1 : 0 }}>
        <div style={{ padding: "14px 36px", borderRadius: 16, border: `6px solid ${C.loss}`, color: C.loss, fontFamily, fontWeight: 900, fontSize: 64, letterSpacing: 3, scale: String(1.8 - 0.8 * stamp), background: "rgba(14,10,10,0.85)" }}>ВСКРЫТЫЙ ШАХ</div>
      </Obj>
    </>
  );
};

/** Экран «Последняя партия»: снимок прокручивается к ходу и к кнопке тренировки. */
const LastGame: React.FC = () => {
  const t = useT();
  const top = interpolate(t, [13.55, 14.2, 15.2, 15.6], [304, 1260, 1260, 1700], { ...clamp, easing: (x) => x * x * (3 - 2 * x) });
  const box = (at: number, y0: number, y1: number, x0 = 14, x1 = 846, color = C.amber) => (
    <div style={{ position: "absolute", left: x0, width: x1 - x0, top: y0 - top - 10, height: y1 - y0 + 20, borderRadius: 16, border: `5px solid ${color}`, opacity: interpolate(t, [at, at + 0.2], [0, 1], clamp), boxShadow: `0 0 40px ${color}` }} />
  );
  return (
    <Obj z={Z_P} y={140} dof={0.2} fog={false}>
      <Panel src="shots/u-last.png" w={860} h={1560} top={top}>
        {box(wAt(5, 0), 731, 874, 14, 846, C.loss)}
        {box(wAt(6, 1), 2262, 2452)}
        {box(wAt(7, 2), 2604, 2668, 36, 660, C.felt)}
      </Panel>
    </Obj>
  );
};

const Train: React.FC = () => (
  <Obj z={Z_T} y={120} dof={0.2} fog={false}>
    <Panel src="shots/u-train.png" w={860} h={1490} top={650} style={{ border: `3px solid ${C.felt}` }} />
  </Obj>
);

const Final: React.FC = () => {
  const t = useT();
  const words: [string, number, string][] = [
    ["Сыграл.", wAt(8, 0), C.text],
    ["Понял.", wAt(8, 1), C.amber],
    ["Потренировался.", wAt(8, 2), C.felt],
  ];
  const cta = useSpring(20.75);
  return (
    <>
      {words.map(([w, at, color], i) => {
        const s = useSpring(at, { damping: 10, stiffness: 240 });
        return (
          <Obj key={w} z={Z_F - i * 60} y={-430 + i * 190} x={(i - 1) * 40} dof={0} fog={false} style={{ opacity: t >= at ? 1 : 0 }}>
            <div style={{ fontFamily, fontWeight: 900, fontSize: i === 2 ? 100 : 130, color, scale: String(1.7 - 0.7 * s), textShadow: "0 20px 60px rgba(0,0,0,0.9)" }}>{w}</div>
          </Obj>
        );
      })}
      <Obj z={Z_F} y={330} dof={0} fog={false}>
        <div style={{ display: "flex", alignItems: "center", gap: 26, opacity: interpolate(t, [20.4, 20.7], [0, 1], clamp) }}>
          <Logo size={54} />
          <span style={{ fontFamily, fontSize: 92, fontWeight: 800, color: C.text }}>Chess Prep</span>
        </div>
      </Obj>
      <Obj z={Z_F} y={560} dof={0} fog={false}>
        <div style={{ padding: "28px 60px", borderRadius: 999, background: C.felt, color: "#0e1a14", fontFamily, fontSize: 58, fontWeight: 800, opacity: t >= 20.75 ? 1 : 0, scale: String(0.6 + 0.4 * cta) }}>Ссылка в профиле</div>
      </Obj>
    </>
  );
};

const World: React.FC = () => (
  <Stage camera={cam}>
    <Monitor />
    <Stopwatch />
    <Position />
    <LastGame />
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
    <Line top={130} from={4.04} to={TO_B}>
      <KLine words={ph(2)} size={54} color={(_, i) => (i === 2 ? C.loss : i > 3 ? C.amber : C.text)} />
    </Line>
    <Line top={120} from={9.88} to={13.5}>
      <KLine words={ph(4)} size={56} color={(_, i) => (i < 2 ? C.felt : C.text)} />
    </Line>
  </>
);

/** Красная вспышка монитора, когда след обрывается. */
const Alarm: React.FC = () => {
  const t = useT();
  const o = interpolate(t, [PLUNGE, PLUNGE + 0.08, PLUNGE + 0.5], [0, 0.22, 0], clamp);
  return <AbsoluteFill style={{ background: "#ff2a1f", opacity: o, mixBlendMode: "screen", pointerEvents: "none" }} />;
};

type Hit = [number, string, number];
const HITS: Hit[] = [
  [0.02, "whoosh", 0.6],
  [0.3, "tick", 0.5],
  [0.8, "tick", 0.5],
  [0.85, "ding", 0.5],
  [1.8, "tick", 0.5],
  [PLUNGE, "hit", 1.0],
  ...[0, 1, 2, 3].map((i): Hit => [PLUNGE + 0.3 + i * 0.25, "ding", 0.35]),
  [CLOCK, "switch", 0.6],
  [wAt(2, 5), "tick", 0.6],
  [TO_B, "whoosh", 0.8],
  [wAt(3, 2), "tick", 0.7],
  [wAt(3, 5), "hit", 0.9],
  [TO_P, "whoosh", 0.8],
  [wAt(5, 0), "mouse-click", 0.6],
  [wAt(6, 1), "mouse-click", 0.5],
  [TO_T, "whoosh", 0.7],
  [TO_F, "whoosh", 0.7],
  [wAt(8, 0), "hit", 0.5],
  [wAt(8, 1), "hit", 0.5],
  [wAt(8, 2), "hit", 0.6],
  [20.75, "ding", 0.45],
];

export const ReelU: React.FC = () => (
  <AbsoluteFill style={{ background: C.bg }}>
    <Blurred />
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, transparent 50%, rgba(0,0,0,0.6) 100%)" }} />
    <Alarm />
    <Texts />
    <Audio src={staticFile("voice-u.mp3")} />
    {HITS.map(([sec, file, volume], i) => (
      <Sequence key={i} from={Math.round(sec * 30)} layout="none">
        <Audio src={staticFile(`sfx/${file}.wav`)} volume={volume * 0.8} />
      </Sequence>
    ))}
  </AbsoluteFill>
);
