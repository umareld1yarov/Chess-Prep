import { Audio } from "@remotion/media";
import { CameraMotionBlur } from "@remotion/motion-blur";
import { AbsoluteFill, Sequence, staticFile, useCurrentFrame } from "remotion";
import { C } from "../theme";
import { FPS2, f } from "../v2/time";
import { Backdrop, Floor, Stage } from "../v2/World";
import { Boards, D4, E4, NXF6, QF6 } from "./Boards";
import { camG, camSpeedG } from "./camera";
import { Intro, KING_B, KING_W, KNOWN } from "./Intro";
import { BEAT, CTA, EARLY, LOGO, SPLIT, Twin } from "./Twin";

// Ролик Г «Обыграй друга» (vizavi_motion), стиль ролика В v2. Субтитров нет: каждая фраза
// написана в своей сцене кинетикой, ничего не повторяется дважды.
type Hit = [sec: number, file: string, volume: number];
const HITS: Hit[] = [
  [KING_W + 0.18, "hit", 0.8],
  [KING_B + 0.18, "hit", 0.9],
  [1.45, "whoosh", 0.7],
  ...Array.from({ length: 8 }, (_, i): Hit => [1.8 + i * 0.12, "tick", 0.25]),
  [KNOWN, "switch", 0.5],
  [3.5, "whoosh", 0.7],
  [E4, "mouse-click", 0.5],
  [E4 + 0.25, "mouse-click", 0.5],
  [D4 + 0.18, "mouse-click", 0.7],
  [D4 + 0.35, "ding", 0.3],
  [5.1, "whoosh", 0.7],
  [QF6, "mouse-click", 0.6],
  [NXF6, "hit", 1],
  [6.7, "whoosh", 0.7],
  [SPLIT, "whip", 0.6],
  [EARLY, "hit", 0.9],
  [9.5, "whoosh", 0.7],
  [LOGO + 0.1, "switch", 0.5],
  [BEAT + 0.45, "hit", 1],
  [CTA, "ding", 0.45],
];

const World: React.FC = () => (
  <Stage camera={camG}>
    <Floor />
    <Backdrop count={32} from={600} />
    <Intro />
    <Boards />
    <Twin />
  </Stage>
);

const Blurred: React.FC = () => {
  const t = useCurrentFrame() / FPS2;
  if (camSpeedG(t) < 1500) return <World />;
  return (
    <CameraMotionBlur samples={6} shutterAngle={200}>
      <World />
    </CameraMotionBlur>
  );
};

export const ReelG: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: C.bg }}>
    <Blurred />
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, transparent 55%, rgba(0,0,0,0.55) 100%)" }} />
    <Audio src={staticFile("voice-g.mp3")} />
    {HITS.map(([sec, file, volume], i) => (
      <Sequence key={i} from={f(sec)} layout="none">
        <Audio src={staticFile(`sfx/${file}.wav`)} volume={volume * 0.8} />
      </Sequence>
    ))}
  </AbsoluteFill>
);
