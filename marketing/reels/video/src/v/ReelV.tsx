import { AbsoluteFill, Sequence, staticFile } from "remotion";
import { Audio } from "@remotion/media";
import { Captions } from "../Captions";
import { Sfx, type Hit } from "../Sfx";
import { Shot } from "../Shot";
import { C } from "../theme";
import { Blunders } from "./Blunders";
import { CELLS_AT, CELL_STEP, Daily, SWITCH } from "./Daily";
import { CTA_AT, Goal, TARGET_AT } from "./Goal";
import { Rating } from "./Rating";
import { STAMP, Same } from "./Same";
import { WORDS_V, phraseFrame } from "./words";

// Ролик В «Рейтинг», 16 с. Сцены начинаются с фраз озвучки (v/words.ts).
const S = {
  rating: 0,
  blunders: phraseFrame(3),
  same: phraseFrame(4),
  daily: phraseFrame(6),
  goal: phraseFrame(7),
  end: 480,
};
export const DURATION_V = S.end;

const SCENES = [
  { name: "Rating", from: S.rating, to: S.blunders, el: <Rating /> },
  { name: "Blunders", from: S.blunders, to: S.same, el: <Blunders /> },
  { name: "Same", from: S.same, to: S.daily, el: <Same /> },
  { name: "Daily", from: S.daily, to: S.goal, el: <Daily /> },
  { name: "Goal", from: S.goal, to: S.end, el: <Goal /> },
];

const range = (n: number, f: (i: number) => Hit) => Array.from({ length: n }, (_, i) => f(i));

const HITS: Hit[] = [
  [2, "hit", 0.9],
  [49, "hit", 1], // «ни с места»
  [49, "switch", 0.5],
  [57, "mouse-click", 0.5],
  [S.blunders, "whoosh", 0.8],
  [S.blunders + 14, "hit", 1], // «2,3»
  ...range(3, (i) => [S.blunders + 24 + i * 5, "tick", 0.4]),
  [S.same, "whoosh", 0.8],
  ...range(3, (i) => [S.same + 3 + i * 6, "whip", 0.4]), // раздача карт
  [S.same + STAMP, "hit", 1], // штамп
  [S.same + STAMP, "switch", 0.6],
  [S.same + STAMP + 10, "tick", 0.5],
  [S.daily, "whoosh", 0.8],
  [S.daily + 10, "hit", 0.7], // кольцо на слоне
  [S.daily + SWITCH, "whoosh", 0.7],
  [S.daily + CELLS_AT, "hit", 0.6], // «12»
  ...range(12, (i) => [S.daily + CELLS_AT + 4 + i * CELL_STEP, "tick", 0.4]),
  [S.goal, "whoosh", 0.8],
  [S.goal, "switch", 0.6],
  [S.goal + TARGET_AT, "hit", 0.9], // «1500»
  [S.goal + TARGET_AT + 4, "ding", 0.6],
  [S.goal + CTA_AT, "mouse-click", 0.7],
];

export const ReelV: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: C.bg }}>
    {SCENES.map((s, i) => (
      <Sequence key={s.name} name={s.name} from={s.from} durationInFrames={s.to - s.from}>
        {i === 0 ? s.el : <Shot durationInFrames={s.to - s.from} dir={i % 2 ? 1 : -1}>{s.el}</Shot>}
      </Sequence>
    ))}
    <Captions words={WORDS_V} from={0} to={S.goal / 30} top={1420} />
    <Audio src={staticFile("voice-v-fast.mp3")} />
    <Sfx hits={HITS} />
  </AbsoluteFill>
);
