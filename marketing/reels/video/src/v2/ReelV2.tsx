import { Audio } from "@remotion/media";
import { CameraMotionBlur } from "@remotion/motion-blur";
import { AbsoluteFill, Sequence, staticFile, useCurrentFrame } from "remotion";
import { C } from "../theme";
import { camSpeed } from "./camera";
import { S1Rating, DROP, THUD } from "./S1Rating";
import { S2Blunders, SLAM } from "./S2Blunders";
import { S3Same, DEAL, STAMP } from "./S3Same";
import { S4Daily, FIND, GIVE, TWELVE } from "./S4Daily";
import { S5Goal } from "./S5Goal";
import { Subtitles } from "./Subtitles";
import { FPS2, at, atWord, f, phrase } from "./time";
import { Backdrop, Floor, Stage } from "./World";

// Ролик В v2 (vizavi_motion): один пролёт камеры над тёмной доской через пять станций.
// Текст не дублируется: где сцена сама пишет сказанное (кинетика), субтитров нет;
// субтитры — только у фраз «И чаще всего — один и тот же.» и «Chess Prep находит его в твоих партиях».
const P6 = phrase(6);
const PAGES = [phrase(4), phrase(5), P6.slice(0, 4), P6.slice(4, 7)];

type Hit = [sec: number, file: string, volume: number];
const HITS: Hit[] = [
  [DROP + 0.15, "hit", 0.8], // 1312 падает
  [THUD, "hit", 1], // «ни с места»
  [THUD, "switch", 0.45],
  [2.75, "whoosh", 0.7], // пролёт к «Вот почему»
  [SLAM, "hit", 1], // 2,3
  ...Array.from({ length: 6 }, (_, i): Hit => [SLAM + 0.1 + i * 0.09, "tick", 0.3]), // фишки-зевки
  [5.9, "whoosh", 0.7],
  ...[0, 1, 2].map((i): Hit => [DEAL + i * 0.11 + 0.15, "whip", 0.4]), // раздача карт
  [STAMP, "hit", 1], // штамп
  [STAMP, "switch", 0.55],
  [8.5, "whoosh", 0.7],
  [FIND, "mouse-click", 0.6], // кольцо на слоне
  [GIVE, "whip", 0.5], // клетки вылетают
  [TWELVE, "hit", 0.7],
  ...Array.from({ length: 12 }, (_, i): Hit => [TWELVE + 0.15 + i * 0.05, "tick", 0.28]),
  [12.8, "whoosh", 0.7],
  [at(7), "switch", 0.5], // логотип
  [atWord(9, 0), "hit", 0.9], // 1500
  [atWord(9, 0) + 0.05, "ding", 0.45],
];

const World: React.FC = () => (
  <Stage>
    <Floor />
    <Backdrop />
    <S1Rating />
    <S2Blunders />
    <S3Same />
    <S4Daily />
    <S5Goal />
  </Stage>
);

/** Смаз движения — только на быстрых пролётах камеры, на станциях кадр резкий. */
const Blurred: React.FC = () => {
  const t = useCurrentFrame() / FPS2;
  if (camSpeed(t) < 1500) return <World />;
  return (
    <CameraMotionBlur samples={6} shutterAngle={200}>
      <World />
    </CameraMotionBlur>
  );
};

export const ReelV2: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: C.bg }}>
    <Blurred />
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, transparent 55%, rgba(0,0,0,0.55) 100%)" }} />
    <Subtitles pages={PAGES} />
    <Audio src={staticFile("voice-v-fast.mp3")} />
    {HITS.map(([sec, file, volume], i) => (
      <Sequence key={i} from={f(sec)} layout="none">
        <Audio src={staticFile(`sfx/${file}.wav`)} volume={volume * 0.8} />
      </Sequence>
    ))}
  </AbsoluteFill>
);
