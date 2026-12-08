import type { ReportQuery } from '@/lib/load-report';

/** Подробные разделы «Моей игры»: открываются вместо дашборда по ?view=…. */
export const DETAIL_VIEWS = ['mistakes', 'progress', 'time', 'tilt', 'openings'] as const;
export type DetailView = (typeof DETAIL_VIEWS)[number];

export const DETAIL_TITLE: Record<DetailView, string> = {
  mistakes: 'Все ошибки',
  progress: 'Прогресс подробно',
  time: 'Игра со временем',
  tilt: 'После поражения',
  openings: 'Дебюты',
};

/** Сколько последних партий разбирать: выбор вверху дашборда. */
export const PERIOD_LIMITS = [50, 100, 200] as const;
export type PeriodLimit = (typeof PERIOD_LIMITS)[number];

export interface MeParams {
  query: ReportQuery;
  limit?: PeriodLimit;
}

/** Адрес «Моей игры» с теми же никами и периодом. */
export function meHref({ query, limit }: MeParams, extra: Record<string, string> = {}): string {
  const params = new URLSearchParams({
    ...query,
    ...(limit && { last: String(limit) }),
    ...extra,
  });
  return `/me?${params.toString()}`;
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
