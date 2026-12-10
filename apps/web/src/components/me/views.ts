import type { ReportQuery } from '@/lib/load-report';

/** Подробные разделы отчёта: открываются вместо дашборда по ?view=…. У соперника нет прогресса. */
export const DETAIL_VIEWS = [
  'mistakes',
  'progress',
  'effect',
  'time',
  'tilt',
  'openings',
  'wins',
  'brilliant',
] as const;
export type DetailView = (typeof DETAIL_VIEWS)[number];

export const DETAIL_TITLE: Record<DetailView, string> = {
  mistakes: 'Все ошибки',
  progress: 'Прогресс подробно',
  time: 'Игра со временем',
  tilt: 'После поражения',
  openings: 'Дебюты',
  effect: 'Тренировка работает?',
  wins: 'Упущенные победы',
  brilliant: 'Блестящие ходы',
};

/** Сколько последних партий разбирать: выбор вверху дашборда. */
export const PERIOD_LIMITS = [50, 100, 200] as const;
export type PeriodLimit = (typeof PERIOD_LIMITS)[number];

export interface MeParams {
  query: ReportQuery;
  limit?: PeriodLimit;
  /** Страница отчёта: «Моя игра» (/me) или соперник (/). */
  path?: '/me' | '/';
}

/** Адрес отчёта с теми же никами и периодом. */
export function meHref(
  { query, limit, path = '/me' }: MeParams,
  extra: Record<string, string> = {},
): string {
  const params = new URLSearchParams({
    ...query,
    ...(limit && { last: String(limit) }),
    ...extra,
  });
  return `${path}?${params.toString()}`;
}

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export function parseView(v: string | string[] | undefined): DetailView | undefined {
  const s = first(v);
  return DETAIL_VIEWS.find((d) => d === s);
}

export function parseLimit(v: string | string[] | undefined): PeriodLimit | undefined {
  const n = Number(first(v));
  return PERIOD_LIMITS.find((l) => l === n);
}
