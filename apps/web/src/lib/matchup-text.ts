import type { ExpectedLine, MeetingVerdict } from '@chess-prep/engine';
import { moveLabel } from './format';

/** Что происходит там, где ожидаемая линия кончается: отсюда и готовиться. */
export function lineEndText(line: ExpectedLine): string {
  const { end } = line;
  const nextPly = line.moves.length + 1;
  switch (end.kind) {
    case 'depth':
      return 'Дальше вы оба долго идёте по одной линии — оба хорошо её знаете.';
    case 'no-data':
      return end.side === 'me'
        ? 'Дальше у вас нет устойчивого продолжения — решите заранее, что играть в этой позиции.'
        : 'Дальше у соперника нет устойчивого продолжения — эта позиция для него малознакомая.';
    // В дерево попадают продолжения минимум из двух партий, поэтому «почти», а не «никогда».
    case 'unknown-move':
      return end.by === 'opponent'
        ? `Дальше соперник обычно играет ${moveLabel(nextPly, end.san)}, а у вас после этого хода ` +
            'почти нет партий — это малознакомая для вас позиция, разберите её.'
        : `Дальше вы обычно играете ${moveLabel(nextPly, end.san)}, а соперник против этого ` +
            'почти не играл — для него это малознакомая позиция.';
  }
}

export const VERDICT_LABEL: Record<MeetingVerdict, string> = {
  favorable: 'Ваша зона',
  even: 'Примерно поровну',
  risky: 'Зона риска',
  unclear: 'Мало партий',
};

export const VERDICT_CLASS: Record<MeetingVerdict, string> = {
  favorable: 'bg-green-50 text-win border-green-200',
  even: 'bg-stone-50 text-muted border-stone-200',
  risky: 'bg-red-50 text-loss border-red-200',
  unclear: 'bg-stone-50 text-muted border-stone-200',
};
