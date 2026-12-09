import { describe, expect, it } from 'vitest';
import { makeGame } from '../testing';
import { findMistakes } from './find-mistakes';
import { classifyMistake, type MotifInput } from './motif';

const AFTER_E4_E5 = 'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2';
const base = { mover: 'white', before: { cp: 0 }, after: { cp: -400 } } as const;
const classify = (over: Partial<MotifInput> & Pick<MotifInput, 'fenBefore' | 'played'>) =>
  classifyMistake({ ...base, ...over });

describe('classifyMistake', () => {
  it('поставил фигуру под бой: слона забрали пешкой', () => {
    expect(classify({ fenBefore: AFTER_E4_E5, played: 'Ba6', reply: 'b7a6' })).toMatchObject({
      type: 'hanging',
      piece: 'b',
      square: 'a6',
      justMoved: true,
      move: 'bxa6',
    });
  });

  it('оставил фигуру без защиты: пешка ушла, коня забрали', () => {
    const fen = '4k3/8/2n5/4N3/3P4/8/8/4K3 w - - 0 1';
    expect(classify({ fenBefore: fen, played: 'd5', reply: 'Nxe5' })).toMatchObject({
      type: 'hanging',
      piece: 'n',
      square: 'e5',
      justMoved: false,
      undefended: true,
    });
  });

  it('пропустил вилку конём на короля и ладью', () => {
    const fen = '4k3/8/8/8/3n4/8/7P/R3K3 w - - 0 1';
    const motif = classify({ fenBefore: fen, played: 'h3', reply: 'Nc2+' });
    expect(motif).toMatchObject({ type: 'fork', piece: 'n', square: 'c2', move: 'Nc2+' });
    expect(motif.targets?.map((t) => t.piece).sort()).toEqual(['k', 'r']);
  });

  it('пропустил связку коня с королём', () => {
    const fen = '7k/8/8/r7/8/4N3/7P/4K3 w - - 0 1';
    expect(classify({ fenBefore: fen, played: 'h3', reply: 'Re5' })).toMatchObject({
      type: 'pin',
      piece: 'n',
      square: 'e3',
      targets: [{ piece: 'k', square: 'e1' }],
    });
  });

  it('невыгодный размен: слон за пешку', () => {
    const fen = '4k3/5p2/8/8/2B5/8/8/4K3 w - - 0 1';
    expect(classify({ fenBefore: fen, played: 'Bxf7+', reply: 'Kxf7' })).toMatchObject({
      type: 'bad-trade',
      piece: 'b',
    });
  });

  it('не поставил мат в один ход', () => {
    const fen = 'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4';
    expect(
      classify({
        fenBefore: fen,
        played: 'Nc3',
        before: { mate: 1 },
        after: { cp: 300 },
        best: 'h5f7',
      }),
    ).toEqual({ type: 'missed-mate', mateIn: 1, move: 'Qxf7#' });
  });

  it('не забрал незащищённого ферзя', () => {
    const fen = '4k3/8/8/8/3q4/8/8/3QK3 w - - 0 1';
    expect(classify({ fenBefore: fen, played: 'Ke2', best: 'd1d4' })).toMatchObject({
      type: 'missed-capture',
      piece: 'q',
      move: 'Qxd4',
    });
  });

  it('спокойная позиционная ошибка — other', () => {
    expect(classify({ fenBefore: AFTER_E4_E5, played: 'a3', reply: 'Nf6' })).toEqual({
      type: 'other',
    });
  });
});

describe('findMistakes + motif', () => {
  it('детский мат: зевок Nf6 — «не заметил угрозу мата»', () => {
    const game = makeGame({
      moves: ['e4', 'e5', 'Bc4', 'Nc6', 'Qh5', 'Nf6', 'Qxf7#'],
      evals: [
        { cp: 30 },
        { cp: 30 },
        { cp: 20 },
        { cp: 30 },
        { cp: 20 },
        { mate: 1, best: 'd8e7' },
      ],
      white: { username: 'villain' },
      black: { username: 'hero' },
    });
    expect(findMistakes(game, 'black')?.mistakes[0]?.motif).toEqual({
      type: 'allowed-mate',
      mateIn: 1,
      move: 'Qxf7#',
      // Ферзь и слон уже грозили матом до хода Nf6: игрок не заметил угрозу.
      ignored: true,
    });
  });
});
