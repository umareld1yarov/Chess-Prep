import { Audio } from "@remotion/media";
import { CameraMotionBlur } from "@remotion/motion-blur";
import { AbsoluteFill, interpolate, Sequence, staticFile } from "remotion";
import { C, fontFamily } from "../theme";
import { type Key, speedOf, track } from "../v2/camera";
import { KLine } from "../v2/Kinetic";
import { Obj, Stage } from "../v2/World";
import { Logo, Panel } from "../kit/Panel";
import { clamp, useSpring, useT } from "../kit/motion";
import { BINS_X, RESULTS_X, ph, wAt } from "./time";

// Ролик Ч «Введи ник» (vizavi_motion). Язык — сортировочный цех: поле ника, нажатие — и из
// кнопки вылетают 100 настоящих партий плитками (+ − =), выстраиваются стеной 10×10, зелёный
// луч Stockfish проходит по ним, красные искры ошибок летят по полкам с настоящими счётчиками.
// Дальше — настоящий экран «Все ошибки» и карточка «378 позиций из ваших ошибок».
const PRESS = 0.78;
const BURST = 0.95;
const SCAN_A = 5.7;
const SCAN_B = 7.3;
const SORT = 7.45;
const Z_P = -2200;
const Z_Q = -4000;
const Z_F = -5800;
const TO_P = 9.45;
const TO_Q = 11.95;
const TO_F = 16.0;
const TILE = 96;
const GAP = 8;
const GRID_Y = -170;
const BINS_Y = 600;

const K: Key[] = [
  [0, 0, 0, 420, 0, 0, 0],
  [0.35, 0, 0, 90, 0, 0, 0],
  [BURST, 0, -40, 110, 0, 0, 0],
  [2.2, 0, -150, 150, 0, 0, 0],
  [5.5, 0, -150, 130, 0, 0, 0],
  [7.3, 0, 40, 150, 0, 0, 0],
  [8.4, 0, 250, 110, 0, 0, 0],
  [TO_P - 0.1, 0, 280, 100, 0, 0, 0],
  [TO_P + 0.45, 0, 0, Z_P + 190, 0, 0, 0],
  [TO_Q - 0.1, 0, 0, Z_P + 140, 0, 0, 0],
  [TO_Q + 0.45, 0, 0, Z_Q + 220, 0, 0, 0],
  [TO_F - 0.1, 0, 0, Z_Q + 160, 0, 0, 0],
  [TO_F + 0.4, 0, 0, Z_F + 260, 0, 0, 0],
  [20.2, 0, 0, Z_F + 200, 0, 0, 0],
];
const cam = track(K);
const camSpeed = speedOf(cam);

/** Детерминированный шум по индексу. */
const rnd = (i: number, k = 1) => {
  const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return x - Math.floor(x);
};

const NickInput: React.FC = () => {
  const t = useT();
  const nick = "твой ник";
  const typed = nick.slice(0, Math.floor(interpolate(t, [0.05, 0.62], [0, nick.length], clamp)));
  const press = t > PRESS && t < PRESS + 0.15 ? 0.92 : 1;
  const out = interpolate(t, [BURST, BURST + 0.35], [0, 1], clamp);
  if (out >= 1) return null;
  return (
    <Obj z={0} y={-40 + out * 600} rx={out * 40} dof={0} fog={false} style={{ opacity: 1 - out }}>
      <div style={{ width: 900, padding: 46, borderRadius: 36, background: C.sheet, border: `2px solid ${C.line}`, boxShadow: "0 60px 140px rgba(0,0,0,0.8)", display: "flex", flexDirection: "column", gap: 26, fontFamily }}>
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <Logo size={34} />
          <span style={{ fontSize: 44, fontWeight: 800, color: C.text }}>Моя игра</span>
        </div>
        <span style={{ fontSize: 34, fontWeight: 600, color: C.muted }}>Chess.com</span>
        <div style={{ height: 120, borderRadius: 22, border: `3px solid ${C.felt}`, background: C.bg, display: "flex", alignItems: "center", padding: "0 34px", fontSize: 58, fontWeight: 700, color: C.text }}>
          {typed}
          <span style={{ width: 5, height: 64, marginLeft: 6, background: C.felt, opacity: Math.floor(t * 4) % 2 === 0 ? 1 : 0 }} />
        </div>
        <div style={{ height: 120, borderRadius: 22, background: C.felt, color: "#0e1a14", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 54, fontWeight: 800, scale: String(press), boxShadow: t > PRESS && t < BURST + 0.2 ? `0 0 80px ${C.felt}` : "none" }}>Разобрать мою игру</div>
      </div>
    </Obj>
  );
};

const tilePos = (i: number) => {
  const c = i % 10;
  const r = Math.floor(i / 10);
  return { x: (c - 4.5) * (TILE + GAP), y: GRID_Y + (r - 4.5) * (TILE + GAP) };
};

const Grid: React.FC = () => {
  const t = useT();
  const head = useSpring(wAt(2, 1), { damping: 12, stiffness: 220 });
  if (t < BURST || t > TO_P + 0.3) return null;
  const scanY = interpolate(t, [SCAN_A, SCAN_B], [GRID_Y - 530, GRID_Y + 530], clamp);
  const scanOn = t > SCAN_A - 0.1 && t < SCAN_B + 0.15;
  const done = Math.round(interpolate(t, [SCAN_A, SCAN_B], [0, 100], clamp));
  const count = Math.round(interpolate(t, [BURST, 2.4], [0, 100], clamp));
  return (
    <>
      {RESULTS_X.split("").map((r, i) => {
        const at = BURST + i * 0.012;
        const p = interpolate(t, [at, at + 0.55], [0, 1], { ...clamp, easing: (v) => 1 - (1 - v) ** 3 });
        const { x, y } = tilePos(i);
        const sx = (rnd(i) - 0.5) * 600;
        const scanned = scanOn || t >= SCAN_B ? y < scanY : false;
        const color = r === "+" ? C.felt : r === "-" ? C.loss : "#7d838c";
        const dim = t > SORT + 1.6 ? 0.45 : 1;
        return (
          <Obj key={i} z={-200 + (1 - p) * 420} x={sx * (1 - p) + x * p} y={-40 * (1 - p) + y * p} rz={(1 - p) * (rnd(i, 2) - 0.5) * 540} dof={0} fog={false} style={{ opacity: Math.min(1, p * 3) * dim }}>
            <div style={{ width: TILE, height: TILE, borderRadius: 14, background: color, display: "flex", alignItems: "center", justifyContent: "center", fontFamily, fontWeight: 900, fontSize: 44, color: r === "=" ? "#e8e8e8" : "#0e1a14", boxShadow: scanned ? `0 0 26px ${color}` : "0 10px 20px rgba(0,0,0,0.5)", outline: scanned ? "3px solid #e9fff3" : "none" }}>
              {r === "-" ? "−" : r}
            </div>
          </Obj>
        );
      })}
      <Obj z={-190} y={GRID_Y - 610} dof={0} fog={false} style={{ opacity: t > 1.1 ? interpolate(t, [SORT - 0.1, SORT + 0.2], [1, 0], clamp) : 0 }}>
        <div style={{ display: "flex", alignItems: "baseline", gap: 22, fontFamily, scale: String(t > wAt(2, 1) ? 0.9 + 0.1 * head : 0.9) }}>
          <span style={{ fontWeight: 900, fontSize: 110, color: C.text }}>{count}</span>
          <span style={{ fontWeight: 700, fontSize: 48, color: C.muted }}>партий · 26 нояб. — 12 дек.</span>
        </div>
      </Obj>
      {scanOn && (
        <Obj z={-170} y={scanY} dof={0} fog={false}>
          <div style={{ width: 1120, height: 10, borderRadius: 5, background: "#7dffb5", boxShadow: "0 0 30px #46f29a, 0 0 80px #46f29a" }} />
        </Obj>
      )}
      <Obj z={-190} y={GRID_Y + 560} dof={0} fog={false} style={{ opacity: t > SCAN_A - 0.1 && t < SORT + 0.6 ? 1 : 0 }}>
        <div style={{ fontFamily, fontWeight: 800, fontSize: 46, color: "#7dffb5" }}>Stockfish · разобрано {done} из 100</div>
      </Obj>
    </>
  );
};

const Bins: React.FC = () => {
  const t = useT();
  const rise = useSpring(SORT - 0.2, { damping: 13, stiffness: 180 });
  const top = useSpring(wAt(5, 2), { damping: 10, stiffness: 220 });
  if (t < SORT - 0.2 || t > TO_P + 0.3) return null;
  return (
    <>
      <Obj z={-180} y={BINS_Y - 170 + (1 - rise) * 300} dof={0} fog={false} style={{ opacity: rise }}>
        <div style={{ fontFamily, fontWeight: 700, fontSize: 40, color: C.muted }}>рапид · 234 ошибки и зевка</div>
      </Obj>
      {BINS_X.map(([label, n], i) => {
        const x = (i - 1.5) * 262;
        const filled = Math.round(interpolate(t, [SORT + 0.1 + i * 0.12, 9.1], [0, n], clamp));
        const lead = i === 0 && t > wAt(5, 2);
        const fade = t > wAt(5, 2) && i > 0 ? 0.35 : 1;
        return (
          <Obj key={label} z={-180} x={x} y={BINS_Y + (1 - rise) * 300 - (lead ? 40 * top : 0)} dof={0} fog={false} style={{ opacity: rise * fade }}>
            <div style={{ width: 242, height: 260, borderRadius: 22, background: lead ? "rgba(229,83,75,0.18)" : C.sheet, border: `4px solid ${lead ? C.loss : C.line}`, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 10, fontFamily, scale: String(lead ? 1 + 0.25 * top : 1), boxShadow: lead ? `0 0 60px rgba(229,83,75,0.5)` : "0 20px 40px rgba(0,0,0,0.5)" }}>
              <span style={{ fontWeight: 900, fontSize: 96, color: C.loss, lineHeight: 1 }}>{filled}</span>
              <span style={{ fontWeight: 700, fontSize: 30, color: C.text, textAlign: "center", whiteSpace: "normal", lineHeight: 1.15, padding: "0 12px" }}>{label}</span>
            </div>
          </Obj>
        );
      })}
      {Array.from({ length: 40 }, (_, k) => {
        const at = SORT + 0.05 + k * 0.035;
        const p = interpolate(t, [at, at + 0.5], [0, 1], { ...clamp, easing: (v) => v * v });
        if (p <= 0 || p >= 1) return null;
        const src = tilePos(Math.floor(rnd(k, 3) * 100));
        const bin = k % 4 === 0 || k % 4 === 1 ? 0 : (k % 4) - 1;
        const tx = (bin - 1.5) * 262;
        const ty = BINS_Y - 40;
        const arc = -260 * Math.sin(p * Math.PI);
        return (
          <Obj key={`s${k}`} z={-175} x={src.x + (tx - src.x) * p} y={src.y + (ty - src.y) * p + arc} dof={0} fog={false}>
            <div style={{ width: 22, height: 22, borderRadius: 11, background: "#ff6a5f", boxShadow: "0 0 24px #ff3b2f" }} />
          </Obj>
        );
      })}
    </>
  );
};

const Mistakes: React.FC = () => {
  const t = useT();
  const hl = (at: number, y0: number, y1: number) => (
    <div style={{ position: "absolute", left: 60, width: 740, top: y0 - 8, height: y1 - y0 + 16, borderRadius: 16, border: `5px solid ${C.loss}`, opacity: interpolate(t, [at, at + 0.2], [0, 1], clamp), boxShadow: `0 0 40px ${C.loss}` }} />
  );
  return (
    <Obj z={Z_P} y={120} dof={0.2} fog={false}>
      <Panel src="shots/x-mistakes.png" w={860} h={1480} top={330} style={{ border: `3px solid ${C.loss}` }}>
        {hl(wAt(5, 2), 645, 731)}
        {hl(wAt(5, 4), 1161, 1250)}
      </Panel>
    </Obj>
  );
};

const Positions: React.FC = () => {
  const t = useT();
  const n = Math.round(interpolate(t, [TO_Q + 0.3, wAt(6, 3) + 0.3], [0, 378], clamp));
  const pop = useSpring(wAt(6, 3), { damping: 9, stiffness: 240 });
  return (
    <>
      <Obj z={Z_Q} y={260} dof={0.2} fog={false}>
        <Panel src="shots/u-train.png" w={860} h={420} top={2650} style={{ border: `3px solid ${C.felt}` }} />
      </Obj>
      <Obj z={Z_Q + 60} y={-260} dof={0} fog={false}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", fontFamily }}>
          <span style={{ fontWeight: 900, fontSize: 260, lineHeight: 1, color: C.felt, scale: String(0.9 + 0.1 * pop), textShadow: "0 0 60px rgba(70,200,130,0.4)" }}>{n}</span>
          <span style={{ fontWeight: 700, fontSize: 52, color: C.text }}>позиций из ваших ошибок</span>
          <span style={{ fontWeight: 600, fontSize: 40, color: C.muted, marginTop: 8 }}>из 100 партий</span>
        </div>
      </Obj>
    </>
  );
};

const Final: React.FC = () => {
  const t = useT();
  const cta = useSpring(18.45);
  const a = useSpring(wAt(7, 0), { damping: 11, stiffness: 220 });
  const b = useSpring(wAt(7, 2), { damping: 11, stiffness: 220 });
  return (
    <>
      <Obj z={Z_F} y={-380} dof={0} fog={false} style={{ opacity: t > wAt(7, 0) - 0.05 ? 1 : 0 }}>
        <div style={{ fontFamily, fontWeight: 900, fontSize: 120, color: C.felt, scale: String(1.5 - 0.5 * a) }}>Твоих позиций,</div>
      </Obj>
      <Obj z={Z_F - 40} y={-220} dof={0} fog={false} style={{ opacity: t > wAt(7, 2) - 0.05 ? 1 : 0 }}>
        <div style={{ fontFamily, fontWeight: 800, fontSize: 84, color: C.muted, scale: String(1.5 - 0.5 * b) }}>
          а не <span style={{ textDecoration: "line-through", textDecorationColor: C.loss, textDecorationThickness: 8 }}>чужих задач</span>
        </div>
      </Obj>
      <Obj z={Z_F} y={70} dof={0} fog={false}>
        <div style={{ display: "flex", alignItems: "center", gap: 26, opacity: interpolate(t, [18.2, 18.45], [0, 1], clamp) }}>
          <Logo size={54} />
          <span style={{ fontFamily, fontSize: 92, fontWeight: 800, color: C.text }}>Chess Prep</span>
        </div>
      </Obj>
      <Obj z={Z_F} y={300} dof={0} fog={false}>
        <div style={{ padding: "28px 60px", borderRadius: 999, background: C.felt, color: "#0e1a14", fontFamily, fontSize: 58, fontWeight: 800, opacity: t >= 18.45 ? 1 : 0, scale: String(0.6 + 0.4 * cta) }}>Ссылка в профиле</div>
      </Obj>
    </>
  );
};

const World: React.FC = () => (
  <Stage camera={cam}>
    <NickInput />
    <Grid />
    <Bins />
    <Mistakes />
    <Positions />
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
    <Line top={140} from={0} to={1.0}>
      <KLine words={ph(0)} size={110} color={(_, i) => (i === 1 ? C.felt : C.text)} />
    </Line>
    <Line top={130} from={1.1} to={3.5}>
      <KLine words={ph(1)} size={56} color={(_, i) => (i === 1 || i === 2 ? C.felt : C.text)} />
    </Line>
    <Line top={130} from={5.65} to={7.4}>
      <KLine words={ph(3)} size={56} color={(_, i) => (i === 3 ? "#7dffb5" : C.text)} />
    </Line>
    <Line top={130} from={7.41} to={TO_P}>
      <KLine words={ph(4)} size={62} color={(_, i) => (i === 4 ? C.amber : C.text)} />
    </Line>
  </>
);

type Hit = [number, string, number];
const HITS: Hit[] = [
  ...[0, 1, 2, 3, 4, 5, 6, 7].map((i): Hit => [0.06 + i * 0.07, "mouse-click", 0.35]),
  [PRESS, "switch", 0.8],
  [BURST, "whoosh", 0.9],
  [BURST + 0.05, "hit", 0.8],
  [wAt(2, 1), "ding", 0.4],
  [SCAN_A, "whoosh", 0.5],
  ...[0, 1, 2, 3, 4, 5].map((i): Hit => [SCAN_A + 0.1 + i * 0.26, "tick", 0.35]),
  ...[0, 1, 2, 3, 4, 5, 6, 7].map((i): Hit => [SORT + 0.3 + i * 0.17, "tick", 0.3]),
  [wAt(5, 2), "hit", 0.6],
  [TO_P, "whoosh", 0.8],
  [TO_Q, "whoosh", 0.8],
  [wAt(6, 3), "ding", 0.55],
  [TO_F, "whoosh", 0.7],
  [wAt(7, 2), "hit", 0.5],
  [18.45, "ding", 0.45],
];

export const ReelX: React.FC = () => (
  <AbsoluteFill style={{ background: C.bg }}>
    <Blurred />
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, transparent 50%, rgba(0,0,0,0.6) 100%)" }} />
    <Texts />
    <Audio src={staticFile("voice-x.mp3")} />
    {HITS.map(([sec, file, volume], i) => (
      <Sequence key={i} from={Math.round(sec * 30)} layout="none">
        <Audio src={staticFile(`sfx/${file}.wav`)} volume={volume * 0.8} />
      </Sequence>
    ))}
  </AbsoluteFill>
);
