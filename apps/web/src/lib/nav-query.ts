/**
 * Ники гостя в меню. Вошедшему ники подставляет сервер (сохранённые), а гость приходит
 * с ?chesscom=… в адресе — без этого «Тренировка» и «Дебюты» из меню открывались бы
 * с пустой формой.
 */
const NICKS = ['lichess', 'chesscom'] as const;

/** Свои ники гостя на текущей странице; null — их нет или страница про соперника. */
export function ownNicks(pathname: string, params: URLSearchParams): Record<string, string> | null {
  // «Соперник» (/): ники в адресе — его, не ваши.
  if (pathname === '/') return null;
  // «Я против соперника» и прогон: ваши — me_…; «Сыграть против себя» (self=1) — без приставки.
  const prefix = pathname.startsWith('/vs') && params.get('self') !== '1' ? 'me_' : '';
  const nicks: Record<string, string> = {};
  for (const n of NICKS) {
    const v = params.get(prefix + n)?.trim();
    if (v) nicks[n] = v;
  }
  return Object.keys(nicks).length > 0 ? nicks : null;
}

/** Ники в адресе: имя площадки → ник; приставка — для «Я против соперника». */
function nicksQuery(nicks: Record<string, string>, prefix = ''): string {
  return new URLSearchParams(
    Object.entries(nicks).map(([k, v]): [string, string] => [prefix + k, v]),
  ).toString();
}

/**
 * Адрес пункта меню с никами гостя: в «Я против соперника» — как ваши (me_…). Со страницы
 * «Соперник» туда же уходит его ник — как соперника, и обратно.
 */
export function navHref(
  path: string,
  pathname: string,
  params: URLSearchParams,
  signedIn: boolean,
): string {
  // Между «Соперником» и «Я против соперника» переходит ник соперника (без приставки).
  const fromOpponent = pathname === '/' && path === '/vs';
  const toOpponent = pathname === '/vs' && path === '/';
  if (fromOpponent || toOpponent) {
    const opponent = ownNicks('/me', params);
    return opponent ? `${path}?${nicksQuery(opponent)}` : path;
  }
  const nicks = signedIn ? null : ownNicks(pathname, params);
  if (!nicks || path === '/' || path === '/login' || path === '/account') return path;
  return `${path}?${nicksQuery(nicks, path === '/vs' ? 'me_' : '')}`;
}
