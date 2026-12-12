import type { W } from "../v2/time";

// Ролик Ж: voice-zh1.mp3 в 0 с, затем отсчёт 3-2-1, voice-zh2.mp3 с OFF.
export const OFF = 4.8;
export const END_ZH = OFF + 18 + 1.4;

const TABLE: [number, number, string][] = [
  [0, 0.05, "Найди"], [0, 0.55, "ход."],
  [1, 1.42, "Три"], [1, 1.75, "секунды."],
  [2, OFF + 0.02, "b4"], [2, OFF + 1.22, "и"], [2, OFF + 1.35, "выигрыш"], [2, OFF + 1.91, "остаётся."],
  [3, OFF + 3.06, "Это"], [3, OFF + 3.32, "позиция"], [3, OFF + 3.97, "из"], [3, OFF + 4.17, "твоей"], [3, OFF + 4.61, "же"], [3, OFF + 4.81, "партии."],
  [4, OFF + 5.6, "Chess"], [4, OFF + 5.97, "Prep"], [4, OFF + 6.4, "собрал"], [4, OFF + 6.78, "358"], [4, OFF + 7.96, "таких."],
  [5, OFF + 8.95, "Каждый"], [5, OFF + 9.5, "день —"], [5, OFF + 9.86, "12"], [5, OFF + 10.45, "позиций."],
  [6, OFF + 11.3, "12"], [6, OFF + 11.8, "минут."],
  [7, OFF + 12.66, "Ошибся —"], [7, OFF + 13.54, "завтра"], [7, OFF + 13.89, "она"], [7, OFF + 14.17, "вернётся."],
  [8, OFF + 15.11, "Решай"], [8, OFF + 15.6, "свои"], [8, OFF + 15.84, "ошибки,"], [8, OFF + 16.42, "а"], [8, OFF + 16.55, "не"], [8, OFF + 16.68, "чужие"], [8, OFF + 17.1, "задачи."],
];
const ENDS: Record<number, number> = { 0: 0.98, 1: 2.18, 2: OFF + 2.76, 3: OFF + 5.23, 4: OFF + 8.63, 5: OFF + 11.02, 6: OFF + 12.33, 7: OFF + 14.81, 8: OFF + 17.86 };

export const WORDS_ZH: W[] = TABLE.map(([phrase, start, text], i) => {
  const next = TABLE[i + 1];
  return { text, start, end: next && next[0] === phrase ? next[1] : ENDS[phrase], phrase };
});
export const ph = (n: number) => WORDS_ZH.filter((w) => w.phrase === n);
export const wAt = (n: number, i = 0) => ph(n)[i].start;
