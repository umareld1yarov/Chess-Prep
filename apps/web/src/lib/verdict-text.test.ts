import type { LastGameReview } from '@chess-prep/engine';
import { describe, expect, it } from 'vitest';
import { verdictText } from './verdict-text';

const review = (over: Partial<LastGameReview>) => ({ color: 'white', ...over }) as LastGameReview;

describe('verdictText', () => {
  it('не разобрана — null', () => {
    expect(verdictText(review({}))).toBeNull();
  });

  it('одна фраза: где ушёл перевес и чем был ход', () => {
    const turn = {
      ply: 66,
      moveNumber: 34,
      side: 'me' as const,
      san: 'Rd1',
      error: 'blunder' as const,
    };
    expect(verdictText(review({ verdict: { kind: 'won-on-time-lost', turn } }))).toBe(
      'Победа по времени в проигранной позиции: перевес ушёл на 34-м ходу (Rd1 — зевок).',
    );
    expect(verdictText(review({ verdict: { kind: 'lost-blunder', turn } }))).toBe(
      'Партию решила ваша ошибка на 34-м ходу (Rd1 — зевок).',
    );
  });

  it('проиграли выигранную — с лучшим моментом', () => {
    expect(
      verdictText(
        review({
          verdict: { kind: 'lost-won' },
          missedWin: { peak: { cp: 500 }, moveNumber: 22 },
        }),
      ),
    ).toBe('Проиграли выигранную: на 22-м ходу было +5,0.');
  });
});
