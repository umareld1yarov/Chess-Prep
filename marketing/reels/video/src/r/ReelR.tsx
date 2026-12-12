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

// Ролик С «Чек за неделю» (vizavi_motion). Язык — кассовый чек: из щели принтера внизу
// ползёт термобумага, строки печатаются под голос (цифры — «Итоги недели» 6–12 дек.,
// рапид и блиц вместе, прогресс — рапид), в конце красный штамп «УПУЩЕНО»; чек отрывается
// и улетает, за ним — план на следующую неделю.
const MONO = "'Consolas', 'Courier New', monospace";
const INK = "#22201c";
const PAPER = "#f3efe6";
const LH = 66;
const TEAR = wAt(8, 0) + 0.05;
const STAMP = wAt(7, 1);
const Z2 = -2200;

type Row = { at: number; left: string; right: string; color?: string; big?: boolean; rule?: boolean };
const ROWS: Row[] = [
  { at: wAt(1, 0), left: "Партий", right: "61" },
  { at: wAt(2, 0), left: "Победы", right: "34", color: "#1f7a4d" },
  { at: wAt(2, 0) + 0.35, left: "Ничьи", right: "1" },
  { at: wAt(2, 2), left: "Поражения", right: "26", color: "#b3261e" },
  { at: 6.6, left: "", right: "", rule: true },
  { at: wAt(3, 0), left: "Зевки/100, рапид", right: "6,7" },
  { at: wAt(3, 3), left: "  за неделю", right: "−36%", color: "#1f7a4d" },
  { at: 9.1, left: "Рейтинг, рапид", right: "1295→1304" },
  { at: 9.6, left: "", right: "", rule: true },
  { at: wAt(4, 1), left: "Ошибки соперника", right: "219" },
  { at: wAt(4, 2), left: "  наказаны", right: "122" },
  { at: wAt(5, 2), left: "  НЕ НАКАЗАНЫ", right: "97", color: "#b3261e" },
  { at: wAt(6, 1), left: "Был выигрыш, но", right: "", color: "#b3261e" },
  { at: wAt(6, 2), left: "  не довёл", right: "12", color: "#b3261e", big: true },
];
const HEAD = 300;
const reveal = (t: number, at: number) => interpolate(t, [at, at + 0.18], [0, 1], { ...clamp, easing: easeOut });
const paperH = (t: number) => HEAD * reveal(t, 0.15) + ROWS.reduce((s, r) => s + (r.big ? LH * 1.5 : LH) * reveal(t, r.at), 0) + 60 * reveal(t, 15.4);

const K: Key[] = [
  [0, 0, 520, 210, -6, 10, 0],
  [1.0, 0, 440, 170, -3, 0, 0],
  [6.8, 0, 330, 180, 0, -4, 0],
  [12.8, 0, 190, 200, 0, 3, 0],
  [15.4, 0, 170, 220, 0, 0, 0],
  [16.25, 0, -120, 640, 0, 0, 0],
  [TEAR + 0.2, 0, -160, 600, 0, 0, 0],
  [TEAR + 0.75, 0, 0, Z2 + 320, 0, 0, 0],
  [23.3, 0, 0, Z2 + 210, 0, 0, 0],
];
const cam = track(K);
const camSpeed = speedOf(cam);

const Printer: React.FC = () => (
  <Obj z={30} y={700} dof={0} fog={false}>
    <div style={{ width: 960, height: 240, borderRadius: 40, background: "#2b2a27", border: `3px solid ${C.line}`, boxShadow: "0 50px 120px rgba(0,0,0,0.8)", display: "flex", flexDirection: "column", alignItems: "center", paddingTop: 26 }}>
      <div style={{ width: 860, height: 22, borderRadius: 11, background: "#0d0d0c" }} />
      <div style={{ marginTop: 50, display: "flex", gap: 18, alignItems: "center" }}>
        <Logo size={26} />
        <span style={{ fontFamily, fontWeight: 800, fontSize: 40, color: C.muted, letterSpacing: 6 }}>CHESS PREP</span>
      </div>
    </div>
  </Obj>
);

const Receipt: React.FC = () => {
  const t = useT();
  const h = paperH(t);
  const off = interpolate(t, [TEAR, TEAR + 0.6], [0, 1], { ...clamp, easing: (x) => x * x });
  const stamp = useSpring(STAMP, { damping: 8, stiffness: 260 });
  const zig = Array.from({ length: 25 }, (_, i) => `${(i / 24) * 100}% ${i % 2 ? 0 : 14}px`).join(", ");
  return (
    <Obj z={-40 * off} y={-200 - 1600 * off} rz={-30 * off} rx={-20 * off} dof={0} fog={false}>
      <div style={{ height: 2200, display: "flex", flexDirection: "column", justifyContent: "flex-end", alignItems: "center", translate: "0 -300px" }}>
        <div style={{ position: "relative", width: 780, height: h, overflow: "hidden", background: PAPER, clipPath: `polygon(${zig}, 100% 100%, 0 100%)`, boxShadow: "0 30px 80px rgba(0,0,0,0.6)" }}>
          <div style={{ position: "absolute", left: 0, right: 0, top: 0, padding: "40px 54px 0", fontFamily: MONO, color: INK }}>
            <div style={{ textAlign: "center", fontSize: 52, fontWeight: 700, letterSpacing: 4 }}>ЧЕК · НЕДЕЛЯ</div>
            <div style={{ textAlign: "center", fontSize: 38, marginTop: 10 }}>6–12 декабря</div>
            <div style={{ textAlign: "center", fontSize: 30, marginTop: 6, opacity: 0.6 }}>рапид + блиц · Chess.com</div>
            <div style={{ borderTop: `4px dashed ${INK}`, margin: "34px 0 6px", opacity: 0.5 }} />
            {ROWS.map((r, i) => {
              const p = reveal(t, r.at);
              if (r.rule) return <div key={i} style={{ borderTop: `4px dashed ${INK}`, margin: `${LH / 2 - 2}px 0 ${LH / 2 - 2}px`, opacity: 0.5 * p }} />;
              return (
                <div key={i} style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", height: r.big ? LH * 1.5 : LH, fontSize: r.big ? 64 : 42, fontWeight: r.big ? 800 : 600, color: r.color ?? INK, opacity: p }}>
                  <span>{r.left}</span>
                  <span>{r.right}</span>
                </div>
              );
            })}
          </div>
          {t >= STAMP && (
            <div style={{ position: "absolute", left: 250, bottom: 26, padding: "6px 22px", border: "7px solid #c62828", borderRadius: 14, color: "#c62828", fontFamily, fontWeight: 900, fontSize: 58, letterSpacing: 6, rotate: "-12deg", scale: String(2 - stamp), opacity: 0.85 }}>УПУЩЕНО</div>
          )}
        </div>
      </div>
    </Obj>
  );
};

const Plan: React.FC = () => {
  const t = useT();
  const cta = useSpring(21.3);
  const fade = interpolate(t, [20.9, 21.2], [1, 0.3], clamp);
  const hi = interpolate(t, [wAt(9, 2), wAt(9, 2) + 0.3], [0, 1], clamp);
  return (
    <>
      <Obj z={Z2} y={150} dof={0.2} fog={false} style={{ opacity: fade }}>
        <Panel src="shots/r-plan.png" w={860} h={1395} style={{ border: `3px solid ${hi > 0 ? C.felt : C.line}` }} />
      </Obj>
      <Obj z={Z2 + 80} y={160} dof={0} fog={false}>
        <div style={{ display: "flex", alignItems: "center", gap: 26, opacity: interpolate(t, [20.95, 21.25], [0, 1], clamp) }}>
          <Logo size={54} />
          <span style={{ fontFamily, fontSize: 92, fontWeight: 800, color: C.text, textShadow: "0 8px 30px rgba(0,0,0,0.9)" }}>Chess Prep</span>
        </div>
      </Obj>
      <Obj z={Z2 + 80} y={430} dof={0} fog={false}>
        <div style={{ padding: "28px 60px", borderRadius: 999, background: C.felt, color: "#0e1a14", fontFamily, fontSize: 58, fontWeight: 800, opacity: t >= 21.3 ? 1 : 0, scale: String(0.6 + 0.4 * cta) }}>Ссылка в профиле</div>
      </Obj>
    </>
  );
};

const World: React.FC = () => (
  <Stage camera={cam}>
    <Receipt />
    <Printer />
    <Plan />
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
    <Line top={110} from={0} to={2.3}>
      <KLine words={ph(0).slice(0, 2)} size={110} color={(_, i) => (i === 1 ? C.amber : C.text)} />
    </Line>
    <Line top={250} from={0.43} to={2.3}>
      <KLine words={ph(0).slice(2)} size={62} />
    </Line>
    <Line top={120} from={16.58} to={20.95}>
      <KLine words={ph(8).slice(0, 4)} size={64} color={(_, i) => (i < 2 ? C.felt : C.text)} />
    </Line>
    <Line top={205} from={18.28} to={20.95}>
      <KLine words={[...ph(8).slice(4), ...ph(9).slice(0, 3)]} size={64} color={(w) => (w.text.startsWith("план") ? C.felt : C.text)} />
    </Line>
  </>
);

type Hit = [number, string, number];
const HITS: Hit[] = [
  [0.05, "whoosh", 0.6],
  [0.15, "tick", 0.7],
  ...ROWS.filter((r) => !r.rule).map((r): Hit => [r.at, "tick", 0.45]),
  [STAMP, "hit", 0.9],
  [TEAR, "whip", 0.8],
  [TEAR + 0.3, "whoosh", 0.8],
  [wAt(9, 2), "switch", 0.5],
  [21.3, "ding", 0.45],
];

export const ReelR: React.FC = () => (
  <AbsoluteFill style={{ background: C.bg }}>
    <Blurred />
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, transparent 50%, rgba(0,0,0,0.6) 100%)" }} />
    <Texts />
    <Audio src={staticFile("voice-r.mp3")} />
    {HITS.map(([sec, file, volume], i) => (
      <Sequence key={i} from={Math.round(sec * 30)} layout="none">
        <Audio src={staticFile(`sfx/${file}.wav`)} volume={volume * 0.8} />
      </Sequence>
    ))}
  </AbsoluteFill>
);
