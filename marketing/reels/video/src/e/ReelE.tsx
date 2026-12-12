import { Audio } from "@remotion/media";
import { CameraMotionBlur } from "@remotion/motion-blur";
import { AbsoluteFill, interpolate, Sequence, staticFile } from "remotion";
import { C, fontFamily } from "../theme";
import { type Key, speedOf, track } from "../v2/camera";
import { KLine } from "../v2/Kinetic";
import { Obj, Stage } from "../v2/World";
import { Board } from "../g/Board";
import { Cursor } from "../kit/Cursor";
import { Logo, Panel } from "../kit/Panel";
import { clamp, easeOut, useSpring, useT } from "../kit/motion";
import { ph, wAt } from "./time";

// Ролик Е «Привычка в дебюте» (vizavi_motion). Язык — повтор: шесть одинаковых досок сеткой,
// все играют ваш ход h6 (за 14 дней — 6 раз из 6), сетка схлопывается в одну доску, где ход
// откатывается и показан лучший ♘f6; затем 43% против 57% и настоящие экраны «Дебюты» и «Тренировка».
const LINE = "e4 e5 Nf3 Nc6 Bc4".split(" ");
const H6 = wAt(0, 3) - 0.1;
const SIX = wAt(1, 0);
const BETTER = wAt(2, 1);
const NF6 = wAt(2, 3);
const P43 = wAt(3, 3);
const P57 = wAt(3, 5);
const HABIT = wAt(4, 4);
const CURE = wAt(5, 1);
const S2 = -1800;
const S3 = -3600;
const BOARD = 410;

const K: Key[] = [
  [0, 0, -60, 700, 14, 0, -4],
  [1.2, 0, 0, 260, 8, 0, -2],
  [3.7, 0, 0, 170, 4, 0, 0],
  [5.9, 0, 0, 150, 0, 0, 0],
  [6.2, 0, 0, S2 + 360, 0, -4, 0],
  [10.0, 0, 0, S2 + 150, 0, 2, 0],
  [10.35, 0, 0, S3 + 380, 0, 5, 0],
  [12.4, 0, 0, S3 + 160, 0, 0, 0],
  [15, 0, 0, S3 + 150, 0, 0, 0],
];
const cam = track(K);
const camSpeed = speedOf(cam);

const Grid: React.FC = () => {
  const t = useT();
  const merge = interpolate(t, [BETTER - 0.25, BETTER + 0.2], [0, 1], { ...clamp, easing: easeOut });
  return (
    <>
      {Array.from({ length: 6 }, (_, i) => {
        const col = i % 2;
        const row = Math.floor(i / 2);
        const pop = interpolate(t, [0.05 + i * 0.07, 0.25 + i * 0.07], [0, 1], { ...clamp, easing: easeOut });
        const x = (col - 0.5) * 450;
        const y = (row - 1) * 450 + 130;
        const center = i === 2;
        const stamp = interpolate(t, [SIX + 0.2 + i * 0.2, SIX + 0.32 + i * 0.2], [0, 1], clamp);
        const size = center ? BOARD + merge * (880 - BOARD) : BOARD;
        const bx = center ? x * (1 - merge) : x * (1 + merge * 2.5);
        const by = center ? y * (1 - merge) + merge * 60 : y * (1 + merge * 2.5);
        return (
          <Obj key={i} x={bx} y={by} z={center ? merge * 40 : -merge * 600} dof={0} fog={false} style={{ opacity: center ? 1 : pop * (1 - merge) }}>
            <div style={{ position: "relative", scale: String(0.6 + 0.4 * pop) }}>
              <Board
                size={size}
                orientation="black"
                start={LINE}
                moves={center && t >= BETTER ? [{ san: "Nf6", at: NF6 }] : [{ san: "h6", at: H6 + i * 0.05 }]}
                rings={center ? [] : [{ sq: "h6", color: C.loss, at: H6 + 0.2 + i * 0.05 }]}
                arrows={center ? (t < BETTER ? [{ from: "h7", to: "h6", color: C.loss, at: H6 }] : [{ from: "g8", to: "f6", color: C.felt, at: wAt(2, 2) }]) : []}
              />
              {(!center || t < BETTER - 0.25) && (
                <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", opacity: stamp, scale: String(1.8 - 0.8 * stamp) }}>
                  <span style={{ fontFamily, fontWeight: 800, fontSize: 200, color: C.loss, textShadow: "0 0 30px rgba(0,0,0,0.8)" }}>✕</span>
                </div>
              )}
            </div>
          </Obj>
        );
      })}
    </>
  );
};

const Texts: React.FC = () => {
  const t = useT();
  const h6 = useSpring(H6 + 0.1, { damping: 8, stiffness: 220 });
  const out0 = interpolate(t, [2.0, 2.1], [1, 0], clamp);
  const out1 = interpolate(t, [3.85, 3.95], [1, 0], clamp);
  return (
    <>
      <Obj z={60} y={-760} dof={0} fog={false} style={{ opacity: out0 }}>
        <KLine words={ph(0).slice(0, 3)} size={110} />
      </Obj>
      <Obj z={160} x={0} y={60} dof={0} fog={false} style={{ opacity: interpolate(t, [1.85, 2.0], [1, 0], clamp) }}>
        <div style={{ fontFamily, fontWeight: 800, fontSize: 420, textShadow: "0 20px 60px rgba(0,0,0,0.9)", lineHeight: 1, color: C.loss, opacity: t >= H6 + 0.1 ? 1 : 0, scale: String(1 + (1 - h6) * 0.8), letterSpacing: -8 }}>h6</div>
      </Obj>
      <Obj z={60} y={-760} dof={0} fog={false} style={{ opacity: out1 }}>
        <KLine words={ph(1)} size={130} color={(_, i) => (i === 0 || i === 3 ? C.loss : C.text)} />
      </Obj>
      <Obj z={60} y={-720} dof={0} fog={false}>
        <KLine words={ph(2)} size={120} color={(_, i) => (i === 3 ? C.felt : C.text)} />
      </Obj>
    </>
  );
};

const Bars: React.FC = () => {
  const t = useT();
  const a = interpolate(t, [P43 - 0.1, P43 + 0.4], [0, 0.43], { ...clamp, easing: easeOut });
  const b = interpolate(t, [P57 - 0.1, P57 + 0.4], [0, 0.57], { ...clamp, easing: easeOut });
  const bar = (v: number, color: string, label: string, at: number) => (
    <div style={{ opacity: interpolate(t, [6.3, 6.5], [0, 1], clamp) }}>
      <div style={{ fontFamily, fontSize: 52, fontWeight: 600, color: C.muted, marginBottom: 18 }}>{label}</div>
      <div style={{ position: "relative", width: 920, height: 150, borderRadius: 24, background: C.sheet, border: `2px solid ${C.line}` }}>
        <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 920 * v, borderRadius: 24, background: color, boxShadow: `0 0 50px ${color}66` }} />
        <span style={{ position: "absolute", right: 30, top: 10, fontFamily, fontWeight: 800, fontSize: 120, lineHeight: 1.05, color: t >= at - 0.1 ? C.text : "transparent" }}>{Math.round(v * 100)}%</span>
      </div>
    </div>
  );
  return (
    <>
      <Obj z={S2} y={-560} dof={0} fog={false}>
        <KLine words={ph(3).slice(0, 3)} size={104} />
      </Obj>
      <Obj z={S2} y={-20} dof={0} fog={false}>
        <div style={{ width: 920, display: "flex", flexDirection: "column", gap: 90 }}>
          {bar(a, C.loss, "Итальянская партия, вы чёрными", P43)}
          {bar(b, C.felt, "обычно чёрными", P57)}
        </div>
      </Obj>

    </>
  );
};

const Screens: React.FC = () => {
  const t = useT();
  const swap = useSpring(CURE - 0.3, { damping: 15, stiffness: 120 });
  const cta = useSpring(CURE + 1.0);
  return (
    <>
      <Obj z={S3} y={-760} dof={0} fog={false} style={{ opacity: 1 - swap }}>
        <KLine words={ph(4).slice(0, 3)} size={96} />
      </Obj>
      <Obj z={S3} y={-650} dof={0} fog={false} style={{ opacity: 1 - swap }}>
        <KLine words={ph(4).slice(3)} size={96} color={(_, i) => (i === 1 ? C.loss : C.text)} />
      </Obj>
      <Obj z={S3 - swap * 500} x={-swap * 420} y={200} ry={swap * 25} dof={0.3} fog={false} style={{ opacity: 1 - swap * 0.7 }}>
        <Panel src="shots/e-openings.png" w={820} h={1000} top={471} />
      </Obj>
      <Obj z={S3 + (1 - swap) * -700} x={(1 - swap) * 500} y={120} ry={(1 - swap) * -30} dof={0.3} fog={false} style={{ opacity: swap }}>
        <Panel src="shots/e-train.png" w={820} h={1100} top={615} />
      </Obj>
      <Obj z={S3} y={-760} dof={0} fog={false} style={{ opacity: swap }}>
        <KLine words={ph(5)} size={110} color={(_, i) => (i === 1 ? C.felt : C.text)} />
      </Obj>
      <Obj z={S3 + 120} y={760} dof={0} fog={false}>
        <div style={{ display: "flex", alignItems: "center", gap: 26, padding: "24px 48px", borderRadius: 999, background: C.felt, opacity: t >= CURE + 1.0 ? 1 : 0, scale: String(0.6 + 0.4 * cta) }}>
          <Logo size={34} />
          <span style={{ fontFamily, fontSize: 54, fontWeight: 800, color: "#0e1a14" }}>Ссылка в профиле</span>
        </div>
      </Obj>
    </>
  );
};

const World: React.FC = () => (
  <Stage camera={cam}>
    <Grid />
    <Texts />
    <Bars />
    <Screens />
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
  ...Array.from({ length: 6 }, (_, i): Hit => [0.05 + i * 0.07, "tick", 0.35]),
  [H6, "mouse-click", 0.6],
  [H6 + 0.1, "hit", 1],
  ...Array.from({ length: 5 }, (_, i): Hit => [SIX + 0.2 + i * 0.2, "hit", 0.45]),
  [BETTER - 0.25, "whoosh", 0.6],
  [NF6, "mouse-click", 0.7],
  [NF6 + 0.05, "ding", 0.35],
  [6.0, "whoosh", 0.7],
  [P43, "hit", 0.7],
  [P57, "hit", 0.7],
  [10.15, "whoosh", 0.7],
  [HABIT, "mouse-click", 0.7],
  [CURE - 0.3, "whip", 0.5],
  [CURE + 1.0, "ding", 0.45],
];

export const ReelE: React.FC = () => (
  <AbsoluteFill style={{ background: `linear-gradient(160deg, #1b1714 0%, ${C.bg} 55%, #121a17 100%)` }}>
    <Blurred />
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, transparent 55%, rgba(0,0,0,0.6) 100%)" }} />
    <Cursor from={10.9} to={12.3} path={[[10.9, 1000, 1700], [11.7, 423, 1399], [12.3, 423, 1399]]} clicks={[HABIT]} />
    <Audio src={staticFile("voice-e.mp3")} />
    {HITS.map(([sec, file, volume], i) => (
      <Sequence key={i} from={Math.round(sec * 30)} layout="none">
        <Audio src={staticFile(`sfx/${file}.wav`)} volume={volume * 0.8} />
      </Sequence>
    ))}
  </AbsoluteFill>
);
