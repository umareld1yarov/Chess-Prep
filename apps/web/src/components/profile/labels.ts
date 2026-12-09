import type { Platform, TimeClass } from '@chess-prep/engine';

export const PLATFORM_NAME: Record<Platform, string> = {
  lichess: 'Lichess',
  chesscom: 'Chess.com',
};

/** «в рапиде» — для фраз «1500 в рапиде». */
export const IN_CONTROL: Record<TimeClass, string> = {
  bullet: 'в пуле',
  blitz: 'в блице',
  rapid: 'в рапиде',
  classical: 'в классике',
  correspondence: 'в заочных',
};

/** «в рапиде на Chess.com». */
export const trackPhrase = (platform: Platform, timeClass: TimeClass) =>
  `${IN_CONTROL[timeClass]} на ${PLATFORM_NAME[platform]}`;

const regions = new Intl.DisplayNames('ru', { type: 'region' });
export const countryName = (code: string) => regions.of(code) ?? code;

export const signed = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '±0');
