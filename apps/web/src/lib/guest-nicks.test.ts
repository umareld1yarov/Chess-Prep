import { describe, expect, it } from 'vitest';
import { parseNicks, restoreHref } from './guest-nicks';

const q = (s: string) => new URLSearchParams(s);
const saved = { chesscom: 'hero' };

describe('restoreHref', () => {
  it('свои разделы без ника — с запомненным, остальные параметры сохраняются', () => {
    expect(restoreHref('/me', q(''), saved)).toBe('/me?chesscom=hero');
    expect(restoreHref('/train', q('focus=mate'), saved)).toBe('/train?focus=mate&chesscom=hero');
    expect(restoreHref('/openings/italian', q(''), saved)).toBe('/openings/italian?chesscom=hero');
  });

  it('«Я против соперника»: вы — me_…, ник соперника остаётся', () => {
    expect(restoreHref('/vs', q('chesscom=villain'), saved)).toBe(
      '/vs?chesscom=villain&me_chesscom=hero',
    );
    expect(restoreHref('/vs', q('me_lichess=other'), saved)).toBeNull();
  });

  it('ник уже в адресе, страница соперника или нечего подставлять — не трогаем', () => {
    expect(restoreHref('/me', q('lichess=other'), saved)).toBeNull();
    expect(restoreHref('/', q(''), saved)).toBeNull();
    expect(restoreHref('/login', q(''), saved)).toBeNull();
    expect(restoreHref('/me', q(''), null)).toBeNull();
  });
});

describe('parseNicks', () => {
  it('только непустые строки известных площадок; мусор — null', () => {
    expect(parseNicks('{"chesscom":" hero ","lichess":"","x":"y"}')).toEqual({ chesscom: 'hero' });
    expect(parseNicks('{oops')).toBeNull();
    expect(parseNicks(null)).toBeNull();
    expect(parseNicks('{"lichess":5}')).toBeNull();
  });
});
