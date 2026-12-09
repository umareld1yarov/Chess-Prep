import type { ErrorCount, KeyMoment, Outcome } from '@chess-prep/engine';
import { moveLabel, plural } from './format';
import { MOTIF_HEADLINE, motifSentence } from './motif-text';

export const OUTCOME_LABEL: Record<Outcome, string> = {
  win: 'Победа',
  draw: 'Ничья',
  loss: 'Поражение',
};

const KIND = { blunder: 'зевок', mistake: 'ошибка', inaccuracy: 'неточность' } as const;

/** «600+5» → «10+5», «600» → «10 мин»; заочные и непонятное — пусто. */
export function timeControlLabel(tc: string): string {
  const match = /^(\d+)(?:\+(\d+))?$/.exec(tc);
  if (!match) return '';
  const minutes = Number(match[1]) / 60;
  const base = Number.isInteger(minutes) ? String(minutes) : minutes.toFixed(1).replace('.', ',');
  const inc = Number(match[2] ?? 0);
  return inc > 0 ? `${base}+${inc}` : `${base} мин`;
}

/** «2 зевка и 1 ошибка», «без ошибок и зевков». */
export function errorsText({ blunders, mistakes }: ErrorCount): string {
  const parts = [
    blunders > 0 && `${blunders} ${plural(blunders, ['зевок', 'зевка', 'зевков'])}`,
    mistakes > 0 && `${mistakes} ${plural(mistakes, ['ошибка', 'ошибки', 'ошибок'])}`,
  ].filter((p): p is string => Boolean(p));
  return parts.length > 0 ? parts.join(' и ') : 'без ошибок и зевков';
}

const lower = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Заголовок и пояснение момента простыми словами (ходы — в SAN, фигурки рисует вызывающий). */
export function momentText(moment: KeyMoment): { title: string; text: string } {
  const m = moment.mistake;
  const move = moveLabel(m.ply + 1, m.san);
  const named = m.motif.type !== 'other' ? MOTIF_HEADLINE[m.motif.type] : null;
  const what = motifSentence(m.motif, m.san);

  if (moment.kind === 'punished') {
    return {
      title: 'Вы наказали ошибку',
      text:
        `Соперник сыграл ${move} — ${KIND[m.kind]}${named ? `: ${lower(named)}` : ''}. ` +
        `Вы ответили ${moment.replySan ?? ''} и не упустили шанс.`,
    };
  }
  const better = m.bestSan ? ` Лучше было ${m.bestSan}.` : '';
  if (moment.kind === 'missed-punish' && moment.opponentError) {
    const his = moment.opponentError;
    return {
      title: 'Упущен подарок соперника',
      text:
        `Соперник ошибся ходом ${moveLabel(his.ply + 1, his.san)}, а вы ответили ${move}` +
        ` — ${KIND[m.kind]}.${what ? ` ${what}` : ''}${m.bestSan ? ` Наказать можно было ходом ${m.bestSan}.` : ''}`,
    };
  }
  return {
    title: `${cap(KIND[m.kind])}${named ? `: ${lower(named)}` : ''}`,
    text: `${move}.${what ? ` ${what}` : ''}${better}`,
  };
}
