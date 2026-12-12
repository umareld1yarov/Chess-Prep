import { Audio } from "@remotion/media";
import { CameraMotionBlur } from "@remotion/motion-blur";
import { AbsoluteFill, interpolate, Sequence, staticFile } from "remotion";
import { C, fontFamily } from "../theme";
import { type Key, speedOf, track } from "../v2/camera";
import { KLine } from "../v2/Kinetic";
import { Obj, Stage } from "../v2/World";
import { Board } from "../g/Board";
import { Logo, Panel } from "../kit/Panel";
import { clamp, easeOut, useSpring, useT } from "../kit/motion";
import { POS } from "./positions";
import { OFF, ph, wAt } from "./time";

// Ролик Ж «Тренировка на сегодня» (vizavi_motion). Язык — лента слева направо, как сессия
// тренировки: задача-вызов с отсчётом → ответ → та же доска «садится» в настоящий экран
// → колода из позиций (358) → полоса сессии из 12 делений → «Сегодня / Завтра» → финал.
const COUNT = wAt(1, 1) + 0.45;
const REVEAL = OFF;
const X2 = 1350;
const X3 = 2700;
const X4 = 4050;
const X5 = 5400;
const DECK = wAt(4, 3);
const TWELVE = wAt(5, 2);
const MIN = wAt(6, 0);
const WRONG = wAt(7, 0);
const TOMORROW = wAt(7, 1);
const FINAL = wAt(8, 0);

const K: Key[] = [
  [0, 0, 40, 300, 10, 0, -3],
  [REVEAL, 0, 20, 120, 4, 0, 0],
  [OFF + 2.6, 0, 60, 170, 0, 0, 0],
  [OFF + 4.9, 0, 80, 230, 0, -3, 0],
  [OFF + 5.4, X2, 0, 230, 0, 4, 0],
  [OFF + 8.6, X2 + 60, 0, 170, 0, -2, 0],
  [OFF + 9.0, X3, 0, 200, 0, 4, 0],
  [OFF + 12.3, X3 + 40, 0, 150, 0, -2, 0],
  [OFF + 12.7, X4, 0, 190, 0, 4, 0],
  [OFF + 14.8, X4 + 30, 0, 150, 0, -2, 0],
  [OFF + 15.15, X5, 0, 230, 0, 3, 0],
  [OFF + 19.4, X5, 0, 160, 0, 0, 0],
];
const cam = track(K);
// Лента идёт вбок: смаз включаем и по x, а не только по z.
const camSpeed = (t: number) => Math.max(speedOf(cam)(t), Math.abs(cam(t + 1 / 120).x - cam(t - 1 / 120).x) * 60);

// Доска задачи: 880 → садится (615) на место доски в снимке экрана тренировки.
const Puzzle: React.FC = () => {
  const t = useT();
  const sit = interpolate(t, [OFF + 2.9, OFF + 3.5], [0, 1], { ...clamp, easing: easeOut });
  const size = 880 - sit * (880 - 615);
  const panel = interpolate(t, [OFF + 3.3, OFF + 3.6], [0, 1], clamp);
  const n = Math.ceil(COUNT + 3 - t);
  const tick = (COUNT + 3 - t) % 1;
  const inCount = t >= COUNT && t < COUNT + 3;
  const ring = interpolate(t, [COUNT, COUNT + 3], [1, 0], clamp);
  const eval_ = useSpring(REVEAL + 0.4);
  return (
    <>
      <Obj z={0} y={-830} dof={0} fog={false} style={{ opacity: interpolate(t, [OFF + 2.7, OFF + 2.9], [1, 0], clamp) }}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 20 }}>
          <KLine words={ph(0)} size={140} />
          <KLine words={ph(1)} size={84} color={() => C.amber} />
        </div>
      </Obj>
      <Obj z={0} y={-830} dof={0} fog={false} style={{ opacity: interpolate(t, [OFF + 2.7, OFF + 2.9], [0, 1], clamp) }}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 18 }}>
          <KLine words={ph(3).slice(0, 2)} size={100} />
          <KLine words={ph(3).slice(2)} size={100} color={(_, i) => (i === 1 ? C.felt : C.text)} />
        </div>
      </Obj>
      <Obj z={-10} y={-100 + 101 * 0} dof={0.2} fog={false} style={{ opacity: panel }}>
        <Panel src="shots/zh-train.png" w={820} h={1180} top={615} />
      </Obj>
      <Obj z={0} x={26 * sit} y={-120 + sit * (101 - 100 + 120 - 120 + 20)} dof={0} fog={false} style={{ opacity: 1 - interpolate(t, [OFF + 3.55, OFF + 3.7], [0, 1], clamp) }}>
        <div style={{ position: "relative" }}>
          <Board
            size={size}
            fen={POS[0].fen}
            moves={[{ san: "b4", at: REVEAL + 0.05 }]}
            arrows={[{ from: "b3", to: "b4", color: C.felt, at: REVEAL }]}
            rings={[{ sq: "b4", color: C.felt, at: REVEAL + 0.25 }]}
          />
          <div style={{ position: "absolute", inset: -10, borderRadius: 22, border: `10px solid ${C.amber}`, opacity: inCount ? 0.35 + 0.65 * ring : 0, clipPath: `inset(0 ${(1 - ring) * 100}% 0 0)` }} />
        </div>
      </Obj>
      {inCount && (
        <Obj z={120} x={330} y={-560} dof={0} fog={false}>
          <div style={{ width: 230, height: 230, borderRadius: 999, background: C.amber, display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 30px 80px rgba(0,0,0,0.6)", scale: String(1 + Math.max(0, tick - 0.75) * 1.2) }}>
            <span style={{ fontFamily, fontWeight: 800, fontSize: 170, color: "#1b1406", lineHeight: 1 }}>{n}</span>
          </div>
        </Obj>
      )}
      <Obj z={120} x={0} y={470} dof={0} fog={false} style={{ opacity: interpolate(t, [OFF + 2.7, OFF + 2.9], [1, 0], clamp) }}>
        <div style={{ display: "flex", alignItems: "center", gap: 30 }}>
          <KLine words={ph(2)} size={74} color={(_, i) => (i === 0 ? C.felt : C.text)} />
        </div>
      </Obj>
      <Obj z={140} x={360} y={-330} dof={0} fog={false} style={{ opacity: t < OFF + 2.8 ? eval_ : 0 }}>
        <div style={{ padding: "16px 30px", borderRadius: 20, background: "#f2f1ee", color: "#121316", fontFamily, fontWeight: 800, fontSize: 64, scale: String(0.6 + 0.4 * eval_) }}>+6,3</div>
      </Obj>
    </>
  );
};

// Колода: настоящие позиции веером, за ними — стопка «рубашек», счётчик до 358.
const Deck: React.FC = () => {
  const t = useT();
  const count = Math.round(interpolate(t, [DECK - 0.1, DECK + 0.9], [0, 358], { ...clamp, easing: easeOut }));
  const fan = interpolate(t, [OFF + 5.5, OFF + 6.4], [0, 1], { ...clamp, easing: easeOut });
  return (
    <>
      <Obj z={0} x={X2} y={-800} dof={0} fog={false}>
        <KLine words={ph(4).slice(0, 3)} size={96} color={(_, i) => (i < 2 ? C.felt : C.text)} />
      </Obj>
      <Obj z={40} x={X2} y={-560} dof={0} fog={false}>
        <div style={{ display: "flex", alignItems: "baseline", gap: 30, opacity: t >= DECK - 0.1 ? 1 : 0 }}>
          <span style={{ fontFamily, fontWeight: 800, fontSize: 240, color: C.text, lineHeight: 1, letterSpacing: -6 }}>{count}</span>
          <KLine words={ph(4).slice(4)} size={96} />
        </div>
      </Obj>
      {Array.from({ length: 14 }, (_, i) => (
        <Obj key={`b${i}`} z={-260 - i * 22} x={X2 + 8 * i} y={250 - i * 6} rz={-4 + i * 0.6} dof={0} fog={false} style={{ opacity: fan }}>
          <div style={{ width: 440, height: 440, borderRadius: 26, background: C.sheet, border: `2px solid ${C.line}`, boxShadow: "0 20px 50px rgba(0,0,0,0.6)" }} />
        </Obj>
      ))}
      {POS.map((p, i) => {
        const k = i - (POS.length - 1) / 2;
        const lag = interpolate(t, [OFF + 5.5 + i * 0.07, OFF + 6.2 + i * 0.07], [0, 1], { ...clamp, easing: easeOut });
        return (
          <Obj key={i} z={-40 + i * 12} x={X2 + 60 + k * 120 * lag} y={260 + Math.abs(k) * 30 * lag - (1 - lag) * 900} rz={k * 9 * lag} dof={0} fog={false} style={{ opacity: lag }}>
            <div style={{ padding: 14, borderRadius: 26, background: C.sheet, border: `2px solid ${C.line}` }}>
              <Board size={400} fen={p.fen} orientation={p.color} />
              <div style={{ fontFamily, fontSize: 26, fontWeight: 600, color: C.muted, marginTop: 10 }}>{p.head.split(" · ").slice(0, 3).join(" · ")}</div>
            </div>
          </Obj>
        );
      })}
    </>
  );
};

// Полоса сессии из 12 делений, как в приложении; «≈ 12 минут».
const Session: React.FC = () => {
  const t = useT();
  const minutes = useSpring(MIN, { damping: 9, stiffness: 200 });
  return (
    <>
      <Obj z={0} x={X3} y={-640} dof={0} fog={false}>
        <KLine words={ph(5).slice(0, 2)} size={100} />
      </Obj>
      <Obj z={40} x={X3} y={-330} dof={0} fog={false}>
        <div style={{ display: "flex", alignItems: "baseline", gap: 28 }}>
          <KLine words={ph(5).slice(2)} size={190} color={(_, i) => (i === 0 ? C.felt : C.text)} sizeOf={(_, i) => (i === 0 ? 260 : 96)} />
        </div>
      </Obj>
      <Obj z={0} x={X3} y={60} dof={0} fog={false}>
        <div style={{ display: "flex", gap: 14 }}>
          {Array.from({ length: 12 }, (_, i) => {
            const on = interpolate(t, [TWELVE + i * 0.08, TWELVE + i * 0.08 + 0.12], [0, 1], clamp);
            return <div key={i} style={{ width: 62, height: 26, borderRadius: 13, background: on ? C.felt : C.line, scale: `1 ${1 + on * 0.25}`, boxShadow: on ? `0 0 24px ${C.felt}88` : undefined }} />;
          })}
        </div>
      </Obj>
      <Obj z={60} x={X3} y={420} dof={0} fog={false}>
        <div style={{ display: "flex", alignItems: "center", gap: 30, padding: "34px 60px", borderRadius: 40, background: C.sheet, border: `2px solid ${C.line}`, opacity: t >= MIN - 0.05 ? 1 : 0, scale: String(0.7 + 0.3 * minutes) }}>
          <span style={{ fontFamily, fontWeight: 800, fontSize: 130, color: C.amber, lineHeight: 1 }}>≈ 12</span>
          <span style={{ fontFamily, fontWeight: 700, fontSize: 80, color: C.text }}>минут</span>
        </div>
      </Obj>
    </>
  );
};

// «Ошибся — завтра она вернётся»: карточка из колонки «Сегодня» перелетает в «Завтра».
const Tomorrow: React.FC = () => {
  const t = useT();
  const hop = interpolate(t, [TOMORROW, TOMORROW + 0.7], [0, 1], { ...clamp, easing: easeOut });
  const wrong = useSpring(WRONG + 0.1, { damping: 10, stiffness: 200 });
  const col = (label: string, x: number, hi: boolean) => (
    <Obj z={-40} x={X4 + x} y={150} dof={0} fog={false}>
      <div style={{ width: 430, height: 720, borderRadius: 34, background: C.sheet, border: `2px solid ${hi ? C.felt : C.line}`, display: "flex", justifyContent: "center", paddingTop: 30 }}>
        <span style={{ fontFamily, fontWeight: 700, fontSize: 56, color: hi ? C.felt : C.muted }}>{label}</span>
      </div>
    </Obj>
  );
  return (
    <>
      <Obj z={0} x={X4} y={-700} dof={0} fog={false}>
        <KLine words={ph(7).slice(0, 2)} size={96} color={(_, i) => (i === 0 ? C.loss : C.text)} />
      </Obj>
      <Obj z={0} x={X4} y={-580} dof={0} fog={false}>
        <KLine words={ph(7).slice(2)} size={96} />
      </Obj>
      {col("Сегодня", -240, false)}
      {col("Завтра", 240, hop > 0.6)}
      <Obj z={60 + Math.sin(hop * Math.PI) * 260} x={X4 - 240 + hop * 480} y={200 - Math.sin(hop * Math.PI) * 200} rz={-6 + hop * 12} dof={0} fog={false}>
        <div style={{ position: "relative", padding: 12, borderRadius: 22, background: C.bg, border: `4px solid ${hop > 0.9 ? C.felt : C.loss}` }}>
          <Board size={340} fen={POS[1].fen} />
          <div style={{ position: "absolute", right: -26, top: -26, width: 76, height: 76, borderRadius: 40, background: hop > 0.9 ? C.felt : C.loss, color: "#fff", fontFamily, fontWeight: 800, fontSize: 50, display: "flex", alignItems: "center", justifyContent: "center", scale: String(wrong) }}>{hop > 0.9 ? "↻" : "✕"}</div>
        </div>
      </Obj>
    </>
  );
};

const Outro: React.FC = () => {
  const t = useT();
  const cta = useSpring(FINAL + 2.3);
  return (
    <>
      <Obj z={0} x={X5} y={-420} dof={0} fog={false}>
        <KLine words={ph(8).slice(0, 3)} size={96} color={(_, i) => (i === 1 ? C.felt : C.text)} />
      </Obj>
      <Obj z={0} x={X5} y={-270} dof={0} fog={false}>
        <KLine words={ph(8).slice(3)} size={96} color={() => C.muted} />
      </Obj>
      <Obj z={0} x={X5} y={60} dof={0} fog={false}>
        <div style={{ display: "flex", alignItems: "center", gap: 26, opacity: interpolate(t, [FINAL + 1.8, FINAL + 2.1], [0, 1], clamp) }}>
          <Logo size={50} />
          <span style={{ fontFamily, fontSize: 80, fontWeight: 800, color: C.text }}>Chess Prep</span>
        </div>
      </Obj>
      <Obj z={0} x={X5} y={300} dof={0} fog={false}>
        <div style={{ padding: "28px 60px", borderRadius: 999, background: C.felt, color: "#0e1a14", fontFamily, fontSize: 58, fontWeight: 800, opacity: t >= FINAL + 2.3 ? 1 : 0, scale: String(0.6 + 0.4 * cta) }}>Ссылка в профиле</div>
      </Obj>
    </>
  );
};

const World: React.FC = () => (
  <Stage camera={cam}>
    <Puzzle />
    <Deck />
    <Session />
    <Tomorrow />
    <Outro />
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

type Hit = [number, string, number];
const HITS: Hit[] = [
  [0.02, "hit", 0.7],
  ...[0, 1, 2].map((i): Hit => [COUNT + i, "tick", 0.9]),
  [REVEAL, "mouse-click", 0.8],
  [REVEAL + 0.1, "ding", 0.5],
  [OFF + 2.9, "whoosh", 0.5],
  [OFF + 3.5, "switch", 0.6],
  [OFF + 5.3, "whoosh", 0.7],
  ...Array.from({ length: 6 }, (_, i): Hit => [OFF + 5.55 + i * 0.07, "whip", 0.25]),
  [DECK, "hit", 0.6],
  [OFF + 8.9, "whoosh", 0.7],
  ...Array.from({ length: 12 }, (_, i): Hit => [TWELVE + i * 0.08, "tick", 0.3]),
  [MIN, "hit", 0.6],
  [OFF + 12.6, "whoosh", 0.7],
  [WRONG + 0.1, "hit", 0.5],
  [TOMORROW, "whip", 0.5],
  [TOMORROW + 0.7, "ding", 0.4],
  [OFF + 15.05, "whoosh", 0.7],
  [FINAL + 2.3, "ding", 0.45],
];

export const ReelZh: React.FC = () => (
  <AbsoluteFill style={{ background: `radial-gradient(ellipse at 50% 35%, #1d1b16 0%, ${C.bg} 65%)` }}>
    <Blurred />
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, transparent 55%, rgba(0,0,0,0.55) 100%)" }} />
    <Audio src={staticFile("voice-zh1.mp3")} />
    <Sequence from={Math.round(OFF * 30)} layout="none">
      <Audio src={staticFile("voice-zh2.mp3")} />
    </Sequence>
    {HITS.map(([sec, file, volume], i) => (
      <Sequence key={i} from={Math.round(sec * 30)} layout="none">
        <Audio src={staticFile(`sfx/${file}.wav`)} volume={volume * 0.8} />
      </Sequence>
    ))}
  </AbsoluteFill>
);
