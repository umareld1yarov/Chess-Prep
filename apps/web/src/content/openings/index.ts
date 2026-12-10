import { CARO_KANN } from './caro-kann';
import { DRAGON } from './dragon';
import { EVANS } from './evans';
import { FRENCH } from './french';
import { ITALIAN } from './italian';
import { KINGS_INDIAN } from './kings-indian';
import { LONDON } from './london';
import { NIMZO_INDIAN } from './nimzo-indian';
import { PETROV } from './petrov';
import { QGD } from './qgd';
import { QUEENS_GAMBIT } from './queens-gambit';
import { SCANDINAVIAN } from './scandinavian';
import { SCOTCH } from './scotch';
import { SLAV } from './slav';
import { SMITH_MORRA } from './smith-morra';
import type { OpeningGuide } from './types';

export type { GuideMoment, GuideMove, OpeningGuide, OpeningStyle } from './types';

/** Дебюты раздела: за белых, против 1.e4, против 1.d4. */
export const GUIDES: readonly OpeningGuide[] = [
  ITALIAN,
  EVANS,
  SCOTCH,
  LONDON,
  QUEENS_GAMBIT,
  SMITH_MORRA,
  DRAGON,
  CARO_KANN,
  PETROV,
  SCANDINAVIAN,
  FRENCH,
  KINGS_INDIAN,
  QGD,
  SLAV,
  NIMZO_INDIAN,
];

export function guideBySlug(slug: string): OpeningGuide | undefined {
  return GUIDES.find((g) => g.slug === slug);
}
