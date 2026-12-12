// Ролик В v2: 60 к/с, время в секундах ускоренной озвучки voice-v-fast.mp3 (×1,15).
// Начало каждого слова — по whisper (public/captions-v.json ÷ 1,15), сверено с паузами
// silencedetect; где они спорят (склейка «И | чаще»), верна пауза.
export const FPS2 = 60;
export const END = 16.2; // с: озвучка 15,0 + финальный кадр
export const VOICE_END = 15.03;
export const f = (sec: number) => Math.round(sec * FPS2);

export type W = { text: string; start: number; end: number; phrase: number };

const TABLE: [phrase: number, start: number, text: string][] = [
  [0, 0.04, "Рейтинг"], [0, 0.79, "1300"],
  [1, 1.64, "—"], [1, 1.66, "и"], [1, 1.89, "ни"], [1, 1.95, "с места?"],
  [2, 2.71, "Вот"], [2, 2.9, "почему:"],
  [3, 3.65, "в"], [3, 3.68, "среднем"], [3, 4.24, "2,3"], [3, 4.45, "зевка"], [3, 4.82, "за"], [3, 4.9, "партию."],
  [4, 5.83, "И"], [4, 6.17, "чаще"], [4, 6.45, "всего —"],
  [5, 7.22, "один"], [5, 7.44, "и"], [5, 7.5, "тот"], [5, 7.69, "же."],
  [6, 8.44, "Chess"], [6, 8.62, "Prep"], [6, 8.77, "находит"], [6, 9.27, "его"], [6, 9.52, "в"], [6, 9.57, "твоих"],
  [6, 9.94, "партиях,"], [6, 10.62, "и"], [6, 10.66, "даёт"], [6, 11.03, "12"], [6, 11.3, "позиций"], [6, 11.95, "в"],
  [6, 12.03, "день."],
  [7, 12.75, "Chess"], [7, 13.0, "Prep"],
  [8, 13.61, "Цель"], [8, 13.9, "—"],
  [9, 14.15, "1500"],
];

const ENDS: Record<number, number> = { 0: 1.42, 1: 2.34, 2: 3.36, 3: 5.49, 4: 7.07, 5: 8.02, 6: 12.33, 7: 13.37, 8: 13.94 };

export const WORDS2: W[] = TABLE.map(([phrase, start, text], i) => {
  const next = TABLE[i + 1];
  const end = next && next[0] === phrase ? next[1] : (ENDS[phrase] ?? VOICE_END);
  return { text, start, end, phrase };
});

export const phrase = (n: number) => WORDS2.filter((w) => w.phrase === n);
export const at = (n: number) => phrase(n)[0].start;
export const atWord = (n: number, i: number) => phrase(n)[i].start;
