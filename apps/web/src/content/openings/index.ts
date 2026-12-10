import { CARO_KANN } from './caro-kann';
import { DRAGON } from './dragon';
import { EVANS } from './evans';
import { ITALIAN } from './italian';
import { KINGS_INDIAN } from './kings-indian';
import { LONDON } from './london';
import { PETROV } from './petrov';
import { QGD } from './qgd';
import { SMITH_MORRA } from './smith-morra';
import type { OpeningGuide } from './types';

export type { GuideMoment, GuideMove, OpeningGuide, OpeningStyle } from './types';

/** Дебюты раздела: за белых, против 1.e4, против 1.d4. */
export const GUIDES: readonly OpeningGuide[] = [
  ITALIAN,
  EVANS,
  LONDON,
  SMITH_MORRA,
  DRAGON,
  CARO_KANN,
  PETROV,
  KINGS_INDIAN,
  QGD,
];

export function guideBySlug(slug: string): OpeningGuide | undefined {
  return GUIDES.find((g) => g.slug === slug);
}
