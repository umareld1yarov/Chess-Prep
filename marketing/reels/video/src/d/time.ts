import type { W } from "../v2/time";

// Ролик Д: voice-d.mp3 (ElevenLabs, Artspace, eleven_v4), 11,0 с. Фразы — по паузам silencedetect,
// слова внутри — по whisper (public/captions-d.json).
export const END_D = 12.4;

const TABLE: [number, number, string][] = [
  [0, 0.05, "Был"], [0, 0.33, "мат"], [0, 0.67, "в"], [0, 0.78, "один"], [0, 1.23, "ход."],
  [1, 1.77, "А"], [1, 1.84, "ты"], [1, 1.97, "проиграл."],
  [2, 3.01, "Упущенных"], [2, 3.62, "побед —"], [2, 4.24, "22."],
  [3, 5.53, "Chess"], [3, 5.85, "Prep"], [3, 6.17, "находит"], [3, 6.74, "каждую"],
  [4, 7.3, "и"], [4, 7.36, "даёт"], [4, 7.76, "доиграть"], [4, 8.29, "её"], [4, 8.48, "против"], [4, 8.92, "бота."],
  [5, 9.7, "Доводи"], [5, 10.29, "до"], [5, 10.42, "победы."],
];
const ENDS: Record<number, number> = { 0: 1.5, 1: 2.69, 2: 5.12, 3: 7.2, 4: 9.43, 5: 10.95 };

export const WORDS_D: W[] = TABLE.map(([phrase, start, text], i) => {
  const next = TABLE[i + 1];
  return { text, start, end: next && next[0] === phrase ? next[1] : ENDS[phrase], phrase };
});
export const ph = (n: number) => WORDS_D.filter((w) => w.phrase === n);
export const wAt = (n: number, i = 0) => ph(n)[i].start;
