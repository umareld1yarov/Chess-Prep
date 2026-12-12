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

// Ролик Н «Подготовка к партии» (vizavi_motion). Язык — афиша боя: половины «ВЫ» и «ОН»
// врезаются друг в друга со штампом VS, расходятся как двери — за ними доска с испанской,
// где он набирает 20% вместо обычных 52%; дальше его ошибки (12 позиций) и «двойник» —
// карточка с отстающим эхом. Цифры — с /vs (рапид), ники скрыты.
const SLAM = 0.38;
const OPEN = wAt(1, 0);
const BB5 = wAt(2, 1);
const HE = wAt(2, 4);
const USUAL = wAt(3, 1);
const Z2 = -2200;
const Z3 = -4200;
const Z4 = -6000;
const TWIN = wAt(6, 5);

const K: Key[] = [
  [0, 0, 0, 330, 0, 0, 0],
  [SLAM + 0.05, 0, 0, 170, 0, 0, 0],
  [1.75, 0, 0, 140, 0, 0, 0],
  [2.25, 0, 0, -120, 8, 0, 0],
  [3.6, 0, -10, -175, 5, 0, 0],
  [7.95, 0, 20, -215, 3, 0, 0],
  [8.4, 0, 0, Z2 + 300, 0, -6, 0],
  [12.85, 0, 0, Z2 + 175, 0, 4, 0],
  [13.25, 0, 0, Z3 + 300, 0, 0, 0],
  [15.45, 0, 0, Z3 + 190, 0, -3, 0],
  [15.85, 0, 0, Z4 + 260, 0, 0, 0],
  [19.6, 0, 0, Z4 + 170, 0, 0, 0],
];
const cam = track(K);
const camSpeed = speedOf(cam);

const Half: React.FC<{ side: -1 | 1 }> = ({ side }) => {
  const t = useT();
  const slide = interpolate(t, [0, SLAM], [1, 0], { ...clamp, easing: (x) => x * x });
  const open = interpolate(t, [OPEN - 0.05, OPEN + 0.4], [0, 1], { ...clamp, easing: (x) => x * x * x });
  const me = side === -1;
  return (
    <Obj z={0} x={side * (262 + 300 * slide + 900 * open)} y={0} rz={side * 2} dof={0} fog={false} style={{ opacity: 1 - open }}>
      <div style={{ width: 520, height: 1180, borderRadius: 36, background: me ? C.felt : "#3a3936", display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", gap: 40, boxShadow: "0 50px 120px rgba(0,0,0,0.7)", border: `3px solid ${me ? "#6fcf97" : C.line}` }}>
        <span style={{ fontFamily, fontWeight: 900, fontSize: me ? 230 : 230, lineHeight: 1, color: me ? "#0e1a14" : C.text, letterSpacing: -6 }}>{me ? "ВЫ" : "ОН"}</span>
        <span style={{ fontFamily, fontWeight: 700, fontSize: 44, color: me ? "#0e1a14" : C.muted }}>{me ? "33 партии" : "50 партий"}</span>
        <span style={{ fontFamily, fontWeight: 600, fontSize: 36, color: me ? "#103222" : C.muted, opacity: 0.8 }}>рапид</span>
      </div>
    </Obj>
  );
};

const Versus: React.FC = () => {
  const t = useT();
  const s = useSpring(SLAM, { damping: 9, stiffness: 260 });
  const open = interpolate(t, [OPEN - 0.05, OPEN + 0.25], [1, 0], clamp);
  return (
    <>
      <Half side={-1} />
      <Half side={1} />
      <Obj z={60} dof={0} fog={false} style={{ opacity: t < SLAM ? 0 : open }}>
        <div style={{ width: 230, height: 230, borderRadius: 999, background: C.loss, display: "flex", alignItems: "center", justifyContent: "center", fontFamily, fontWeight: 900, fontSize: 110, color: "#fff", scale: String(2.2 - 1.2 * s), rotate: "-8deg", boxShadow: "0 30px 80px rgba(0,0,0,0.7)", border: "8px solid #1b1b1b" }}>VS</div>
      </Obj>
    </>
  );
};

const Bar: React.FC<{ label: string; pct: number; at: number; color: string }> = ({ label, pct, at, color }) => {
  const t = useT();
  const p = interpolate(t, [at, at + 0.45], [0, 1], { ...clamp, easing: easeOut });
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 24, height: 140, opacity: t >= at ? 1 : 0 }}>
      <span style={{ width: 220, fontFamily, fontWeight: 700, fontSize: 56, color: C.muted, textAlign: "right" }}>{label}</span>
      <div style={{ width: 9 * pct * p, height: 96, borderRadius: 18, background: color }} />
      <span style={{ fontFamily, fontWeight: 800, fontSize: 118, color }}>{Math.round(pct * p)}%</span>
    </div>
  );
};

const Spanish: React.FC = () => {
  const t = useT();
  const chip = useSpring(BB5 + 0.2);
  return (
    <>
      <Obj z={-400} y={-90} dof={0.15} fog={false} style={{ opacity: interpolate(t, [OPEN, OPEN + 0.3], [0, 1], clamp) }}>
        <div style={{ position: "relative" }}>
          <Board
            size={760}
            moves={[
              { san: "e4", at: 2.3 },
              { san: "e5", at: 2.6 },
              { san: "Nf3", at: 2.9 },
              { san: "Nc6", at: 3.2 },
              { san: "Bb5", at: BB5 },
            ]}
            arrows={[{ from: "b5", to: "c6", color: C.felt, at: BB5 + 0.25 }]}
            rings={[{ sq: "b5", color: C.felt, at: BB5 }]}
          />
          <div style={{ position: "absolute", left: "50%", top: -70, translate: "-50% 0", padding: "12px 30px", borderRadius: 999, background: C.sheet, border: `2px solid ${C.felt}`, fontFamily, fontWeight: 700, fontSize: 38, color: C.text, whiteSpace: "nowrap", opacity: t >= BB5 + 0.2 ? 1 : 0, scale: String(0.7 + 0.3 * chip) }}>
            Испанская · вы белыми
          </div>
        </div>
      </Obj>
      <Obj z={-400} y={520} x={-60} dof={0} fog={false}>
        <div>
          <Bar label="он" pct={20} at={HE} color={C.loss} />
          <Bar label="обычно" pct={52} at={USUAL} color="#9a9893" />
        </div>
      </Obj>
    </>
  );
};

const Punish: React.FC = () => {
  const t = useT();
  const twelve = wAt(5, 3);
  return (
    <>
      <Obj z={Z2} y={210} ry={6} dof={0.2} fog={false}>
        <Panel src="shots/n-punish.png" w={860} h={1240} top={300} />
      </Obj>
      <Obj z={Z2 + 70} x={190} y={-430} rz={-3} dof={0} fog={false} style={{ opacity: t >= wAt(4, 2) ? 1 : 0 }}>
        <div style={{ padding: "16px 34px", borderRadius: 22, background: C.loss, color: "#fff", fontFamily, fontWeight: 800, fontSize: 50, scale: String(0.6 + 0.4 * useSpring(wAt(4, 2))) }}>его привычка</div>
      </Obj>
      <Obj z={Z2 + 70} y={880} dof={0} fog={false}>
        <div style={{ display: "flex", gap: 12 }}>
          {Array.from({ length: 12 }, (_, i) => {
            const on = interpolate(t, [twelve + i * 0.06, twelve + i * 0.06 + 0.12], [0, 1], clamp);
            return <div key={i} style={{ width: 58, height: 58, borderRadius: 12, background: C.felt, opacity: 0.15 + 0.85 * on, scale: String(0.6 + 0.4 * on) }} />;
          })}
        </div>
      </Obj>
    </>
  );
};

const Twin: React.FC = () => {
  const t = useT();
  const split = interpolate(t, [TWIN - 0.05, TWIN + 0.45], [0, 1], { ...clamp, easing: easeOut });
  const card = (ghost: number) => (
    <Panel src="shots/n-train.png" w={980} h={420} top={575} style={ghost ? { filter: "grayscale(1)", border: `3px solid ${C.loss}` } : { border: `3px solid ${C.felt}` }} />
  );
  return (
    <>
      <Obj z={Z3 - 120 * split} x={-70 * split} y={160 - 300 * split} rz={-3 * split} dof={0.3} fog={false} style={{ opacity: 0.2 + 0.5 * split }}>
        {card(1)}
      </Obj>
      <Obj z={Z3} y={160 + 120 * split} dof={0} fog={false}>
        {card(0)}
      </Obj>
    </>
  );
};

const Final: React.FC = () => {
  const t = useT();
  const cta = useSpring(17.5);
  return (
    <>
      <Obj z={Z4} y={300} dof={0.6} fog={false} style={{ opacity: 0.3 }}>
        <Panel src="shots/n-plan.png" w={860} h={1028} />
      </Obj>
      <Obj z={Z4 + 80} y={170} dof={0} fog={false}>
        <div style={{ display: "flex", alignItems: "center", gap: 26, opacity: interpolate(t, [15.7, 16.0], [0, 1], clamp) }}>
          <Logo size={54} />
          <span style={{ fontFamily, fontSize: 92, fontWeight: 800, color: C.text, textShadow: "0 8px 30px rgba(0,0,0,0.9)" }}>Chess Prep</span>
        </div>
      </Obj>
      <Obj z={Z4 + 80} y={560} dof={0} fog={false}>
        <div style={{ padding: "28px 60px", borderRadius: 999, background: C.felt, color: "#0e1a14", fontFamily, fontSize: 58, fontWeight: 800, opacity: t >= 17.5 ? 1 : 0, scale: String(0.6 + 0.4 * cta) }}>Ссылка в профиле</div>
      </Obj>
    </>
  );
};

const World: React.FC = () => (
  <Stage camera={cam}>
    <Spanish />
    <Versus />
    <Punish />
    <Twin />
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
    <Line top={130} from={0} to={1.7}>
      <KLine words={ph(0)} size={72} color={(_, i) => (i === 3 ? C.felt : C.text)} />
    </Line>
    <Line top={130} from={1.8} to={3.6}>
      <KLine words={ph(1)} size={70} color={(_, i) => (i === 1 ? C.felt : C.text)} />
    </Line>
    <Line top={110} from={3.72} to={8.3}>
      <KLine words={ph(2).slice(0, 2)} size={80} />
    </Line>
    <Line top={205} from={4.87} to={8.3}>
      <KLine words={ph(2).slice(2)} size={80} color={(_, i) => (i === 2 ? C.loss : C.text)} />
    </Line>
    <Line top={300} from={6.64} to={8.3}>
      <KLine words={ph(3)} size={80} color={(_, i) => (i === 1 ? "#c9c7c1" : C.text)} />
    </Line>
    <Line top={110} from={8.68} to={12.95}>
      <KLine words={ph(4).slice(0, 2)} size={72} />
    </Line>
    <Line top={200} from={9.47} to={12.95}>
      <KLine words={ph(4).slice(2)} size={72} color={(_, i) => (i < 3 ? C.loss : C.text)} />
    </Line>
    <Line top={295} from={10.72} to={12.95}>
      <KLine words={ph(5)} size={64} color={(_, i) => (i === 3 ? C.felt : C.text)} />
    </Line>
    <Line top={170} from={13.12} to={15.5}>
      <KLine words={ph(6).slice(0, 3)} size={84} />
    </Line>
    <Line top={280} from={14.2} to={15.5}>
      <KLine words={ph(6).slice(3)} size={84} color={(_, i) => (i === 2 ? C.loss : C.text)} />
    </Line>
    <Line top={1250} from={16.24} to={99}>
      <KLine words={ph(7).slice(2)} size={72} />
    </Line>
  </>
);

const Shake: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const t = useT();
  const k = interpolate(t, [SLAM, SLAM + 0.35], [1, 0], clamp) * (t >= SLAM ? 1 : 0);
  const x = Math.sin(t * 90) * 18 * k;
  const y = Math.cos(t * 70) * 12 * k;
  return <AbsoluteFill style={{ transform: `translate(${x}px, ${y}px)` }}>{children}</AbsoluteFill>;
};

type Hit = [number, string, number];
const HITS: Hit[] = [
  [0.02, "whoosh", 0.7],
  [SLAM, "hit", 0.9],
  [OPEN, "whoosh", 0.8],
  [2.3, "tick", 0.4],
  [2.6, "tick", 0.4],
  [2.9, "tick", 0.4],
  [3.2, "tick", 0.4],
  [BB5, "hit", 0.5],
  [HE, "switch", 0.5],
  [USUAL, "switch", 0.5],
  [8.3, "whoosh", 0.8],
  [wAt(4, 2), "hit", 0.5],
  [wAt(5, 3), "ding", 0.4],
  [13.15, "whoosh", 0.8],
  [TWIN, "whip", 0.6],
  [15.7, "whoosh", 0.8],
  [17.5, "ding", 0.45],
];

export const ReelN: React.FC = () => (
  <AbsoluteFill style={{ background: C.bg }}>
    <Shake>
      <Blurred />
    </Shake>
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, transparent 50%, rgba(0,0,0,0.6) 100%)" }} />
    <Texts />
    <Audio src={staticFile("voice-n.mp3")} />
    {HITS.map(([sec, file, volume], i) => (
      <Sequence key={i} from={Math.round(sec * 30)} layout="none">
        <Audio src={staticFile(`sfx/${file}.wav`)} volume={volume * 0.8} />
      </Sequence>
    ))}
  </AbsoluteFill>
);
