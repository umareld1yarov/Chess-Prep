import { Chess } from 'chess.js';
import { describe, expect, it } from 'vitest';
import { defended, forkTargets, pinOf, playMove, winsMaterial } from './tactics';

describe('playMove', () => {
  it('понимает SAN и UCI, невозможный ход — null без исключения', () => {
    const chess = new Chess();
    expect(playMove(chess, 'e4')?.san).toBe('e4');
    expect(playMove(chess, 'e7e5')?.san).toBe('e5');
    expect(playMove(chess, 'Ke3')).toBeNull();
    expect(chess.history()).toEqual(['e4', 'e5']);
  });

  it('превращение в UCI', () => {
    const chess = new Chess('8/4P3/8/8/8/8/k7/4K3 w - - 0 1');
    expect(playMove(chess, 'e7e8q')?.san).toBe('e8=Q');
  });
});

describe('forkTargets', () => {
  it('конь бьёт короля и ладью — вилка', () => {
    const chess = new Chess('r3k3/2N5/8/8/8/8/8/4K3 b - - 0 1');
    const targets = forkTargets(chess, 'c7');
    expect(targets.map((t) => t.piece).sort()).toEqual(['k', 'r']);
  });

  it('защищённые пешки и фигуры дешевле — не цели', () => {
    // Конь d5 бьёт пешку c7 (защищена) и слона e7 (защищён ферзём d8).
    const chess = new Chess('3qk3/2p1b3/8/3N4/8/8/8/4K3 b - - 0 1');
    expect(forkTargets(chess, 'd5')).toEqual([]);
  });

  it('пустое поле — пусто', () => {
    expect(forkTargets(new Chess(), 'e4')).toEqual([]);
  });
});

describe('pinOf', () => {
  it('слон связывает коня с королём', () => {
    const chess = new Chess('4k3/8/2n5/1B6/8/8/8/4K3 b - - 0 1');
    expect(pinOf(chess, 'b5')).toEqual({
      pinned: { piece: 'n', square: 'c6' },
      behind: { piece: 'k', square: 'e8' },
    });
  });

  it('за фигурой дешевле связывающей — не связка', () => {
    // Ферзь a4 бьёт по линии коня c6, за ним ладья e8: ладья дешевле ферзя.
    const chess = new Chess('4r2k/8/2n5/8/Q7/8/8/4K3 b - - 0 1');
    expect(pinOf(chess, 'a4')).toBeNull();
  });

  it('конь не связывает, своя фигура на линии закрывает', () => {
    expect(pinOf(new Chess(), 'b1')).toBeNull();
    const chess = new Chess('4k3/8/2n5/1B6/8/8/8/4K3 b - - 0 1');
    chess.put({ type: 'p', color: 'w' }, 'c6');
    expect(pinOf(chess, 'b5')).toBeNull();
  });
});

describe('winsMaterial / defended', () => {
  it('забрал незащищённую фигуру — выиграл материал', () => {
    const chess = new Chess('4k3/8/8/3n4/8/8/8/3RK3 w - - 0 1');
    const move = chess.move('Rxd5');
    expect(defended(chess, 'd5', 'b')).toBe(false);
    expect(winsMaterial(chess, move)).toBe(true);
  });

  it('ладья за защищённого коня — не выигрыш, пешка за ладью — выигрыш', () => {
    const rook = new Chess('4k3/4p3/3n4/8/8/8/8/3RK3 w - - 0 1');
    expect(winsMaterial(rook, rook.move('Rxd6'))).toBe(false);
    const pawn = new Chess('4k3/4p3/3r4/2P5/8/8/8/4K3 w - - 0 1');
    expect(winsMaterial(pawn, pawn.move('cxd6'))).toBe(true);
  });

  it('тихий ход — не выигрыш', () => {
    const chess = new Chess();
    expect(winsMaterial(chess, chess.move('e4'))).toBe(false);
  });
});
