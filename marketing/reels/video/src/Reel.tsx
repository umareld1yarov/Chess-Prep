import { AbsoluteFill, Sequence, staticFile } from "remotion";
import { Audio } from "@remotion/media";
import { Captions } from "./Captions";
import { Blunder } from "./scenes/Blunder";
import { Habit } from "./scenes/Habit";
import { Hook } from "./scenes/Hook";
import { Outro } from "./scenes/Outro";
import { Train } from "./scenes/Train";
import { Sfx } from "./Sfx";
import { Shot } from "./Shot";
import { C } from "./theme";

// Сценарий А, 13,5 с. Границы сцен — по паузам ускоренной озвучки (src/words.ts).
const SCENES = [
  { name: "Hook", from: 0, len: 64, el: <Hook /> },
  { name: "Blunder", from: 64, len: 48, el: <Blunder /> },
  { name: "Habit", from: 112, len: 118, el: <Habit /> },
  { name: "Train", from: 230, len: 70, el: <Train /> },
  { name: "Outro", from: 300, len: 105, el: <Outro /> },
];

export const Reel: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: C.bg }}>
    {SCENES.map((s, i) => (
      <Sequence key={s.name} name={s.name} from={s.from} durationInFrames={s.len}>
        {i === 0 ? s.el : <Shot durationInFrames={s.len} dir={i % 2 ? 1 : -1}>{s.el}</Shot>}
      </Sequence>
    ))}
    <Captions from={64 / 30} to={112 / 30} top={1390} />
    <Captions from={112 / 30} to={230 / 30} top={1440} />
    <Captions from={230 / 30} to={300 / 30} top={1440} />
    <Audio src={staticFile("voice-a-fast.mp3")} />
    <Sfx />
  </AbsoluteFill>
);
