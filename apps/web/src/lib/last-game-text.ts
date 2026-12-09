import {
  formatClock,
  type ErrorCount,
  type Gifts,
  type KeyMoment,
  type Outcome,
} from '@chess-prep/engine';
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

/** «2 с» или «1 мин 05 с» — сколько думали над ходом. */
export function spentText(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  return s < 60 ? `${s} с` : `${Math.floor(s / 60)} мин ${String(s % 60).padStart(2, '0')} с`;
}

/** «Сыграно за 2 с, на часах было 7:42» — у своей ошибки, если у партии есть часы. */
export function momentClockText(clock: NonNullable<KeyMoment['clock']>): string {
  return `Сыграно за ${spentText(clock.spent)}, на часах было ${formatClock(clock.left)}`;
}

/** «Наказали его ошибки: 1 из 2» — сколько подарков соперника вы забрали; null — подарков не было. */
export function giftsText(gifts: Gifts | undefined): string | null {
  if (!gifts || gifts.total === 0) return null;
  return gifts.punished === gifts.total
    ? `Наказали все его ошибки: ${gifts.total} из ${gifts.total}`
    : `Наказали его ошибки: ${gifts.punished} из ${gifts.total}`;
}
