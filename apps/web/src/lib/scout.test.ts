import { describe, expect, it } from 'vitest';
import type { MistakeReport, RepertoireReport, TiltReport, TimeReport } from '@chess-prep/engine';
import { scoutFacts } from './scout';

const empty = {
  report: { sections: [] } as unknown as RepertoireReport,
  mistakes: { sections: [] } as unknown as MistakeReport,
  time: { sections: [] } as unknown as TimeReport,
  tilt: { insufficientData: true, tilts: false } as TiltReport,
  mainTimeClass: null,
};

describe('scoutFacts', () => {
  it('нет данных — нет фактов', () => {
    expect(scoutFacts(empty, { chesscom: 'me' })).toEqual([]);
  });

  it('тильт и цейтнот — факты с советом и действием', () => {
    const facts = scoutFacts(
      {
        ...empty,
        tilt: {
          insufficientData: false,
          tilts: true,
          baseline: 0.52,
          afterLoss: { score: 0.38 },
        } as TiltReport,
        time: {
          sections: [
            {
              timeClass: 'blitz',
              games: 20,
              insufficientData: false,
              troubleGames: 8,
              lostOnTime: 3,
              errors: { calmMoves: 1000, calmErrors: 50, troubleMoves: 100, troubleErrors: 15 },
            },
          ],
        } as unknown as TimeReport,
      },
      { chesscom: 'me' },
    );
    expect(facts.map((f) => f.kind)).toEqual(['time', 'tilt']);
    expect(facts[0]?.text).toBe(
      'В цейтнот вы попадаете в 40% партий (блиц), 3 проиграно по времени, в цейтноте ошибок в 3 раза больше.',
    );
    expect(facts[0]?.action?.href).toBe('/train?chesscom=me&focus=time');
    expect(facts[1]?.text).toContain('38% вместо обычных 52%');
  });

  it('подарки соперников часто упускаете — «Будут рисковать»; наказываете — факта нет', () => {
    const [fact] = scoutFacts(
      { ...empty, gifts: { total: 406, punished: 216 } },
      { chesscom: 'me' },
    );
    expect(fact).toMatchObject({ kind: 'gift', title: 'Будут рисковать' });
    expect(fact?.text).toBe('Ошибки соперников вы наказываете в 53% случаев: упущено 190 из 406.');
    expect(fact?.action?.href).toBe('/train?chesscom=me&focus=gift');
    expect(
      scoutFacts({ ...empty, gifts: { total: 406, punished: 300 } }, { chesscom: 'me' }),
    ).toEqual([]);
  });
});
