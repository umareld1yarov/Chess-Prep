import type { W } from "../v2/time";

// Ролик Е: voice-e.mp3 (13,8 с). Фразы — по паузам silencedetect, слова — по whisper.
export const END_E = 15.0;

const TABLE: [number, number, string][] = [
  [0, 0.05, "Ты"], [0, 0.3, "снова"], [0, 0.69, "сыграл"], [0, 1.27, "h6."],
  [1, 2.08, "6"], [1, 2.6, "партий"], [1, 3.09, "из"], [1, 3.3, "6."],
  [2, 4.01, "А"], [2, 4.11, "лучше"], [2, 4.9, "был"], [2, 5.25, "♘f6."],
  [3, 6.22, "Здесь"], [3, 6.82, "ты"], [3, 7.09, "набираешь"], [3, 8.36, "43%"], [3, 8.81, "вместо"], [3, 9.61, "57%."],
  [4, 10.42, "Chess"], [4, 10.75, "Prep"], [4, 10.98, "находит"], [4, 11.45, "такие"], [4, 11.83, "привычки"],
  [5, 12.59, "и"], [5, 12.65, "отучает"], [5, 13.14, "от"], [5, 13.29, "них."],
];
const ENDS: Record<number, number> = { 0: 1.84, 1: 3.71, 2: 5.95, 3: 10.0, 4: 12.48, 5: 13.72 };

export const WORDS_E: W[] = TABLE.map(([phrase, start, text], i) => {
  const next = TABLE[i + 1];
  return { text, start, end: next && next[0] === phrase ? next[1] : ENDS[phrase], phrase };
});
export const ph = (n: number) => WORDS_E.filter((w) => w.phrase === n);
export const wAt = (n: number, i = 0) => ph(n)[i].start;
