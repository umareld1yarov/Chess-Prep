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

// Ролик Р «Сыграй против себя» (vizavi_motion). Язык — зеркало: доска стоит на глянцевом
// полу и отражается в нём; табличка «соперник» над доской переворачивается в «ТЫ».
// Бот собирается из 33 плиток-партий, дальше настоящий экран «Сыграть против себя»
// (рапид, сила 1304, твои ошибки), в конце «ТЫ» и его зеркальное отражение.
const ME = wAt(1, 0);
const BUILD = wAt(2, 2);
const Z2 = -2000;
const Z3 = -4000;
const Z4 = -6000;
const NUM = wAt(5, 0);
const T1 = wAt(8, 1);
const T2 = wAt(9, 1);

const K: Key[] = [
  [0, 0, -60, 300, 0, 26, 0],
  [ME + 0.2, 0, -40, 250, 0, 0, 0],
  [6.0, 0, -80, 280, 0, -6, 0],
  [6.45, 0, 0, Z2 + 320, 0, 0, 0],
  [11.1, 0, 40, Z2 + 200, 0, 4, 0],
  [11.5, 0, 0, Z3 + 230, 0, 0, 0],
  [16.0, 0, 0, Z3 + 150, 0, -4, 0],
  [16.45, 0, 0, Z4 + 300, 0, 0, 0],
  [21.0, 0, 0, Z4 + 200, 0, 0, 0],
];
const cam = track(K);
const camSpeed = speedOf(cam);

const Chip: React.FC<{ text: string; color: string; ink: string }> = ({ text, color, ink }) => (
  <div style={{ padding: "14px 46px", borderRadius: 999, background: color, color: ink, fontFamily, fontWeight: 900, fontSize: 64, letterSpacing: 2, whiteSpace: "nowrap" }}>{text}</div>
);

/** Доска с табличками сверху и снизу и её отражение в «глянцевом полу». */
const Standing: React.FC<{ flip: number }> = ({ flip }) => {
  const top =
    flip < 0.5 ? <Chip text="соперник" color="#3a3936" ink={C.text} /> : <Chip text="ТЫ" color={C.felt} ink="#0e1a14" />;
  const body = (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 30 }}>
      <div style={{ transform: `rotateX(${flip < 0.5 ? flip * 180 : (flip - 1) * 180}deg)` }}>{top}</div>
      <Board size={700} />
      <Chip text="ТЫ" color={C.felt} ink="#0e1a14" />
    </div>
  );
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
      {body}
      <div style={{ transform: "scaleY(-1)", opacity: 0.28, marginTop: 8, height: 420, overflow: "hidden", display: "flex", flexDirection: "column", justifyContent: "flex-end", WebkitMaskImage: "linear-gradient(to top, black 0%, transparent 70%)", maskImage: "linear-gradient(to top, black 0%, transparent 70%)" }}>{body}</div>
    </div>
  );
};

const Mirror: React.FC = () => {
  const t = useT();
  const flip = interpolate(t, [ME - 0.1, ME + 0.25], [0, 1], { ...clamp, easing: easeOut });
  const sheen = interpolate(t, [ME, ME + 0.6], [-0.4, 1.4], clamp);
  return (
    <>
      <Obj z={0} y={170} dof={0} fog={false}>
        <div style={{ position: "relative" }}>
          <Standing flip={flip} />
          <div style={{ position: "absolute", top: 0, bottom: 0, left: `${sheen * 100}%`, width: 160, background: "rgba(255,255,255,0.18)", rotate: "18deg", filter: "blur(20px)" }} />
        </div>
      </Obj>
      <Obj z={-200} y={540} rx={90} dof={0} fog={false}>
        <div style={{ width: 2600, height: 1800, background: "radial-gradient(ellipse at 50% 50%, rgba(255,255,255,0.05), transparent 60%)" }} />
      </Obj>
    </>
  );
};

/** 33 плитки-партии слетаются в табличку «ТЫ» над доской. */
const Tiles: React.FC = () => {
  const t = useT();
  return (
    <>
      {Array.from({ length: 33 }, (_, i) => {
        const a = (i / 33) * Math.PI * 2 + 0.4;
        const r = 900 + ((i * 137) % 400);
        const at = BUILD + (i % 11) * 0.06 + Math.floor(i / 11) * 0.1;
        const p = interpolate(t, [at, at + 0.7], [0, 1], { ...clamp, easing: (x) => x * x });
        const show = t >= at - 0.4 && p < 1;
        return (
          <Obj key={i} z={150 * (1 - p) + ((i * 53) % 300) * (1 - p)} x={Math.cos(a) * r * (1 - p)} y={-320 + Math.sin(a) * r * (1 - p)} rz={(1 - p) * ((i * 47) % 90)} dof={0} fog={false} style={{ opacity: show ? interpolate(t, [at - 0.4, at], [0, 1], clamp) : 0 }}>
            <div style={{ width: 90, height: 90, borderRadius: 10, overflow: "hidden", display: "grid", gridTemplateColumns: "repeat(4, 1fr)", boxShadow: "0 10px 30px rgba(0,0,0,0.6)" }}>
              {Array.from({ length: 16 }, (_, k) => (
                <div key={k} style={{ background: (k + Math.floor(k / 4)) % 2 ? "#b58863" : "#f0d9b5" }} />
              ))}
            </div>
          </Obj>
        );
      })}
      <Obj z={80} x={0} y={-470} dof={0} fog={false} style={{ opacity: t >= 5.4 && t < 6.3 ? 1 : 0 }}>
        <div style={{ padding: "10px 30px", borderRadius: 999, background: C.sheet, border: `2px solid ${C.felt}`, fontFamily, fontWeight: 700, fontSize: 40, color: C.text, scale: String(0.6 + 0.4 * useSpring(5.4)) }}>33 партии · рапид</div>
      </Obj>
    </>
  );
};

const Screen: React.FC = () => {
  const t = useT();
  const num = useSpring(NUM, { damping: 10, stiffness: 220 });
  return (
    <>
      <Obj z={Z2} y={180} dof={0.2} fog={false} style={{ opacity: interpolate(t, [NUM - 0.1, NUM + 0.2], [1, 0.35], clamp) }}>
        <Panel src="shots/q-game.png" w={860} h={1340} top={340} />
      </Obj>
      <Obj z={Z2 + 160} y={120} dof={0} fog={false} style={{ opacity: t >= NUM ? 1 : 0 }}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 10, scale: String(0.5 + 0.5 * num) }}>
          <span style={{ fontFamily, fontWeight: 900, fontSize: 300, lineHeight: 1, color: C.text, textShadow: "0 30px 80px rgba(0,0,0,0.9)" }}>1304</span>
          <span style={{ fontFamily, fontWeight: 700, fontSize: 52, color: C.muted }}>рейтинг бота · рапид</span>
        </div>
      </Obj>
    </>
  );
};

const Habits: React.FC = () => {
  const t = useT();
  const tag = (text: string, at: number, x: number, y: number, r: number) => (
    <Obj z={Z3 + 120} x={x} y={y} rz={r} dof={0} fog={false} style={{ opacity: t >= at ? 1 : 0 }}>
      <div style={{ padding: "18px 40px", borderRadius: 24, background: C.loss, color: "#fff", fontFamily, fontWeight: 800, fontSize: 80, whiteSpace: "nowrap", scale: String(1.8 - 0.8 * useSpring(at, { damping: 9, stiffness: 240 })), boxShadow: "0 30px 70px rgba(0,0,0,0.6)" }}>{text}</div>
    </Obj>
  );
  return (
    <>
      <Obj z={Z3} y={260} dof={0.2} fog={false}>
        <Panel src="shots/q-game.png" w={860} h={430} top={2380} />
      </Obj>
      {tag("фигуры без защиты", T1, -40, -260, -4)}
      {tag("вилки", T2, 220, -80, 5)}
    </>
  );
};

const Final: React.FC = () => {
  const t = useT();
  const cta = useSpring(19.6);
  const split = interpolate(t, [16.3, 16.9], [0, 1], { ...clamp, easing: easeOut });
  const word = (mirror: boolean) => (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
      <span style={{ fontFamily, fontWeight: 900, fontSize: 280, lineHeight: 1, color: mirror ? "#8d8b86" : C.felt }}>ТЫ</span>
      <span style={{ fontFamily, fontWeight: 700, fontSize: 48, color: C.muted }}>{mirror ? "бот" : "игрок"}</span>
    </div>
  );
  return (
    <>
      <Obj z={Z4} x={-250 * split} y={-60} dof={0} fog={false}>
        {word(false)}
      </Obj>
      <Obj z={Z4} x={250 * split} y={-60} dof={0} fog={false} style={{ opacity: split }}>
        {word(true)}
      </Obj>
      <Obj z={Z4 + 10} y={-60} dof={0} fog={false} style={{ opacity: split }}>
        <div style={{ width: 8, height: 420, borderRadius: 4, background: "#cfd8dc", boxShadow: "0 0 30px rgba(207,216,220,0.6)" }} />
      </Obj>
      <Obj z={Z4 + 80} y={330} dof={0} fog={false}>
        <div style={{ display: "flex", alignItems: "center", gap: 26, opacity: interpolate(t, [19.3, 19.6], [0, 1], clamp) }}>
          <Logo size={54} />
          <span style={{ fontFamily, fontSize: 92, fontWeight: 800, color: C.text }}>Chess Prep</span>
        </div>
      </Obj>
      <Obj z={Z4 + 80} y={560} dof={0} fog={false}>
        <div style={{ padding: "28px 60px", borderRadius: 999, background: C.felt, color: "#0e1a14", fontFamily, fontSize: 58, fontWeight: 800, opacity: t >= 19.6 ? 1 : 0, scale: String(0.6 + 0.4 * cta) }}>Ссылка в профиле</div>
      </Obj>
    </>
  );
};

const World: React.FC = () => (
  <Stage camera={cam}>
    <Mirror />
    <Tiles />
    <Screen />
    <Habits />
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
    <Line top={110} from={0} to={3.1}>
      <KLine words={ph(0)} size={62} />
    </Line>
    <Line top={200} from={ME} to={3.1}>
      <KLine words={ph(1)} size={110} color={() => C.felt} />
    </Line>
    <Line top={120} from={3.18} to={6.2}>
      <KLine words={ph(2).slice(0, 4)} size={70} color={(_, i) => (i < 2 ? C.felt : C.text)} />
    </Line>
    <Line top={210} from={4.92} to={6.2}>
      <KLine words={ph(2).slice(4)} size={70} />
    </Line>
    <Line top={110} from={6.32} to={11.2}>
      <KLine words={ph(3)} size={72} color={(_, i) => (i === 3 ? C.felt : C.text)} />
    </Line>
    <Line top={200} from={8.04} to={11.2}>
      <KLine words={[...ph(4), ...ph(6)]} size={64} />
    </Line>
    <Line top={120} from={11.42} to={16.1}>
      <KLine words={ph(7)} size={80} color={(_, i) => (i === 1 ? C.loss : C.text)} />
    </Line>
    <Line top={120} from={16.26} to={19.2}>
      <KLine words={ph(10)} size={90} color={(_, i) => (i === 1 ? C.felt : C.text)} />
    </Line>
    <Line top={235} from={17.4} to={19.2}>
      <KLine words={ph(11)} size={60} />
    </Line>
  </>
);

type Hit = [number, string, number];
const HITS: Hit[] = [
  [0.02, "whoosh", 0.6],
  [ME, "hit", 0.9],
  [ME + 0.05, "whip", 0.4],
  [BUILD, "whoosh", 0.5],
  [BUILD + 0.8, "tick", 0.4],
  [BUILD + 1.0, "tick", 0.4],
  [BUILD + 1.2, "tick", 0.4],
  [6.3, "whoosh", 0.8],
  [NUM, "hit", 0.7],
  [11.3, "whoosh", 0.8],
  [T1, "hit", 0.6],
  [T2, "hit", 0.6],
  [16.3, "whoosh", 0.8],
  [16.6, "switch", 0.5],
  [19.6, "ding", 0.45],
];

export const ReelQ: React.FC = () => (
  <AbsoluteFill style={{ background: C.bg }}>
    <Blurred />
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, transparent 50%, rgba(0,0,0,0.6) 100%)" }} />
    <Texts />
    <Audio src={staticFile("voice-q.mp3")} />
    {HITS.map(([sec, file, volume], i) => (
      <Sequence key={i} from={Math.round(sec * 30)} layout="none">
        <Audio src={staticFile(`sfx/${file}.wav`)} volume={volume * 0.8} />
      </Sequence>
    ))}
  </AbsoluteFill>
);
