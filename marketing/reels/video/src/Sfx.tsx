import { Sequence, staticFile } from "remotion";
import { Audio } from "@remotion/media";

// Звуки по кадрам всего ролика (30 к/с). Кадры сцен — в Reel.tsx, события внутри сцен — в scenes/*.
export type Hit = [frame: number, file: string, volume: number];

const HOOK_WORDS = [1, 5, 28, 33, 42]; // появление слов хука (words.ts × 30 − 2)
const COUNTER = [116, 119, 122, 125, 128, 131];

const HITS: Hit[] = [
  ...HOOK_WORDS.map((f): Hit => [f, "tick", 0.5]),
  [50, "whip", 0.7], // перечёркнуто «дебютов»
  [64, "whoosh", 0.8], // → доска
  [79, "hit", 1], // кольцо на слоне
  [79, "switch", 0.5],
  [86, "whip", 0.6], // ферзь бьёт
  [112, "whoosh", 0.8], // → привычка
  ...COUNTER.map((f): Hit => [f, "tick", 0.35]),
  [170, "mouse-click", 0.6], // карточки зевков
  [179, "mouse-click", 0.6],
  [188, "mouse-click", 0.6],
  [230, "whoosh", 0.8], // → тренировка
  [262, "ding", 0.6], // лучший ход найден
  [300, "whoosh", 0.8], // → финал
  [302, "switch", 0.6], // логотип
  [375, "mouse-click", 0.7], // кнопка
];

export const Sfx: React.FC<{ hits?: Hit[] }> = ({ hits = HITS }) => (
  <>
    {hits.map(([from, file, volume], i) => (
      <Sequence key={i} from={from} layout="none" name={`sfx ${file}`}>
        <Audio src={staticFile(`sfx/${file}.wav`)} volume={volume} />
      </Sequence>
    ))}
  </>
);
