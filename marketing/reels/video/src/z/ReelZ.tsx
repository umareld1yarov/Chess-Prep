import { Audio } from "@remotion/media";
import { AbsoluteFill, interpolate, Sequence, staticFile } from "remotion";
import { C, fontFamily } from "../theme";
import { type Key, track } from "../v2/camera";
import { KLine } from "../v2/Kinetic";
import { Obj, Stage } from "../v2/World";
import { Board } from "../g/Board";
import { Logo, Panel } from "../kit/Panel";
import { clamp, easeOut, useSpring, useT } from "../kit/motion";
import { FEN_Z, ph, wAt } from "./time";

// Ролик З «Подарки соперника» (vizavi_motion). Язык — спортивный повтор: жёсткие склейки
// со вспышкой, плашка «ПОВТОР», перемотка назад со строчной развёрткой, табло со счётом.
// Внутри каждого плана камера «бьёт» наездом. Партия 2 дек., блиц: соперник ♘xd5, был ♕xg7#.
const GIFT = wAt(0, 1);
const G7 = wAt(1, 3);
const MATE = wAt(1, 5);
const REWIND = 4.3;
const EXD5 = wAt(2, 2);
const CUT2 = 6.0;
const N205 = wAt(3, 4);
const N118 = wAt(4, 2);
const N87 = wAt(5, 0);
const CUT3 = 13.85;
const CUT4 = 16.4;
const HL = "rgba(240,210,90,0.55)";

const shotCam = (K: Key[]) => track(K);
const cam1 = shotCam([
  [0, 0, 0, 900, 0, 0, -6],
  [0.35, 0, 0, 260, 0, 0, -2],
  [2.0, 0, 0, 180, 0, 0, 0],
  [3.2, 90, -90, 110, 0, 0, 0],
  [4.2, 120, -120, 60, 0, 0, 2],
  [4.6, 0, 0, 200, 0, 0, 0],
  [6.0, -60, 40, 120, 0, 0, 0],
]);
const cam2 = shotCam([
  [CUT2, 0, 0, 600, 8, -10, 0],
  [CUT2 + 0.35, 0, 0, 220, 4, -6, 0],
  [CUT3, 0, 0, 140, 0, 4, 0],
]);
const cam3 = shotCam([
  [CUT3, 0, 0, 520, 0, 12, 0],
  [CUT3 + 0.4, 0, 0, 200, 0, 4, 0],
  [CUT4, 0, 0, 150, 0, -3, 0],
]);
const cam4 = shotCam([
  [CUT4, 0, 0, 700, 0, 0, 4],
  [CUT4 + 0.35, 0, 0, 200, 0, 0, 0],
  [19.6, 0, 0, 150, 0, 0, 0],
]);

const Replay: React.FC = () => {
  const t = useT();
  const gift = useSpring(GIFT, { damping: 10, stiffness: 180 });
  const rewound = t >= REWIND;
  const gray = interpolate(t, [REWIND, REWIND + 0.12, EXD5 - 0.05, EXD5 + 0.1], [0, 1, 1, 0.25], clamp);
  const stamp = useSpring(MATE + 0.1, { damping: 8, stiffness: 240 });
  return (
    <Stage camera={cam1}>
      <Obj z={0} y={40} dof={0} fog={false}>
        <div style={{ position: "relative", filter: `grayscale(${gray})` }}>
          {!rewound ? (
            <Board
              size={940}
              fen={FEN_Z}
              squares={[{ sq: "f6", color: HL }, { sq: "d5", color: HL }]}
              moves={[{ san: "Qxg7", at: MATE }]}
              arrows={[{ from: "d4", to: "g7", color: C.felt, at: G7 }]}
              rings={[{ sq: "d5", color: C.amber, at: GIFT }, { sq: "g7", color: C.felt, at: G7 + 0.1 }]}
            />
          ) : (
            <Board
              size={940}
              fen={FEN_Z}
              squares={[{ sq: "f6", color: HL }, { sq: "d5", color: HL }]}
              moves={[{ san: "exd5", at: EXD5 }]}
              arrows={[{ from: "e4", to: "d5", color: C.loss, at: EXD5 - 0.05 }, { from: "d4", to: "g7", color: "rgba(79,174,132,0.45)", at: EXD5 + 0.5 }]}
              rings={[{ sq: "d5", color: C.loss, at: EXD5 + 0.2 }]}
            />
          )}
          {!rewound && (
            <div style={{ position: "absolute", left: 3 * 117.5 - 30, top: 3 * 117.5 - 30, width: 177, height: 177, borderRadius: 30, border: `8px solid ${C.amber}`, opacity: gift * (1 - interpolate(t, [G7, G7 + 0.3], [0, 1], clamp)), scale: String(1.6 - 0.6 * gift) }} />
          )}
          {!rewound && t >= MATE + 0.1 && (
            <div style={{ position: "absolute", left: 6 * 117.5 + 10, top: 117.5 - 80, padding: "8px 22px", borderRadius: 16, background: C.felt, color: "#0e1a14", fontFamily, fontWeight: 800, fontSize: 64, scale: String(2 - stamp), rotate: "-8deg" }}>#</div>
          )}
        </div>
      </Obj>
    </Stage>
  );
};

const ReplayText: React.FC = () => {
  const t = useT();
  const out0 = interpolate(t, [1.95, 2.05], [1, 0], clamp);
  const out1 = interpolate(t, [4.3, 4.4], [1, 0], clamp);
  return (
    <AbsoluteFill style={{ textShadow: "0 8px 30px rgba(0,0,0,0.9)" }}>
      <div style={{ position: "absolute", left: 0, right: 0, top: 220, display: "flex", justifyContent: "center", opacity: out0 }}>
        <KLine words={ph(0).slice(0, 2)} size={100} />
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 360, display: "flex", justifyContent: "center", opacity: out0 }}>
        <KLine words={ph(0).slice(2)} size={140} color={(_, i) => (i === 1 ? C.felt : C.text)} />
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 260, display: "flex", justifyContent: "center", opacity: out1 * (1 - out0) }}>
        <KLine words={ph(1)} size={82} color={(_, i) => (i === 3 ? C.felt : C.text)} />
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 260, display: "flex", justifyContent: "center", opacity: t >= 4.4 ? 1 : 0 }}>
        <KLine words={ph(2)} size={108} color={(_, i) => (i === 3 ? C.loss : C.text)} />
      </div>
    </AbsoluteFill>
  );
};

const Scoreboard: React.FC = () => {
  const t = useT();
  const total = Math.round(interpolate(t, [N205 - 0.15, N205 + 0.6], [0, 205], { ...clamp, easing: easeOut }));
  const split = interpolate(t, [N118 - 0.1, N118 + 0.6], [0, 1], { ...clamp, easing: easeOut });
  const miss = interpolate(t, [N87 - 0.1, N87 + 0.5], [0, 1], { ...clamp, easing: easeOut });
  const hit87 = useSpring(N87, { damping: 8, stiffness: 220 });
  const num = (v: number, color: string, label: string, show: number, big = 1) => (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", opacity: show }}>
      <span style={{ fontFamily, fontWeight: 800, fontSize: 200 * big, lineHeight: 1, color, fontVariantNumeric: "tabular-nums" }}>{v}</span>
      <span style={{ fontFamily, fontWeight: 700, fontSize: 40, letterSpacing: 4, color: C.muted, marginTop: 10 }}>{label}</span>
    </div>
  );
  return (
    <Stage camera={cam2}>
      <Obj z={0} y={-760} dof={0} fog={false}>
        <KLine words={ph(3).slice(0, 3)} size={92} />
      </Obj>
      <Obj z={0} y={-650} dof={0} fog={false}>
        <KLine words={ph(3).slice(3)} size={92} color={(_, i) => (i === 1 ? C.amber : C.text)} />
      </Obj>
      <Obj z={0} y={60} dof={0} fog={false}>
        <div style={{ width: 940, padding: "50px 50px 60px", borderRadius: 40, background: C.sheet, border: `2px solid ${C.line}`, boxShadow: "0 60px 120px rgba(0,0,0,0.7)" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontFamily, fontWeight: 700, fontSize: 34, letterSpacing: 4, color: C.muted }}>
            <span>ОШИБКИ СОПЕРНИКОВ · НЕДЕЛЯ</span>
            <span style={{ color: C.text, fontSize: 64, fontWeight: 800, letterSpacing: 0 }}>{total}</span>
          </div>
          <div style={{ display: "flex", height: 70, borderRadius: 18, overflow: "hidden", margin: "40px 0 50px", background: C.line }}>
            <div style={{ width: `${(118 / 205) * 100 * split}%`, background: C.felt }} />
            <div style={{ width: `${(87 / 205) * 100 * miss}%`, background: C.loss }} />
          </div>
          <div style={{ display: "flex", justifyContent: "space-around" }}>
            {num(Math.round(118 * split), C.felt, "НАКАЗАЛ", split > 0 ? 1 : 0)}
            <div style={{ scale: String(1 + (1 - hit87) * 0.4) }}>{num(Math.round(87 * miss), C.loss, "МИМО", miss > 0 ? 1 : 0, 1.15)}</div>
          </div>
        </div>
      </Obj>
      <Obj z={60} y={560} dof={0} fog={false} style={{ opacity: t < N87 - 0.2 ? 1 : 0 }}>
        <KLine words={ph(4)} size={96} color={(_, i) => (i === 2 ? C.felt : C.text)} />
      </Obj>
      <Obj z={60} y={560} dof={0} fog={false}>
        <KLine words={ph(5)} size={96} color={(_, i) => (i === 0 ? C.loss : i === 2 ? C.loss : C.text)} />
      </Obj>
    </Stage>
  );
};

const Screens: React.FC = () => {
  const t = useT();
  const ans = interpolate(t, [wAt(6, 5) - 0.2, wAt(6, 5) + 0.3], [0, 1], { ...clamp, easing: easeOut });
  return (
    <Stage camera={cam3}>
      <Obj z={0} y={-800} dof={0} fog={false}>
        <KLine words={ph(6).slice(0, 3)} size={92} color={(_, i) => (i < 2 ? C.felt : C.text)} />
      </Obj>
      <Obj z={0} y={-690} dof={0} fog={false}>
        <KLine words={ph(6).slice(3)} size={92} />
      </Obj>
      <Obj z={-80 - ans * 300} x={-ans * 260} y={170} ry={ans * 18} dof={0.3} fog={false}>
        <Panel src="shots/z-gift-1.png" w={800} h={1200} top={900} />
      </Obj>
      <Obj z={-500 + ans * 520} x={300 - ans * 200} y={190} ry={-18 + ans * 12} dof={0.3} fog={false} style={{ opacity: ans }}>
        <Panel src="shots/z-gift-1-ans.png" w={800} h={1200} top={900} style={{ border: `3px solid ${C.felt}` }} />
      </Obj>
    </Stage>
  );
};

const Outro: React.FC = () => {
  const t = useT();
  const cta = useSpring(17.9);
  return (
    <Stage camera={cam4}>
      <Obj z={0} y={-300} dof={0} fog={false}>
        <KLine words={ph(7).slice(0, 2)} size={150} />
      </Obj>
      <Obj z={0} y={-130} dof={0} fog={false}>
        <KLine words={ph(7).slice(2)} size={170} color={() => C.amber} />
      </Obj>
      <Obj z={0} y={170} dof={0} fog={false}>
        <div style={{ display: "flex", alignItems: "center", gap: 26, opacity: interpolate(t, [17.5, 17.8], [0, 1], clamp) }}>
          <Logo size={50} />
          <span style={{ fontFamily, fontSize: 80, fontWeight: 800, color: C.text }}>Chess Prep</span>
        </div>
      </Obj>
      <Obj z={0} y={400} dof={0} fog={false}>
        <div style={{ padding: "28px 60px", borderRadius: 999, background: C.felt, color: "#0e1a14", fontFamily, fontSize: 58, fontWeight: 800, opacity: t >= 17.9 ? 1 : 0, scale: String(0.6 + 0.4 * cta) }}>Ссылка в профиле</div>
      </Obj>
    </Stage>
  );
};

// Плашка эфира, перемотка, вспышки склеек.
const Broadcast: React.FC = () => {
  const t = useT();
  const rew = interpolate(t, [REWIND - 0.05, REWIND + 0.05, EXD5 - 0.1, EXD5], [0, 1, 1, 0], clamp);
  const flash = [CUT2, CUT3, CUT4, REWIND].reduce((m, c) => Math.max(m, interpolate(t, [c - 0.01, c + 0.12], [1, 0], clamp) * (t >= c - 0.01 ? 1 : 0)), 0);
  const scrub = t < REWIND ? t / REWIND : t < EXD5 ? 1 - (t - REWIND) / (EXD5 - REWIND) * 0.4 : 0.6 + (t - EXD5) / 4;
  return (
    <>
      {t < CUT2 && (
        <>
          <div style={{ position: "absolute", left: 50, top: 70, display: "flex", alignItems: "center", gap: 16, padding: "14px 26px", borderRadius: 14, background: "rgba(0,0,0,0.55)", fontFamily, fontWeight: 800, fontSize: 36, letterSpacing: 3, color: C.text }}>
            <span style={{ width: 22, height: 22, borderRadius: 11, background: C.loss, opacity: Math.floor(t * 2.5) % 2 ? 0.35 : 1 }} />
            {rew > 0.5 ? "◀◀ ПЕРЕМОТКА" : "ПОВТОР"}
            <span style={{ color: C.muted, fontWeight: 600, letterSpacing: 0 }}>· 2 дек. · блиц · ход 13</span>
          </div>
          <div style={{ position: "absolute", left: 60, right: 60, bottom: 110, height: 10, borderRadius: 5, background: "rgba(255,255,255,0.15)" }}>
            <div style={{ width: `${Math.min(1, scrub) * 100}%`, height: 10, borderRadius: 5, background: rew > 0.5 ? C.amber : C.loss }} />
          </div>
          <AbsoluteFill style={{ opacity: rew * 0.5, background: "repeating-linear-gradient(0deg, rgba(255,255,255,0.08) 0 3px, transparent 3px 9px)", translate: `0 ${(t * 900) % 9}px` }} />
        </>
      )}
      <AbsoluteFill style={{ background: "#fff", opacity: flash * 0.55, pointerEvents: "none" }} />
    </>
  );
};

// Склейка по глобальному времени (Sequence сдвинул бы время внутри плана).
const Cut: React.FC<{ from: number; to: number; children: React.ReactNode }> = ({ from, to, children }) => {
  const t = useT();
  return t >= from && t < to ? <>{children}</> : null;
};

type Hit = [number, string, number];
const HITS: Hit[] = [
  [0.0, "hit", 0.9],
  [GIFT, "ding", 0.35],
  [G7, "whoosh", 0.4],
  [MATE, "hit", 1],
  [MATE + 0.08, "mouse-click", 0.6],
  [REWIND, "whip", 0.8],
  [EXD5, "mouse-click", 0.7],
  [EXD5 + 0.1, "hit", 0.5],
  [CUT2, "hit", 0.8],
  ...Array.from({ length: 8 }, (_, i): Hit => [N205 - 0.15 + i * 0.09, "tick", 0.25]),
  [N118, "switch", 0.6],
  [N87, "hit", 0.9],
  [CUT3, "whoosh", 0.8],
  [wAt(6, 5) - 0.2, "whip", 0.4],
  [CUT4, "hit", 0.8],
  [17.9, "ding", 0.45],
];

export const ReelZ: React.FC = () => (
  <AbsoluteFill style={{ background: C.bg }}>
    <Cut from={0} to={CUT2}>
      <Replay />
      <ReplayText />
    </Cut>
    <Cut from={CUT2} to={CUT3}>
      <Scoreboard />
    </Cut>
    <Cut from={CUT3} to={CUT4}>
      <Screens />
    </Cut>
    <Cut from={CUT4} to={99}>
      <Outro />
    </Cut>
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, transparent 55%, rgba(0,0,0,0.6) 100%)" }} />
    <Broadcast />
    <Audio src={staticFile("voice-z.mp3")} />
    {HITS.map(([sec, file, volume], i) => (
      <Sequence key={i} from={Math.round(sec * 30)} layout="none">
        <Audio src={staticFile(`sfx/${file}.wav`)} volume={volume * 0.8} />
      </Sequence>
    ))}
  </AbsoluteFill>
);
