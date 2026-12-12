// Время каждого слова озвучки. Фразы привязаны к паузам (ffmpeg silencedetect) исходной записи,
// внутри фразы время делится по длине слов. «12|двенадцать» — на экране «12», длительность по сказанному.
export type Word = { text: string; start: number; end: number; phrase: number };
export type Phrase = [from: number, to: number, text: string];

export function buildWords(phrases: Phrase[], speed: number): Word[] {
  return phrases.flatMap(([from, to, text], phrase) => {
    const parts = text.split(" ").filter(Boolean); // пустая фраза держит номера следующих
    const spoken = (w: string) => w.split("|").pop() ?? w;
    const weight = parts.map((w) => spoken(w).replace(/[^\p{L}]/gu, "").length + 1);
    const total = weight.reduce((a, b) => a + b, 0);
    let t = from / speed;
    return parts.map((w, i) => {
      const d = ((to - from) / speed) * (weight[i] / total);
      const word = { text: w.split("|")[0], start: t, end: t + d, phrase };
      t += d;
      return word;
    });
  });
}

// Ролик А: voice-a.mp3, ускорена в 1,12 раза (voice-a-fast.mp3, ffmpeg atempo).
export const SPEED = 1.12;
export const WORDS = buildWords(
  [
    [0.05, 2.16, "Ты проигрываешь не из-за дебютов."],
    [2.62, 3.4, "А вот так."],
    [0, 0, ""],
    [3.89, 8.36, "Chess Prep находит ошибки, которые ты повторяешь из партии в партию."],
    [8.59, 9.7, "И даёт их решать,"],
    [10.0, 11.2, "пока не перестанешь."],
    [11.62, 12.41, "Chess Prep —"],
    [12.64, 14.26, "шахматы без зевков."],
  ],
  SPEED,
);

export const wordsOf = (phrases: number[], words: Word[] = WORDS) =>
  words.filter((w) => phrases.includes(w.phrase));
