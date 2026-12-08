/** Тема оформления: хранится в cookie, чтобы сервер сразу отдавал страницу в нужной теме. */
export type Theme = 'light' | 'dark';

export const THEME_COOKIE = 'theme';

export const parseTheme = (v: string | undefined): Theme => (v === 'dark' ? 'dark' : 'light');
