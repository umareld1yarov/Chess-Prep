import type { W } from "../v2/time";
import missed from "./missed.json";

// Ролик П: voice-p.mp3 (17,0 с). Фразы — по паузам silencedetect, слова — по whisper.
export const END_P = 18.4;

const TABLE: [number, number, string][] = [
  [0, 0.02, "Два"], [0, 0.25, "восклицательных"], [0, 1.53, "знака."],
  [1, 2.0, "Это"], [1, 2.39, "твой"], [1, 2.81, "ход."],
  [2, 3.36, "Отдал"], [2, 3.85, "слона —"],
  [3, 4.42, "и"], [3, 4.5, "движок"], [3, 4.81, "говорит:"], [3, 5.61, "блестяще."],
  [4, 6.99, "Chess"], [4, 7.3, "Prep"], [4, 7.56, "находит"], [4, 8.12, "такие"], [4, 8.61, "ходы"], [4, 8.88, "в"], [4, 8.97, "твоих"], [4, 9.37, "партиях."],
  [5, 10.08, "И"], [5, 10.12, "показывает,"], [5, 10.86, "где"], [5, 11.15, "ты"], [5, 11.34, "мог"], [5, 11.65, "так же,"], [5, 12.22, "но"], [5, 12.4, "не"], [5, 12.59, "увидел."],
  [6, 13.36, "Восемь"], [6, 14.1, "раз."],
  [7, 14.73, "Тренируй"], [7, 15.21, "жертвы"], [7, 15.6, "на"], [7, 15.76, "своих"], [7, 16.14, "позициях."],
];
const ENDS: Record<number, number> = { 0: 1.7, 1: 3.01, 2: 4.24, 3: 6.66, 4: 9.83, 5: 13.07, 6: 14.35, 7: 16.86 };

export const WORDS_P: W[] = TABLE.map(([phrase, start, text], i) => {
  const next = TABLE[i + 1];
  return { text, start, end: next && next[0] === phrase ? next[1] : ENDS[phrase], phrase };
});
export const ph = (n: number) => WORDS_P.filter((w) => w.phrase === n);
export const wAt = (n: number, i = 0) => ph(n)[i].start;

// Партия 4 дек. (блиц 5 мин), вы чёрными: позиция перед 18…♗xe3!! («Блестяще» в «Блестящих ходах»).
export const FEN_P = "2k4r/ppp2ppp/1b6/3rq3/1P2N3/2P1PPPb/P2P1R1P/1R1QK3 b - - 0 18";
// 8 упущенных жертв из той же карточки: позиция до хода и ход (проверено chess.js).
export type Missed = { fen: string; san: string; from: string; to: string; label: string; piece: string; orientation: "white" | "black" };
export const MISSED = missed as Missed[];
