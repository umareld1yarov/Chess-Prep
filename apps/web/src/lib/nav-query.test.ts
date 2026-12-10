import { describe, expect, it } from 'vitest';
import { navHref, ownNicks } from './nav-query';

const q = (s: string) => new URLSearchParams(s);

describe('ownNicks', () => {
  it('в своих разделах — ники из адреса, в «Я против соперника» — me_…', () => {
    expect(ownNicks('/me', q('chesscom=hero&last=50'))).toEqual({ chesscom: 'hero' });
    expect(ownNicks('/vs', q('me_lichess=hero&chesscom=villain'))).toEqual({ lichess: 'hero' });
    expect(ownNicks('/vs/drill', q('chesscom=hero&self=1'))).toEqual({ chesscom: 'hero' });
  });

  it('у соперника ники — его; пустой ник — нет ника', () => {
    expect(ownNicks('/', q('chesscom=villain'))).toBeNull();
    expect(ownNicks('/train', q('chesscom=%20'))).toBeNull();
  });
});

describe('navHref', () => {
  const from = q('chesscom=hero');

  it('гость: ники переходят в свои разделы и как me_… в «Я против соперника»', () => {
    expect(navHref('/train', '/me', from, false)).toBe('/train?chesscom=hero');
    expect(navHref('/vs', '/me', from, false)).toBe('/vs?me_chesscom=hero');
    expect(navHref('/', '/me', from, false)).toBe('/');
    expect(navHref('/login', '/me', from, false)).toBe('/login');
  });

  it('вошедшему ники подставляет сервер — адрес без изменений', () => {
    expect(navHref('/train', '/me', from, true)).toBe('/train');
  });

  it('со страницы соперника «Я против соперника» получает его ник как соперника', () => {
    const villain = q('chesscom=villain');
    expect(navHref('/vs', '/', villain, false)).toBe('/vs?chesscom=villain');
    expect(navHref('/vs', '/', villain, true)).toBe('/vs?chesscom=villain');
    expect(navHref('/train', '/', villain, false)).toBe('/train');
    const matchup = q('me_chesscom=hero&chesscom=villain');
    expect(navHref('/', '/vs', matchup, false)).toBe('/?chesscom=villain');
    expect(navHref('/', '/vs/drill', matchup, false)).toBe('/');
  });
});
