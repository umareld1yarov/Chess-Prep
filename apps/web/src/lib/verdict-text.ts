import type { LastGameReview, VerdictTurn } from '@chess-prep/engine';
import { advantage } from './format';

const ERROR_WORD = { blunder: 'зевок', mistake: 'ошибка' } as const;

/** «на 33-м ходу (Rd1 — зевок)» — ход в SAN, фигурками его делает показ. */
function where(t: VerdictTurn): string {
  const what = t.san ? ` (${t.san}${t.error ? ` — ${ERROR_WORD[t.error]}` : ''})` : '';
  return `на ${t.moveNumber}-м ходу${what}`;
}

/** Что было на доске в лучший момент: «на 22-м ходу было +5,0». */
function peakText(game: LastGameReview): string {
  const w = game.missedWin;
  return w ? `на ${w.moveNumber}-м ходу было ${advantage(w.peak, game.color)}` : 'был выигрыш';
}

/**
 * Что решило партию — одной фразой над графиком. null — партия ещё не разобрана движком.
 */
export function verdictText(game: LastGameReview): string | null {
  const v = game.verdict;
  if (!v) return null;
  const t = v.turn;
  switch (v.kind) {
    case 'won-on-time-lost':
      return t
        ? `Победа по времени в проигранной позиции: перевес ушёл ${where(t)}. На доске вы проигрывали — выручили часы.`
        : 'Победа по времени в проигранной позиции: на доске вы проигрывали — выручили часы.';
    case 'won-on-time':
      return 'Победа по времени: на доске было примерно равно.';
    case 'comeback':
      return t
        ? `Отыгрались из проигранной позиции: решила ошибка соперника ${where(t)}.`
        : 'Отыгрались из проигранной позиции.';
    case 'converted':
      return t?.side === 'opponent' && t.san
        ? `Довели перевес до победы: соперник ошибся ${where(t)}, и вы не упустили выигрыш.`
        : `Довели перевес до победы: выигрыш на доске был с ${t?.moveNumber ?? 1}-го хода.`;
    case 'won':
      return 'Победа в равной борьбе: большого перевеса на доске не было.';
    case 'lost-won':
      return `Проиграли выигранную: ${peakText(game)}${t ? `, перевес ушёл ${where(t)}` : ''}.`;
    case 'lost-on-time':
      return 'Поражение по времени: на доске было не хуже.';
    case 'lost-blunder':
      return t ? `Партию решила ваша ошибка ${where(t)}.` : 'Партию решила одна ошибка.';
    case 'lost':
      return 'Соперник переиграл постепенно — без одного решающего зевка.';
    case 'drew-won':
      return `Ничья в выигранной позиции: ${peakText(game)}${t ? `, перевес ушёл ${where(t)}` : ''}.`;
    case 'saved':
      return 'Спасли проигранную позицию — ничья.';
    case 'drew':
      return 'Ничья в равной борьбе.';
  }
}
