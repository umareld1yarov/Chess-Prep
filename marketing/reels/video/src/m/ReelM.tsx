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
import { BLUNDERS_M, CLOCKS_M, GAME_M, ph, wAt } from "./time";

// Ролик М «Цейтнот» (vizavi_motion). Язык — шахматные часы: огромные цифры тают с 0:50,
// доска проигрывает настоящие ходы партии 10 дек. (полуходы 93–123), на каждом зевке —
// красная вспышка и счётчик; потом у соперника падает флажок — победа по времени.
const FROM = 92; // первый показанный полуход: перед ним у вас на часах 0:50
const LAST = 122;
const T0 = 0.25;
const T1 = 4.6;
const plyAt = (p: number) => T0 + ((p - FROM) / (LAST - FROM)) * (T1 - T0);
const FLAG = wAt(2, 2) + 0.1;
const S1 = -1800;
const S2 = -3600;
const S3 = -5400;
const SEE = wAt(3, 4);
const OFTEN = wAt(4, 4);
const TRAIN = wAt(5, 0);

const K: Key[] = [
  [0, 0, 0, 330, 0, 0, -3],
  [0.5, 0, 0, 170, 0, 0, 0],
  [4.6, 0, 0, 120, 0, 0, 1],
  [6.9, 0, 0, 160, 0, 0, 0],
  [7.25, 0, 0, S1 + 260, 0, -5, 0],
  [9.7, 0, 0, S1 + 150, 0, 3, 0],
  [10.05, 0, 0, S2 + 260, 0, -4, 0],
  [12.3, 0, 0, S2 + 150, 0, 3, 0],
  [12.65, 0, 0, S3 + 280, 0, 0, 0],
  [18.4, 0, 0, S3 + 160, 0, 0, 0],
];
const cam = track(K);
const camSpeed = speedOf(cam);

/** Часы стороны (white: чётные полуходы) в момент t: идут только на своём ходу. */
function clockAt(t: number, white: boolean) {
  const times: number[] = [];
  const vals: number[] = [];
  for (let p = FROM; p <= LAST; p++) {
    if ((p % 2 === 0) !== white) continue;
    // Перед своим ходом часы показывают значение после прошлого своего хода; к моменту хода — новое.
    times.push(plyAt(p - 1), plyAt(p));
    vals.push(CLOCKS_M[p - 2], CLOCKS_M[p]);
  }
  let v = interpolate(t, times, vals, clamp);
  if (!white && t > plyAt(LAST)) v = interpolate(t, [plyAt(LAST), FLAG], [CLOCKS_M[LAST - 1], 0], clamp);
  return Math.max(0, v);
}
const fmt = (s: number) => (s < 10 ? `0:0${s.toFixed(1)}` : `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`);

const ClockFace: React.FC<{ label: string; value: number; active: boolean; big: boolean; flag?: boolean }> = ({ label, value, active, big, flag }) => (
  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", width: 860, padding: big ? "26px 44px" : "16px 40px", borderRadius: 30, background: flag ? C.loss : active ? (value < 60 ? C.amber : C.text) : C.sheet, border: `2px solid ${C.line}`, boxShadow: "0 30px 80px rgba(0,0,0,0.6)" }}>
    <span style={{ fontFamily, fontWeight: 700, fontSize: big ? 52 : 40, color: active || flag ? "#141414" : C.muted }}>{label}</span>
    <span style={{ fontFamily, fontWeight: 800, fontSize: big ? 190 : 100, lineHeight: 1, color: active || flag ? "#141414" : C.text, fontVariantNumeric: "tabular-nums" }}>{flag ? "0:00" : fmt(value)}</span>
  </div>
);

const Clocks: React.FC = () => {
  const t = useT();
  const ply = Math.min(LAST + 1, FROM + Math.floor(((t - T0) / (T1 - T0)) * (LAST - FROM)) + 1);
  const whiteToMove = ply % 2 === 0;
  const flagged = t >= FLAG;
  const hits = BLUNDERS_M.filter((p) => plyAt(p) <= t).length;
  const lastHit = [...BLUNDERS_M].reverse().find((p) => plyAt(p) <= t);
  const flash = lastHit !== undefined ? interpolate(t, [plyAt(lastHit), plyAt(lastHit) + 0.3], [1, 0], clamp) : 0;
  const win = useSpring(FLAG + 0.1, { damping: 10, stiffness: 200 });
  const moves = GAME_M.slice(FROM, LAST + 1).map((san, i) => ({ san, at: plyAt(FROM + i) }));
  return (
    <>
      <Obj z={0} y={-520} dof={0} fog={false}>
        <ClockFace label="Соперник" value={clockAt(t, false)} active={!whiteToMove && !flagged && t > T0} big={false} flag={flagged} />
      </Obj>
      <Obj z={0} y={60} dof={0} fog={false}>
        <div style={{ position: "relative" }}>
          <Board size={720} start={GAME_M.slice(0, FROM)} moves={moves} />
          <div style={{ position: "absolute", inset: 0, borderRadius: 14, boxShadow: `inset 0 0 0 ${10 * flash}px ${C.loss}`, background: `rgba(229,83,75,${0.25 * flash})` }} />
          {flagged && (
            <div style={{ position: "absolute", left: "50%", top: "50%", translate: "-50% -50%", padding: "22px 54px", borderRadius: 28, background: C.felt, color: "#0e1a14", fontFamily, fontWeight: 800, fontSize: 92, whiteSpace: "nowrap", scale: String(0.4 + 0.6 * win), boxShadow: "0 30px 80px rgba(0,0,0,0.6)" }}>
              Победа по времени
            </div>
          )}
        </div>
      </Obj>
      <Obj z={0} y={600} dof={0} fog={false}>
        <ClockFace label="Вы" value={clockAt(t, true)} active={whiteToMove && t > T0 && t < plyAt(LAST) + 0.2} big />
      </Obj>
      <Obj z={60} x={330} y={-250} dof={0} fog={false} style={{ opacity: hits > 0 && !flagged ? 1 : 0 }}>
        <div style={{ padding: "14px 30px", borderRadius: 22, background: C.loss, color: "#fff", fontFamily, fontWeight: 800, fontSize: 58, scale: String(1 + flash * 0.35), rotate: "4deg" }}>зевков: {hits}</div>
      </Obj>
    </>
  );
};

const TimeList: React.FC = () => {
  const t = useT();
  const rows = [0, 1, 2, 3, 4];
  return (
    <Obj z={S1} y={180} dof={0.2} fog={false}>
      <Panel src="shots/m-time.png" w={860} h={1120} top={470}>
        {rows.map((i) => {
          const on = interpolate(t, [SEE + i * 0.15, SEE + i * 0.15 + 0.15], [0, 1], clamp);
          return <div key={i} style={{ position: "absolute", left: 24, width: 520, top: 816 + 53 * i, height: 54, borderRadius: 14, border: `4px solid ${C.loss}`, opacity: on, scale: String(1.1 - 0.1 * on) }} />;
        })}
      </Panel>
    </Obj>
  );
};

const Calm: React.FC = () => {
  const t = useT();
  const p = interpolate(t, [OFTEN - 0.2, OFTEN + 0.4], [0, 1], { ...clamp, easing: easeOut });
  const row = (label: string, v: number, c: string, delay: number) => {
    const q = interpolate(t, [10.2 + delay, 10.7 + delay], [0, 1], { ...clamp, easing: easeOut });
    const val = label === "в цейтноте" ? v * Math.max(q, p) : v * q;
    return (
      <div style={{ marginBottom: 60, opacity: t >= 10.2 + delay ? 1 : 0 }}>
        <div style={{ fontFamily, fontWeight: 700, fontSize: 52, color: C.muted, marginBottom: 16 }}>{label}</div>
        <div style={{ display: "flex", alignItems: "center", gap: 30 }}>
          <div style={{ width: 52 * val, height: 120, borderRadius: 22, background: c }} />
          <span style={{ fontFamily, fontWeight: 800, fontSize: 120, color: c }}>{val.toFixed(1).replace(".", ",")}</span>
        </div>
      </div>
    );
  };
  return (
    <Obj z={S2} y={160} dof={0} fog={false}>
      <div style={{ width: 960 }}>
        <div style={{ fontFamily, fontWeight: 700, fontSize: 44, color: C.muted, marginBottom: 50 }}>Ошибок и зевков на 100 ходов · рапид</div>
        {row("спокойно", 11.0, "#7c7b77", 0)}
        {row("в цейтноте", 13.5, C.amber, 0.25)}
      </div>
    </Obj>
  );
};

const Final: React.FC = () => {
  const t = useT();
  const cta = useSpring(16.7);
  return (
    <>
      <Obj z={S3} y={260} dof={0.3} fog={false} style={{ opacity: t < 12.3 ? 0 : interpolate(t, [16.2, 16.6], [1, 0.25], clamp) }}>
        <Panel src="shots/m-train.png" w={860} h={1200} top={560} style={{ border: `3px solid ${C.amber}` }} />
      </Obj>
      <Obj z={S3 + 80} y={330} dof={0} fog={false}>
        <div style={{ display: "flex", alignItems: "center", gap: 26, opacity: interpolate(t, [16.4, 16.7], [0, 1], clamp) }}>
          <Logo size={50} />
          <span style={{ fontFamily, fontSize: 80, fontWeight: 800, color: C.text, textShadow: "0 8px 30px rgba(0,0,0,0.9)" }}>Chess Prep</span>
        </div>
      </Obj>
      <Obj z={S3 + 80} y={560} dof={0} fog={false}>
        <div style={{ padding: "28px 60px", borderRadius: 999, background: C.felt, color: "#0e1a14", fontFamily, fontSize: 58, fontWeight: 800, opacity: t >= 16.7 ? 1 : 0, scale: String(0.6 + 0.4 * cta) }}>Ссылка в профиле</div>
      </Obj>
    </>
  );
};

const World: React.FC = () => (
  <Stage camera={cam}>
    <Clocks />
    <TimeList />
    <Calm />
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
    <Line top={110} from={0} to={3.4}>
      <KLine words={ph(0).slice(0, 4)} size={72} />
    </Line>
    <Line top={200} from={1.6} to={3.4}>
      <KLine words={ph(0).slice(4)} size={84} color={(_, i) => (i === 1 || i === 2 ? C.loss : C.text)} />
    </Line>
    <Line top={110} from={3.5} to={7.0}>
      <KLine words={ph(1)} size={84} color={(_, i) => (i === 3 ? C.felt : C.text)} />
    </Line>
    <Line top={200} from={5.0} to={7.0}>
      <KLine words={ph(2)} size={62} color={(_, i) => (i === 3 ? C.loss : C.text)} />
    </Line>
    <Line top={170} from={7.09} to={9.85}>
      <KLine words={ph(3).slice(0, 4)} size={92} color={(_, i) => (i === 1 || i === 2 ? C.felt : C.text)} />
    </Line>
    <Line top={280} from={8.4} to={9.85}>
      <KLine words={ph(3).slice(4)} size={92} />
    </Line>
    <Line top={200} from={9.93} to={12.35}>
      <KLine words={ph(4).slice(0, 2)} size={100} color={(_, i) => (i === 1 ? C.amber : C.text)} />
    </Line>
    <Line top={320} from={10.6} to={12.35}>
      <KLine words={ph(4).slice(2)} size={82} color={(_, i) => (i === 2 ? C.amber : C.text)} />
    </Line>
    <Line top={150} from={TRAIN} to={99}>
      <KLine words={ph(5)} size={58} color={(_, i) => (i === 3 ? C.amber : C.text)} />
    </Line>
    <Line top={250} from={14.6} to={99}>
      <KLine words={ph(6)} size={60} />
    </Line>
  </>
);

type Hit = [number, string, number];
const HITS: Hit[] = [
  [0.02, "hit", 0.7],
  ...Array.from({ length: LAST - FROM + 1 }, (_, i): Hit => [plyAt(FROM + i), "tick", 0.35]),
  ...BLUNDERS_M.map((p): Hit => [plyAt(p), "hit", 0.6]),
  [FLAG, "ding", 0.6],
  [FLAG + 0.05, "whip", 0.5],
  [7.0, "whoosh", 0.8],
  [SEE, "mouse-click", 0.5],
  [9.8, "whoosh", 0.8],
  [OFTEN, "hit", 0.6],
  [12.45, "whoosh", 0.8],
  [16.7, "ding", 0.45],
];

export const ReelM: React.FC = () => (
  <AbsoluteFill style={{ background: C.bg }}>
    <Blurred />
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, transparent 50%, rgba(0,0,0,0.6) 100%)" }} />
    <Texts />
    <Audio src={staticFile("voice-m.mp3")} />
    {HITS.map(([sec, file, volume], i) => (
      <Sequence key={i} from={Math.round(sec * 30)} layout="none">
        <Audio src={staticFile(`sfx/${file}.wav`)} volume={volume * 0.8} />
      </Sequence>
    ))}
  </AbsoluteFill>
);
