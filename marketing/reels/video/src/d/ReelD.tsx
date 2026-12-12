import { Audio } from "@remotion/media";
import { CameraMotionBlur } from "@remotion/motion-blur";
import { AbsoluteFill, Img, interpolate, Sequence, staticFile } from "remotion";
import { C, fontFamily } from "../theme";
import { type Key, speedOf, track } from "../v2/camera";
import { KLine, KWord } from "../v2/Kinetic";
import { Obj, Stage } from "../v2/World";
import { Board } from "../g/Board";
import { Cursor } from "../kit/Cursor";
import { clamp, easeOut, useSpring, useT } from "../kit/motion";
import { ph, wAt } from "./time";

// Ролик Д «Был мат в один ход» (vizavi_motion). Свой язык: не коридор, а одна настоящая доска
// макро-планом (хук), её «падение», затем настоящие экраны Chess Prep в 2.5D с курсором.
// Партия 10 дек. (рапид, вы чёрными): 15…♘g3# был, сыграно 15…♘f2+, итог — поражение.
const GAME = "e4 e5 Nf3 d6 h3 Nc6 Bc4 h6 O-O Na5 Be2 Be6 d3 Nf6 Nh2 Qd7 f4 d5 f5 dxe4 fxe6 Qxe6 dxe4 Nxe4 Qe1 Bd6 Qxa5 Bc5+ Kh1".split(" ");
const MATE = wAt(0, 1) + 0.1;
const LOST = wAt(1, 2);
const S2 = -1800;
const S3 = -3600;
const S4 = -5400;
const TWENTY2 = wAt(2, 2);
const FIND = wAt(3, 3);
const BOT = wAt(4, 2);
const WIN = wAt(5, 2);

const K: Key[] = [
  [0, -260, -150, -330, 0, 0, 0],
  [0.9, -130, -60, -40, 0, 0, -2],
  [1.6, 0, 0, 150, 0, 0, 0],
  [2.55, 0, 40, 190, 4, 0, 0],
  [3.0, 0, -20, S2 + 380, 0, 6, 0],
  [5.2, 30, 0, S2 + 160, 0, -2, 0],
  [7.0, 0, 0, S2 + 150, 0, 0, 0],
  [7.45, 0, 0, S3 + 330, 0, -5, 0],
  [9.45, 0, 0, S3 + 150, 0, 0, 0],
  [9.75, 0, -30, S4 + 380, 0, 4, 0],
  [12.4, 0, 0, S4 + 160, 0, 0, 0],
];
const cam = track(K);
const camSpeed = speedOf(cam);

const crack = [
  [0, 0, -260, -180], [0, 0, 220, -240], [0, 0, 300, 120], [0, 0, -120, 300], [0, 0, -330, 60],
  [-260, -180, -420, -150], [220, -240, 260, -420], [300, 120, 470, 200], [-120, 300, -90, 470],
];

const Hook: React.FC = () => {
  const t = useT();
  const fall = interpolate(t, [LOST + 0.1, 2.75], [0, 1], { ...clamp, easing: (x) => x * x });
  const shake = t > LOST && t < LOST + 0.4 ? Math.sin(t * 90) * 14 * (1 - (t - LOST) / 0.4) : 0;
  const crackP = interpolate(t, [LOST + 0.05, LOST + 0.25], [0, 1], clamp);
  const gray = interpolate(t, [LOST, LOST + 0.3], [0, 1], clamp);
  const mate = useSpring(MATE, { damping: 9, stiffness: 220 });
  return (
    <>
      <Obj z={0} y={-640} dof={0} fog={false}>
        <KLine words={ph(0).slice(0, 2)} size={150} color={(_, i) => (i === 1 ? C.felt : C.text)} />
      </Obj>
      <Obj z={0} y={-490} dof={0} fog={false}>
        <KLine words={ph(0).slice(2)} size={150} />
      </Obj>
      <Obj z={-fall * 500} x={shake} y={60 + fall * 420} rx={fall * 55} dof={0} fog={false}>
        <div style={{ position: "relative", filter: `grayscale(${gray}) brightness(${1 - gray * 0.35})` }}>
          <Board
            size={960}
            orientation="black"
            start={GAME}
            moves={[{ san: "Nf2+", at: LOST }]}
            arrows={t < LOST ? [{ from: "e4", to: "g3", color: C.felt, at: MATE - 0.15 }] : []}
            rings={[{ sq: "f2", color: C.loss, at: LOST + 0.15 }]}
          />
          {t < LOST && (
            <div style={{ position: "absolute", left: 120 * 1.5 - 70, top: 120 * 2.5 - 70, width: 140, height: 140, borderRadius: 24, border: `10px solid ${C.felt}`, opacity: mate, scale: String(1.8 - 0.8 * mate), boxShadow: `0 0 60px ${C.felt}` }} />
          )}
          <svg width={960} height={960} style={{ position: "absolute", inset: 0, opacity: crackP }}>
            <g transform={`translate(${120 * 2.5} ${120 * 1.5})`}>
              {crack.map(([x1, y1, x2, y2], i) => (
                <line key={i} x1={x1} y1={y1} x2={x1 + (x2 - x1) * crackP} y2={y1 + (y2 - y1) * crackP} stroke="#fff" strokeWidth={5} strokeLinecap="round" opacity={0.85} />
              ))}
            </g>
          </svg>
        </div>
      </Obj>
      <Obj z={0} y={600} dof={0} fog={false}>
        <KLine words={ph(1)} size={130} color={(_, i) => (i === 2 ? C.loss : C.text)} />
      </Obj>
    </>
  );
};

const Panel: React.FC<{ src: string; w: number; h: number; top?: number; style?: React.CSSProperties }> = ({ src, w, h, top = 0, style }) => (
  <div style={{ width: w, height: h, overflow: "hidden", borderRadius: 36, border: `2px solid ${C.line}`, boxShadow: "0 60px 120px rgba(0,0,0,0.75)", background: C.bg, ...style }}>
    <Img src={staticFile(src)} style={{ width: w, marginTop: -top }} />
  </div>
);

const Wins: React.FC = () => {
  const t = useT();
  const count = Math.round(interpolate(t, [TWENTY2 - 0.25, TWENTY2 + 0.2], [0, 22], { ...clamp, easing: easeOut }));
  const slam = useSpring(TWENTY2, { damping: 8, stiffness: 200 });
  const lift = useSpring(FIND - 0.45, { damping: 14, stiffness: 140 });
  const glow = interpolate(t, [FIND, FIND + 0.2], [0, 1], clamp);
  const out2 = interpolate(t, [5.3, 5.45], [1, 0], clamp);
  return (
    <>
      <Obj z={S2} y={-780} dof={0} fog={false} style={{ opacity: out2 }}>
        <KLine words={ph(2).slice(0, 2)} size={92} />
      </Obj>
      <Obj z={S2} x={-20} y={-570} dof={0} fog={false}>
        <div style={{ fontFamily, fontWeight: 800, fontSize: 300, lineHeight: 1, color: C.loss, opacity: t >= TWENTY2 - 0.25 ? out2 : 0, scale: String(1 + (1 - slam) * 0.5), letterSpacing: -10 }}>{count}</div>
      </Obj>
      <Obj z={S2} y={-800} dof={0} fog={false}>
        <KLine words={ph(3).slice(0, 2)} size={104} color={() => C.felt} />
      </Obj>
      <Obj z={S2 - 120} x={-20} y={260} ry={-10} dof={0.3} fog={false}>
        <Panel src="shots/d-wins-top.png" w={820} h={1180} top={362} style={{ opacity: 1 - lift * 0.45 }} />
      </Obj>
      <Obj z={S2 + lift * 260} x={lift * 30} y={230} dof={0} fog={false}>
        <div style={{ opacity: lift, borderRadius: 28, overflow: "hidden", border: `5px solid ${glow ? C.felt : C.line}`, boxShadow: `0 40px 90px rgba(0,0,0,0.7), 0 0 ${60 * glow}px rgba(79,174,132,0.6)` }}>
          <Img src={staticFile("shots/d-win-2.png")} style={{ width: 760, display: "block" }} />
        </div>
      </Obj>
      <Obj z={S2} y={-670} dof={0} fog={false}>
        <KLine words={ph(3).slice(2)} size={104} />
      </Obj>
    </>
  );
};

const Convert: React.FC = () => {
  const t = useT();
  const sel = interpolate(t, [BOT + 0.35, BOT + 0.5], [0, 1], clamp);
  return (
    <>
      <Obj z={S3} y={-790} dof={0} fog={false}>
        <KLine words={ph(4).slice(0, 3)} size={92} />
      </Obj>
      <Obj z={S3} y={-675} dof={0} fog={false}>
        <KLine words={ph(4).slice(3)} size={92} color={(_, i) => (i === 2 ? C.felt : C.text)} />
      </Obj>
      <Obj z={S3} y={170} dof={0.3} fog={false}>
        <div style={{ position: "relative" }}>
          <Panel src="shots/d-convert.png" w={820} h={1240} top={246} />
          <div style={{ position: "absolute", left: 316, top: 1031, width: 94, height: 94, background: "rgba(232,195,122,0.55)", opacity: sel }} />
        </div>
      </Obj>
    </>
  );
};

const Outro: React.FC = () => {
  const t = useT();
  const fill = interpolate(t, [WIN - 0.1, WIN + 0.5], [0, 1], { ...clamp, easing: easeOut });
  const cta = useSpring(WIN + 0.6);
  const cells = [C.felt, "#e9dcc0", "#b58c62", C.amber];
  return (
    <>
      <Obj z={S4} y={-330} dof={0} fog={false}>
        <KWord w={ph(5)[0]} size={190} />
      </Obj>
      <Obj z={S4} y={-130} dof={0} fog={false}>
        <div style={{ position: "relative" }}>
          <KLine words={ph(5).slice(1)} size={190} color={() => C.felt} />
          <div style={{ position: "absolute", left: 0, bottom: -24, height: 18, borderRadius: 9, width: `${fill * 100}%`, background: C.felt, boxShadow: `0 0 40px ${C.felt}` }} />
        </div>
      </Obj>
      <Obj z={S4} y={230} dof={0} fog={false}>
        <div style={{ display: "flex", alignItems: "center", gap: 24, opacity: interpolate(t, [WIN, WIN + 0.3], [0, 1], clamp) }}>
          <div style={{ display: "grid", gridTemplateColumns: "48px 48px" }}>
            {cells.map((c, i) => <div key={c} style={{ width: 48, height: 48, background: c, borderRadius: ["14px 0 0 0", "0 14px 0 0", "0 0 0 14px", "0 0 14px 0"][i] }} />)}
          </div>
          <span style={{ fontFamily, fontSize: 72, fontWeight: 800, color: C.text }}>Chess Prep</span>
        </div>
      </Obj>
      <Obj z={S4} y={440} dof={0} fog={false}>
        <div style={{ padding: "28px 60px", borderRadius: 999, background: C.felt, color: "#0e1a14", fontFamily, fontSize: 58, fontWeight: 800, opacity: t >= WIN + 0.6 ? 1 : 0, scale: String(0.6 + 0.4 * cta) }}>Ссылка в профиле</div>
      </Obj>
    </>
  );
};

const rand = (i: number) => {
  const x = Math.sin(i * 77.7 + 3.3) * 43758.5453;
  return x - Math.floor(x);
};

const World: React.FC = () => (
  <Stage camera={cam}>
    {Array.from({ length: 50 }, (_, i) => (
      <Obj key={i} x={(rand(i) - 0.5) * 2200} y={(rand(i + 1) - 0.5) * 3000} z={400 - rand(i + 2) * 6400} dof={0}>
        <div style={{ width: 10, height: 10, borderRadius: 5, background: i % 5 ? "rgba(255,255,255,0.18)" : "rgba(79,174,132,0.5)" }} />
      </Obj>
    ))}
    <Hook />
    <Wins />
    <Convert />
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
  [0.02, "whoosh", 0.8],
  [MATE, "hit", 0.9],
  [MATE + 0.05, "ding", 0.35],
  [LOST, "hit", 1],
  [LOST + 0.05, "whip", 0.6],
  [2.75, "whoosh", 0.7],
  [TWENTY2, "hit", 1],
  ...Array.from({ length: 6 }, (_, i): Hit => [TWENTY2 - 0.25 + i * 0.07, "tick", 0.25]),
  [FIND - 0.45, "whoosh", 0.4],
  [FIND, "mouse-click", 0.7],
  [7.15, "whoosh", 0.7],
  [BOT + 0.35, "mouse-click", 0.7],
  [9.5, "whoosh", 0.7],
  [WIN, "hit", 0.8],
  [WIN + 0.6, "ding", 0.45],
];

export const ReelD: React.FC = () => (
  <AbsoluteFill style={{ background: `radial-gradient(ellipse at 50% 40%, #16231d 0%, ${C.bg} 60%)` }}>
    <Blurred />
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, transparent 55%, rgba(0,0,0,0.6) 100%)" }} />
    <Cursor
      from={5.6}
      to={7.2}
      path={[
        [5.6, 1000, 1500],
        [6.5, 865, 1188],
        [7.2, 865, 1188],
      ]}
      clicks={[FIND]}
    />
    <Cursor
      from={7.8}
      to={9.5}
      path={[
        [7.8, 980, 1600],
        [8.9, 499, 1436],
        [9.5, 499, 1436],
      ]}
      clicks={[BOT + 0.35]}
    />
    <Audio src={staticFile("voice-d.mp3")} />
    {HITS.map(([sec, file, volume], i) => (
      <Sequence key={i} from={Math.round(sec * 30)} layout="none">
        <Audio src={staticFile(`sfx/${file}.wav`)} volume={volume * 0.8} />
      </Sequence>
    ))}
  </AbsoluteFill>
);
