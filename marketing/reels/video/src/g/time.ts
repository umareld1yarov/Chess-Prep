import type { W } from "../v2/time";

// Ролик Г: озвучка voice-g.mp3 без ускорения. Начало фразы — конец паузы (silencedetect),
// слова внутри — по whisper (public/captions-g.json).
export const END_G = 13.2;
export const VOICE_END_G = 11.73;

const TABLE: [phrase: number, start: number, text: string][] = [
  [0, 0.05, "Завтра"], [0, 0.46, "играешь"], [0, 1.02, "с"], [0, 1.1, "другом?"],
  [1, 1.62, "Его"], [1, 1.96, "слабости"], [1, 2.52, "уже"], [1, 2.74, "известны."],
  [2, 3.63, "Вот"], [2, 3.84, "куда"], [2, 4.14, "вести"], [2, 4.53, "партию."],
  [3, 5.23, "Вот"], [3, 5.46, "где"], [3, 5.74, "он"], [3, 5.97, "зевает."],
  [4, 6.78, "Сыграй"], [4, 7.31, "с"], [4, 7.36, "его"], [4, 7.57, "двойником —"],
  [5, 8.57, "заранее."],
  [6, 9.68, "Chess"], [6, 10.07, "Prep"],
  [7, 10.74, "Обыграй"], [7, 11.24, "друга."],
];

const ENDS: Record<number, number> = { 0: 1.3, 1: 3.38, 2: 5.04, 3: 6.5, 4: 8.17, 5: 9.29, 6: 10.45, 7: 11.73 };

export const WORDS_G: W[] = TABLE.map(([phrase, start, text], i) => {
  const next = TABLE[i + 1];
  const end = next && next[0] === phrase ? next[1] : ENDS[phrase];
  return { text, start, end, phrase };
});

export const ph = (n: number) => WORDS_G.filter((w) => w.phrase === n);
export const wAt = (n: number, i = 0) => ph(n)[i].start;
