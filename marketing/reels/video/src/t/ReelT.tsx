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
import { FEN_BEFORE, FEN_MATE, ph, wAt } from "./time";

// Ролик У «Переиграй с этого момента» (vizavi_motion). Язык — аркадный автомат: экран
// с растром, мигающий GAME OVER над матовой позицией, CONTINUE? с обратным отсчётом,
// «перемотка» с полосами помех к 37-му ходу (красная стрелка — сыгранный ♗g7, зелёная —
// ♕f5), затем настоящий экран «Переиграть с этого момента» и PLAYER 1 READY.
const PIX = "'Consolas', 'Courier New', monospace";
const CONT = wAt(2, 0);
const START = wAt(3, 2);
const REW = wAt(4, 0);
const LEVEL = 6.6;
const BAD = wAt(4, 7);
const Z2 = -2000;
const PAGE = wAt(5, 0) - 0.15;
const READY = wAt(7, 0);

const K: Key[] = [
  [0, 0, 0, 250, 0, 0, 0],
  [2.3, 0, -20, 200, 0, 0, 0],
  [5.2, 0, 0, 190, 0, 0, 0],
  [8.4, 0, 20, 170, 0, 0, 0],
  [PAGE + 0.45, 0, 0, Z2 + 300, 0, 0, 0],
  [14.0, 0, 30, Z2 + 200, 0, 4, 0],
  [18.2, 0, 0, Z2 + 170, 0, 0, 0],
];
const cam = track(K);
const camSpeed = speedOf(cam);

const Arcade: React.FC = () => {
  const t = useT();
  const before = t >= LEVEL;
  return (
    <Obj z={0} y={120} dof={0} fog={false} style={{ opacity: t < PAGE + 0.2 ? 1 : 0 }}>
      <div style={{ filter: t < REW ? `grayscale(${interpolate(t, [0.3, 1.2], [0, 0.7], clamp)}) brightness(0.8)` : undefined }}>
        {before ? (
          <Board
            size={820}
            fen={FEN_BEFORE}
            orientation="black"
            arrows={[
              { from: "f8", to: "g7", color: C.loss, at: BAD },
              { from: "b1", to: "f5", color: C.felt, at: BAD + 0.4 },
            ]}
            rings={[{ sq: "g7", color: C.loss, at: BAD }]}
          />
        ) : (
          <Board size={820} fen={FEN_MATE} orientation="black" rings={[{ sq: "h7", color: C.loss, at: 0.05 }]} arrows={[{ from: "g8", to: "h7", color: C.loss, at: 0.05 }]} />
        )}
      </div>
    </Obj>
  );
};

const Overlay: React.FC = () => {
  const t = useT();
  const blink = Math.floor(t * 4) % 2 === 0;
  const slam = useSpring(0.02, { damping: 9, stiffness: 260 });
  const n = Math.max(0, 9 - Math.floor((t - CONT) / 0.22));
  const start = useSpring(START, { damping: 9, stiffness: 240 });
  const lvl = useSpring(LEVEL, { damping: 10, stiffness: 220 });
  const ready = useSpring(READY, { damping: 9, stiffness: 240 });
  const big = (s: React.CSSProperties) => ({ fontFamily: PIX, fontWeight: 900, letterSpacing: 10, textAlign: "center" as const, textShadow: "0 0 30px currentColor, 0 10px 40px rgba(0,0,0,0.9)", ...s });
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {t < CONT && (
        <div style={{ position: "absolute", left: 0, right: 0, top: 820, display: "flex", justifyContent: "center", scale: String(2 - slam) }}>
          <div style={big({ fontSize: 150, color: "#ff4d4d", opacity: t < 0.6 || blink ? 1 : 0.25 })}>GAME OVER</div>
        </div>
      )}
      {t >= CONT && t < REW && (
        <div style={{ position: "absolute", left: 0, right: 0, top: 700, display: "flex", flexDirection: "column", alignItems: "center", gap: 30 }}>
          <div style={big({ fontSize: 120, color: C.amber })}>CONTINUE?</div>
          {t < START ? (
            <div style={big({ fontSize: 300, color: "#fff" })}>{n}</div>
          ) : (
            <div style={big({ fontSize: 92, color: "#5fe39a", scale: String(1.3 - 0.3 * start) })}>PRESS START</div>
          )}
        </div>
      )}
      {t >= LEVEL && t < PAGE && (
        <div style={{ position: "absolute", left: 0, right: 0, top: 1500, display: "flex", justifyContent: "center" }}>
          <div style={{ padding: "16px 40px", borderRadius: 14, background: "rgba(0,0,0,0.75)", border: `4px solid ${C.amber}`, scale: String(0.6 + 0.4 * lvl) }}>
            <span style={big({ fontSize: 60, color: C.amber, letterSpacing: 6 })}>УРОВЕНЬ: ХОД 37</span>
          </div>
        </div>
      )}
      {t >= READY && t < 16.5 && (
        <div style={{ position: "absolute", left: 0, right: 0, top: 820, display: "flex", justifyContent: "center", scale: String(1.6 - 0.6 * ready) }}>
          <div style={big({ fontSize: 88, color: "#5fe39a", opacity: blink ? 1 : 0.6 })}>PLAYER 1 READY</div>
        </div>
      )}
    </AbsoluteFill>
  );
};

/** Растр и помехи «перемотки» — экран аркадного автомата. */
const Crt: React.FC = () => {
  const t = useT();
  const glitch = interpolate(t, [REW, REW + 0.15, LEVEL - 0.2, LEVEL + 0.1], [0, 1, 1, 0], clamp);
  const crt = t < PAGE + 0.3 || t >= READY ? 1 : 0.25;
  const bands = Array.from({ length: 6 }, (_, i) => {
    const y = ((t * 1700 + i * 330) % 2100) - 100;
    return <div key={i} style={{ position: "absolute", left: 0, right: 0, top: y, height: 26 + (i % 3) * 18, background: "rgba(255,255,255,0.13)", transform: `translateX(${Math.sin(t * 40 + i) * 40}px)` }} />;
  });
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <AbsoluteFill style={{ opacity: 0.35 * crt, background: "repeating-linear-gradient(to bottom, rgba(0,0,0,0.55) 0px, rgba(0,0,0,0.55) 2px, transparent 2px, transparent 6px)" }} />
      <AbsoluteFill style={{ opacity: crt, boxShadow: "inset 0 0 260px rgba(0,0,0,0.95)", borderRadius: 60 }} />
      <AbsoluteFill style={{ opacity: glitch }}>{bands}</AbsoluteFill>
      {glitch > 0 && (
        <div style={{ position: "absolute", left: 60, top: 1700, fontFamily: PIX, fontWeight: 900, fontSize: 60, color: "#fff", opacity: glitch, textShadow: "0 0 20px #fff" }}>◀◀ 39 → 38 → 37</div>
      )}
    </AbsoluteFill>
  );
};

const Page: React.FC = () => {
  const t = useT();
  const opp = interpolate(t, [wAt(6, 3), wAt(6, 3) + 0.25], [0, 1], clamp);
  const clocks = interpolate(t, [wAt(6, 8), wAt(6, 8) + 0.25], [0, 1], clamp);
  const fade = interpolate(t, [READY - 0.1, READY + 0.2], [1, 0.3], clamp);
  return (
    <Obj z={Z2} y={180} dof={0.2} fog={false} style={{ opacity: fade }}>
      <Panel src="shots/t-replay.png" w={860} h={1560} top={330}>
        <div style={{ position: "absolute", left: 24, top: 250, width: 470, height: 52, borderRadius: 12, border: `5px solid ${C.amber}`, opacity: opp }} />
        <div style={{ position: "absolute", right: 22, top: 545, width: 150, height: 64, borderRadius: 12, border: `5px solid ${C.amber}`, opacity: clocks }} />
        <div style={{ position: "absolute", right: 22, top: 1452, width: 150, height: 64, borderRadius: 12, border: `5px solid ${C.amber}`, opacity: clocks }} />
      </Panel>
    </Obj>
  );
};

const Final: React.FC = () => {
  const t = useT();
  const cta = useSpring(16.5);
  return (
    <>
      <Obj z={Z2 + 120} y={330} dof={0} fog={false}>
        <div style={{ display: "flex", alignItems: "center", gap: 26, opacity: interpolate(t, [16.3, 16.6], [0, 1], clamp) }}>
          <Logo size={54} />
          <span style={{ fontFamily, fontSize: 92, fontWeight: 800, color: C.text, textShadow: "0 8px 30px rgba(0,0,0,0.9)" }}>Chess Prep</span>
        </div>
      </Obj>
      <Obj z={Z2 + 120} y={560} dof={0} fog={false}>
        <div style={{ padding: "28px 60px", borderRadius: 999, background: C.felt, color: "#0e1a14", fontFamily, fontSize: 58, fontWeight: 800, opacity: t >= 16.5 ? 1 : 0, scale: String(0.6 + 0.4 * cta) }}>Ссылка в профиле</div>
      </Obj>
    </>
  );
};

const World: React.FC = () => (
  <Stage camera={cam}>
    <Arcade />
    <Page />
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
    <Line top={130} from={0} to={2.3}>
      <KLine words={[...ph(0), ...ph(1)]} size={80} color={(_, i) => (i === 0 ? C.loss : C.text)} />
    </Line>
    <Line top={130} from={2.42} to={5.25}>
      <KLine words={ph(2)} size={76} />
    </Line>
    <Line top={235} from={4.18} to={5.25}>
      <KLine words={ph(3)} size={76} color={(_, i) => (i === 2 ? "#5fe39a" : C.text)} />
    </Line>
    <Line top={120} from={5.38} to={8.6}>
      <KLine words={ph(4).slice(0, 3)} size={66} color={(_, i) => (i < 2 ? C.felt : C.text)} />
    </Line>
    <Line top={210} from={6.82} to={8.6}>
      <KLine words={ph(4).slice(3)} size={66} color={(_, i) => (i === 4 ? C.loss : C.text)} />
    </Line>
    <Line top={110} from={8.72} to={14.1}>
      <KLine words={ph(5)} size={66} />
    </Line>
    <Line top={195} from={10.35} to={14.1}>
      <KLine words={ph(6).slice(0, 5)} size={56} />
    </Line>
    <Line top={270} from={12.76} to={14.1}>
      <KLine words={ph(6).slice(5)} size={56} color={(_, i) => (i === 3 ? C.amber : C.text)} />
    </Line>
    <Line top={130} from={15.31} to={18.2}>
      <KLine words={ph(8)} size={80} color={(_, i) => (i === 2 ? "#5fe39a" : C.text)} />
    </Line>
  </>
);

type Hit = [number, string, number];
const HITS: Hit[] = [
  [0.02, "hit", 1.0],
  [0.1, "ding", 0.4],
  ...Array.from({ length: 8 }, (_, i): Hit => [CONT + i * 0.22, "tick", 0.5]),
  [START, "ding", 0.6],
  [REW, "whoosh", 0.8],
  [REW + 0.3, "switch", 0.5],
  [LEVEL, "hit", 0.6],
  [BAD, "hit", 0.5],
  [PAGE, "whoosh", 0.8],
  [wAt(6, 3), "mouse-click", 0.5],
  [wAt(6, 8), "mouse-click", 0.5],
  [READY, "ding", 0.6],
  [16.5, "ding", 0.45],
];

export const ReelT: React.FC = () => (
  <AbsoluteFill style={{ background: "#0b0c10" }}>
    <Blurred />
    <Overlay />
    <Crt />
    <Texts />
    <Audio src={staticFile("voice-t.mp3")} />
    {HITS.map(([sec, file, volume], i) => (
      <Sequence key={i} from={Math.round(sec * 30)} layout="none">
        <Audio src={staticFile(`sfx/${file}.wav`)} volume={volume * 0.8} />
      </Sequence>
    ))}
  </AbsoluteFill>
);
