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
import { ph, wAt } from "./time";

// Ролик Л «Ловушка в дебюте» (vizavi_motion). Язык — опрос из сторис: «Берёшь? Да / Нет».
// Зритель «выбирает Да» — и за семь ходов получает мат (ловушка из разбора итальянской партии
// в «Дебютах»: 3…♘d4 4.♘xe5? ♕g5! … 7…♘f3#). Потом — настоящие экраны «Дебютов».
const START = "e4 e5 Nf3 Nc6 Bc4 Nd4".split(" ");
const BAIT = wAt(0, 1);
const ASK = wAt(1, 0);
const YES = 2.2;
const NXE5 = wAt(2, 0) + 0.05;
const QG5 = wAt(2, 4) - 0.1;
const RUSH = wAt(3, 0);
const STEP = 0.24;
const TAIL = ["Nxf7", "Qxg2", "Rf1", "Qxe4+", "Be2", "Nf3#"];
const MATE = RUSH + STEP * 5;
const S1 = -1800;
const S2 = -3600;
const S3 = -5400;
const TRAP = wAt(4, 0);
const PREP = wAt(5, 0);
const WHY = wAt(6, 0);
const PLAY = wAt(7, 0);

const K: Key[] = [
  [0, 0, 160, 300, 16, 0, 0],
  [1.4, 0, 80, 170, 10, 0, 0],
  [2.3, 0, 60, 150, 8, 0, 0],
  [4.6, 0, 0, 110, 4, 0, -2],
  [MATE, 0, 20, 90, 2, 0, 0],
  [7.0, 0, 0, 130, 0, 0, 0],
  [7.35, 0, 0, S1 + 250, 0, -6, 0],
  [9.15, 0, 0, S1 + 150, 0, 4, 0],
  [9.5, 0, 0, S2 + 260, 0, -5, 0],
  [15.2, 0, 60, S2 + 150, 0, 3, 0],
  [15.6, 0, 0, S3 + 280, 0, 0, 0],
  [19.0, 0, 0, S3 + 170, 0, 0, 0],
];
const cam = track(K);
const camSpeed = speedOf(cam);

const Trap: React.FC = () => {
  const t = useT();
  const shake = t > MATE && t < MATE + 0.35 ? Math.sin(t * 95) * 16 * (1 - (t - MATE) / 0.35) : 0;
  const stamp = useSpring(MATE + 0.05, { damping: 8, stiffness: 240 });
  const bait = t > BAIT - 0.1 && t < NXE5 ? 0.5 + 0.5 * Math.sin((t - BAIT) * 9) : 0;
  const cell = 940 / 8;
  const moves = [{ san: "Nxe5", at: NXE5 }, { san: "Qg5", at: QG5 }, ...TAIL.map((san, i) => ({ san, at: RUSH + i * STEP }))];
  return (
    <Obj z={0} x={shake} y={120} rx={14} dof={0} fog={false} style={{ opacity: interpolate(t, [7.05, 7.25], [1, 0], clamp) }}>
      <div style={{ position: "relative" }}>
        <Board
          size={940}
          start={START}
          moves={moves}
          arrows={
            t < RUSH
              ? [
                  { from: "g5", to: "g2", color: C.loss, at: QG5 + 0.35 },
                  { from: "g5", to: "e5", color: C.loss, at: QG5 + 0.5 },
                ]
              : []
          }
          rings={[{ sq: "e1", color: C.loss, at: MATE + 0.05 }]}
        />
        <div style={{ position: "absolute", left: 4 * cell, top: 3 * cell, width: cell, height: cell, borderRadius: 18, boxShadow: `0 0 0 8px ${C.amber}, 0 0 60px ${C.amber}`, opacity: bait }} />
        {t >= MATE + 0.05 && (
          <div style={{ position: "absolute", left: "50%", top: "50%", translate: "-50% -50%", padding: "20px 60px", borderRadius: 28, background: C.loss, color: "#fff", fontFamily, fontWeight: 800, fontSize: 150, scale: String(2.2 - 1.2 * stamp), rotate: "-6deg", boxShadow: "0 30px 80px rgba(0,0,0,0.6)" }}>МАТ</div>
        )}
      </div>
    </Obj>
  );
};

// Стикер-опрос как в сторис: «Берёшь пешку?» — «Да» выбирается.
const Poll: React.FC = () => {
  const t = useT();
  const pop = useSpring(ASK - 0.1, { damping: 11, stiffness: 220 });
  const pick = interpolate(t, [YES, YES + 0.25], [0, 1], { ...clamp, easing: easeOut });
  const out = interpolate(t, [NXE5 + 0.3, NXE5 + 0.5], [1, 0], clamp);
  if (t < ASK - 0.15 || out <= 0) return null;
  const opt = (label: string, share: number, chosen: boolean) => (
    <div style={{ position: "relative", flex: 1, height: 110, borderRadius: 24, background: "#ececec", overflow: "hidden", display: "flex", alignItems: "center", justifyContent: "center" }}>
      <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: `${share * pick * 100}%`, background: chosen ? C.felt : "#cfcfcf" }} />
      <span style={{ position: "relative", fontFamily, fontWeight: 800, fontSize: 58, color: "#141414" }}>{label}</span>
    </div>
  );
  return (
    <div style={{ position: "absolute", left: 140, right: 140, top: 1320, padding: "34px 34px 40px", borderRadius: 40, background: "#fff", boxShadow: "0 40px 100px rgba(0,0,0,0.6)", scale: String(pop), opacity: out, rotate: "-2deg" }}>
      <div style={{ fontFamily, fontWeight: 800, fontSize: 56, color: "#141414", textAlign: "center", marginBottom: 26 }}>Берёшь пешку e5?</div>
      <div style={{ display: "flex", gap: 20 }}>
        {opt("Да", 1, true)}
        {opt("Нет", 0, false)}
      </div>
    </div>
  );
};

const Card: React.FC = () => {
  const t = useT();
  const glow = interpolate(t, [wAt(4, 1), wAt(4, 1) + 0.3], [0, 1], clamp);
  return (
    <Obj z={S1} y={150} dof={0.2} fog={false}>
      <Panel src="shots/l-trap.png" w={760} h={1446} style={{ border: `3px solid ${glow > 0.5 ? C.amber : C.line}`, boxShadow: `0 60px 120px rgba(0,0,0,0.75), 0 0 ${70 * glow}px rgba(232,195,122,0.45)` }} />
    </Obj>
  );
};

const Guide: React.FC = () => {
  const t = useT();
  const tag = (label: string, at: number, x: number, y: number) => {
    const p = interpolate(t, [at - 0.1, at + 0.25], [0, 1], { ...clamp, easing: easeOut });
    return (
      <div style={{ position: "absolute", left: x, top: y, display: "flex", alignItems: "center", gap: 14, padding: "16px 28px", borderRadius: 999, background: C.felt, color: "#0e1a14", fontFamily, fontWeight: 800, fontSize: 46, opacity: p, scale: String(0.6 + 0.4 * p), boxShadow: "0 20px 50px rgba(0,0,0,0.6)" }}>
        ✓ {label}
      </div>
    );
  };
  return (
    <Obj z={S2} y={170} dof={0.2} fog={false}>
      <div style={{ position: "relative" }}>
        <Panel src="shots/l-italian.png" w={820} h={1300} top={340} />
        {tag("зачем ход", WHY, -40, 860)}
        {tag("какой план", wAt(6, 3), 360, 980)}
        {tag("где ловушки", wAt(6, 6), 60, 1100)}
      </div>
    </Obj>
  );
};

const Final: React.FC = () => {
  const t = useT();
  const cta = useSpring(PLAY + 1.4);
  return (
    <>
      <Obj z={S3 - 200} y={380} rx={10} dof={0.8} fog={false} style={{ opacity: 0.3 }}>
        <Panel src="shots/l-openings.png" w={820} h={1000} top={2230 - interpolate(t, [15.5, 19], [0, -260])} />
      </Obj>
      <Obj z={S3 + 60} y={330} dof={0} fog={false}>
        <div style={{ display: "flex", alignItems: "center", gap: 26, opacity: interpolate(t, [PLAY + 1.1, PLAY + 1.4], [0, 1], clamp) }}>
          <Logo size={50} />
          <span style={{ fontFamily, fontSize: 80, fontWeight: 800, color: C.text, textShadow: "0 8px 30px rgba(0,0,0,0.9)" }}>Chess Prep</span>
        </div>
      </Obj>
      <Obj z={S3 + 60} y={560} dof={0} fog={false}>
        <div style={{ padding: "28px 60px", borderRadius: 999, background: C.felt, color: "#0e1a14", fontFamily, fontSize: 58, fontWeight: 800, opacity: t >= PLAY + 1.4 ? 1 : 0, scale: String(0.6 + 0.4 * cta) }}>Ссылка в профиле</div>
      </Obj>
    </>
  );
};

const World: React.FC = () => (
  <Stage camera={cam}>
    <Trap />
    <Card />
    <Guide />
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
    <Line top={170} from={0} to={2.25}>
      <KLine words={ph(0)} size={120} color={(_, i) => (i === 1 ? C.amber : C.text)} />
    </Line>
    <Line top={300} from={ASK} to={2.25}>
      <KLine words={ph(1)} size={130} />
    </Line>
    <Line top={170} from={2.33} to={5.05}>
      <KLine words={ph(2).slice(0, 2)} size={100} />
    </Line>
    <Line top={290} from={3.2} to={5.05}>
      <KLine words={ph(2).slice(2)} size={84} color={(_, i) => (i === 4 ? C.loss : C.text)} />
    </Line>
    <Line top={190} from={5.1} to={7.1}>
      <KLine words={ph(3)} size={88} color={(_, i) => (i === 4 ? C.loss : C.text)} />
    </Line>
    <Line top={140} from={TRAP} to={9.2}>
      <KLine words={ph(4).slice(0, 2)} size={104} color={(_, i) => (i === 1 ? C.amber : C.text)} />
    </Line>
    <Line top={260} from={8.2} to={9.2}>
      <KLine words={ph(4).slice(2)} size={104} />
    </Line>
    <Line top={140} from={PREP} to={15.3}>
      <KLine words={ph(5).slice(0, 4)} size={62} color={(_, i) => (i < 2 ? C.felt : C.text)} />
    </Line>
    <Line top={240} from={10.9} to={15.3}>
      <KLine words={ph(5).slice(4)} size={66} />
    </Line>
    <Line top={360} from={PLAY} to={99}>
      <KLine words={ph(7).slice(0, 2)} size={120} />
    </Line>
    <Line top={510} from={PLAY} to={99}>
      <KLine words={ph(7).slice(2)} size={120} color={() => C.felt} />
    </Line>
  </>
);

type Hit = [number, string, number];
const HITS: Hit[] = [
  [0.02, "whoosh", 0.6],
  [BAIT, "ding", 0.35],
  [ASK - 0.1, "switch", 0.6],
  [YES, "mouse-click", 0.9],
  [NXE5, "mouse-click", 0.6],
  [QG5, "hit", 0.8],
  ...TAIL.map((_, i): Hit => [RUSH + i * STEP, i === 5 ? "hit" : "tick", i === 5 ? 1 : 0.5]),
  [MATE + 0.05, "whip", 0.6],
  [7.15, "whoosh", 0.8],
  [9.35, "whoosh", 0.8],
  [WHY, "switch", 0.5],
  [wAt(6, 3), "switch", 0.5],
  [wAt(6, 6), "switch", 0.5],
  [15.4, "whoosh", 0.8],
  [PLAY + 1.4, "ding", 0.45],
];

export const ReelL: React.FC = () => (
  <AbsoluteFill style={{ background: C.bg }}>
    <Blurred />
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, transparent 50%, rgba(0,0,0,0.6) 100%)" }} />
    <Texts />
    <Poll />
    <Audio src={staticFile("voice-l.mp3")} />
    {HITS.map(([sec, file, volume], i) => (
      <Sequence key={i} from={Math.round(sec * 30)} layout="none">
        <Audio src={staticFile(`sfx/${file}.wav`)} volume={volume * 0.8} />
      </Sequence>
    ))}
  </AbsoluteFill>
);
