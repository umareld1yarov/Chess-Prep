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
import { FEN_SM, ph, wAt } from "./time";

// Ролик Ы «Маршрут перестроен» (vizavi_motion). Язык — автонавигатор: карта из ходов дебюта,
// стрелка едет 1.e4 → c5, впереди пробка «Сицилианская · 33%» (обычно 49%), на обочине — ошибки
// 5. b3 и 9. d3. «Маршрут перестроен»: разворот, карта поворачивается, зелёная линия 2.d4 → 3.c3 →
// 4.♘xc3. Потом доска Смит-Морры с открытыми линиями c и d, настоящие экраны и «без зубрёжки».
const MAP_W = 1400;
const MAP_H = 2600;
const HOLD: [number, number] = [700, 1850];
const N0: [number, number] = [700, 2350];
const N1: [number, number] = [700, 1950];
const N2: [number, number] = [700, 1550];
const JAM: [number, number] = [700, 1330];
const B1: [number, number] = [1080, 1750];
const B2: [number, number] = [1080, 1250];
const B3: [number, number] = [1080, 750];
const Z_B = -1500;
const Z_P = -3000;
const TO_B = 15.05;
const TO_P = 19.3;
const X1 = -600;
const X2 = 600;
const SWAP = 22.55;

const K: Key[] = [
  [0, 0, 420, -200, 0, 0, 0],
  [0.8, 0, 360, -80, 0, 0, 0],
  [6.5, 0, 350, -110, 0, 0, 0],
  [11.9, 0, 350, -90, 0, 0, 0],
  [12.6, 0, 380, -160, 0, 0, -3],
  [14.9, 0, 360, -100, 0, 0, 0],
  [TO_B + 0.5, 0, 0, Z_B + 120, 0, 0, 0],
  [17.2, -40, 20, Z_B + 80, 0, -4, 0],
  [TO_P - 0.1, 30, 0, Z_B + 100, 0, 3, 0],
  [TO_P + 0.5, X1, 0, Z_P + 160, 0, 0, 0],
  [SWAP - 0.1, X1, 0, Z_P + 120, 0, 0, 0],
  [SWAP + 0.45, X2, 0, Z_P + 160, 0, 0, 0],
  [24.4, X2, 0, Z_P + 130, 0, 0, 0],
  [24.9, 0, 0, Z_P + 420, 0, 0, 0],
  [27.2, 0, 0, Z_P + 380, 0, 0, 0],
];
const cam = track(K);
const camSpeed = speedOf(cam);

const smooth = (v: number) => v * v * (3 - 2 * v);
const DRIVE: [number, [number, number]][] = [
  [0, N0], [2.6, N1], [3.5, N2], [11.7, JAM], [12.7, N1], [13.5, B1], [14.4, B2], [15.4, B3],
];
function posAt(t: number): [number, number] {
  if (t <= DRIVE[0][0]) return DRIVE[0][1];
  for (let i = 1; i < DRIVE.length; i++) {
    const [t1, p1] = DRIVE[i];
    const [t0, p0] = DRIVE[i - 1];
    if (t <= t1) {
      const k = i === 3 ? (t - t0) / (t1 - t0) : smooth((t - t0) / (t1 - t0));
      return [p0[0] + (p1[0] - p0[0]) * k, p0[1] + (p1[1] - p0[1]) * k];
    }
  }
  return DRIVE[DRIVE.length - 1][1];
}
/** Курс стрелки: 0 — вверх по карте; разворот в пробке — через 180°, на ветку — вправо. */
function headingAt(t: number): number {
  const turn = interpolate(t, [11.75, 12.25], [0, 180], { ...clamp, easing: smooth });
  const right = interpolate(t, [12.75, 13.15], [0, -117], { ...clamp, easing: smooth });
  const up = interpolate(t, [13.45, 13.75], [0, -63], { ...clamp, easing: smooth });
  return turn + right + up;
}

const Sign: React.FC<{ at: [number, number]; text: string; show: number; color?: string; rot: number; side?: number }> = ({ at, text, show, color = C.text, rot, side = -1 }) => (
  <div style={{ position: "absolute", left: at[0] + side * 70, top: at[1], transform: `translate(${side < 0 ? "-100%" : "0"}, -50%) rotate(${rot}deg)`, transformOrigin: side < 0 ? "100% 50%" : "0 50%", opacity: show, padding: "10px 24px", borderRadius: 16, background: "rgba(14,18,22,0.92)", border: `3px solid ${color}`, color, fontFamily, fontWeight: 800, fontSize: 84, whiteSpace: "nowrap" }}>
    {text}
  </div>
);

const MapLayer: React.FC = () => {
  const t = useT();
  const [cx, cy] = posAt(t);
  const head = headingAt(t);
  const reroute = interpolate(t, [wAt(5, 1), wAt(5, 1) + 1.4], [0, 1], clamp);
  const jam = interpolate(t, [1.9, 2.4], [0, 1], clamp);
  const pin1 = useSpring(wAt(4, 4), { damping: 10, stiffness: 220 });
  const pin2 = useSpring(wAt(4, 6), { damping: 10, stiffness: 220 });
  const fade = interpolate(t, [TO_B - 0.05, TO_B + 0.35], [1, 0], clamp);
  const greenLen = 400 + 500 + 500 + 450;
  if (fade <= 0) return null;
  const counter = -(-head);
  return (
    <Obj z={-200} y={170} rx={50} dof={0} fog={false} style={{ opacity: fade }}>
      <div style={{ position: "relative", width: MAP_W, height: MAP_H, maskImage: "linear-gradient(to top, black 55%, transparent 96%)" }}>
        <div style={{ position: "absolute", inset: 0, transformOrigin: `${HOLD[0]}px ${HOLD[1]}px`, transform: `rotate(${-head}deg) translate(${HOLD[0] - cx}px, ${HOLD[1] - cy}px)` }}>
          <svg width={MAP_W * 3} height={MAP_H * 2} viewBox={`${-MAP_W} ${-MAP_H / 2} ${MAP_W * 3} ${MAP_H * 2}`} style={{ position: "absolute", left: -MAP_W, top: -MAP_H / 2 }}>
            <rect x={-MAP_W} y={-MAP_H / 2} width={MAP_W * 3} height={MAP_H * 2} fill="#0f151b" />
            {Array.from({ length: 24 }, (_, i) => (
              <line key={`h${i}`} x1={-MAP_W} x2={MAP_W * 2} y1={-MAP_H / 2 + i * 160 + ((i * 53) % 70)} y2={-MAP_H / 2 + i * 160 + ((i * 97) % 90)} stroke="#1f2a33" strokeWidth={i % 4 === 0 ? 26 : 12} />
            ))}
            {Array.from({ length: 16 }, (_, i) => (
              <line key={`v${i}`} y1={-MAP_H / 2} y2={MAP_H * 1.5} x1={-MAP_W + i * 280 + ((i * 41) % 80)} x2={-MAP_W + i * 280 + ((i * 71) % 60)} stroke="#1f2a33" strokeWidth={i % 3 === 0 ? 24 : 12} />
            ))}
            <polyline points={`${N0} ${N1} ${N2}`} fill="none" stroke="#6f9fd8" strokeWidth={44} strokeLinecap="round" strokeLinejoin="round" opacity={1 - 0.65 * reroute} />
            <line x1={N2[0]} y1={N2[1]} x2={700} y2={300} stroke={C.loss} strokeWidth={44} strokeLinecap="round" opacity={jam * (1 - 0.5 * reroute)} />
            <line x1={N2[0]} y1={N2[1]} x2={700} y2={300} stroke="#0f151b" strokeWidth={44} strokeDasharray="34 34" strokeDashoffset={-t * 60} opacity={jam * 0.55 * (1 - 0.5 * reroute)} />
            <polyline points={`${N1} ${B1} ${B2} ${B3} 1080,350`} fill="none" stroke={C.felt} strokeWidth={50} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={greenLen} strokeDashoffset={greenLen * (1 - reroute)} />
          </svg>
          <Sign at={N0} text="1.e4" show={1} rot={head} />
          <Sign at={N1} text="1…c5" show={interpolate(t, [1.0, 1.3], [0, 1], clamp)} rot={head} />
          <Sign at={N2} text="2.♘f3" show={interpolate(t, [2.3, 2.6], [0, 1], clamp) * (1 - 0.6 * reroute)} rot={head} />
          <Sign at={[700, 1000]} text="33% очков" color={C.loss} show={interpolate(t, [wAt(2, 5), wAt(2, 5) + 0.25], [0, 1], clamp) * (1 - 0.6 * reroute)} rot={head} side={1} />
          <Sign at={[700, 1180]} text="5. b3 — ошибка" color={C.amber} show={pin1 * (1 - 0.6 * reroute)} rot={head} side={1} />
          <Sign at={[700, 820]} text="9. d3 — зевок" color={C.loss} show={pin2 * (1 - 0.6 * reroute)} rot={head} side={1} />
          <Sign at={B1} text="2.d4" color={C.felt} show={interpolate(t, [13.0, 13.3], [0, 1], clamp)} rot={head} side={1} />
          <Sign at={B2} text="3.c3" color={C.felt} show={interpolate(t, [13.8, 14.1], [0, 1], clamp)} rot={head} side={1} />
          <Sign at={B3} text="4.♘xc3" color={C.felt} show={interpolate(t, [14.6, 14.9], [0, 1], clamp)} rot={head} side={1} />
        </div>
        <svg width={130} height={150} viewBox="0 0 130 150" style={{ position: "absolute", left: HOLD[0] - 65, top: HOLD[1] - 75, filter: `drop-shadow(0 0 30px ${reroute > 0.2 ? C.felt : "#6f9fd8"})`, rotate: `${counter * 0}deg` }}>
          <path d="M65 6 L122 140 L65 108 L8 140 Z" fill="#fff" stroke={reroute > 0.2 ? C.felt : "#3b6fb0"} strokeWidth={10} strokeLinejoin="round" />
        </svg>
      </div>
    </Obj>
  );
};

const BoardScene: React.FC = () => {
  const t = useT();
  const on = interpolate(t, [TO_B, TO_B + 0.3], [0, 1], clamp);
  const files = interpolate(t, [wAt(6, 5) - 0.1, wAt(6, 5) + 0.3], [0, 1], clamp);
  const fade = interpolate(t, [TO_P, TO_P + 0.3], [1, 0], clamp);
  if (on <= 0 || fade <= 0) return null;
  const squares = files > 0 ? ["c", "d"].flatMap((f) => [1, 2, 3, 4, 5, 6, 7, 8].map((r) => ({ sq: `${f}${r}`, color: `rgba(76,175,122,${0.42 * files})` }))) : [];
  return (
    <Obj z={Z_B} y={40} dof={0.4} fog={false} style={{ opacity: on * fade }}>
      <Board size={860} fen={FEN_SM} squares={squares} arrows={[
        { from: "d1", to: "d6", color: C.felt, at: wAt(6, 7) },
        { from: "a1", to: "c1", color: C.felt, at: wAt(6, 10) },
      ]} />
    </Obj>
  );
};

const Highlight: React.FC<{ top: number; h: number; at: number; color?: string }> = ({ top, h, at, color = C.amber }) => {
  const t = useT();
  const o = interpolate(t, [at, at + 0.2], [0, 1], clamp);
  return <div style={{ position: "absolute", left: 18, right: 18, top, height: h, borderRadius: 18, border: `5px solid ${color}`, opacity: o, boxShadow: `0 0 40px ${color}` }} />;
};

const Panels: React.FC = () => {
  const t = useT();
  const on = interpolate(t, [TO_P, TO_P + 0.3], [0, 1], clamp);
  const off = interpolate(t, [24.4, 24.8], [1, 0], clamp);
  if (on <= 0 || off <= 0) return null;
  return (
    <>
      <Obj z={Z_P} x={X1} y={60} dof={0.2} fog={false} style={{ opacity: on * off }}>
        <Panel src="shots/z3-my.png" w={1000} h={680} top={312}>
          <Highlight top={355} h={128} at={wAt(7, 5)} color={C.loss} />
          <Highlight top={548} h={82} at={wAt(8, 0) - 0.2} color={C.felt} />
        </Panel>
      </Obj>
      <Obj z={Z_P} x={X2} y={60} dof={0.2} fog={false} style={{ opacity: on * off }}>
        <Panel src="shots/z3-guide.png" w={1000} h={680} top={350} style={{ border: `3px solid ${C.felt}` }}>
          <Highlight top={222} h={258} at={wAt(8, 2)} color={C.felt} />
        </Panel>
      </Obj>
    </>
  );
};

const Final: React.FC = () => {
  const t = useT();
  const cta = useSpring(25.3);
  return (
    <>
      <Obj z={Z_P + 120} y={-120} dof={0} fog={false}>
        <div style={{ display: "flex", alignItems: "center", gap: 26, opacity: interpolate(t, [24.9, 25.2], [0, 1], clamp) }}>
          <Logo size={54} />
          <span style={{ fontFamily, fontSize: 92, fontWeight: 800, color: C.text, textShadow: "0 8px 30px rgba(0,0,0,0.9)" }}>Chess Prep</span>
        </div>
      </Obj>
      <Obj z={Z_P + 120} y={110} dof={0} fog={false}>
        <div style={{ padding: "28px 60px", borderRadius: 999, background: C.felt, color: "#0e1a14", fontFamily, fontSize: 58, fontWeight: 800, opacity: t >= 25.3 ? 1 : 0, scale: String(0.6 + 0.4 * cta) }}>Ссылка в профиле</div>
      </Obj>
    </>
  );
};

const World: React.FC = () => (
  <Stage camera={cam}>
    <MapLayer />
    <BoardScene />
    <Panels />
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

/** Плашка навигатора сверху: «Через 2 хода — Сицилианская» → «Маршрут перестроен — Гамбит Смит-Морра». */
const Banner: React.FC = () => {
  const t = useT();
  const inn = useSpring(wAt(1, 0), { damping: 14, stiffness: 200 });
  const green = t >= wAt(5, 1);
  const flip = useSpring(wAt(5, 1), { damping: 12, stiffness: 240 });
  const out = interpolate(t, [TO_B - 0.1, TO_B + 0.2], [1, 0], clamp);
  if (t < wAt(1, 0) - 0.1 || out <= 0) return null;
  return (
    <div style={{ position: "absolute", left: 60, right: 60, top: 110 - (1 - inn) * 300, opacity: out, display: "flex", alignItems: "center", gap: 34, padding: "30px 40px", borderRadius: 34, background: green ? "#163a28" : "#1a2028", border: `3px solid ${green ? C.felt : "#3a4652"}`, boxShadow: "0 30px 80px rgba(0,0,0,0.7)", fontFamily, scale: green ? String(0.9 + 0.1 * flip) : "1" }}>
      <svg width={120} height={120} viewBox="0 0 120 120">
        {green ? (
          <path d="M40 104 V54 Q40 30 64 30 H84 M70 12 L90 30 L70 48" fill="none" stroke={C.felt} strokeWidth={14} strokeLinecap="round" strokeLinejoin="round" />
        ) : (
          <path d="M60 108 V20 M36 44 L60 18 L84 44" fill="none" stroke="#fff" strokeWidth={14} strokeLinecap="round" strokeLinejoin="round" />
        )}
      </svg>
      <div>
        <div style={{ fontSize: 42, fontWeight: 700, color: green ? C.felt : C.amber }}>{green ? "Маршрут перестроен" : "Через 2 хода"}</div>
        <div style={{ fontSize: 74, fontWeight: 900, color: "#fff", lineHeight: 1.05, whiteSpace: "nowrap" }}>{green ? (t >= wAt(5, 2) ? "Гамбит Смит-Морра" : "…") : t >= wAt(1, 3) ? "Сицилианская" : "…"}</div>
      </div>
    </div>
  );
};

/** Нижняя плашка навигатора, как «время в пути»: 6 партий · 33% · обычно 49%. */
const Eta: React.FC = () => {
  const t = useT();
  const inn = useSpring(wAt(2, 0), { damping: 14, stiffness: 200 });
  const pct = Math.round(interpolate(t, [wAt(2, 5) - 0.3, wAt(2, 5) + 0.2], [0, 33], clamp));
  const usual = interpolate(t, [wAt(3, 1) - 0.1, wAt(3, 1) + 0.2], [0, 1], clamp);
  const out = interpolate(t, [wAt(5, 1), wAt(5, 1) + 0.3], [1, 0], clamp);
  if (t < wAt(2, 0) - 0.1 || out <= 0) return null;
  return (
    <div style={{ position: "absolute", left: 60, right: 60, bottom: 130 - (1 - inn) * 400, opacity: out, display: "flex", justifyContent: "space-around", alignItems: "center", padding: "30px 30px", borderRadius: 34, background: "#1a2028", border: "3px solid #3a4652", fontFamily, boxShadow: "0 30px 80px rgba(0,0,0,0.7)" }}>
      <div style={{ textAlign: "center" }}>
        <div style={{ fontSize: 76, fontWeight: 900, color: "#fff" }}>6</div>
        <div style={{ fontSize: 34, color: C.muted }}>партий белыми</div>
      </div>
      <div style={{ textAlign: "center" }}>
        <div style={{ fontSize: 110, fontWeight: 900, color: C.loss, lineHeight: 1 }}>{t >= wAt(2, 5) - 0.3 ? `${pct}%` : "—"}</div>
        <div style={{ fontSize: 34, color: C.muted }}>очков</div>
      </div>
      <div style={{ textAlign: "center", opacity: 0.25 + 0.75 * usual }}>
        <div style={{ fontSize: 76, fontWeight: 900, color: "#b9c2cc" }}>{usual > 0 ? "49%" : "—"}</div>
        <div style={{ fontSize: 34, color: C.muted }}>обычно белыми</div>
      </div>
    </div>
  );
};

const Alarm: React.FC = () => {
  const t = useT();
  const pop = useSpring(0.03, { damping: 8, stiffness: 300 });
  const o = interpolate(t, [0.75, 0.95], [1, 0], clamp);
  if (o <= 0) return null;
  const blink = Math.floor(t * 8) % 2 === 0 ? 1 : 0.7;
  return (
    <>
      <AbsoluteFill style={{ boxShadow: `inset 0 0 220px rgba(220,60,50,${0.7 * o * blink})` }} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 760, display: "flex", justifyContent: "center", opacity: o }}>
        <div style={{ padding: "26px 60px", borderRadius: 30, background: C.loss, color: "#fff", fontFamily, fontSize: 120, fontWeight: 900, scale: String(0.4 + 0.6 * pop), boxShadow: "0 0 80px rgba(220,60,50,0.8)" }}>⚠ ВНИМАНИЕ</div>
      </div>
    </>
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
    <Line top={150} from={wAt(6, 0)} to={TO_P}>
      <KLine words={ph(6).slice(0, 3)} size={78} color={(_, i) => (i === 2 ? C.amber : C.text)} />
    </Line>
    <Line top={1540} from={wAt(6, 3)} to={TO_P}>
      <KLine words={ph(6).slice(3, 9)} size={64} color={(_, i) => (i === 2 || i === 4 ? C.felt : C.text)} />
    </Line>
    <Line top={1630} from={wAt(6, 9)} to={TO_P}>
      <KLine words={ph(6).slice(9)} size={64} color={(_, i) => (i === 1 ? C.felt : C.text)} />
    </Line>
    <Line top={150} from={wAt(7, 0)} to={SWAP - 0.05}>
      <KLine words={ph(7).slice(0, 3)} size={62} color={(_, i) => (i < 2 ? C.felt : C.text)} />
    </Line>
    <Line top={235} from={wAt(7, 3)} to={SWAP - 0.05}>
      <KLine words={ph(7).slice(3)} size={62} color={(_, i) => (i === 2 ? C.loss : C.text)} />
    </Line>
    <Line top={170} from={SWAP} to={24.4}>
      <KLine words={ph(8)} size={66} color={(_, i) => (i === 2 ? C.felt : C.text)} />
    </Line>
    <Line top={560} from={wAt(9, 0)} to={27.2}>
      <KLine words={ph(9)} size={110} color={(_, i) => (i === 1 ? C.amber : C.text)} />
    </Line>
  </>
);

type Hit = [number, string, number];
const HITS: Hit[] = [
  [0.03, "hit", 1],
  [wAt(1, 0), "switch", 0.6],
  [wAt(1, 3), "hit", 0.6],
  [wAt(2, 5), "hit", 0.7],
  [wAt(3, 1), "tick", 0.6],
  [wAt(4, 4), "tick", 0.7],
  [wAt(4, 6), "hit", 0.6],
  [11.75, "whip", 0.8],
  [wAt(5, 1), "ding", 0.5],
  [wAt(5, 3), "hit", 0.7],
  [TO_B, "whoosh", 0.8],
  [wAt(6, 5), "switch", 0.5],
  [TO_P, "whoosh", 0.8],
  [SWAP, "whip", 0.6],
  [25.3, "ding", 0.45],
];

export const ReelZ3: React.FC = () => (
  <AbsoluteFill style={{ background: C.bg }}>
    <Blurred />
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, transparent 50%, rgba(0,0,0,0.6) 100%)" }} />
    <Banner />
    <Eta />
    <Alarm />
    <Texts />
    <Audio src={staticFile("voice-z3.mp3")} />
    {HITS.map(([sec, file, volume], i) => (
      <Sequence key={i} from={Math.round(sec * 30)} layout="none">
        <Audio src={staticFile(`sfx/${file}.wav`)} volume={volume * 0.8} />
      </Sequence>
    ))}
  </AbsoluteFill>
);
