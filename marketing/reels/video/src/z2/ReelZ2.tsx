import { Audio } from "@remotion/media";
import { CameraMotionBlur } from "@remotion/motion-blur";
import { AbsoluteFill, interpolate, Sequence, staticFile } from "remotion";
import { C, fontFamily } from "../theme";
import { type Key, speedOf, track } from "../v2/camera";
import { KLine } from "../v2/Kinetic";
import { Obj, Stage } from "../v2/World";
import { Logo, Panel } from "../kit/Panel";
import { clamp, useSpring, useT } from "../kit/motion";
import { ph, wAt } from "./time";

// Ролик Щ «Экстренный выпуск» (vizavi_motion). Язык — газета из старого кино: полоса влетает
// вращаясь, заголовки «печатаются» под голос — 30 новых партий, +16 −14, зевков больше обычного
// (53 против ~38), «СНОВА h6». Потом газета улетает, и под ней — настоящая строка «С прошлого
// входа» в «Моей игре»: то же самое одной строкой, клик по «снова 4… h6».
const SERIF = "Georgia, 'Times New Roman', serif";
const INK = "#1d1b17";
const PAPER = "#efe8d8";
const PW = 900;
const PH = 1400;
const Z_P = -1800;
const AWAY = 15.3;

const K: Key[] = [
  [0, 0, 0, 260, 0, 0, 0],
  [1.2, 0, -80, 200, 0, 0, 0],
  [2.6, 0, -330, 90, 0, 0, 0],
  [4.1, 0, -260, 110, 0, 0, 0],
  [4.6, 0, -90, 90, 0, 0, 0],
  [6.7, 0, -80, 110, 0, 0, 0],
  [7.2, 0, 170, 90, 0, 0, 0],
  [11.2, 0, 190, 110, 0, 0, 0],
  [11.7, 0, 500, 90, 0, 0, 0],
  [AWAY - 0.1, 0, 500, 120, 0, 0, 0],
  [AWAY + 0.5, 0, 150, Z_P + 150, 0, 0, 0],
  [19.8, 0, 240, Z_P + 20, 0, 0, 0],
  [21.9, 0, 240, Z_P + 40, 0, 0, 0],
  [22.4, 0, 0, Z_P + 230, 0, 0, 0],
  [23.8, 0, 0, Z_P + 210, 0, 0, 0],
];
const cam = track(K);
const camSpeed = speedOf(cam);

/** Блок газеты «печатается» в момент слова: до того — серые строки-заглушки. */
const Block: React.FC<{ at: number; y: number; h: number; children: React.ReactNode }> = ({ at, y, h, children }) => {
  const t = useT();
  const ink = interpolate(t, [at, at + 0.18], [0, 1], clamp);
  const s = useSpring(at, { damping: 12, stiffness: 260 });
  return (
    <div style={{ position: "absolute", left: 50, width: PW - 100, top: y, height: h }}>
      <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", gap: 18, paddingTop: 20, opacity: 1 - ink }}>
        {Array.from({ length: Math.max(2, Math.floor(h / 46)) }, (_, i) => (
          <div key={i} style={{ height: 16, width: `${92 - ((i * 37) % 30)}%`, borderRadius: 4, background: "rgba(29,27,23,0.13)" }} />
        ))}
      </div>
      <div style={{ position: "absolute", inset: 0, opacity: ink, scale: String(1.08 - 0.08 * s), transformOrigin: "50% 30%" }}>{children}</div>
    </div>
  );
};

const Paper: React.FC = () => {
  const t = useT();
  const spin = interpolate(t, [0, 0.95], [1, 0], { ...clamp, easing: (v) => 1 - (1 - v) ** 3 });
  const away = interpolate(t, [AWAY, AWAY + 0.5], [0, 1], { ...clamp, easing: (v) => v * v });
  const bars = interpolate(t, [wAt(3, 3), wAt(3, 3) + 0.5], [0, 1], { ...clamp, easing: (v) => 1 - (1 - v) ** 3 });
  const base = interpolate(t, [wAt(3, 5), wAt(3, 5) + 0.5], [0, 1], { ...clamp, easing: (v) => 1 - (1 - v) ** 3 });
  const stamp = useSpring(wAt(4, 2), { damping: 9, stiffness: 260 });
  if (away >= 1) return null;
  return (
    <Obj z={-1400 * spin} y={away * 900} rz={-2 + spin * 900} rx={away * 75} dof={0} fog={false} style={{ opacity: 1 - away * 0.6 }}>
      <div style={{ position: "relative", width: PW, height: PH, background: PAPER, borderRadius: 6, boxShadow: "0 60px 140px rgba(0,0,0,0.85)", backgroundImage: "radial-gradient(rgba(0,0,0,0.05) 1px, transparent 1px)", backgroundSize: "6px 6px", fontFamily: SERIF, color: INK }}>
        <div style={{ position: "absolute", left: 40, right: 40, top: 40, borderTop: `6px solid ${INK}`, borderBottom: `2px solid ${INK}`, padding: "16px 0 12px", textAlign: "center", fontWeight: 900, fontSize: 58, letterSpacing: 1, whiteSpace: "nowrap" }}>ВЕСТНИК ТВОЕЙ ИГРЫ</div>
        <div style={{ position: "absolute", left: 40, right: 40, top: 168, display: "flex", justifyContent: "space-between", fontSize: 22, fontStyle: "italic", borderBottom: `2px solid ${INK}`, paddingBottom: 10 }}>
          <span>Суббота, 12 декабря</span>
          <span style={{ fontWeight: 800, fontStyle: "normal", color: "#a3221a" }}>ЭКСТРЕННЫЙ ВЫПУСК</span>
          <span>с прошлого входа</span>
        </div>
        <Block at={wAt(1, 3)} y={230} h={300}>
          <div style={{ fontWeight: 900, fontSize: 118, lineHeight: 1, textAlign: "center", letterSpacing: -2 }}>30 НОВЫХ<br />ПАРТИЙ</div>
        </Block>
        <Block at={wAt(2, 0)} y={550} h={160}>
          <div style={{ display: "flex", justifyContent: "center", alignItems: "baseline", gap: 60, borderTop: `2px solid ${INK}`, paddingTop: 14 }}>
            <span style={{ fontWeight: 900, fontSize: 120, color: "#1f6b43", opacity: t >= wAt(2, 1) ? 1 : 0.15 }}>+16</span>
            <span style={{ fontWeight: 900, fontSize: 120, color: "#a3221a", opacity: t >= wAt(2, 3) ? 1 : 0.15 }}>−14</span>
          </div>
        </Block>
        <Block at={wAt(3, 0)} y={730} h={320}>
          <div style={{ borderTop: `2px solid ${INK}`, paddingTop: 14 }}>
            <div style={{ fontWeight: 900, fontSize: 44, textAlign: "center", letterSpacing: 0 }}>ЗЕВКОВ БОЛЬШЕ ОБЫЧНОГО</div>
            <div style={{ display: "flex", flexDirection: "column", gap: 22, marginTop: 30, fontFamily }}>
              <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
                <span style={{ width: 150, fontSize: 34, fontWeight: 700 }}>сейчас</span>
                <div style={{ height: 70, width: 480 * bars, background: "#a3221a", borderRadius: 6 }} />
                <span style={{ fontSize: 64, fontWeight: 900, color: "#a3221a", opacity: bars }}>53</span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
                <span style={{ width: 150, fontSize: 34, fontWeight: 700 }}>обычно</span>
                <div style={{ height: 70, width: 480 * (38 / 53) * base, background: "#8b8578", borderRadius: 6 }} />
                <span style={{ fontSize: 64, fontWeight: 900, color: "#5d584e", opacity: base }}>~38</span>
              </div>
            </div>
          </div>
        </Block>
        <Block at={wAt(4, 1)} y={1075} h={290}>
          <div style={{ borderTop: `2px solid ${INK}`, paddingTop: 10, textAlign: "center" }}>
            <div style={{ fontWeight: 900, fontSize: 112, lineHeight: 1 }}>
              СНОВА <span style={{ fontStyle: "italic" }}>h6</span>
            </div>
            <div style={{ fontSize: 34, fontStyle: "italic", marginTop: 14 }}>4… h6 и 3… h6 — привычка в дебюте</div>
          </div>
          {t >= wAt(4, 2) && (
            <div style={{ position: "absolute", right: 0, top: -20, padding: "8px 22px", border: "6px solid #a3221a", color: "#a3221a", fontFamily, fontWeight: 900, fontSize: 46, transform: "rotate(10deg)", scale: String(1.8 - 0.8 * stamp), background: "rgba(239,232,216,0.85)" }}>×2</div>
          )}
        </Block>
      </div>
    </Obj>
  );
};

const Screen: React.FC = () => {
  const t = useT();
  const box = interpolate(t, [wAt(5, 4), wAt(5, 4) + 0.2], [0, 1], clamp);
  const cur = interpolate(t, [20.25, 20.95], [0, 1], { ...clamp, easing: (v) => v * v * (3 - 2 * v) });
  const click = t > 21.0 && t < 21.18 ? 0.8 : 1;
  const fade = interpolate(t, [22.0, 22.3], [1, 0.25], clamp);
  return (
    <Obj z={Z_P} y={60} dof={0.2} fog={false} style={{ opacity: fade }}>
      <Panel src="shots/z2-me.png" w={860} h={680} top={250} style={{ border: `3px solid ${C.amber}` }}>
        <div style={{ position: "absolute", left: 26, width: 808, top: 436, height: 216, borderRadius: 18, border: `5px solid ${C.amber}`, opacity: box, boxShadow: `0 0 50px ${C.amber}` }} />
        {t > 20.1 && (
          <svg width={70} height={90} viewBox="0 0 70 90" style={{ position: "absolute", left: 620 - 440 * cur, top: 900 - 290 * cur, scale: String(click), filter: "drop-shadow(0 8px 14px rgba(0,0,0,0.7))" }}>
            <path d="M5 5 L5 70 L22 55 L34 84 L46 79 L34 51 L58 51 Z" fill="#fff" stroke="#111" strokeWidth={4} strokeLinejoin="round" />
          </svg>
        )}
      </Panel>
    </Obj>
  );
};

const Final: React.FC = () => {
  const t = useT();
  const cta = useSpring(22.3);
  return (
    <>
      <Obj z={Z_P + 100} y={-120} dof={0} fog={false}>
        <div style={{ display: "flex", alignItems: "center", gap: 26, opacity: interpolate(t, [22.05, 22.3], [0, 1], clamp) }}>
          <Logo size={54} />
          <span style={{ fontFamily, fontSize: 92, fontWeight: 800, color: C.text, textShadow: "0 8px 30px rgba(0,0,0,0.9)" }}>Chess Prep</span>
        </div>
      </Obj>
      <Obj z={Z_P + 100} y={110} dof={0} fog={false}>
        <div style={{ padding: "28px 60px", borderRadius: 999, background: C.felt, color: "#0e1a14", fontFamily, fontSize: 58, fontWeight: 800, opacity: t >= 22.3 ? 1 : 0, scale: String(0.6 + 0.4 * cta) }}>Ссылка в профиле</div>
      </Obj>
    </>
  );
};

const World: React.FC = () => (
  <Stage camera={cam}>
    <Paper />
    <Screen />
    <Final />
  </Stage>
);

const Blurred: React.FC = () => {
  const t = useT();
  const spinning = t < 0.95;
  if (camSpeed(t) < 1500 && !spinning) return <World />;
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
    <Line top={140} from={15.52} to={19.9}>
      <KLine words={ph(5).slice(0, 5)} size={50} color={(_, i) => (i < 2 ? C.felt : C.text)} />
    </Line>
    <Line top={225} from={17.86} to={19.9}>
      <KLine words={ph(5).slice(5)} size={50} color={(_, i) => (i === 1 ? C.amber : C.text)} />
    </Line>
    <Line top={140} from={20.25} to={22.05}>
      <KLine words={ph(6)} size={66} color={(_, i) => (i === 4 ? C.felt : C.text)} />
    </Line>
  </>
);

type Hit = [number, string, number];
const HITS: Hit[] = [
  [0.02, "whoosh", 0.8],
  [0.9, "hit", 0.9],
  [wAt(1, 3), "hit", 0.6],
  [wAt(2, 1), "tick", 0.6],
  [wAt(2, 3), "tick", 0.6],
  [wAt(3, 0), "switch", 0.5],
  [wAt(3, 3), "hit", 0.5],
  [wAt(4, 2), "hit", 0.8],
  [AWAY, "whoosh", 0.8],
  [wAt(5, 4), "ding", 0.4],
  [21.02, "mouse-click", 0.8],
  [22.3, "ding", 0.45],
];

export const ReelZ2: React.FC = () => (
  <AbsoluteFill style={{ background: C.bg }}>
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 40%, rgba(239,232,216,0.08), transparent 60%)" }} />
    <Blurred />
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, transparent 50%, rgba(0,0,0,0.6) 100%)" }} />
    <Texts />
    <Audio src={staticFile("voice-z2.mp3")} />
    {HITS.map(([sec, file, volume], i) => (
      <Sequence key={i} from={Math.round(sec * 30)} layout="none">
        <Audio src={staticFile(`sfx/${file}.wav`)} volume={volume * 0.8} />
      </Sequence>
    ))}
  </AbsoluteFill>
);
